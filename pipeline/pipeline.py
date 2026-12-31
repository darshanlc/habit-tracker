"""The data pipeline: data.json (what the app syncs) -> clean tables -> quality checks -> Parquet + DuckDB.

    uv run pipeline.py data.json out/

Steps, each its own function so it can be read and tested on its own:
  1. load     read data.json
  2. model    turn the app's nested records into flat tables, one row per fact (data modelling)
  3. checks   find rows that break a rule (data quality)
  4. save     write each table as Parquet, and all of them into one DuckDB database
  5. report   a short summary, using SQL on the database

The exit code is 1 when a quality check fails, so the nightly GitHub Action shows red.
"""

import json
import sys
from datetime import date, datetime, timezone
from pathlib import Path

import duckdb

# Habits every person starts with; they exist even before they have a record. Same list as START in js/state.js.
START = {"read": "Read", "meditate": "Meditate", "learning": "Learning"}

# Each table and its columns, with DuckDB types.
TABLES = {
    "habits": {"habit_id": "TEXT", "name": "TEXT", "colour": "INTEGER", "cue": "TEXT", "minutes": "INTEGER",
               "weekdays": "TEXT", "logs_time": "BOOLEAN", "position": "DOUBLE", "removed": "BOOLEAN", "started": "DATE"},
    "checkins": {"habit_id": "TEXT", "day": "DATE", "state": "TEXT"},
    "pauses": {"habit_id": "TEXT", "from_day": "DATE", "back_day": "DATE"},
    "topics": {"topic_id": "TEXT", "habit_id": "TEXT", "name": "TEXT", "position": "DOUBLE", "removed": "BOOLEAN"},
    "reading": {"entry_id": "TEXT", "habit_id": "TEXT", "day": "DATE", "topic_id": "TEXT", "minutes": "INTEGER",
                "logged_at": "TIMESTAMP", "note": "TEXT"},
    "notes": {"day": "DATE", "text": "TEXT"},
    "health": {"day": "DATE", "water_glasses": "INTEGER", "sleep_hours": "DOUBLE", "steps": "INTEGER"},
    "workouts": {"workout_id": "TEXT", "day": "DATE", "type": "TEXT", "minutes": "INTEGER"},
}


def load(path):
    return json.loads(Path(path).read_text()).get("records", {})


def day(k):
    """A YYYY-MM-DD key as a date, or None when it isn't a real day (the checks report those)."""
    try:
        return date.fromisoformat(k) if isinstance(k, str) and len(k) == 10 else None
    except ValueError:
        return None


def model(records):
    """Flatten the app's records into rows. Raw facts only: streaks and totals are worked out later with SQL."""
    t = {name: [] for name in TABLES}
    habit_ids = set(START)
    for rid, r in records.items():
        if not isinstance(r, dict):
            continue
        if rid.startswith("_reading-"):
            for k, entries in (r.get("log") or {}).items():
                for eid, e in (entries or {}).items():
                    if isinstance(e, dict) and (e.get("m") or 0) > 0:  # 0 minutes = deleted in the app
                        at = e.get("at")
                        t["reading"].append({
                            "entry_id": eid, "habit_id": str(e.get("h") or "read"), "day": day(k), "day_key": k, "topic_id": str(e.get("t", "general")),
                            "minutes": e.get("m"), "note": str(e.get("n") or ""),
                            "logged_at": datetime.fromtimestamp(at / 1000, timezone.utc).replace(tzinfo=None) if isinstance(at, (int, float)) and at > 0 else None,
                        })
        elif rid.startswith("_journal-"):
            for k, text in (r.get("notes") or {}).items():
                if text:
                    t["notes"].append({"day": day(k), "day_key": k, "text": str(text)})
        elif rid.startswith("_health-"):
            for k, d in (r.get("days") or {}).items():
                if not isinstance(d, dict):
                    continue
                if any(d.get(x) for x in ("water", "sleep", "steps")):
                    t["health"].append({"day": day(k), "day_key": k, "water_glasses": d.get("water") or 0, "sleep_hours": d.get("sleep") or 0, "steps": d.get("steps") or 0})
                for wid, w in (d.get("wo") or {}).items():
                    if isinstance(w, dict) and (w.get("m") or 0) > 0:  # 0 minutes = deleted in the app
                        t["workouts"].append({"workout_id": wid, "day": day(k), "day_key": k, "type": str(w.get("t") or "Other"), "minutes": w.get("m")})
        elif rid == "_topics":
            for tid, x in (r.get("list") or {}).items():
                if isinstance(x, dict):
                    t["topics"].append({"topic_id": tid, "habit_id": str(x.get("h") or "read"), "name": str(x.get("name") or ""), "position": x.get("pos") or 0,
                                        "removed": bool(x.get("gone"))})
        elif not rid.startswith("_"):
            habit_ids.add(rid)
            order = r.get("order") or 0
            t["habits"].append({
                "habit_id": rid, "name": str(r.get("name") or START.get(rid, "")), "colour": r.get("color"),
                "cue": str(r.get("cue") or ""), "minutes": r.get("mins") or 0,
                "weekdays": ",".join(map(str, r["days"])) if isinstance(r.get("days"), list) and r["days"] else None,
                "logs_time": r.get("log", rid == "read") is True, "position": r.get("pos", order), "removed": bool(r.get("gone")),
                # custom habits use the time they were added (ms) as their order
                "started": datetime.fromtimestamp(order / 1000).date() if order > 1e12 else None,
            })
            for k, v in (r.get("done") or {}).items():
                if v in (True, "rest"):  # false = un-ticked, so no row
                    t["checkins"].append({"habit_id": rid, "day": day(k), "day_key": k, "state": "done" if v is True else "rest"})
            for a, b in (r.get("pauses") or {}).items():
                t["pauses"].append({"habit_id": rid, "from_day": day(a), "day_key": a, "back_day": day(b) if b else None})
    # Starting habits without a record yet still belong in the habits table.
    have = {h["habit_id"] for h in t["habits"]}
    for i, (hid, name) in enumerate(START.items()):
        if hid not in have:
            t["habits"].append({"habit_id": hid, "name": name, "colour": i, "cue": "", "minutes": 0, "weekdays": None,
                                "logs_time": hid == "read", "position": i, "removed": False, "started": None})
    # Every habit that logs time has a "General" choice the app never saves until it is renamed:
    # "general" for Read, "g-<habit>" for the others.
    have = {x["topic_id"] for x in t["topics"]}
    for h in t["habits"]:
        tid = "general" if h["habit_id"] == "read" else "g-" + h["habit_id"]
        if h["logs_time"] and tid not in have:
            t["topics"].append({"topic_id": tid, "habit_id": h["habit_id"], "name": "General", "position": 0, "removed": False})
    return t


def checks(t, today=None):
    """Every row that breaks a rule, as readable sentences. An empty list means the data is clean."""
    today = today or date.today()
    problems = []
    habits = {h["habit_id"] for h in t["habits"]}
    topics = {x["topic_id"] for x in t["topics"]}

    for table in ("checkins", "reading", "notes", "pauses", "health", "workouts"):
        for row in t[table]:
            if row.get("day_key") is not None and row.get("day", row.get("from_day")) is None:
                problems.append(f"{table}: '{row['day_key']}' is not a real YYYY-MM-DD day")
    for c in t["checkins"]:
        if c["day"] and c["day"] > today:
            problems.append(f"checkins: {c['habit_id']} ticked on {c['day']}, which is in the future")
    seen = set()
    for r in t["reading"]:
        if not (isinstance(r["minutes"], (int, float)) and 1 <= r["minutes"] <= 1440):
            problems.append(f"reading: entry {r['entry_id']} has {r['minutes']} minutes (must be 1-1440)")
        if r["topic_id"] not in topics:
            problems.append(f"reading: entry {r['entry_id']} uses topic {r['topic_id']}, which doesn't exist")
        if r["habit_id"] not in habits:
            problems.append(f"reading: entry {r['entry_id']} belongs to habit {r['habit_id']}, which doesn't exist")
        if r["entry_id"] in seen:
            problems.append(f"reading: entry id {r['entry_id']} is used twice")
        seen.add(r["entry_id"])
    for p in t["pauses"]:
        if p["habit_id"] not in habits:
            problems.append(f"pauses: unknown habit {p['habit_id']}")
        if p["from_day"] and p["back_day"] and p["back_day"] < p["from_day"]:
            problems.append(f"pauses: {p['habit_id']} comes back ({p['back_day']}) before it was set aside ({p['from_day']})")
    for x in t["health"]:
        if not (0 <= x["water_glasses"] <= 40 and 0 <= x["sleep_hours"] <= 24 and 0 <= x["steps"] <= 200000):
            problems.append(f"health: {x['day_key']} has water {x['water_glasses']}, sleep {x['sleep_hours']}, steps {x['steps']}, out of range")
    for w in t["workouts"]:
        if not 1 <= w["minutes"] <= 1440:
            problems.append(f"workouts: {w['workout_id']} has {w['minutes']} minutes (must be 1-1440)")
    for h in t["habits"]:
        if not h["name"].strip():
            problems.append(f"habits: {h['habit_id']} has no name")
    return problems


def save(t, out):
    """One Parquet file per table, plus habits.duckdb holding every table, ready for SQL."""
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    db_path = out / "habits.duckdb"
    db_path.unlink(missing_ok=True)  # rebuilt from data.json every time, so it never drifts from it
    con = duckdb.connect(str(db_path))
    for name, cols in TABLES.items():
        con.execute(f"CREATE TABLE {name} ({', '.join(f'{c} {ty}' for c, ty in cols.items())})")
        rows = [tuple(r.get(c) for c in cols) for r in t[name]]
        if rows:
            con.executemany(f"INSERT INTO {name} VALUES ({', '.join('?' * len(cols))})", rows)
        con.execute(f"COPY {name} TO '{out / (name + '.parquet')}' (FORMAT parquet)")
    return con


def report(con):
    lines = ["Habit                 done  rest  last 30 days"]
    for name, done, rest, recent in con.execute("""
        SELECT h.name,
               count(*) FILTER (c.state = 'done'),
               count(*) FILTER (c.state = 'rest'),
               count(*) FILTER (c.state = 'done' AND c.day > current_date - 30)
        FROM habits h LEFT JOIN checkins c USING (habit_id)
        WHERE NOT h.removed GROUP BY h.name, h.position ORDER BY h.position""").fetchall():
        lines.append(f"{name:<20} {done:>5} {rest:>5} {recent:>13}")
    minutes, topics = con.execute("SELECT coalesce(sum(minutes), 0), count(DISTINCT topic_id) FROM reading").fetchone()
    lines.append(f"Reading: {minutes} minutes across {topics} topics")
    return "\n".join(lines)


def main(src, out):
    t = model(load(src))
    con = save(t, out)
    print(report(con))
    problems = checks(t)
    (Path(out) / "quality.txt").write_text("\n".join(problems) or "All checks passed")
    for p in problems:
        print("PROBLEM:", p)
    print(f"{len(problems)} quality problem(s)" if problems else "All quality checks passed")
    return 1 if problems else 0


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1], sys.argv[2]))

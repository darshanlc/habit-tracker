"""Run: cd testing/pipeline && uv run python -m unittest test_pipeline"""

import tempfile
import unittest
from datetime import date

from pipeline import checks, model, save

RECORDS = {
    "read": {"name": "Read", "order": 0, "done": {"2026-12-27": True, "2026-12-28": False}},
    "meditate": {"name": "Meditate", "order": 1, "done": {"2026-12-26": "rest"}, "pauses": {"2026-12-01": "2026-12-10"}},
    "_topics": {"list": {"t1": {"name": "History", "pos": 1}}},
    "_reading-2026-12": {"log": {"2026-12-27": {
        "e1": {"t": "t1", "m": 30, "at": 1798365600000, "n": "Rome"},
        "e2": {"t": "t1", "m": 0, "n": ""},  # deleted in the app
    }}},
    "_journal-2026": {"notes": {"2026-12-27": "Good day"}},
}
TODAY = date(2026, 12, 28)


class Model(unittest.TestCase):
    def test_tables(self):
        t = model(RECORDS)
        self.assertEqual(sorted(h["habit_id"] for h in t["habits"]), ["learning", "meditate", "read"])  # learning has no record yet
        self.assertEqual([(c["habit_id"], str(c["day"]), c["state"]) for c in t["checkins"]],
                         [("read", "2026-12-27", "done"), ("meditate", "2026-12-26", "rest")])  # un-ticked day dropped
        self.assertEqual([r["entry_id"] for r in t["reading"]], ["e1"])  # deleted entry dropped
        self.assertEqual(len(t["notes"]), 1)
        self.assertEqual(t["pauses"][0]["back_day"], date(2026, 12, 10))

    def test_any_habit_can_log_time(self):
        records = {"gym": {"name": "Gym", "log": True, "order": 0},
                   "_topics": {"list": {"t9": {"name": "Legs", "h": "gym"}}},
                   "_reading-2026-12": {"log": {"2026-12-27": {"e9": {"h": "gym", "t": "t9", "m": 40},
                                                               "e8": {"h": "gym", "t": "g-gym", "m": 10}}}}}
        t = model(records)
        self.assertEqual({r["habit_id"] for r in t["reading"]}, {"gym"})
        self.assertTrue(next(h for h in t["habits"] if h["habit_id"] == "gym")["logs_time"])
        self.assertEqual(checks(t, TODAY), [])  # the unsaved "General" choice g-gym still counts as a topic

    def test_clean_data_passes(self):
        self.assertEqual(checks(model(RECORDS), TODAY), [])


class Checks(unittest.TestCase):
    def test_bad_rows_are_reported(self):
        bad = {
            "read": {"done": {"2026-02-30": True, "2027-01-05": True}},
            "_reading-2026-12": {"log": {"2026-12-27": {"e1": {"t": "nope", "m": 5000}}}},
        }
        p = checks(model(bad), TODAY)
        self.assertTrue(any("not a real" in x for x in p), p)
        self.assertTrue(any("future" in x for x in p), p)
        self.assertTrue(any("1-1440" in x for x in p), p)
        self.assertTrue(any("doesn't exist" in x for x in p), p)


class Save(unittest.TestCase):
    def test_parquet_and_duckdb(self):
        with tempfile.TemporaryDirectory() as out:
            con = save(model(RECORDS), out)
            self.assertEqual(con.execute("SELECT sum(minutes) FROM reading").fetchone()[0], 30)
            self.assertEqual(con.execute(f"SELECT count(*) FROM '{out}/checkins.parquet'").fetchone()[0], 2)



class HealthTest(unittest.TestCase):
    def test_health_and_workouts(self):
        t = model({"_health-2027": {"days": {"2027-01-01": {"water": 4, "sleep": 7.5, "steps": 4200,
                                                             "wo": {"w1": {"t": "Walk", "m": 30}, "w2": {"t": "Gym", "m": 0}}}}}})
        self.assertEqual(t["health"][0]["water_glasses"], 4)
        self.assertEqual([w["workout_id"] for w in t["workouts"]], ["w1"])  # 0 minutes = deleted
        self.assertEqual(checks(t, date(2027, 1, 2)), [])
        t["health"][0]["sleep_hours"] = 30
        self.assertTrue(any("health" in p for p in checks(t, date(2027, 1, 2))))

if __name__ == "__main__":
    unittest.main()

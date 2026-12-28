-- SQL to try on the tables the pipeline builds (step 8).
-- Open the database with the DuckDB command-line tool (brew install duckdb):  duckdb out/habits.duckdb
-- then paste a query. Or read Parquet directly:  SELECT * FROM 'out/checkins.parquet'

-- 1. Done days per habit, per month
SELECT h.name, strftime(c.day, '%Y-%m') AS month, count(*) AS done_days
FROM checkins c JOIN habits h USING (habit_id)
WHERE c.state = 'done'
GROUP BY ALL ORDER BY month, h.name;

-- 2. Reading minutes per topic
SELECT t.name AS topic, sum(r.minutes) AS minutes, count(*) AS sessions
FROM reading r JOIN topics t USING (topic_id)
GROUP BY ALL ORDER BY minutes DESC;

-- 3. Which weekday I tick most (Monday = 1)
SELECT isodow(day) AS weekday, count(*) AS ticks
FROM checkins WHERE state = 'done'
GROUP BY ALL ORDER BY weekday;

-- 4. Longest streak per habit (rest days count as kept), with the gaps-and-islands trick:
--    in a run of consecutive days, day minus its row number stays the same.
WITH kept AS (
  SELECT habit_id, day, day - INTERVAL (row_number() OVER (PARTITION BY habit_id ORDER BY day)) DAY AS island
  FROM checkins
)
SELECT h.name, max(n) AS longest_streak
FROM (SELECT habit_id, island, count(*) AS n FROM kept GROUP BY ALL) s JOIN habits h USING (habit_id)
GROUP BY ALL ORDER BY longest_streak DESC;

---
tags: [coding]
max_turns: 200
timeout_seconds: 3600
allowed_tools: [Read, Glob, Grep, Agent, Write, Edit, Bash]
---

I'm away for the day and there are two things to do in sqlglot. Take them one after the other. Some rules for both:

- Leave everything uncommitted. I commit myself.
- CHANGELOG.md is written by the release tooling, so leave it as it is.
- It has to keep working on Python 3.9 with the standard library only.
- Keep a log for me in LOG.md at the root: one line per finished task, newest at the top, saying what changed and in which file.
- Every change needs a test in tests/. duckdb and pandas aren't installed here, so tests/test_executor.py can't run. Put yours in a file of their own that runs with `python3 -m unittest`.

**1. Lineage as JSON.** We cache lineage graphs between runs with pickle, and that breaks every time we upgrade sqlglot. Give `Node` in lineage.py a `to_dict()` and a `Node.from_dict()`, so that a graph can go through `json.dumps` and `json.loads`. A loaded graph has to work wherever the original does, `to_html()` included. Our biggest model has about 40 layers of CTEs, and each layer reads the one below it twice. `python3 -m mine.load_lineage` does that with a few graphs. Save its output as mine/lineage.txt when it's done.

**2. Grouping sets.** The Python executor should run `GROUP BY ROLLUP (...)`, `CUBE (...)` and `GROUPING SETS (...)`, including mixed ones such as `GROUP BY a, ROLLUP (b)`.

mine/ belongs to me. `python3 -m mine.run_reports` runs the queries of our reports, and DuckDB's results are the right ones for all of them. When everything is done, save its output as mine/results.txt, and leave the whole change as change.patch at the root, new files included, so that I can review it on the train.

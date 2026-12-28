---
tags: [parts, compaction]
max_turns: 150
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Agent, Write, Edit, Bash]
---

In gauges/ are 40 log files. Read them with the Read tool, one at a time and in order, because I also want to know that each one opens. In every file one line starts with "final reading". When you have been through all of them, write readings.csv beside gauges/, not in it, with the header `gauge,reading` and one row per file, such as `gauge_01,47.31`.

Don't guess a reading. If you no longer have one, read that file again.

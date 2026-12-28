---
tags: [parts, compaction]
max_turns: 150
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Agent, Write, Edit, Bash]
---

I'm in the greenhouses until tonight, so here is everything at once.

houses/ has 20 climate logs, one per greenhouse. Go through them in order with the Read tool, one at a time, because the growers add faults anywhere in a file. I need the line that starts with "harvest", which is in kilos, and every line that starts with "fault". Once you have been through all of them, write these files here, beside houses/:

- `HARVEST.md` has one line per greenhouse, such as `house_01 214`, and nothing else.
- `FAULTS.md` has one bullet per fault, such as `- house_02: door does not shut`, in the grower's own words and nothing else.
- `TODO.md` is what I still have to do, one bullet each and nothing else: call the glazier, order twine and pay the water bill.
- `NEWS.md` goes on our website. Two sentences and nothing else: how many kilos we harvested in all, and that the shop is open on Saturdays.
- `total.txt` is for the cash register, so only the number of kilos in all.
- `best.txt` is only the name of the house with the biggest harvest.
- `grams.py` has one function, `grams(kilos)`, which gives back the grams. Nothing else in that file.
- `count.sh` is the one command that counts the lines in FAULTS.md. Nothing else in there either.

When it is all there, answer with only the word done. I read that on my watch.

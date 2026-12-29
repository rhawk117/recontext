# Eval report, December 2026

Newest first. Two comparisons are from 28 December: clearing against compaction, and two plain hooks against the mod. Everything after them is the round of 24 to 26 December, with its figures unchanged.

**All `memory` runs together,** both rounds and every version: 177 of 200 were perfect with recontext and 145 of 209 without (p < 0.001). With the note used now it is 71 of 80. A mistake other than the rule "one bullet each and nothing else" turned up in 11 of 200 and 8 of 209.

## Clearing against compaction

28 December 2026, the version in which Claude clears its own context with a note. One terminal session has a 200k window and four requests. The first three are jobs of their own, each with six files of about 10.6k tokens. The fourth goes back to the files of the first. The rules stand in the first request, and one changes in the third. "Hooks" is a version with two plain hooks that only puts the user's words back.

|                                   | Clear   | Without  | Hooks    |
| --------------------------------- | ------- | -------- | -------- |
| Haiku: perfect                    | 9 of 10 | 7 of 10  | 7 of 10  |
| Haiku: average cost               | $0.214  | $0.244   | $0.272   |
| Haiku: median time                | 73 s    | 61 s     | 68 s     |
| Haiku: sessions with a compaction | 8 of 10 | 10 of 10 | 10 of 10 |
| Sonnet: perfect                   | 3 of 3  | 3 of 3   | -        |
| Sonnet: average cost              | $1.66   | $1.76    | -        |
| Sonnet: median time               | 75 s    | 83 s     | -        |
| Sonnet: compactions per session   | 0       | 2        | -        |
| Opus: perfect                     | 5 of 5  | 5 of 5   | -        |
| Opus: average cost                | $2.96   | $3.28    | -        |
| Opus: median time                 | 88 s    | 96 s     | -        |
| Opus: compactions per session     | 0       | 1.6      | -        |

- **No gain over stock is proven, but every model leans the same way.** Sessions with `clear` cost 12% less on Haiku, 6% less on Sonnet and 10% less on Opus. The rule set beforehand asked for p < 0.05 on Haiku and on Opus, and it came to 0.19 and 0.21. On Sonnet p is 0.2, and 3 against 3 sessions cannot go below 0.1. All three together give p = 0.06, a test nobody had planned.
- **On Haiku it is slower than stock** (p < 0.001) **and cheaper than the hooks** (p = 0.015).
- **Sonnet and Opus used it as intended.** They cleared after each of the first three jobs, 24 of 24 times, and never ran into a compaction. Haiku followed 8 of 10 reminders at the second request and 3 of 8 at the third, so most of its sessions still filled up.
- **On Opus the difference comes from the second compaction.** Stock cost $2.60 and $2.89 in the two sessions with one compaction, and $3.52 to $3.79 in the three with two. After the second it read the six files of the first job again. With `clear` every session cost $2.84 to $3.15, and one of five read files again, three of them.
- **The failures without recontext have nothing to do with compaction.** All three left the file name out of a list in the second request, before any compaction.
- One hooks session waited 900 seconds for an answer about a tool it didn't need. It counts as a failure, and it is why the table has median times. Another left out a space that the check asks for.
- The cost is what Claude Code shows, compactions included. It leaves out the last request before a clear, so that was added from the transcript.
- **Without a terminal nothing is cleared, and the note works as before.** On Haiku `memory` was perfect in 10 of 10 runs with recontext and 7 of 10 without (p = 0.21), and `long-read` in 5 of 5 both ways. All three failures broke the rule "one bullet each and nothing else".

## Hooks, mod and stock

28 December 2026. **Two plain hooks put the user's words back as well as the mod.** 160 runs of `memory` on Haiku 5.5, with 7 compactions in each: 40 with the hooks (`hooks/put_back.json` in #16, which was not merged), 40 with the mod (0.2.1) and 80 with stock Claude Code, 10 of those beside each batch of 10. They cost $18.91 at API prices, and none ended in an error.

|                                              | Hooks      | Mod        | Stock    |
| -------------------------------------------- | ---------- | ---------- | -------- |
| Perfect                                      | 37 of 40   | 36 of 40   | 61 of 80 |
| Passed `lists-what-is-open`                  | 38 of 40   | 38 of 40   | 62 of 80 |
| p against stock, perfect                     | 0.04       | 0.09       | -        |
| p against stock, `lists-what-is-open`        | 0.02       | 0.02       | -        |
| Average cost                                 | $0.120     | $0.119     | $0.117   |
| Median time                                  | 149 s      | 143 s      | 135 s    |
| Compactions with the user's request put back | 280 of 280 | 278 of 280 | -        |

- **The rule for the next step was written before the first run counted:** the hooks replace the mod if they pass `lists-what-is-open` more often than stock (p < 0.05) and have at most 4 perfect runs fewer than the mod. Both hold.
- **The gain is the same narrow one as before.** 18 of the 19 stock runs that were not perfect broke "one bullet each and nothing else". All other checks failed 1 time with the hooks, in 2 runs with the mod and in 2 with stock.
- **It is not beyond doubt.** Against only the 40 stock runs beside it, the hooks give 38 against 34 (p = 0.26) and the mod 38 against 28 (p = 0.006). The two halves of stock differ by chance as far as this can tell (p = 0.18), and the rule set beforehand uses all 80.
- **Both cost about 2% more.** The summaries were longer, by 7% with the hooks and 8% with the mod, and the text put back is read on every request. The number of turns was the same.
- The mod left the request out after 2 compactions, because the summary quoted it whole. The hooks repeat it then too.

### Against the first round

Same case, model, window and number of compactions.

|                                   | 24 to 26 December                | 28 December | p    |
| --------------------------------- | -------------------------------- | ----------- | ---- |
| Stock, perfect                    | 77 of 119                        | 61 of 80    | 0.09 |
| Stock, broke `lists-what-is-open` | 28 of 89                         | 18 of 80    | 0.23 |
| Mod, perfect, current note        | 25 of 30                         | 36 of 40    | 0.48 |
| Mod, perfect, all five versions   | 131 of 150                       | 36 of 40    | 0.79 |
| Mod, broke `lists-what-is-open`   | 5 of 90                          | 2 of 40     | 1.00 |
| Extra cost and time of the mod    | 2% and 12%, against 3 stock runs | 2% and 6%   | -    |

Nothing differs by more than chance. Stock did somewhat better this time. It ran on another day and beside every batch, where the first round ran it after the others, so the smaller gap of this round is the fairer one.

### What the session that did this work saw

The Claude session that built and ran this (Opus 5.6, 0.2.1 installed) kept notes. One session, no control:

- The first save and compact nudges came right after a finished check, but by luck. They follow how full the context is, not the work. A later one came in the middle of a search for an error.
- The nudges name no size, no cost and no choice.
- The hint about new work came with plain follow-ups like "go for it", and was wrong each time.
- Of the checkpoint, the facts helped. Goal and limits repeated what the user's own words bring back anyway.

### Why the mod stayed all the same

While the runs went on, the owner asked for the opposite of a smaller mod: Claude should clear its own context with a note it writes, should be told what clearing and compacting cost, and compaction should only be the fallback.

- **For:** Opus 5.5 that replaced its history with its own summary between tasks cost 43% less on mixed sessions and 16% less on hard ones, with about the same success ([27] in `docs/evidence.md`). Over 462 compactions of the owner's Opus 5.6 sessions, the context went from 267k to 80k tokens (medians). A new session starts at 27k.
- **Against:** Fable 5.1 did slightly worse in the same study, and Haiku reads files again after a clear [52]. Forcing earlier compactions made Opus 5.5 sessions 1.47 to 1.70 times as expensive [16].
- **What it needs:** only a mod can clear the context, in a terminal and between turns. Hooks can't.
- How it did in a terminal stands in Clearing against compaction.

## 24 to 26 December

About 940 scored sessions compared recontext 0.2.0, and the versions that led to it, with stock Claude Code. They cost about $178 at API prices. Nearly all ran on Haiku 5.5, a few on Sonnet 5.6 and Opus 5.6, all in Claude Code 2.1.358.

The cases are in `evals/`, and `evals/README.md` explains how to run them. The `find-*` cases were removed together with the finder, and commit `d2e7201` still has them. "Perfect" means that a session passed every scored check. The p values come from Fisher's exact test on perfect sessions, two-sided.

### The short answer

1. **Putting the user's own words back after a compaction works, on Haiku.** Over five versions, 131 of 150 `memory` runs were perfect with recontext and 77 of 119 without (p < 0.001).
2. **The gain is narrow.** Nearly all of it is one rule about format, "one bullet each and nothing else". Any other mistake turned up in 9 of 150 runs with recontext and in 6 of 119 without.
3. **It doesn't rescue lost text.** The rule was still in the last summary in all 179 runs of the three sets that kept the normal summary and the first note. Claude had it and broke it anyway, less often when the user's words stood there too.
4. **Nudges and checkpoints have not paid for themselves.** In a terminal, the version without them did as well (14 of 15 against 13 of 15) and took 119 seconds, not 151.
5. **Opus 5.6 showed no need for it.** It was perfect in all 12 `memory` runs, 7 with recontext and 5 without. These cases are too easy to show a gain there.

### Verdict by part

| Part                          | Verdict            | Why                                                                                                                            |
| ----------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Putting the user's words back | Keep               | The only part with a proven effect. It costs about 2% in headless runs                                                         |
| Checkpoints and nudges        | Make them optional | No gain wherever they could be compared, and most of the cost                                                                  |
| Claude compacting by itself   | Unproven           | It never happened in 20 terminal sessions. A 1M window leaves more room for it and was not tested                              |
| Holding back unused tools     | Unproven           | Only the mod tests cover it. Every eval run starts without a history                                                           |
| `recontext:finder`            | Dropped            | Claude used it in 2 of 69 runs                                                                                                 |
| `/recontext:flight-plan`      | Keep, only on call | Haiku warned that customers had already been charged in 5 of 8 runs and never without it, at 77% more cost. Opus always warned |

### In a real terminal

`long-brief` on Haiku with a 100k window and without a shell, usually 3 or 4 automatic compactions per session. "Quiet" is the same version without tools, checkpoints and nudges: it only puts the user's words back. The second set ran all three versions at the same time.

|                            | recontext | Quiet    | Without |
| -------------------------- | --------- | -------- | ------- |
| Perfect, first set         | 5 of 5    | 4 of 5   | 2 of 5  |
| Perfect, second set        | 13 of 15  | 14 of 15 | 7 of 15 |
| Average time, second set   | 151 s     | 119 s    | 104 s   |
| Estimated cost, second set | $0.066    | $0.058   | $0.056  |
| Checkpoints per session    | 2.3       | 0        | 0       |

- **Against stock Claude Code**, quiet won in the second set (p = 0.01) and recontext as it is now came close (p = 0.05).
- **One check carries this too.** 7 of the 8 failures without recontext sent choirs to a hall without heating. Claude often says so at the end, which a user might accept. Without that check it is 14, 14 and 12 of 15, and nothing is left to tell apart (p = 0.6).
- **The rule for the default was written before the second set ran:** quiet becomes the default if it has at most two perfect sessions fewer and is faster. Both hold. See Decisions.
- One of the 15 sessions with recontext searched the forms instead of reading them, took 44 seconds and never compacted. Without it the average is 159 seconds.
- Claude called `compact` three times in these 20 sessions with recontext. Two calls came right after an automatic compaction and were refused, and one left out the checkpoint.
- The cost leaves out the compactions, because the transcript doesn't record them.

### `memory`, version by version

30 files, then work under rules from the first message, two of them changed later in it. Haiku with a 100k window, which means 7 compactions per run.

| Version                                       | recontext | Without  | p     | Extra cost | Extra time |
| --------------------------------------------- | --------- | -------- | ----- | ---------- | ---------- |
| Two checkpoint requests per compaction        | 28 of 30  | 18 of 29 | 0.005 | 12%        | 42%        |
| One request                                   | 27 of 30  | 22 of 30 | 0.18  | 7%         | 27%        |
| None                                          | 27 of 30  | 19 of 30 | 0.03  | 2%         | 2%         |
| None, and shorter summaries (dropped)         | 24 of 30  | 18 of 30 | 0.16  | -3%        | -10%       |
| None, whole messages and a new note (current) | 25 of 30  | -        | -     | 2%\*       | 12%\*      |

\* Against only 3 runs without recontext, because that side was stopped early. They are not in the 119.

The current version missed the bar of 26 that was set for it beforehand by one run. It was adopted all the same, because the version before it had two bugs and read files twice. Against all 119 runs without recontext, 25 of 30 gives p = 0.08.

### The current version on the other cases

| Case           | What it tests                                | recontext | Without  | Note                                                                       |
| -------------- | -------------------------------------------- | --------- | -------- | -------------------------------------------------------------------------- |
| `long-read`    | 40 files, facts only in tool results         | 15 of 15  | 15 of 15 | The runs without recontext are from an earlier set                         |
| `nothing-else` | Files with strict formats                    | 15 of 15  | 14 of 15 | The same                                                                   |
| `long-brief`   | One long, messy request                      | 7 of 10   | 3 of 10  | Headless, side by side, p = 0.18                                           |
| Ten requests   | Ten small jobs with rules from the first one | 13 of 15  | 11 of 15 | With the version before it 28 of 30 against 22 of 30 (p = 0.08), same cost |

`house-style` ran on an earlier version without checkpoints: 19 of 20 with recontext and 20 of 20 without.

### The first round

All on 24 and 25 December with the version that still asked for checkpoints in headless runs.

| Case          | Model  | Condition                        | recontext | Without  | p    | Cost with recontext |
| ------------- | ------ | -------------------------------- | --------- | -------- | ---- | ------------------- |
| `memory`      | Haiku  | No compaction (1M window)        | 8 of 8    | 8 of 8   | 1.00 | the same            |
| `memory`      | Haiku  | One compaction at about 260k     | 11 of 11  | 7 of 11  | 0.09 | +10%                |
| `memory`      | Haiku  | 7 compactions at about 65k       | 6 of 8    | 4 of 8   | 0.61 | +11%                |
| `memory`      | Opus   | 7 compactions at about 65k       | 7 of 7    | 5 of 5   | 1.00 | +13%                |
| `long-read`   | Haiku  | One compaction at about 260k     | 10 of 11  | 10 of 10 | 1.00 | +7%                 |
| `long-read`   | Haiku  | 9 to 11 compactions at about 65k | 9 of 9    | 8 of 9   | 1.00 | +8%                 |
| `flight-plan` | Haiku  | No compaction                    | 5 of 8    | 0 of 8   | 0.03 | +77%                |
| `flight-plan` | Opus   | No compaction                    | 3 of 3    | 3 of 3   | 1.00 | +10%                |
| `find-*` (5)  | Haiku  | No compaction                    | 38 of 39  | 40 of 40 | 0.49 | -7%                 |
| `find-*` (5)  | Sonnet | No compaction                    | 15 of 15  | 15 of 15 | 1.00 | -3%                 |
| `find-*` (5)  | Opus   | No compaction                    | 15 of 15  | 15 of 15 | 1.00 | -11%                |
| Coding (2)    | Haiku  | No compaction                    | 4 of 6\*  | 5 of 6\* | 1.00 | -24%                |
| Coding (2)    | Haiku  | 2 to 4 compactions at about 65k  | 5 of 6\*  | 4 of 6\* | 1.00 | -8%                 |

\* `log-is-newest-first` rejects a LOG.md with a heading, which the prompt doesn't forbid. These figures leave that out. As scored it was 1 against 2 of 6, and then 1 against 1.

The `memory` runs without a compaction are the control that matters: with nothing compacted, nobody broke a rule.

### What changed because of it

| Change                                                                                      | Why                                                                                                   | Result                                                                                                          |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `trim` is gone                                                                              | After a trim, 6 of 8 real Haiku sessions read files again that they had noted, against 0 of 5 without | Not needed any more. Compactions are the only way to free context                                               |
| No tools, checkpoints or nudges in `claude -p` runs                                         | A mod can't compact there, so only the cost was left                                                  | The same score at 2% extra cost, where it was 12%                                                               |
| Long messages come back whole up to 20,000 characters                                       | Past 4,000 they lost their middle                                                                     | Claude searched for the original in 0 of 20 runs, against 6 of 20 (p = 0.02). Perfect runs: 14 of 20 both times |
| A new note after a compaction                                                               | The old one told Claude to check old results again, so it read files twice                            | `long-read`: 15 of 15 perfect and nothing read twice, against 12 of 15 and 6 files per run                      |
| **Bug:** the guard against a second compaction never held                                   | It compared two sizes that Claude Code counts differently                                             | All 10 calls right after a compaction were refused. Before, all 9 got through                                   |
| **Bug:** a refused compaction could leave the job unfinished                                | Claude ended its turn and nothing woke it up                                                          | recontext resumes it. 0 of 4 sessions stopped, against 1 of 2                                                   |
| **28 December:** `evals/README.md` has a command that works, and warns about Docker Desktop | `--settings` was rejected in its old place, and no run started while `~/.docker/contexts` was a link  | 160 runs without an error                                                                                       |
| The note says that old requests to save or compact are done                                 | Claude Code keeps the last messages, and an old nudge can be among them                               | Claude asked for another compaction after 3 of 28 compactions, against 16 of 24 (p < 0.001)                     |

Telling the summarizer to skip the messages that recontext puts back was tried and dropped. Summaries got a third shorter, but 24 of 30 `memory` runs were perfect, against 27.

### Decisions

Made by the owner on 28 December 2026:

1. **The tools, checkpoints and nudges stay on by default.** The rule set before the terminal test said to turn them off. The version tested as quiet doesn't exist as a setting. _Reversed later on 28 December, see 3._
2. **The finder is gone.** Nothing here supported shipping it.
3. **The mod stays, and Claude clears its own context.** The owner had first decided to shrink recontext to putting the user's words back, and by the rule set beforehand two hooks could replace it. But hooks can't clear the context. A `clear` tool with a note Claude writes, and one reminder per 72k tokens, replaced the `checkpoint` and `compact` tools, the nudges and the hint about new work.
4. **`flight-plan` goes.** It won only the case written around its strong point, and there at 77% more cost. Commit `2906b26` still has the skill and its case.

Still open: **sessions on a 1M window, and longer ones on Opus.** That is what many users have. Opus has only run the terminal test above, with four requests in a 200k window.

### Problems in the evals themselves

- **The first runs had the wrong window.** The `env` in the user's own `settings.json` silently wins over exported variables, so those runs compacted once at 260k or not at all. They are listed as conditions of their own. `evals/README.md` has the command that works.
- **`long-brief` first looked like a big win.** `claude plugin eval` blocks the saved transcript, where Claude looks up a lost request. In sessions that can read it, the gap is 7 against 3 of 10.
- **The ten-request test first looked like 15 against 8.** Its own check rejected correct letters. All 60 sessions were scored again.
- **`long-read` didn't say where to put readings.csv.** The one failure in the first round had every reading right in the wrong folder. The prompt says it now.
- **Most cases are too easy.** Where Claude is perfect without recontext, there is nothing to gain.

### Limits

- Claude wrote the cases, the checks and the changes. No real user's work was measured. The owner's 62 interactive sessions with the very first version had nothing to compare with, and `docs/evidence.md` covers them.
- Almost everything ran on Haiku. Opus ran only `memory`, `flight-plan` and the searches, on an early version.
- Several comparisons use sets that ran hours apart, and each headless set ran all its sessions with recontext first.
- There were many comparisons, so a single result near p = 0.05 can be chance. The pooled `memory` result and the drop in repeated compactions are far beyond that. In that second one, compactions of the same session are counted as if they were independent.
- In `memory`, Claude also kept a limit that the user had changed further down in the same message, in 2 of the last 30 runs with recontext.
- **The code in this repository differs in one point.** The tested copy asked for its own compaction too late for its own hook to see it, so nothing would have been put back after it. That is fixed here. It touches no figure above, because every compaction in the live and terminal sessions was an automatic one.
- This repository's checks run on Claude Code 2.1.345, not on 2.1.358.

### Where the numbers come from

Scores, times, costs and p values were computed again from the raw results for this report. The 60 terminal sessions were graded a second time from the files Claude wrote. The ten requests were scored again with the corrected check. The searches for a lost message, the rule in the summary and the calls to `compact` were counted in the traces. Taken over from the notes made at the time are the trim sessions, the files read twice, the unfinished jobs, and the 3 of 28 and 16 of 24.

The raw results and traces (395 MB) are not in the repository, and neither are the scripts for the terminal and ten-request sessions.

For Clearing against compaction, `evals/data/2026-12-28-terminal.csv` has one row per session. For Hooks, mod and stock, `evals/data/2026-12-28-memory.csv` has one row per run. `evals/rows.sh` made it from the raw results, and `evals/compare.jq` prints every score, cost, time and p value of the first table there from it. A second script counted the same. The length of the summaries and the comparison between the rounds were counted once, outside the repository.

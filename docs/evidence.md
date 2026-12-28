# Evidence for each design choice

Every choice a user or agent can feel has a row here. The grade says how well the source fits this mod:

- **Direct**: a study measured this choice on agents.
- **Near**: a study measured something close, and the gap is stated.
- **Report**: practitioners saw it, with no numbers.
- **Arithmetic**: it follows from published prices or limits.
- **Platform**: Claude Code allows only this.
- **None**: nobody has measured it, as far as the search went.

No study tested this mod, and almost none used current Claude models. Most ran on SWE-bench with open models.

## When to act

| Choice                                                                                        | Grade    | Evidence                                                                                                                                                                                                                                                   | Limits                                                                                                             |
| --------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Suggest compacting only at 85% of the auto-compaction point (about 312k tokens on a 1M model) | Direct   | Claude Code with Opus 5.5 ran about 1.6 times as long when its 167k compaction point was lowered to 100.8k or 64.8k. Cost rose 1.47 to 1.70 times and success fell 13% to 24% [20]. In a sweep from 160k to 380k, three models were level from 260k up [1] | 15 tasks. The success drop was detectable only at 64.8k and the cost rise only at 100.8k. Nobody tested 85% itself |
| Suggest a trim from 70% (about 257k tokens on a 1M model)                                     | Near     | 257k sits at the edge of the flat range in [1]                                                                                                                                                                                                             | That sweep moved summaries, not trims                                                                              |
| The same percentages on a 200k window                                                         | None     | Compacting falls near 142k, between the 100.8k that cost more and the 167k default in [20]. Trimming falls near 117k                                                                                                                                       | Tune it                                                                                                            |
| Refuse to compact below 85%                                                                   | Direct   | The same results as the first row [20]. Also, GPT-5.3-Codex got worse after about 8 compactions [1]                                                                                                                                                        | Opus 4.6 showed no harm in [1]                                                                                     |
| Refuse to trim below 70%                                                                      | Near     | For Qwen, partial summaries solved 50.7% when triggered at 10k and 73.3% at 20k [2]                                                                                                                                                                        | 25 tasks, and summaries, not trims                                                                                 |
| Act between turns, after the current step                                                     | Platform | Claude Code refuses to compact while a turn runs                                                                                                                                                                                                           | Step boundary versus mid-step has not been measured                                                                |

## What to do

| Choice                                                                                       | Grade      | Evidence                                                                                                                                                                                                            | Limits                                                                                                                                                                      |
| -------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offer a trim before a compaction                                                             | Direct     | Clearing tool results before summarizing solved 7.7 to 9.7 points more than summarizing alone, on three models [2]. Masking matched or beat summaries in most settings [3]                                          | Masking hurt one strong model by 4.8 points on GAIA [4]                                                                                                                     |
| Keep the last 10 results                                                                     | Direct     | A window of 10 did best with SWE-agent [3]                                                                                                                                                                          | It depends on the agent: OpenHands needed a larger one, and [4] and [5] kept 5                                                                                              |
| Never clear errors                                                                           | Direct     | Masking errors as well raised tool-call errors by about 4 points on two models [4]                                                                                                                                  | Against it: inserting failed turns cut success, and deleting them raised it, on ALFWorld with Qwen3-8B [6]. That study removed whole turns, so tokens and content are mixed |
| Leave a note naming the tool and saying it can be run again. The call and its arguments stay | Near       | The masking policy in [4] keeps the tool and its arguments                                                                                                                                                          | Note versus plain deletion has not been measured                                                                                                                            |
| Trim only if it frees 40% of the context                                                     | Arithmetic | Opus 5.6 and Sonnet 5.6 read cache at 0.05x and write it at 1.25x or 2x the input price [7]. Freeing 40% pays for the rewrite after about 36 requests (5-minute cache) or 58 (1-hour). Freeing 10% takes 216 to 351 | It counts cost alone, and assumes the whole remaining context is rewritten                                                                                                  |
| Tell the summarizer to keep the user's limits, and do so on every compaction                 | Direct     | One added instruction raised kept constraints from 1.3% to 24.8% on gpt-oss and from 3.3% to 37.6% on Qwen3-30B [8]                                                                                                 | Most were still lost, which is why the user's messages are put back                                                                                                         |
| Keep Claude Code's own summary                                                               | Direct     | No other strategy beat the agent's own summary on task success at 160k [1]                                                                                                                                          | A log that keeps all prose word for word recalled 11 to 30 points more planted facts [21]. See Left out                                                                     |

## The user's own messages

| Choice                                                                                         | Grade      | Evidence                                                                                                                                                                                                                                                                                                                          | Limits                                                                                              |
| ---------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Save what the user types and put it back word for word after every compaction                  | Direct     | Over 1,323 runs, compaction raised rule violations from 0% to 30%. Putting the rules back word for word returned it to 0% in every cell, and agents still completed 99% of allowed actions [22]. In 44 real coding sessions, compaction dropped 19% of 269 user constraints, and over a third of those about process or scope [1] | [22] put back a short, known list of rules. Here it is everything the user typed. [1] tested no fix |
| Record it in code, without asking the agent                                                    | Near       | Agents asked to keep constraints in a summary still lost most of them [8]                                                                                                                                                                                                                                                         | Recording by the agent and by code have not been compared                                           |
| Oldest first, and say the later message wins                                                   | None       | Without it, a limit the user has lifted would come back                                                                                                                                                                                                                                                                           |                                                                                                     |
| Skip messages the compaction kept                                                              | Arithmetic | They are already in the context                                                                                                                                                                                                                                                                                                   |                                                                                                     |
| Cut the middle out of messages over 4,000 characters, and drop the oldest past 40,000 in total | None       | It keeps the note near 10k tokens. Each cut is marked, because marking gaps came with fewer confident errors [21]                                                                                                                                                                                                                 | A limit in the middle of a long paste is lost                                                       |
| Leave out messages from other agents, plugins and schedules                                    | Near       | Fake operator messages in recent context still got through in 17% of runs [22]                                                                                                                                                                                                                                                    | That tested attacks                                                                                 |
| Say that old tool output is gone and should be checked again                                   | Near       | A method that marks what it removed made 7 to 16 points fewer confident errors than two that do not, on all four models [21]                                                                                                                                                                                                      | That method also kept all prose, and its author ran the study. The marking was not tested alone     |

## The checkpoint

| Choice                                                               | Grade    | Evidence                                                                                                                                                                                    | Limits                                                        |
| -------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| A separate list of the user's constraints, put back after compaction | Direct   | Summaries kept 17% of side constraints on average. Keeping them in a separate list and adding them back kept 90% to 95% [8]. Restating one cut violations from 30 to 13 of 100 sessions [8] | There a trained extractor built the list. Here the agent does |
| Say where each constraint came from                                  | Near     | Agents' handoff notes sometimes invent restrictions. One prompt sentence on where requirements come from cut that from 1.8% to 0.3% [9]                                                     | That sentence was in the system prompt, not a tool field      |
| Put it back word for word                                            | Near     | Next actions stayed closer to the full history with raw recent text (0.149 divergence) than with a summary of it (0.233) [10]                                                               | It tested raw turns, not notes                                |
| `state` asks for the exact change each unfinished edit needs         | Direct   | In Compact-Bench, summaries that failed still named the right file but had lost the change to make [11]                                                                                     | Four failures were examined                                   |
| `facts` asks for decisions with their reasons                        | Near     | After compaction an agent kept its direction in 13 of 35 runs with a summary and 24 of 35 with a tool that keeps its own words and lets it look the rest up [12]                            | One session, one model, the authors' own tool                 |
| Each checkpoint replaces the last                                    | None     | Against it: one agent that rewrote its whole memory shrank it from 18,282 to 122 tokens and lost accuracy [13]                                                                              | Kept so that a limit the user lifts can go away               |
| `state` asks for the command or file that proves each part           | Report   | Claude Code once summarized a killed job as confirmed while its log held 11 errors, and the next session believed it [23]                                                                   | One case, no fix tested                                       |
| Resume with the agent's own next step                                | Platform | Ending the turn is the only way to compact, so something has to start the next one                                                                                                          |                                                               |

## How the nudge is worded

| Choice                                        | Grade  | Evidence                                                                                                                                                             | Limits                                                                                                                     |
| --------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| No token counts or percentages                | Direct | Over 5,835 coding-agent runs, telling agents their token budget never beat an unrelated sentence, and was 4.2 points worse at the tightest cap [14]                  | Two open models with a spending cap, not a window. Against it: a budget tracker added 1.5 to 2.5 points on web search [15] |
| Say there is room to finish                   | Report | Sonnet 4.5 took shortcuts when it believed it was near its limit, and prompting against that helped [16]                                                             | No numbers                                                                                                                 |
| Write it as things to do, not things to avoid | Direct | "Don't" rules fell from 73% to 33% compliance between turns 5 and 16. "Do" rules held at 100% [17]                                                                   | The figures are for one model of 12                                                                                        |
| One nudge per level, no repeats               | Near   | "Do" rules held without repeating [17]                                                                                                                               | Repeating a nudge like this one has not been measured                                                                      |
| Place it behind the newest tool result        | Near   | Models use the start and end of the context better than the middle [18]                                                                                              | That measured finding facts, not following instructions                                                                    |
| "Read the part of a file you need"            | Direct | SWE-agent solved 18.0% with a 100-line view, 14.3% with 30 lines and 12.7% with whole files [5]                                                                      | GPT-4 Turbo                                                                                                                |
| "Give broad searches to a subagent"           | Direct | Handing exploration to a subagent on the same model used 12% to 21% fewer main-agent tokens on two SWE-bench sets, and scores held or rose for all three models [19] | The subagent's own tokens are not in that count                                                                            |

## Left out

| Idea                                         | Why                                                                                                                                                                                       |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A tool to look up what compaction removed    | It won 15 comparisons and lost 14 in an ablation, and 36 of 64 setups never called it [24]. One small study favours recovery tools (13 of 15 against 8 of 15) [25]                        |
| Replace the summary with a word-for-word log | Recall is better, but one author tested his own tool on 27 commitment probes, and its lead over the default summary there was not significant [21]. Task success was not shown to improve |
| Shorten large tool output as it arrives      | Results conflict. A 2,000-token cap cut Codex's cost by 14% to 26% [20]. In Claude Code, a filter that cut tool output by 38% raised the bill by 6.8% [26]                                |
| Stop repeated calls                          | A loop guard made no significant difference to success on small models [27]. In a live test at Meta it saved 5.3% of tokens, but Opus 4.5 looped more [28]                                |
| Nudge by number of steps                     | Quality falls with steps more than with context size [29], but nobody has tested a step-based nudge                                                                                       |
| Remind the agent to test after each edit     | It works on average: 5.4 points over seven models, from +14.3 to -3.6 [30]. It has nothing to do with context, so it belongs in another mod                                               |

## Set by Claude Code

- `trim` and `compact` are missing from `claude -p` runs, because ending the turn ends the run.
- The tools load up front, because Claude reads a deferred tool's description only after searching for it.
- A new message from you cancels a queued action. This is a safety choice, not a research one.

## What the evidence changed

- Compacting is suggested and allowed only from 85%. Before, it started at 70% whenever a trim would free too little [20].
- The user's own messages are saved and put back after every compaction [1] [22].
- The 50% nudge is gone. Nothing supported it.
- Token counts are gone from every nudge and tool reply [14].
- The checkpoint gained a list of constraints [8].
- The smallest worthwhile trim went from 10% to 40% [7].
- Every compaction now gets the constraint instruction, not only the agent's own [8].

## Sources

Read at the source, in full or in the parts that matter, unless marked.

1. [Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/html/2610.31778v2)
2. [arXiv 2609.32961](https://arxiv.org/html/2609.32961), on combining tool-result clearing and summaries
3. [The Complexity Trap](https://arxiv.org/html/2508.21433) and its [summary by JetBrains](https://blog.jetbrains.com/research/2025/12/efficient-context-management/)
4. [Masking Stale Observations Helps Search Agents](https://arxiv.org/html/2606.00408)
5. [SWE-agent](https://arxiv.org/html/2405.15793)
6. [The Cost of Failure](https://arxiv.org/html/2611.35727)
7. [Prompt caching prices](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
8. [Lost in Context Compaction](https://arxiv.org/html/2608.11242)
9. [Unsupported policy in handoff summaries](https://arxiv.org/abs/2611.06545) (abstract)
10. [Towards Reliable Context Compression for Long-Horizon Agents](https://arxiv.org/html/2608.06503)
11. [Compact-Bench](https://arxiv.org/html/2610.31710v2)
12. [Wait... what was I doing?](https://arxiv.org/pdf/2611.38421)
13. [Agentic Context Engineering](https://arxiv.org/html/2510.04618) (read by a research agent only)
14. [Does Your Agent Need to Know Its Budget?](https://arxiv.org/abs/2611.21614) (abstract)
15. [Budget-Aware Tool-Use](https://arxiv.org/abs/2511.17006) (read by a research agent only)
16. [Cognition on Sonnet 4.5](https://cognition.com/blog/devin-sonnet-4-5-lessons-and-challenges)
17. [Omission constraints decay](https://arxiv.org/abs/2604.20911) (abstract)
18. [Lost in the Middle](https://arxiv.org/abs/2307.03172) (abstract)
19. [FastContext](https://arxiv.org/html/2606.14066v3)
20. [HarnessTax](https://arxiv.org/html/2612.05657) (main text; the appendix with run counts did not load)
21. [Transparent Context Compaction](https://arxiv.org/html/2610.20116v2) (abstract; the full text was read by a research agent only)
22. [Governance Decay](https://arxiv.org/html/2606.22528v2)
23. [Compaction as epistemic failure](https://arxiv.org/html/2607.13071) (read by a research agent only)
24. [An Empirical Study of Harness Design for Coding Agents](https://arxiv.org/html/2609.20804)
25. [Folio](https://arxiv.org/html/2611.16627) (read by a research agent only)
26. [Token Reduction Is Not Cost Reduction](https://arxiv.org/pdf/2607.12161) (read by a research agent only)
27. [Retry, Repeat or Quit](https://arxiv.org/pdf/2612.08648) (abstract)
28. [Wink](https://arxiv.org/html/2602.17037) (read by a research agent only)
29. [How Fast Do Agents Rot?](https://arxiv.org/html/2609.01660) (read by a research agent only)
30. [Verification reminders for coding agents, arXiv 2610.34577](https://arxiv.org/html/2610.34577)

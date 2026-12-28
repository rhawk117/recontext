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

| Choice                                                                                               | Grade    | Evidence                                                                                                                                                                                       | Limits                                                       |
| ---------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Suggest compacting only from about 257k tokens on a 1M model (70% of the 367k auto-compaction point) | Near     | A sweep from 160k to 380k found three models level from 260k up. GPT-5.3-Codex fell from about 0.60 to 0.38 on PaperBench at 160k; Opus 4.6 and GPT-5.4 stayed flat [1]                        | Two runs per setup. It swept absolute sizes, not percentages |
| 85% for the second nudge                                                                             | None     | 312k sits in the same flat range of [1], so nothing there argues for or against it                                                                                                             | Tune it                                                      |
| The same percentages on a 200k window                                                                | None     | They land near or under the lowest size in [1]                                                                                                                                                 | Tune it                                                      |
| Refuse to trim or compact below the first threshold                                                  | Near     | Compacting earlier means compacting more often, and GPT-5.3-Codex got worse after about 8 compactions [1]. For Qwen, partial summaries solved 50.7% when triggered at 10k and 73.3% at 20k [2] | Opus 4.6 showed no harm in [1]. The Qwen test had 25 tasks   |
| Act between turns, after the current step                                                            | Platform | Claude Code refuses to compact while a turn runs                                                                                                                                               | Step boundary versus mid-step has not been measured          |

## What to do

| Choice                                                                                       | Grade      | Evidence                                                                                                                                                                                                            | Limits                                                                                                                                                                      |
| -------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offer a trim before a compaction                                                             | Direct     | Clearing tool results before summarizing solved 7.7 to 9.7 points more than summarizing alone, on three models [2]. Masking matched or beat summaries in most settings [3]                                          | Masking hurt one strong model by 4.8 points on GAIA [4]                                                                                                                     |
| Keep the last 10 results                                                                     | Direct     | A window of 10 did best with SWE-agent [3]                                                                                                                                                                          | It depends on the agent: OpenHands needed a larger one, and [4] and [5] kept 5                                                                                              |
| Never clear errors                                                                           | Direct     | Masking errors as well raised tool-call errors by about 4 points on two models [4]                                                                                                                                  | Against it: inserting failed turns cut success, and deleting them raised it, on ALFWorld with Qwen3-8B [6]. That study removed whole turns, so tokens and content are mixed |
| Leave a note naming the tool and saying it can be run again. The call and its arguments stay | Near       | The masking policy in [4] keeps the tool and its arguments                                                                                                                                                          | Note versus plain deletion has not been measured                                                                                                                            |
| Trim only if it frees 40% of the context                                                     | Arithmetic | Opus 5.6 and Sonnet 5.6 read cache at 0.05x and write it at 1.25x or 2x the input price [7]. Freeing 40% pays for the rewrite after about 36 requests (5-minute cache) or 58 (1-hour). Freeing 10% takes 216 to 351 | It counts cost alone, and assumes the whole remaining context is rewritten                                                                                                  |
| Tell the summarizer to keep the user's limits, and do so on every compaction                 | Direct     | One added instruction raised kept constraints from 1.3% to 24.8% on gpt-oss and from 3.3% to 37.6% on Qwen3-30B [8]                                                                                                 | Most were still lost, which is why the checkpoint exists                                                                                                                    |

## The checkpoint

| Choice                                                               | Grade    | Evidence                                                                                                                                                                                    | Limits                                                        |
| -------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| A separate list of the user's constraints, put back after compaction | Direct   | Summaries kept 17% of side constraints on average. Keeping them in a separate list and adding them back kept 90% to 95% [8]. Restating one cut violations from 30 to 13 of 100 sessions [8] | There a trained extractor built the list. Here the agent does |
| Say where each constraint came from                                  | Near     | Agents' handoff notes sometimes invent restrictions. One prompt sentence on where requirements come from cut that from 1.8% to 0.3% [9]                                                     | That sentence was in the system prompt, not a tool field      |
| Put it back word for word                                            | Near     | Next actions stayed closer to the full history with raw recent text (0.149 divergence) than with a summary of it (0.233) [10]                                                               | It tested raw turns, not notes                                |
| `state` asks for the exact change each unfinished edit needs         | Direct   | In Compact-Bench, summaries that failed still named the right file but had lost the change to make [11]                                                                                     | Four failures were examined                                   |
| `facts` asks for decisions with their reasons                        | Near     | After compaction an agent kept its direction in 13 of 35 runs with a summary and 24 of 35 with a tool that keeps its own words and lets it look the rest up [12]                            | One session, one model, the authors' own tool                 |
| Each checkpoint replaces the last                                    | None     | Against it: one agent that rewrote its whole memory shrank it from 18,282 to 122 tokens and lost accuracy [13]                                                                              | Kept so that a limit the user lifts can go away               |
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

## Set by Claude Code

- `trim` and `compact` are missing from `claude -p` runs, because ending the turn ends the run.
- The tools load up front, because Claude reads a deferred tool's description only after searching for it.
- A new message from you cancels a queued action. This is a safety choice, not a research one.

## What the evidence changed

- The 50% nudge is gone. Nothing supported it.
- Token counts are gone from every nudge and tool reply [14].
- The checkpoint gained a list of constraints [8].
- The smallest worthwhile trim went from 10% to 40% [7].
- Every compaction now gets the constraint instruction, not only the agent's own [8].
- The rule that left short results alone is gone. Nothing supported it.

## Sources

Read at the source, in full or in the parts that matter, unless marked.

1. [Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/html/2610.31778)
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

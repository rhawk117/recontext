<div align="center">

# recontext

**After a compaction, Claude works from a summary of what you said. recontext gives it your own words back.**<br>
A Claude Code mod for context management. It puts your messages back after every compaction, tells Claude when to save its notes and compact, and stops loading built-in tools you never use.

[![CI](https://img.shields.io/github/actions/workflow/status/rhawk117/recontext/ci.yml?event=pull_request&label=CI&logo=githubactions&logoColor=white)](https://github.com/rhawk117/recontext/actions/workflows/ci.yml)
[![Code scanning](https://img.shields.io/github/actions/workflow/status/rhawk117/recontext/code-scanning.yml?event=push&label=code%20scanning&logo=githubactions&logoColor=white)](https://github.com/rhawk117/recontext/actions/workflows/code-scanning.yml)
[![Release](https://img.shields.io/github/v/release/rhawk117/recontext?label=release&logo=github)](https://github.com/rhawk117/recontext/releases)
[![License](https://img.shields.io/github/license/rhawk117/recontext)](LICENSE)

[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757?logo=claude&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Needs Claude Code 2.1.345](https://img.shields.io/badge/needs-2.1.345%2B-D97757?logo=claude&logoColor=white)](#install)
[![Eval sessions](https://img.shields.io/badge/eval%20sessions-940-6E56CF)](docs/eval-report.md)
[![Tools](https://img.shields.io/badge/tools-2-6E56CF)](#claudes-tools)
[![npm packages shipped](https://img.shields.io/badge/npm%20packages%20shipped-0-6E56CF)](#install)

[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Bun](https://img.shields.io/badge/Bun-1.4-14151A?logo=bun&logoColor=white)](https://bun.sh)
[![Property tests](https://img.shields.io/badge/property%20tests-fast--check-1F8A70)](https://fast-check.dev)
[![Mutation tests](https://img.shields.io/badge/mutation%20tests-Stryker-E74C3C)](https://stryker-mutator.io)
[![prek](https://img.shields.io/badge/prek-enabled-F5A623)](https://github.com/j178/prek)

[Install](#install) · [What it fixes](#what-it-fixes) · [Results](#results) · [What comes back](#what-comes-back-after-a-compaction) · [Claude's tools](#claudes-tools) · [Options](#options) · [Limits](#where-it-does-less) · [Development](#development)

</div>

---

<div align="center">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/images/results-dark.svg">
<img src="docs/images/results-light.svg" width="800" alt="Bar chart of runs that passed every check after seven compactions. With recontext 87%, 131 of 150 runs. Stock Claude Code 65%, 77 of 119 runs.">
</picture>

<sub>The same job, with and without recontext. <a href="#results">Results</a> has the rest, including what these tests don't show.</sub>

</div>

## Why it exists

When a conversation gets long, Claude Code replaces most of it with a summary. Your rules are in there too, reworded or left out. Two studies measured what that costs:

- In [Governance Decay](https://arxiv.org/html/2606.22528v2), compaction raised the rate of rule violations from 0% to 30% over 1,323 runs. Putting the rules back word for word returned it to 0%.
- In [Lost in Context Compaction](https://arxiv.org/html/2608.11242), summaries kept 17% of the side constraints on average. Keeping them in a list of their own saved over 90%.

recontext does that for Claude Code sessions. You don't have to mark anything as important or keep a notes file, because it saves what you type as you type it.

## What it fixes

| What goes wrong                                                            | What recontext does                                                                                        |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| A rule from your first message is now half a line in a summary             | Puts back what you typed word for word, with the time you sent it                                          |
| Claude forgets what you picked in a dialog, or why you refused a tool call | Saves both and puts them back with your messages                                                           |
| A subagent compacts and loses its brief                                    | Gives the subagent its own instructions back                                                               |
| The summary drops the exact path, the decision and the reason for it       | Gives Claude a `checkpoint` tool for its own notes, which come back word for word                          |
| Claude Code compacts by itself in the middle of an edit                    | Tells Claude at 70% to save its notes and at 85% to compact, so that it can finish what is half done first |
| You start something new on top of an old, full conversation                | Has Claude decide whether it is separate work, and compact first if it is                                  |
| Descriptions of tools you never use go out with every request              | Holds back built-in tools you haven't used for 30 days. Claude can still find them with one search         |

```mermaid
flowchart LR
    you["What you type,<br>pick or refuse"] --> saved["Saved by recontext"]
    you --> chat["The conversation"]
    notes["Claude's checkpoint"] --> saved
    chat -->|window fills| summary["Claude Code's summary"]
    summary --> next["Claude carries on"]
    saved -->|word for word| next
```

## Install

In Claude Code 2.1.345 or later:

```text
/plugin marketplace add rhawk117/rygentic
/plugin install recontext@rygentic
```

It starts working in your next session, and the defaults need no setup. The download is about 2.6 MB and has no npm packages in it. On a Team or Enterprise login, read [Where it does less](#where-it-does-less) first.

To try it from a checkout instead:

```sh
claude --plugin-dir .
```

## Results

About 940 scored sessions compared recontext with stock Claude Code. The clearest differences came from these two tests:

| Test, on Haiku 5.5 with a 100k window                     | recontext  | Stock     | p       |
| --------------------------------------------------------- | ---------- | --------- | ------- |
| 30 files, then work under your rules, after 7 compactions | 131 of 150 | 77 of 119 | < 0.001 |
| One long, messy request in a real terminal                | 13 of 15   | 7 of 15   | 0.05    |

The numbers are sessions that passed every check. In the first test about one run in three went wrong without recontext, and about one in eight with it. Putting your words back added about 2% to the cost there.

What the tests don't show:

- Nearly all of the gain comes from one rule about format, "one bullet each and nothing else". Other mistakes were about as common with recontext (9 of 150 runs) as without (6 of 119).
- The 150 runs cover five versions. The current one passed 25 of 30, which is not enough by itself to rule out chance (p = 0.08).
- Opus 5.6 passed all 12 of its runs of the first test, 7 with recontext and 5 without. Long sessions on Opus or on a 1M window have not been tested.
- Nudges and checkpoints showed no gain, and in the terminal they took time: 151 seconds per session, against 119 with only your words put back and 104 without recontext.

[docs/eval-report.md](docs/eval-report.md) has every comparison, also the ones recontext lost, and [evals/README.md](evals/README.md) explains how to run them yourself. [docs/evidence.md](docs/evidence.md) gives the research behind each choice, what argues against it, and what nobody has measured.

## What comes back after a compaction

After every compaction, including automatic ones and `/compact`, Claude gets these back word for word, each with the time you sent it:

- What you typed, including the text after a slash command
- What you picked or wrote in a question dialog
- Your reason when you refuse a tool call

Messages the compaction already kept are not repeated. A subagent gets its own instructions back in the same way.

A message keeps its full text up to 20,000 characters, and beyond that its first and last 10,000. Past 40,000 characters in total, the oldest long messages are cut to their first and last 2,000, and then the oldest are dropped. Every cut is marked. Messages from other agents, plugins and schedules are not saved.

Claude's latest checkpoint comes back too. If Claude worked on after saving it, only its constraints and facts do, because the rest is out of date.

## Claude's tools

`checkpoint` saves the goal, your constraints, the state, the facts a summary would lose and the next step. The latest one goes back into the conversation after any compaction.

`compact` saves a checkpoint and compacts. Claude can call it at any size, and does best between separate pieces of work. It runs once Claude has ended its turn and no background agent is working, and then Claude is resumed. If you send a message first or press Esc, or something else compacts the conversation, the queued compaction is dropped.

Right after any compaction Claude can't start another one, until 20k new tokens have come in. If it ends its turn over that, recontext resumes it.

### When Claude is told to use them

Claude gets one nudge per level, right behind a tool result. Each one opens with an order and its reason, then lists the steps in the order to do them.

| Level   | Default | What Claude is told                                               |
| ------- | ------- | ----------------------------------------------------------------- |
| Save    | 70%     | Finish what is half done, save a checkpoint, carry on             |
| Compact | 85%     | Finish what is half done, compact with a checkpoint, end the turn |

Percentages count towards the point where Claude Code compacts by itself, not the whole window. On a 1M model that point is about 367k tokens by default, so the levels fall near 257k and 312k. recontext follows `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` when you set it.

### When you start something new

When you send a new request and the context holds at least 72k tokens, Claude has to decide first whether it is separate work. If so, it compacts before it starts. The question comes back only after the context has grown by a quarter of the compaction point.

## Tools you don't use

Claude Code sends the description of every loaded tool with each request. recontext remembers when each built-in tool was last used. After 30 days without use it holds the tool back: Claude sees only its name and loads the rest with one search. Once Claude uses the tool, it loads up front again from your next session.

- Nothing is held back in the first 30 days, because recontext has to see what you use first. Set `unusedDays` to `7` to start sooner, or to `0` to turn this off.
- Read, Edit, Write, Bash, file search, agents and skills always stay, and so do MCP tools and tools from other mods.
- Use by subagents counts too. Days away don't, because recontext counts up to your last session.
- Claude Code already holds some tools back by itself. recontext leaves those alone, so what it saves depends on your version.
- Some reports say that a subagent with its own `tools` list can't load a held-back tool. If one of yours breaks, set `unusedDays` to `0`.

## Commands you can run

`/recontext` shows how many compactions Claude chose, how many were automatic and how many were yours. If most are automatic, lower `compactPercent`. It also lists the tools held back and how many tokens that saves. Only counts, tool names and dates are stored.

`/recontext:flight-plan`, followed by your request, has Claude settle what done means and how to prove it, pick one of eight routes, work in pieces that one check can settle, and test the result against everything you said. The routes are an answer, a fault, something new, a refactor, a review, a decision, a text, and a change to files or systems in use.

Only you can start the flight plan. In our tests Claude did no better with it than without, so it doesn't take up context until you call it. To let Claude start it by itself, delete `disable-model-invocation` from `skills/flight-plan/SKILL.md`.

## Options

| Option           | Default | What it does                                                           |
| ---------------- | ------- | ---------------------------------------------------------------------- |
| `savePercent`    | `70`    | Percent at which Claude is told to save a checkpoint                   |
| `compactPercent` | `85`    | Percent at which Claude is told to compact                             |
| `unusedDays`     | `30`    | Days without use before a built-in tool is held back. `0` turns it off |

`savePercent` must be below `compactPercent`. If it isn't, both defaults apply.

## Where it does less

On a Team or Enterprise login, or a machine with managed settings, Claude Code does not run hooks on compactions or tool batches for mods you install yourself. There recontext gives no nudges, holds no tools back and puts nothing back after a compaction. It works once your organization installs it.

In `claude -p` runs a mod can't compact, so Claude gets neither tool and no nudge. What you said still comes back after every compaction. In our tests checkpoints there cost up to 12% more and helped nothing.

The hooks themselves take next to no time. recontext hears about each step once, however many tools ran in it, and makes one free call to Claude Code. A finished turn costs nothing. [docs/evidence.md](docs/evidence.md#speed) has the measurements.

## Development

`make sync hooks` sets up a checkout and `make check` runs what CI runs. `.claude/CLAUDE.md` explains the layout, and `make help` lists every target.

You need [Bun](https://bun.sh) at the version in `package.json`, Node.js at the version in `.node-version`, `jq`, and Python 3 for the shell and workflow hooks that prek installs.

- `make test` runs the Vitest specs. `MOD_TIER` sets how many cases each property tries: `smoke` 25, `standard` 200, `deep` 5,000. `MOD_SEED` fixes the seed for a whole run.
- `make mutate` runs Stryker over `src/core` and fails below 80%.
- `make test-mod` runs the mod's hooks with the locked Claude Code. It needs an environment where mods can load.

<details>
<summary><b>CI, releases and updating Claude Code</b></summary>

| Workflow                   | When                          | What it does                                                                          |
| -------------------------- | ----------------------------- | ------------------------------------------------------------------------------------- |
| `ci.yml`                   | Pull requests, pushes         | Dependency audit, every prek hook, specs, mod tests, incremental mutation, PR summary |
| `nightly.yml`              | Daily                         | Deep tier and a full mutation run, with a tracking issue on failure                   |
| `weekly-security-scan.yml` | Weekly                        | Dependency audit, with a tracking issue on failure                                    |
| `code-scanning.yml`        | Pull requests, pushes, weekly | Workflow audit with zizmor, and an SBOM for the dependency graph on push              |
| `release.yml`              | By hand                       | Runs CI and creates the GitHub release. Can also bump both manifests and tag          |

Set these up once on GitHub:

- Set the repository variable `CODE_SCANNING` to `true` if the repository has code scanning. Without it, the zizmor and SARIF uploads are skipped.
- Require the `✅ CI OK` check on `main`.

To release while `main` only takes pull requests:

1. Raise the version in `package.json` and `.claude-plugin/plugin.json` in a pull request and merge it.
2. Push a tag with that version, such as `v0.2.1`, on the merged commit.
3. Run Release with `recover`.

The choices `patch`, `minor` and `major` do all of that in one run, but they push to `main` and fail unless GitHub Actions may bypass its protection.

`vendor/claude-code.d.ts` must match the locked `@anthropic-ai/claude-code`. After upgrading the package, start `bun run claude --plugin-dir .` once, then copy the declarations it writes:

```sh
cp .claude-plugin/types/claude-code/index.d.ts vendor/claude-code.d.ts
```

</details>

Report a vulnerability as [SECURITY.md](SECURITY.md) describes. Licensed under [Apache-2.0](LICENSE).

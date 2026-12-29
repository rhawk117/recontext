<div align="center">

# recontext: context management for Claude Code

**Claude clears its own context between two pieces of work, and gets your own words back every time.**<br>
A Claude Code mod, installed as a plugin, that manages the context window. It tells Claude what a long conversation costs, lets it start again with a note of its own instead of waiting for auto-compact, and puts your messages back word for word after every clear and every compaction. It also stops loading built-in tools you never use.

[![CI](https://img.shields.io/github/actions/workflow/status/rhawk117/recontext/ci.yml?event=pull_request&label=CI&logo=githubactions&logoColor=white)](https://github.com/rhawk117/recontext/actions/workflows/ci.yml)
[![Code scanning](https://img.shields.io/github/actions/workflow/status/rhawk117/recontext/code-scanning.yml?event=push&label=code%20scanning&logo=githubactions&logoColor=white)](https://github.com/rhawk117/recontext/actions/workflows/code-scanning.yml)
[![Release](https://img.shields.io/github/v/release/rhawk117/recontext?label=release&logo=github)](https://github.com/rhawk117/recontext/releases)
[![License](https://img.shields.io/github/license/rhawk117/recontext)](LICENSE)

[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757?logo=claude&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Needs Claude Code 2.1.345](https://img.shields.io/badge/needs-2.1.345%2B-D97757?logo=claude&logoColor=white)](#install)
[![Eval sessions](https://img.shields.io/badge/eval%20sessions-1%2C200-6E56CF)](docs/eval-report.md)
[![Tools](https://img.shields.io/badge/tools-1-6E56CF)](#claudes-tool)
[![npm packages shipped](https://img.shields.io/badge/npm%20packages%20shipped-0-6E56CF)](#install)

[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Bun](https://img.shields.io/badge/Bun-1.4-14151A?logo=bun&logoColor=white)](https://bun.sh)
[![Property tests](https://img.shields.io/badge/property%20tests-fast--check-1F8A70)](https://fast-check.dev)
[![Mutation tests](https://img.shields.io/badge/mutation%20tests-Stryker-E74C3C)](https://stryker-mutator.io)
[![prek](https://img.shields.io/badge/prek-enabled-F5A623)](https://github.com/j178/prek)

[Install](#install) · [What it fixes](#what-it-fixes) · [Results](#results) · [What comes back](#what-comes-back-after-a-compaction) · [Claude's tool](#claudes-tool) · [Options](#options) · [Limits](#where-it-does-less) · [Questions](#questions) · [Development](#development)

</div>

---

<div align="center">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/images/results-dark.svg">
<img src="docs/images/results-light.svg" width="800" alt="Bar chart of runs that passed every check after seven compactions. With recontext 89%, 177 of 200 runs. Stock Claude Code 69%, 145 of 209 runs.">
</picture>

<sub>The same job, with and without recontext. <a href="#results">Results</a> has the rest, including what these tests don't show.</sub>

</div>

## Why Claude Code forgets your instructions

When the context window fills up, auto-compact replaces most of the conversation with a summary, also in the middle of a job. Your rules are in there too, reworded or left out. Studies measured what that costs, and what clearing at a better moment saves:

- In [Governance Decay](https://arxiv.org/html/2606.22528v2), compaction raised the rate of rule violations from 0% to 30% over 1,323 runs. Putting the rules back word for word returned it to 0%.
- In [Lost in Context Compaction](https://arxiv.org/html/2608.11242), summaries kept 17% of the side constraints on average. Keeping them in a list of their own saved over 90%.
- In [CTXAgent](https://arxiv.org/pdf/2610.34425), Opus 5.5 could replace its history with its own summary whenever it wanted. It did so between tasks, and cost fell by 43% on mixed sessions and 16% on hard ones, with about the same success.

recontext brings both to Claude Code: Claude picks the moment, and your words come back either way. You don't have to mark anything as important or keep a notes file, because recontext saves what you type as you type it.

## What it fixes

| What goes wrong                                                                    | What recontext does                                                                                |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| The window fills up and a summary Claude doesn't control replaces the conversation | Gives Claude a `clear` tool, so that it can start again with a note of its own before that happens |
| Claude doesn't know what a long conversation costs                                 | Tells it now and then, in tokens and dollars, next to the cost of a clear and a compaction         |
| You start something new on top of an old, full conversation                        | Has Claude decide whether it is separate work, and clear first if it is                            |
| A rule from your first message is now half a line in a summary                     | Puts back what you typed word for word, with the time you sent it                                  |
| Claude forgets what you picked in a dialog, or why you refused a tool call         | Saves both and puts them back with your messages                                                   |
| A subagent compacts and loses its brief                                            | Gives the subagent its own instructions back                                                       |
| Descriptions of tools you never use go out with every request                      | Holds back built-in tools you haven't used for 30 days. Claude can still find them with one search |

```mermaid
flowchart LR
    you["What you type,<br>pick or refuse"] --> saved["Saved by recontext"]
    you --> chat["The conversation"]
    chat -->|Claude clears| note["Claude's note"]
    chat -->|window fills| summary["Claude Code's summary"]
    note --> next["Claude carries on"]
    summary --> next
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

About 1,200 scored sessions compared recontext with stock Claude Code.

### Claude clears by itself

Each session ran in a real terminal with a 200k window and four requests: three separate jobs, then one that goes back to the first. The numbers are recontext / stock.

|                            | Opus 5.6      | Sonnet 5.6    | Haiku 5.5     |
| -------------------------- | ------------- | ------------- | ------------- |
| Sessions with each         | 5             | 3             | 10            |
| Passed every check         | 5 / 5         | 3 / 3         | 9 / 7         |
| Compactions in all of them | 0 / 8         | 0 / 6         | 9 / 10        |
| Average cost               | $2.96 / $3.28 | $1.66 / $1.76 | $0.21 / $0.24 |
| Median time                | 88 s / 96 s   | 75 s / 83 s   | 73 s / 61 s   |

Opus and Sonnet cleared between all their jobs and never ran into a compaction. With recontext, sessions cost 10% less on Opus, 6% less on Sonnet and 12% less on Haiku.

### Your rules survive a compaction

| Test, on Haiku 5.5 with a 100k window                     | recontext  | Stock      | p       |
| --------------------------------------------------------- | ---------- | ---------- | ------- |
| 30 files, then work under your rules, after 7 compactions | 177 of 200 | 145 of 209 | < 0.001 |
| One long, messy request in a real terminal                | 13 of 15   | 7 of 15    | 0.05    |

The numbers are sessions that passed every check. In the first test about three runs in ten went wrong without recontext, and about one in nine with it. Putting your words back added about 2% to the cost there.

### What the tests don't show

- **The saving from clearing is not proven yet.** It points the same way on all three models, but on each one it can be chance (p = 0.19 to 0.21). Together they give p = 0.06, a test that was not planned beforehand.
- **Haiku clears less reliably.** It passed over 7 of 18 reminders that came with a separate job, so 8 of its 10 sessions still ran into a compaction. They also took longer than stock.
- Nearly all of the gain after a compaction comes from one rule about format, "one bullet each and nothing else". Other mistakes were about as common with recontext (11 of 200 runs) as without (8 of 209).
- The 200 runs cover every version. The note used now passed 71 of 80.
- Opus 5.6 passed all 12 of its runs of the rules test, 7 with recontext and 5 without, so no gain could show there. Sessions on a 1M window have not been tested.
- Up to version 0.2.1 Claude was told to save checkpoints and to compact. That showed no gain and took time, so `clear` has replaced both.

[docs/eval-report.md](docs/eval-report.md) has every comparison, also the ones recontext lost, and [evals/README.md](evals/README.md) explains how to run them yourself. [docs/evidence.md](docs/evidence.md) gives the research behind each choice, what argues against it, and what nobody has measured.

## What comes back after a compaction

After every compaction, including automatic ones and `/compact`, and after every clear by Claude, it gets these back word for word, each with the time you sent it:

- What you typed, including the text after a slash command
- What you picked or wrote in a question dialog
- Your reason when you refuse a tool call

Messages the compaction already kept are not repeated. A subagent gets its own instructions back in the same way.

A message keeps its full text up to 20,000 characters, and beyond that its first and last 10,000. Past 40,000 characters in total, the oldest long messages are cut to their first and last 2,000, and then the oldest are dropped. Every cut is marked. Messages from other agents, plugins and schedules are not saved.

After a clear, Claude's note comes behind your messages, together with the path of the old transcript, so that Claude can search it.

## Claude's tool

`clear` empties the context and starts again with a note Claude writes: the next step, what is done and what proves it, decisions with their reasons, what failed, and the paths that matter. Files stay as they are, and the old conversation stays on disk.

Claude can call it at any size, and does best between separate pieces of work. It runs once Claude has ended its turn and no background agent is working, and then Claude is resumed. If you send a message first or press Esc, or something else compacts the conversation, the queued clear is dropped. After a clear or a compaction Claude can't clear again until 20k new tokens have come in.

Claude Code still compacts by itself when the window is full. That is the fallback.

### When Claude is told about it

After every 72k new tokens Claude gets one reminder, behind a tool result or with your next request. This one came after a step on Opus 5.6:

```text
<context_reminder>
Your context holds 96k tokens, and every request reads all of it again, for about $0.02 each time. There is room to go on, so nothing has to be cut short.

- **Clear it yourself:** call mcp__recontext__clear with a note you write. You restart at about 30k tokens with your note and the user's own messages. It costs the user about $0.19.
- **Leave it:** Claude Code compacts the conversation when the context is full. You restart at about 48k tokens with a summary you do not control. It costs the user about $0.43.

**When this piece of work is finished and checked, and the next one needs little of what is in your context, clear before you start it.** In the middle of a piece of work, or when little is left to do, carry on.
</context_reminder>
```

With a new request, Claude is asked to decide first whether it is separate work. If so, it clears before it starts.

The dollars come from your own session. recontext works out the price per token from what Claude Code says the first requests cost, and until three of them agree the reminder names tokens only. On a subscription you don't pay these amounts, but they show the proportions.

## Tools you don't use

Claude Code sends the description of every loaded tool with each request. recontext remembers when each built-in tool was last used. After 30 days without use it holds the tool back: Claude sees only its name and loads the rest with one search. Once Claude uses the tool, it loads up front again from your next session.

- Nothing is held back in the first 30 days, because recontext has to see what you use first. Set `unusedDays` to `7` to start sooner, or to `0` to turn this off.
- Read, Edit, Write, Bash, file search, agents and skills always stay, and so do MCP tools and tools from other mods.
- Use by subagents counts too. Days away don't, because recontext counts up to your last session.
- Claude Code already holds some tools back by itself. recontext leaves those alone, so what it saves depends on your version.
- Some reports say that a subagent with its own `tools` list can't load a held-back tool. If one of yours breaks, set `unusedDays` to `0`.

## The command you can run

`/recontext` shows how often Claude cleared its context, and how many compactions were automatic and how many were yours. It also lists the tools held back and how many tokens that saves. Only counts, tool names and dates are stored.

## Options

| Option       | Default | What it does                                                           |
| ------------ | ------- | ---------------------------------------------------------------------- |
| `unusedDays` | `30`    | Days without use before a built-in tool is held back. `0` turns it off |

## Where it does less

On a Team or Enterprise login, or a machine with managed settings, Claude Code does not run hooks on compactions or tool batches for mods you install yourself. There recontext gives no reminders after a step, holds no tools back and puts nothing back after a compaction. It works once your organization installs it.

In `claude -p` runs a mod can't clear, so Claude gets no tool and no reminders. What you said still comes back after every compaction.

The hooks themselves take next to no time. recontext hears about each step once, however many tools ran in it, and makes one free call to Claude Code. A finished turn costs nothing. [docs/evidence.md](docs/evidence.md#speed) has the measurements.

## Questions

### Why does Claude Code forget instructions after compaction?

Compaction replaces the conversation with a summary, so a rule you typed survives only the way the summary words it. Claude Code [reads your project's CLAUDE.md again](https://code.claude.com/docs/en/memory) after a compaction, but not what you said in the chat. recontext puts that back word for word.

### Should I use `/clear` or `/compact`?

`/compact` keeps a summary, and making it costs a request that reads the whole conversation. `/clear` keeps nothing of the conversation. recontext adds a third way: Claude clears between two pieces of work, with a note it writes and your own messages word for word.

Both commands still work. Your messages come back after `/compact`, but not after your own `/clear`, which starts empty.

### Do I have to turn off auto-compact?

No, leave it on. It is the fallback for when the context window fills up before Claude has cleared, and your messages come back after it too.

### Does it replace CLAUDE.md?

No. recontext keeps what you said in one conversation, and none of it goes over to a new one. Rules for every session belong in CLAUDE.md.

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
2. Push a tag with that version, such as `v0.3.0`, on the merged commit.
3. Run Release with `recover`.

The choices `patch`, `minor` and `major` do all of that in one run, but they push to `main` and fail unless GitHub Actions may bypass its protection.

`vendor/claude-code.d.ts` must match the locked `@anthropic-ai/claude-code`. After upgrading the package, start `bun run claude --plugin-dir .` once, then copy the declarations it writes:

```sh
cp .claude-plugin/types/claude-code/index.d.ts vendor/claude-code.d.ts
```

</details>

Report a vulnerability as [SECURITY.md](SECURITY.md) describes. Licensed under [Apache-2.0](LICENSE).

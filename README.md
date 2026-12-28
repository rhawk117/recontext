# recontext

A Claude Code mod that nudges Claude as its context window fills and gives it tools to do something about it. It also stops loading built-in tools you don't use, and ships a search agent and a workflow skill.

Claude gets one nudge per level, right behind a tool result. Each one opens with an order and its reason, then lists the steps in the order to do them.

| Level   | Default | What Claude is told                                                                                                                                                |
| ------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Trim    | 70%     | Finish what is half done, save a checkpoint, clear old tool results, end the turn. If clearing would free under 40% of the context: save a checkpoint and carry on |
| Compact | 85%     | Finish what is half done, compact with a checkpoint, end the turn                                                                                                  |

Percentages count towards the point where Claude Code compacts by itself, not the whole window. On a 1M model that point is about 367k tokens by default, so the levels fall near 257k and 312k.

[docs/evidence.md](docs/evidence.md) gives the research behind each choice, what argues against it, and what nobody has measured.

## Claude's tools

- **`checkpoint`** saves the goal, your constraints, the state, the facts a summary would lose and the next step. The latest one goes back into the conversation word for word after any compaction, including automatic ones and `/compact`.
- **`trim`** clears old tool results without a model call. The last 10 messages with results, every error, all messages and anything Claude names stay.
- **`compact`** saves a checkpoint and compacts. Claude can call it at any size, and does best between separate pieces of work.

`trim` and `compact` run once Claude has ended its turn and no background agent is working. Then Claude is resumed. `trim` refuses below the first level. If you send a message first or press Esc, or something else compacts the conversation, the queued action is dropped.

## Claude's search agent

**`recontext:finder`** finds code and answers with at most six paths and line ranges, so the files it reads stay out of the main conversation. It runs on Haiku. Claude is pointed to it once the context fills up, and can use it at any time. For a full explanation of how something works, Claude Code's own Explore agent says more.

## Tools you don't use

Claude Code sends the description of every loaded tool with each request. recontext remembers when each built-in tool was last used. After 30 days without use it holds the tool back: Claude sees only its name and loads the rest with one search. Once Claude uses the tool, it loads up front again from your next session.

- Nothing is held back in the first 30 days, because recontext has to see what you use first. Set `unusedDays` to `7` to start sooner, or to `0` to turn this off.
- Read, Edit, Write, Bash, file search, agents and skills always stay, and so do MCP tools and tools from other mods.
- Use by subagents counts too. Days away don't, because recontext counts up to your last session.
- Claude Code already holds some tools back by itself. recontext leaves those alone, so what it saves depends on your version.
- `/recontext` lists what is held back and how many tokens that saves.
- Some reports say that a subagent with its own `tools` list can't load a held-back tool. If one of yours breaks, set `unusedDays` to `0`.

## The workflow skill

`/recontext:flight-plan`, followed by your request, has Claude settle what done means and how to prove it, pick one of eight routes, work in pieces that one check can settle, and test the result against everything you said. The routes are an answer, a fault, something new, a refactor, a review, a decision, a text, and a change to files or systems in use.

Only you can start it. In our tests Claude did no better with it than without, so it doesn't take up context until you call it. To let Claude start it by itself, delete `disable-model-invocation` from `skills/flight-plan/SKILL.md`.

## New work

When you send a new request and the context holds at least 72k tokens, Claude has to decide first whether it is separate work. If so, it compacts before it starts. The question comes back at most once per 20k new tokens.

## What you said survives compaction

After every compaction, including automatic ones and `/compact`, Claude gets these back word for word, each with the time you sent it:

- What you typed, including the text after a slash command
- What you picked or wrote in a question dialog
- Your reason when you refuse a tool call

Messages the compaction already kept are not repeated. A subagent gets its own instructions back in the same way.

A message over 4,000 characters keeps its first and last 2,000. Past 40,000 characters in total, the oldest messages go first. Both cuts are marked. Messages from other agents, plugins and schedules are not saved.

Claude's latest checkpoint comes back too. If Claude worked on after saving it, only its constraints and facts do, because the rest is out of date.

## Is it working?

`/recontext` shows how often it trimmed and compacted across all your sessions, and how many cleared results Claude had to fetch again. If that share is high, raise `keepRecent`. It also lists the tools held back. Only counts, tool names and dates are stored.

## What it costs

recontext hears about each step once, however many tools ran in it, and makes one free call to Claude Code. A finished turn costs nothing. [docs/evidence.md](docs/evidence.md#speed) has the measurements.

## Team and Enterprise logins

On a Team or Enterprise login, or a machine with managed settings, Claude Code does not run hooks on compactions or tool batches for mods you install yourself. There recontext gives no nudges and holds no tools back, and `trim` would write a full summary. It works once your organization installs it.

## Headless runs

In `claude -p` runs Claude gets only `checkpoint`, because ending the turn there would end the run.

## Install

Needs Claude Code 2.1.345 or later. From a checkout:

```sh
claude --plugin-dir .
```

## Options

| Option           | Default | What it does                                                           |
| ---------------- | ------- | ---------------------------------------------------------------------- |
| `trimPercent`    | `70`    | Percent at which Claude is told to clear old tool results              |
| `compactPercent` | `85`    | Percent at which Claude is told to compact                             |
| `keepRecent`     | `10`    | Newest messages with tool results that a trim leaves alone             |
| `unusedDays`     | `30`    | Days without use before a built-in tool is held back. `0` turns it off |

`trimPercent` must be below `compactPercent`. If it isn't, both defaults apply.

## Development

`make sync hooks` sets up a checkout and `make check` runs what CI runs. `.claude/CLAUDE.md` explains the layout, and `make help` lists every target.

You need [Bun](https://bun.sh) at the version in `package.json`, Node.js at the version in `.node-version`, `jq`, and Python 3 for the shell and workflow hooks that prek installs.

## Testing

- `make test` runs the Vitest specs. `MOD_TIER` sets how many cases each property tries: `smoke` 25, `standard` 200, `deep` 5,000. `MOD_SEED` fixes the seed for a whole run.
- `make mutate` runs Stryker over `src/core` and fails below 80%.
- `make test-mod` runs the mod's hooks with the locked Claude Code. It needs an environment where mods can load.

## CI

| Workflow                   | When                          | What it does                                                                          |
| -------------------------- | ----------------------------- | ------------------------------------------------------------------------------------- |
| `ci.yml`                   | Pull requests, pushes         | Dependency audit, every prek hook, specs, mod tests, incremental mutation, PR summary |
| `nightly.yml`              | Daily                         | Deep tier and a full mutation run, with a tracking issue on failure                   |
| `weekly-security-scan.yml` | Weekly                        | Dependency audit, with a tracking issue on failure                                    |
| `code-scanning.yml`        | Pull requests, pushes, weekly | Workflow audit with zizmor, and an SBOM for the dependency graph on push              |
| `release.yml`              | By hand                       | Runs CI, bumps both manifests, tags, and creates the GitHub release                   |

Set these up once on GitHub:

- Set the repository variable `CODE_SCANNING` to `true` if the repository has code scanning. Without it, the zizmor and SARIF uploads are skipped.
- Require the `✅ CI OK` check on `main`. If `main` is protected, let GitHub Actions bypass it, because the release pushes its version commit there.
- For the first release, push the tag `v0.1.0` and run Release with `recover`.

## Updating Claude Code

`vendor/claude-code.d.ts` must match the locked `@anthropic-ai/claude-code`. After upgrading the package, start `bun run claude --plugin-dir .` once, then copy the declarations it writes:

```sh
cp .claude-plugin/types/claude-code/index.d.ts vendor/claude-code.d.ts
```

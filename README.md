# recontext

A Claude Code mod that tells Claude when its context window is filling up and gives it tools to do something about it. Claude gets one nudge per level, right behind a tool result, with exact figures and the next thing to do.

| Level   | Default | What Claude is told                                                                                          |
| ------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| Notice  | 50%     | There is room to finish properly. Save a checkpoint, read slices of files, send broad searches to a subagent |
| Trim    | 70%     | How many tokens are old tool results, and to clear them. If that would free too little, to compact instead   |
| Compact | 85%     | Finish the current step, then compact at a moment it picks                                                   |

Percentages count towards the point where Claude Code compacts by itself, not the whole window. On a 1M model that point is about 367k tokens by default, so the levels fall near 184k, 257k and 312k.

## Claude's tools

- **`checkpoint`** saves the goal, state, next step and facts a summary would lose. The latest one goes back into the conversation word for word after any compaction, including automatic ones and `/compact`.
- **`trim`** clears old, large tool results without a model call. The last 10 messages with results, every error, all messages and anything Claude names stay.
- **`compact`** saves a checkpoint and compacts.

`trim` and `compact` run when Claude ends its turn, and then Claude is resumed with its own next step. Both refuse while the context is below the notice level. If you send a message first or press Esc, the queued action is dropped.

In `claude -p` runs Claude gets only `checkpoint`, because ending the turn there would end the run.

## Install

Needs Claude Code 2.1.345 or later. From a checkout:

```sh
claude --plugin-dir .
```

## Options

| Option           | Default | What it does                                               |
| ---------------- | ------- | ---------------------------------------------------------- |
| `noticePercent`  | `50`    | Percent at which Claude is told to save a checkpoint       |
| `trimPercent`    | `70`    | Percent at which Claude is told to clear old tool results  |
| `compactPercent` | `85`    | Percent at which Claude is told to compact                 |
| `keepRecent`     | `10`    | Newest messages with tool results that a trim leaves alone |

The three percentages must rise. If they don't, the default percentages apply.

## Why it works this way

| Choice                                | Reason                                                                                                                                                                                                                             |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trim comes before compact             | On SWE-bench Verified, hiding old tool results matched or beat summarizing them, and usually cost less ([JetBrains](https://blog.jetbrains.com/research/2025/12/efficient-context-management/)). That study kept the last 10 turns |
| The mod picks when to raise it        | Letting the agent decide helped a model trained for it ([AutoCompact](https://arxiv.org/abs/2610.02163)). Nothing shows an untrained model picks good moments                                                                      |
| Nudges say there is room              | Sonnet 4.5 cut work short when it believed it was running out ([Cognition](https://cognition.com/blog/devin-sonnet-4-5-lessons-and-challenges))                                                                                    |
| `compact` refuses while there is room | Shrinking the context made long agent runs decay faster in one study, where step count mattered more than length ([Mittal](https://arxiv.org/abs/2609.01660))                                                                      |
| `trim` refuses under 10% savings      | Rewriting history rebuilds the [prompt cache](https://code.claude.com/docs/en/prompt-caching)                                                                                                                                      |
| Exact figures in the nudge            | Most Claude models get no token counts of their own ([context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows))                                                                                     |

No source tests specific percentages. The defaults are a judgment, so tune them against your own sessions.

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

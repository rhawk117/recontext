# recontext

A Claude Code mod in TypeScript. Claude Code loads `src/index.ts` directly through `hooks/hooks.json`, so there is no build step and the mod ships no npm packages.

## Layout

| Path               | What it is                                                                           |
| ------------------ | ------------------------------------------------------------------------------------ |
| `src/core/`        | Plain logic with no `claude-code` import, covered by property and mutation tests     |
| `src/mod/`         | Thin hooks that connect events and state to `src/core`                               |
| `agents/`          | Agents the plugin ships, one Markdown file each                                      |
| `types/index.d.ts` | The `$.state` values the mod declares                                                |
| `vendor/`          | Claude Code's mod type declarations, matching the locked `@anthropic-ai/claude-code` |
| `specs/`           | Vitest and fast-check specs for `src/core`                                           |
| `tests/`           | Mod tests that `claude plugin test` runs                                             |
| `.github/tests/`   | Vitest specs for the CI scripts and Claude Code hooks                                |

## How a nudge and a trim work

1. `src/mod/watch.ts` holds the hooks on prompts, turns and tool calls. Claude Code allows one hook per event without a matcher, so new behaviour on these events goes there. `src/mod/nudge.ts` decides whether to add a nudge.
2. `src/mod/tools.ts` answers the three tools. `trim` and `compact` only record a pending action, because Claude Code refuses to compact while a turn runs.
3. `src/mod/relief.ts` runs the pending action just after the turn ends, then submits a prompt that resumes the agent. Starting any other turn clears the pending action.
4. A trim is a compaction that this mod answers itself: its `session.compact` hook returns the same messages with old results replaced, so no summary is written.
5. `src/mod/record.ts` saves what the user typed, picked or refused, and marks the checkpoint outdated once other work follows it. After a compaction, `src/mod/relief.ts` puts back what was lost.
6. `src/mod/ledger.ts` keeps the counts that `/recontext` shows in `$.store`, shared by all sessions.

All `$.state` access lives in `src/mod/state.ts`, because the validator needs each atom in the file that reads it.

## Commands

| Task                                 | Command                             |
| ------------------------------------ | ----------------------------------- |
| Install exactly as locked            | `make sync`                         |
| Install the git hooks                | `make hooks`                        |
| Fix formatting                       | `make format`                       |
| Lint, type-check and validate        | `make lint`                         |
| Vitest specs, standard tier          | `make test`                         |
| Vitest specs, smoke or deep tier     | `make test-smoke`, `make test-deep` |
| Mod tests                            | `make test-mod`                     |
| Mutation tests                       | `make mutate`                       |
| Everything CI runs on a pull request | `make check`                        |

`.claude/rules/typescript.md` and `.claude/rules/testing.md` are the code rules. Each rule names the tool that enforces it, or marks it for review.

## Rules

- Every design choice needs a row in `docs/evidence.md` with its source, its grade and its limits. When you add or change a threshold, a tool, a checkpoint field or nudge wording, look for studies on it first, including ones that argue against it, and open each source before quoting it.
- A new skill or agent must beat a run without it. Give both the same task, write the answer key first, and record the result in `docs/evidence.md`, also when the idea fails.
- Add or upgrade a package only with `bun add -d`. `bunfig.toml` pins exact versions and waits 14 days after a release.
- `userConfig` defaults live in `.claude-plugin/plugin.json` and `src/core/settings.ts`. A spec fails when they differ.
- Commit with Conventional Commits.

## Hooks

- Before an edit, `suppressions.sh` asks the owner when the edit adds a lint, type or mutation suppression.
- After an edit, `format.sh` runs Prettier and then oxlint or markdownlint, and reports what it cannot fix.
- Before finishing, `stop_checks.sh` runs the prek lint hooks on the changed files, and the smoke tier when a `.ts` file changed.

# recontext

A Claude Code mod in TypeScript. Claude Code loads `src/index.ts` directly through `hooks/hooks.json`, so there is no build step and the mod ships no npm packages.

## Layout

| Path                | What it is                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------ |
| `src/core/`         | Plain logic with no `claude-code` import, covered by property and mutation tests           |
| `src/core/context/` | How full the context is, what to say about it, and which tool results to clear             |
| `src/core/memory/`  | What survives a compaction: the checkpoint, the user's messages and the recap              |
| `src/core/usage/`   | The counts behind `/recontext`, and which tools have gone unused                           |
| `src/mod/`          | Thin hooks. `hooks.ts` wires the events, and each other file owns the state of one concern |
| `agents/`           | Agents the plugin ships, one Markdown file each                                            |
| `skills/`           | Skills the plugin ships, one folder each                                                   |
| `types/index.d.ts`  | The `$.state` values the mod declares                                                      |
| `vendor/`           | Claude Code's mod type declarations, matching the locked `@anthropic-ai/claude-code`       |
| `specs/`            | Vitest and fast-check specs for `src/core`                                                 |
| `tests/`            | Mod tests that `claude plugin test` runs                                                   |
| `.github/tests/`    | Vitest specs for the CI scripts and Claude Code hooks                                      |

## How it works

1. `src/mod/hooks.ts` holds every hook on a step, a turn, a prompt and a reply from the user. `src/mod/compaction.ts` holds the one on compactions. Claude Code allows one hook per event without a matcher, so new behavior on these events goes there.
2. After each step of the main conversation, `src/mod/context.ts` measures the context and may add a nudge behind the results. A step is one model request and all the tools it called.
3. `src/mod/recording.ts` saves what the user typed, picked or refused. Nobody waits for it.
4. `src/mod/tools.ts` answers the three tools. `trim` and `compact` only queue an action, because Claude Code refuses to compact while a turn runs.
5. When the session goes idle, `src/mod/actions.ts` starts the queued action, asks for a compaction and then resumes the agent. An action is `queued`, then `running`. A prompt from the user or an interrupted turn cancels it in either state, and one from another conversation is dropped.
6. The compaction hook knows its own request by `next.origin`. It answers a trim itself, with the old results cleared and no summary written. Every other compaction gets a summary, and `src/mod/memory.ts` puts back what was lost.
7. `src/mod/counts.ts` keeps the counts that `/recontext` shows, and `src/mod/tool_loading.ts` keeps the date each built-in tool was last used. Both live in `$.store`, shared by all sessions, and change through `src/mod/stored.ts`, which retries when another session wrote first.
8. `src/mod/tool_loading.ts` answers `tool.describe` and puts an unused tool behind Claude Code's tool search. Only the names in `HOLDABLE_TOOLS` can be held back, so a new built-in tool stays loaded until someone adds it there.

What the user said and the checkpoint live in atoms, because they must come back with the conversation. Everything else lives in the module, keyed by the time its session started.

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
- A new skill or agent must beat a run without it. Give both the same task, write the answer key first, and record the result in `docs/evidence.md`, also when the idea fails. If the owner wants a skill that did not win, it gets `disable-model-invocation: true`, so that it costs nothing until called.
- Add or upgrade a package only with `bun add -d`. `bunfig.toml` pins exact versions and waits 14 days after a release.
- `userConfig` defaults live in `.claude-plugin/plugin.json` and `src/core/settings.ts`. A spec fails when they differ.
- Commit with Conventional Commits.

## Hooks

- Before an edit, `suppressions.sh` asks the owner when the edit adds a lint, type or mutation suppression.
- After an edit, `format.sh` runs Prettier and then oxlint or markdownlint, and reports what it cannot fix.
- Before finishing, `stop_checks.sh` runs the prek lint hooks on the changed files, and the smoke tier when a `.ts` file changed.

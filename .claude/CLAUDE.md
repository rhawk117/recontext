# recontext

A Claude Code mod in TypeScript. Claude Code loads `src/index.ts` directly through `hooks/hooks.json`, so there is no build step and the mod ships no npm packages.

## Layout

| Path               | What it is                                                                           |
| ------------------ | ------------------------------------------------------------------------------------ |
| `src/core/`        | Plain logic with no `claude-code` import, covered by property and mutation tests     |
| `src/mod/`         | Thin hooks that connect events and state to `src/core`                               |
| `types/index.d.ts` | The `$.state` values the mod declares                                                |
| `vendor/`          | Claude Code's mod type declarations, matching the locked `@anthropic-ai/claude-code` |
| `specs/`           | Vitest and fast-check specs for `src/core`                                           |
| `tests/`           | Mod tests that `claude plugin test` runs                                             |
| `.github/tests/`   | Vitest specs for the CI scripts and Claude Code hooks                                |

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

- Add or upgrade a package only with `bun add -d`. `bunfig.toml` pins exact versions and waits 14 days after a release.
- `userConfig` defaults live in `.claude-plugin/plugin.json` and `src/core/settings.ts`. A spec fails when they differ.
- Commit with Conventional Commits.

## Hooks

- Before an edit, `suppressions.sh` asks the owner when the edit adds a lint, type or mutation suppression.
- After an edit, `format.sh` runs Prettier and then oxlint or markdownlint, and reports what it cannot fix.
- Before finishing, `stop_checks.sh` runs the prek lint hooks on the changed files, and the smoke tier when a `.ts` file changed.

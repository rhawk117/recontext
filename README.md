# recontext

A light-weight Claude Code plugin for managing model context, written as a mod in TypeScript.

The plugin currently ships the starter mod only: it shows a toast after each turn that counts the tools Claude used, such as `7 tool calls: Read 4, Bash 3`.

## Development

1. Install the dependencies and git hooks, then run every check:

   ```sh
   make sync hooks check
   ```

2. Load the plugin in Claude Code 2.1.299 or later:

   ```sh
   claude --plugin-dir .
   ```

You need [Bun](https://bun.sh) at the version in `package.json`, Node.js at the version in `.node-version`, `jq`, and Python 3 for the shell and workflow hooks that prek installs.

## Options

| Option         | Default | What it does                                         |
| -------------- | ------- | ---------------------------------------------------- |
| `minimumCalls` | `5`     | Fewest tool calls in a turn before the toast appears |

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

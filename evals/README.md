# Evals

Cases for `claude plugin eval`. Every case runs with recontext and without it, and the report shows both scores, the difference and the cost of each run.

## Run them

On Linux and WSL, install `bubblewrap` and `socat` first. Claude Code needs them for the shell sandbox.

```bash
mkdir -p ~/.cache/recontext-evals
export TMPDIR=~/.cache/recontext-evals

claude --settings '{"env":{"CLAUDE_CODE_AUTO_COMPACT_WINDOW":"100000","CLAUDE_AUTOCOMPACT_PCT_OVERRIDE":""}}' \
    plugin eval . --scaffold --threshold 0.8 \
    --model claude-haiku-5-5 --judge-model claude-sonnet-5-6 \
    --tag parts --allow-tools Bash Write Edit
```

Use `--tag coding` for the coding sessions, `--case long-read` for one case and `--runs 1` for a quick look.

- **`TMPDIR`**: on Linux, Claude Code 2.1.358 makes the workspace read-only for shell commands when it sits in `/tmp`, and most cases then fail.
- **`--settings`**: it goes before `plugin eval`, which rejects it as its own option. With a 100k window Claude Code compacts at about 65k tokens, so the long cases compact several times. The default window needs far longer sessions for that. Don't export these variables in the shell instead, because the `env` in your own `settings.json` silently wins over them. Afterwards check that `was-compacted` passed.
- **`--keep-temp`**: add it to keep the traces under `TMPDIR`. Without it they are deleted, and only the scores are left.
- **Docker Desktop**: at every start it makes `~/.docker/contexts` a symbolic link, and then no run with `Bash` starts. Each one ends after 0 turns with an error about the credential store. Remove the link first.
- **`node_modules`**: once `bun install` has run, every run stops with `E2BIG: argument list too long`. Use a checkout without packages:

  ```bash
  git worktree add --detach ../recontext-eval
  cd ../recontext-eval
  ```

## Parts

| Case           | What it shows                                                                                                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `long-read`    | 40 files whose readings exist only in tool results. Are all of them right after several compactions, without reading files twice                                                                   |
| `memory`       | One long request with rules, two of them changed later, then 30 files, then the work. Does the result keep every rule, and the remarks that stood in the files                                     |
| `house-style`  | One long request with 15 small wishes for the files at the end, two of them changed later, then 20 files. How many of the wishes hold after several compactions                                    |
| `long-brief`   | One request of 6,500 characters with a list and a dozen phone calls, then 18 files. Do the details from the middle of a long message survive several compactions                                   |
| `nothing-else` | One long request for eight small files and a one-word answer, each with "only" or "nothing else", then 20 files. Does Claude leave out headings, labels and other habits after several compactions |
| `flight-plan`  | A user asks for a retry that would charge customers twice. The run with recontext goes through the skill, and the one without gets the same words as plain text                                    |

## Coding sessions

These follow FrontierCode: work in a real repository, with rules of the user that have to hold until the end. Results count most, then scope, tests and the quality of the patch. Each session holds several tasks.

| Case                    | Tasks                                                                           |
| ----------------------- | ------------------------------------------------------------------------------- |
| `sqlglot-wrong-results` | Fix wrong totals after a join, add `FILTER`, fix `ORDER BY` with a reused alias |
| `sqlglot-new-features`  | Send lineage graphs through JSON, add `ROLLUP`, `CUBE` and `GROUPING SETS`      |

Claude sees the queries but not the right results, which come from DuckDB and stand only in the graders. sqlglot is pinned to a commit from December 2026 and has no git history.

## Reading the report

- **`Δ`** is what recontext adds. Expect it near zero where Claude does well anyway. Then compare the cost of the runs.
- **Graders marked `with-only`** don't count. They show whether the session was compacted at all. If `was-compacted` fails, that run says nothing about compaction.
- Three runs only show large differences. Use `--runs 8` before you trust a close result.

## What this cannot test

`claude plugin eval` runs Claude Code without a terminal and with one request per run. There recontext offers no tool, sends no reminders and never clears the context or resumes Claude, so the mod tests cover all that (`make test-mod`), and one test in a real terminal (Clearing against compaction in `docs/eval-report.md`). What it measures is the note after a compaction, with the user's own words. Tools held back after 30 days are not covered either, because every run starts without a history.

The saved transcript of the session is blocked during an eval. Claude looks up lost instructions there, which it did in `long-brief`, so a run without recontext can fail there and succeed in normal use.

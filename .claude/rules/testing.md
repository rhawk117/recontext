---
paths:
  - 'specs/**/*.ts'
  - 'tests/**/*.ts'
  - '.github/tests/**/*.ts'
  - 'vitest.config.ts'
  - 'stryker.config.json'
---

<scope>

Every test file follows these rules, on top of `.claude/rules/typescript.md`. Each rule names what enforces it, using the same tags as that file. `[vitest]` means `vitest.config.ts`, which fails the run.

</scope>

<suite>

Two runners share the work, because the mod only loads inside Claude Code:

| Directory       | Files       | Runner               | Tests                                      |
| --------------- | ----------- | -------------------- | ------------------------------------------ |
| `specs/`        | `*.spec.ts` | Vitest               | `src/core`, with properties and mutation   |
| `.github/tests` | `*.spec.ts` | Vitest               | CI scripts and Claude Code hooks           |
| `tests/`        | `*.test.ts` | `claude plugin test` | The mod's hooks, end to end through events |

1. `vitest.config.ts` is the whole Vitest configuration: tags, tiers and the fast-check setup. Never add a second config or a setup file. `[review]`
2. Never end a Vitest file in `.test.ts`, because `claude plugin test` collects every one in the repository. `[vitest]`
3. Keep `tests/` free of Vitest and npm imports, because `claude plugin validate` type-checks that directory without them. `[validate]`
4. Test a rule in `specs/`. In `tests/`, check only the wiring: the event fires, the state changes, the user sees the result, and `next(e)` passes through. `[review]`

</suite>

<tags_and_tiers>

1. Every Vitest `describe` carries one area tag (`core`, `scripts`) and `unit` or `property`. Tag it `slow` instead when it spawns processes for over a second. A tag missing from `vitest.config.ts` fails the run and the typecheck. `[vitest: strictTags]` `[tsc: TestTags]`
2. Never set `numRuns` or a time limit in a test. `MOD_TIER` sizes every property: `smoke` 25 runs and skips `slow`, `standard` 200, `deep` 5,000. `[review]`
3. To replay a whole run, set `MOD_SEED`. To replay one failure, pass the printed `seed` and `path` to that property, as in `test.prop([toolCalls()], { seed: 1234, path: '0:1' })`, and remove them once it passes. `[review]`

</tags_and_tiers>

<writing_tests>

1. Write a property first, with `test.prop` from `@fast-check/vitest` whenever the behavior holds across an input space: totals, order, bounds, round trips. `[review]`
2. Put arbitraries that several specs share in `specs/support/arbitraries.ts`, named for what they generate (`toolCalls()`). Pin known edge cases with `examples` on the property they bound. `[review]`
3. Use an example table only for exact wording or a named case, as `test.each(cases)('rejects $name', ...)` over objects with named fields. `[review]`
4. Assert a whole value with one `toEqual`. `[review]`
5. Never assert on private members or call counts. Assert on returned or observable results. `[review]`
6. Pass fakes in through parameters, typed as the real interface (`RunPort` in `.github/scripts/narrator`). Never cast a partial fake. `[oxlint: typescript/consistent-type-assertions]`
7. Create mutable state inside the test or a helper it calls, never shared at module level. `[review]`
8. Name the unit in `describe`, and state the behavior in `test` in the present tense. `[oxlint: sonarjs/no-empty-test-title, sonarjs/no-duplicate-test-title]`
9. Never skip or focus a test in a commit. `[oxlint: sonarjs/no-skipped-tests, sonarjs/no-exclusive-tests]`
10. Unit tests never start processes or touch the network. Tests of shell scripts and hooks live in `.github/tests` and run the script through `.github/tests/support/script_harness.ts` with a fake `gh` on `PATH`. `[review]`

</writing_tests>

<mutation_testing>

1. Stryker (`stryker.config.json`) mutates `src/core`. Pull requests run it incrementally against the nightly baseline. The nightly run mutates everything and opens a tracking issue when the score falls below the `break` threshold. `[ci]`
2. A surviving mutant means a missing test. Write the test. Never raise `ignorePatterns`, lower a threshold, or add a `Stryker disable` without the owner. A disable needs a reason on the same line and a matching `Stryker restore`. `[review]`
3. Run `bun run mutate` locally after adding behavior, and read `reports/mutation/mutation.html` for survivors. `[review]`

</mutation_testing>

<verification>

Before finishing a change to a test, run `make test`, and `make test-mod` when `src/mod` or `tests/` changed. Then break the behavior the new test names once, by reverting or altering it, and check that the test fails.

</verification>

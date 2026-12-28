---
paths:
  - 'src/**/*.ts'
  - 'specs/**/*.ts'
  - 'tests/**/*.ts'
  - 'types/**/*.ts'
  - '.github/**/*.ts'
  - '*.ts'
---

<scope>

Every TypeScript file in this repository follows these rules. Code that breaks one is wrong, whether or not a tool catches it. The [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html) applies as written wherever these rules say nothing.

Each rule names what enforces it:

- `[oxlint: rule]`: `.oxlintrc.json`. The format hook runs it on every edit, and prek and CI run it on every commit.
- `[tsc: option]`: `tsconfig.base.json` and the `tsconfig.json` that extends it nearest the file. Typecheck fails on a violation.
- `[validate]`: `claude plugin validate`, which prek and CI run strictly.
- `[review]`: no tool checks it. Check it yourself before reporting work as done.

A suppression comment needs a reason on the same line, and the suppression hook asks the owner before adding one.

</scope>

<structure>

1. Put every decision in `src/core`, as plain functions over plain values. It never imports `claude-code` or `src/mod`, so Vitest and Stryker can run it. `[oxlint: eslint/no-restricted-imports]`
2. Keep `src/mod` thin: read state, call `src/core`, act on the answer. A branch that is worth a test belongs in `src/core`. `[review]`
3. Keep `src/index.ts` to `register`: read the settings, then call one `register<Feature>` function per feature. `[review]`
4. Pass time and randomness into `src/core`. Read time with `$.clock.now()`. `[oxlint: eslint/no-restricted-properties]`
5. In `src` and `tests`, write relative imports without an extension, because Claude Code's validator rejects `.ts`. Everywhere else, write the `.ts` extension, because Node runs those files directly. `[tsc: allowImportingTsExtensions]` `[validate]`
6. Import no npm package from `src`. The one bare import a mod may use is `claude-code`. `[validate]`
7. Name files in `snake_case.ts`, and group them by concern in a directory. `[oxlint: unicorn/filename-case]` `[review]`
8. Use named exports only. `[oxlint: import/no-default-export]` (`vitest.config.ts` is exempt, because Vitest requires a default export.)
9. Keep imports acyclic. `[oxlint: import/no-cycle]`

</structure>

<mods_api>

1. Write each mods API call in full, as in `$.ui.toast(text)`. Never assign, destructure or index `$` or one of its namespaces. `[validate]`
2. Write every event name as a string literal in its `on` call. `[validate]`
3. Pass `$` only to functions written with the `function` keyword at the top level of a file. `[validate]`
4. Give every hook that can refuse an action (`tool.call`, `tool.check` and the like) a `.catch` that returns `next(e)`, so a bug in the mod never blocks the session. `[review]`
5. Keep a value in `$.state` through an `atom` only when it must survive a reload or come back with the conversation, and declare it in `types/index.d.ts`. That file imports nothing, so repeat the shape there. Keep everything else in a module variable. Every read of an atom is a round trip. `[tsc]` `[validate]` `[review]`
6. Change state in one step, decided from the current value: one `update` for an atom, one assignment for a variable. Reading, awaiting and then writing loses whatever another hook wrote in between. `[review]`
7. Wait for the engine by hooking the event that says it is ready, such as `session.state`. Never wait with a timer. `[review]`
8. Name the tool in every hook on `tool.call` or `tool.run`. A hook that may match every tool turns off background web fetches and the live output of server tools. `[review]`
9. Await an engine call only when the hook's answer depends on it. Run independent calls together with `Promise.all`, and pass the rest to `runUnawaited`. Start a call that this mod's own hooks must see, such as `$.session.compact()`, before the hook returns. `[review]`

</mods_api>

<types>

1. Make illegal states unrepresentable: use discriminated unions, literal types, `readonly` members and `NonEmptyArray<T>`, never a pile of optional or nullable fields. `[review]`
2. Use `null` for absence this code controls. Never write `undefined`, and convert a platform `undefined` at the boundary with `?? null` or `== null`. `[oxlint: eslint/no-undefined, unicorn/no-useless-undefined]`
3. Never assert a type with `as` (`as const` is allowed). Narrow `unknown` with a runtime check or a type guard. `[oxlint: typescript/consistent-type-assertions]`
4. Never use `any`, and never let an `any` from an untyped package flow onward. Type the boundary instead. `[oxlint: typescript/no-explicit-any, typescript/no-unsafe-*]`
5. Never use `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`. `[oxlint: typescript/ban-ts-comment]`
6. Never use the non-null assertion `!`. `[oxlint: typescript/no-non-null-assertion]`
7. Write object shapes as `interface`, with `readonly` members. `[oxlint: typescript/consistent-type-definitions]` `[review]` for `readonly`.
8. Use only erasable syntax: no enums, no namespaces, no parameter properties. `[tsc: erasableSyntaxOnly]` `[oxlint: typescript/no-namespace, typescript/parameter-properties]`
9. Give every function exported from `src` an explicit return type. `[tsc: isolatedDeclarations]`
10. Conditions are booleans. Never test a string, number or nullable value for truthiness. `[oxlint: typescript/strict-boolean-expressions]`
11. Handle every member of a union in a `switch`. `[oxlint: typescript/switch-exhaustiveness-check]`
12. Index access is possibly `undefined`, so handle it. `[tsc: noUncheckedIndexedAccess]`

</types>

<functions>

1. Write named functions as `function` declarations. Use arrow functions only for callbacks and for values with an explicit function type. `[oxlint: eslint/func-style]`
2. Never take more than two parameters. With more inputs, take one options object. Hooks in `src/mod` may take the three the mods API passes: `$`, `e` and `next`. `[oxlint: eslint/max-params]`
3. Never nest a call more than one deep inside another call. Name the intermediate value instead. `[oxlint: unicorn/max-nested-calls]`
4. Never pass a function reference to an array method. Write a callback that forwards its arguments. `[oxlint: unicorn/no-array-callback-reference]`
5. Stay inside the size caps: 300 lines per file, 25 statements per function, nesting depth 3, cognitive complexity 8, callbacks nested at most 3 deep. Split the code. Never raise a cap without the owner. `[oxlint: eslint/max-lines, eslint/max-statements, eslint/max-depth, sonarjs/cognitive-complexity, eslint/max-nested-callbacks]`
6. Name every number except -1, 0 and 1 as a constant. `[oxlint: typescript/no-magic-numbers]`
7. Never reassign a parameter. `[oxlint: eslint/no-param-reassign, sonarjs/no-parameter-reassignment]`
8. Brace every control statement, and leave a blank line after imports, declarations and blocks and before `return` and `throw`. `[oxlint: eslint/curly, @stylistic/padding-line-between-statements]`
9. Await every promise, or chain `.catch()` on it. `[oxlint: typescript/no-floating-promises]`
10. Branch with guard clauses. Use a ternary only as the whole right side of a `const`. `[review]`
11. Extract a helper only when it names a real operation or removes real duplication. `[review]`

</functions>

<classes_and_errors>

1. Use a class only where it owns state or enforces an invariant. Inject its dependencies through the constructor, and keep real work out of the constructor. `[review]`
2. Never write static members, abstract classes, or inheritance other than `extends Error`. `[oxlint: unicorn/no-static-only-class]` `[review]`
3. Never write `public`. Mark a field that is never reassigned `readonly`. `[oxlint: typescript/explicit-member-accessibility, typescript/prefer-readonly]`
4. Throw only `Error` subclasses that declare `override readonly name`, and pass `{ cause }` when wrapping another error. `[oxlint: typescript/only-throw-error, unicorn/custom-error-definition]` `[review]` for `cause`.
5. Keep each `try` around only the call that can fail. Prefer `await call().catch(...)` to a `try` around an `await`. `[review]`

</classes_and_errors>

<comments>

1. Write no comments and no docstrings. When code needs explaining, restructure it. Tagged notes such as `NOTE::` are the owner's, so leave them in place. `[review]`
2. Never leave `TODO` or `FIXME`. `[oxlint: sonarjs/todo-tag, sonarjs/fixme-tag]`

</comments>

<verification>

`bun run oxlint <file>` and `bun run typecheck` give a quick check. Before reporting work as done, run `make check` and show its output, then reread the `[review]` rules against your diff.

</verification>

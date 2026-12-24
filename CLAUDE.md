# json-array-filter

## Versioning

- The package follows Semantic Versioning; the README section "Versioning" tells what counts as a breaking change.
- List every change that users of the package notice under "Unreleased" in `CHANGELOG.md`, in the same pull request. Start a breaking change with "**Breaking:**".
- Change the version only when asked to prepare a release, with `npm version`, never by editing the files. Publishing a GitHub release publishes to npm, so ask first.

## Code style

- Define named functions as `const name = (params) => { ... };`, not with `function`. Use braces and `return` also when the body is a single expression.
- Inline callbacks and returned functions can stay short, for example `items.map((x) => x.id)`.
- A `const` function is not hoisted, so define it before any code that runs it while the module loads.
- Use `function` only where an arrow function cannot work: generators, and functions that need their own `this` or `arguments`.

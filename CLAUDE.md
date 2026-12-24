# json-array-filter

## Code style

- Define named functions as `const name = (params) => { ... };`, not with `function`. Use braces and `return` also when the body is a single expression.
- Inline callbacks and returned functions can stay short, for example `items.map((x) => x.id)`.
- A `const` function is not hoisted, so define it before any code that runs it while the module loads.
- Use `function` only where an arrow function cannot work: generators, and functions that need their own `this` or `arguments`.

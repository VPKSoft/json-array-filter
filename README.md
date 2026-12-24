# json-array-filter

Filters arrays of JSON objects with a typed expression that is compiled into plain closures. It uses no `eval` or `new Function`, so it works under a strict Content Security Policy, and it has no runtime dependencies.

The package ships CommonJS and ES module builds with type declarations and supports Node.js 22 or later and bundlers.

## Install

```sh
npm install json-array-filter
```

## Usage

```ts
import { compile, filter, type Expression } from "json-array-filter";

type Person = { id: number; surname: string; address: { city: string } };

const expression: Expression<Person> = [
    {
        id: { gt: 1 },
        address: { city: { eq: "Othertown" } },
        surname: [{ eq: "Doe" }, "or", { eq: "Smith" }],
    },
    "or",
    { id: 1, address: { city: { eq: "Anytown" } } },
];

filter(people, expression); // compiles once, then reuses the predicate
people.filter(compile(expression)); // or keep the predicate yourself
```

Annotate the constant with `Expression<Person>` (or add `as const`). Without that, TypeScript widens `"or"` to `string` and rejects it.

## Expressions

- Fields in one object must all match. A bare value means equality.
- Arrays join conditions with `"and"` and `"or"`. `"and"` binds tighter; nest arrays to group: `[[a, "or", b], "and", c]`.
- `eq`, `ne`, `in` work on any plain value; `gt`, `gte`, `lt`, `lte` on numbers and strings; `contains`, `startsWith`, `endsWith`, `like` on strings. `contains` also finds a plain value in an array field.
- `like` takes an SQL-style pattern that must cover the whole string: `%` matches any text, also none, and `_` matches exactly one character. `{ surname: { like: "Sm%" } }` matches `"Smith"`. It is case-sensitive. A backslash makes the next character literal, so `"100\\%"` in code or JSON matches `100%`.
- Comparisons never convert types: `{ gt: 0 }` does not match `"10"` or `null`.
- A missing property counts as `null`, so `ne` matches it.
- `{}` matches everything. A malformed expression throws `FilterExpressionError` with the path of the problem.
- If a data field is named like an operator, use the long form: `{ in: { eq: 5 } }`.

`filter` memoizes by the identity of the expression object, so do not change an expression after using it.

Conditions on objects inside an array field are not supported.

## Development

The project setup comes from [npm-ts-template](https://github.com/VPKSoftOrg/npm-ts-template). Development uses Node.js 26 (see `.nvmrc`) and needs at least 22.18.

| Command                            | What it does                                                                                                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`                    | Builds CommonJS, ES module and type declaration files into `dist` with tsdown                                                                                                 |
| `npm test`                         | Runs the tests with Jest                                                                                                                                                      |
| `npm run typecheck`                | Type checks the source, the tests and the benchmarks                                                                                                                          |
| `npm run lint`, `npm run lint-fix` | Checks, or fixes, linting and formatting with Biome                                                                                                                           |
| `npm run check-exports`            | Checks that the packed package resolves for CommonJS, ES module and bundler users                                                                                             |
| `npm run verify`                   | Runs all of the checks above                                                                                                                                                  |
| `npm run bench`                    | Compares this library with handwritten code, sift and mingo                                                                                                                   |
| `npm run bench:large`              | Compares it with lodash, es-toolkit, Underscore, Remeda, Ramda, jsonpath-plus, jmespath and sift on 10,000 to 10 million objects; see [the comparison](bench/large/README.md) |

The benchmarks measure the built package. The other libraries are only used by them.

## Workflows

- **Lint & Test package** runs on every pull request and push to `main`, on Node.js 22, 24 and 26.
- **Speed test** compares the libraries with 10,000, 100,000 and 1 million objects on Linux, Windows and macOS when `src/index.ts` or `src/types.ts` changes, or when started by hand. The tables are on the summary page of each run. It fails on wrong results, not on slow times.
- **Publish package** publishes to npm when a GitHub release is published. Started by hand, it only runs the checks.

## Publish

npm only accepts a trusted publisher for a package that already exists, so the first version is published by hand:

1. Run `npm login` and `npm publish`. It lints, type checks, builds and tests the package first.
2. On npmjs.com, open the package's Settings > Trusted publishing and add GitHub Actions with the user `VPKSoft`, the repository `json-array-filter`, the workflow `npm-publish.yml` and the environment `npm`. Allow `npm publish`. The setup expires if nothing is published with it within 2 days, so do this just before the next release.

After that, update the `version` in `package.json` and publish a GitHub release whose tag is the same version, for example `v0.2.0`.

## License

[MIT](LICENSE)

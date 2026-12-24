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

## Filter builder for a UI

`json-array-filter/builder` holds the logic of a filter editor: fields, operators, conditions, groups and validation. It draws nothing, so it works with any UI framework. It is a separate import and adds nothing to the size of `json-array-filter` when it is not used.

```ts
import { filter } from "json-array-filter";
import { createFilterBuilder } from "json-array-filter/builder";

const builder = createFilterBuilder<Person>([
    { name: "surname", label: "Surname", type: "string" },
    { name: "id", type: "number" },
    { name: "address.city", label: "City", type: "string" },
]);

let root = builder.createGroup("or"); // an empty filter matches everything
const surname = builder.createCondition({ field: "surname", value: "Doe" });
root = builder.add(root, root.id, surname);
root = builder.updateCondition(root, surname.id, { operator: "startsWith" });

filter(people, builder.toExpression(root));
```

The filter is a tree of plain, immutable objects. Every edit returns a new root and keeps the ids, so the root can be the state of a component, and undo only needs the earlier roots:

```tsx
const [root, setRoot] = useState(() => builder.createGroup());
const problems = builder.problems(root);

// For each group: its connector, its children and buttons to add more
<button onClick={() => setRoot(builder.add(root, group.id, builder.createCondition()))}>Add</button>

// For each condition: a list of builder.fields, a list of the operators of its field, and a value
<input
    defaultValue={String(condition.value ?? "")}
    onChange={(e) =>
        setRoot(
            builder.updateCondition(root, condition.id, {
                value: builder.parseValue(condition.field, e.target.value),
            }),
        )
    }
/>;
{problems.get(condition.id) === "missing-value" && "Give a value"}
```

- **Fields** have a `type`: `string`, `number`, `boolean`, or an array of them, such as `string[]`. The name is the path of the field with dots. If a key has a dot in it, give the `path` as an array: `{ name: "Version", path: ["app.version"], type: "string" }`. Set `operators` to offer fewer of them or to change their order.
- **Operators** are those of the expressions, plus `isNull` and `isNotNull`. `operatorValues(operator)` tells whether to show no input, one, or a list (`in`).
- **Groups** join all their children with one connector, `"and"` or `"or"`. Put a group inside a group to mix them.
- **Unfinished conditions** are left out of the expression, and `problems` tells why. A value is missing when it is `undefined`. An empty list is a value for `in`, and it matches nothing.
- **Other edits:** `setConnector`, `remove` and `move`, for example for drag and drop.
- **Saving:** store the root as JSON and read it with `builder.load(JSON.parse(text))`, which keeps unfinished conditions too. Or store the expression and read it with `builder.fromExpression(expression)`, which throws if the fields cannot show all of it.

## Test results

The latest results from GitHub Actions, as of 24 December 2026:

- **Unit tests:** all 33 passed on Node.js 22, 24 and 26, on Linux with version 0.1.1 ([run](https://github.com/VPKSoft/json-array-filter/actions/runs/51575520100), commit `88ac833`).
- **Speed test:** passed with 10,000, 100,000 and 1 million objects on Linux, Windows and macOS. All methods returned the same rows in the same order.

The speed test shows, at all three sizes and on all three systems:

- This library was faster than jsonpath-plus, jmespath and sift, and than the matchers of lodash, es-toolkit, Underscore, Remeda and Ramda, on every level.
- A handwritten callback was faster on levels 3 to 5, which use many different fields: with `Array.prototype.filter` 1.3 to 6.8 times. On levels 1, 2, 6 and 7 this library was faster than that, except on level 2 with 1 million objects on Windows.
- es-toolkit and Ramda with a handwritten callback were about as fast or faster in almost every case.

Times for 1 million objects are medians in milliseconds. The number in brackets is relative to this library, so below 1.0x is faster than it. [The comparison](bench/large/README.md) tells how it is measured, and [its results](bench/large/results.md) describe the levels.

| Linux                              |     Level 1 |     Level 2 |      Level 3 |       Level 4 |       Level 5 |     Level 6 |       Level 7 |
| ---------------------------------- | ----------: | ----------: | -----------: | ------------: | ------------: | ----------: | ------------: |
| **json-array-filter**              | 13.6 (1.0x) | 30.7 (1.0x) |   125 (1.0x) |    127 (1.0x) |    279 (1.0x) | 52.7 (1.0x) |   76.4 (1.0x) |
| remeda, matchers                   |  118 (8.7x) |  188 (6.1x) |   194 (1.5x) |    140 (1.1x) |    365 (1.3x) | 87.2 (1.7x) |    107 (1.4x) |
| lodash, matchers                   | 18.1 (1.3x) |  183 (5.9x) |   533 (4.2x) |    635 (5.0x) |  1,442 (5.2x) |  269 (5.1x) |    289 (3.8x) |
| jmespath                           | 76.4 (5.6x) |  216 (7.0x) |   377 (3.0x) |    473 (3.7x) |    983 (3.5x) |  258 (4.9x) |    307 (4.0x) |
| sift                               | 82.8 (6.1x) |  286 (9.3x) |   809 (6.4x) |  1,019 (8.1x) | 3,644 (13.1x) |  216 (4.1x) |    233 (3.1x) |
| jsonpath-plus                      | 473 (34.7x) | 735 (23.9x) | 1,111 (8.9x) | 1,298 (10.2x) |  2,498 (9.0x) | 657 (12.5x) | 1,059 (13.9x) |
| `Array.prototype.filter`, callback | 19.8 (1.5x) | 43.7 (1.4x) |  70.5 (0.6x) |   69.3 (0.5x) |   87.8 (0.3x) | 84.7 (1.6x) |    106 (1.4x) |
| es-toolkit, callback               | 13.7 (1.0x) |   23 (0.7x) |    39 (0.3x) |   54.1 (0.4x) |   79.3 (0.3x) | 39.8 (0.8x) |   64.1 (0.8x) |

| Windows                            |     Level 1 |     Level 2 |      Level 3 |       Level 4 |       Level 5 |     Level 6 |       Level 7 |
| ---------------------------------- | ----------: | ----------: | -----------: | ------------: | ------------: | ----------: | ------------: |
| **json-array-filter**              | 9.46 (1.0x) | 58.5 (1.0x) |   134 (1.0x) |    133 (1.0x) |    311 (1.0x) | 60.8 (1.0x) |     72 (1.0x) |
| remeda, matchers                   | 120 (12.7x) |  200 (3.4x) |   225 (1.7x) |    165 (1.2x) |    415 (1.3x) |  105 (1.7x) |    124 (1.7x) |
| lodash, matchers                   | 17.7 (1.9x) |  214 (3.7x) |   629 (4.7x) |    794 (6.0x) |  1,637 (5.3x) |  284 (4.7x) |    328 (4.6x) |
| jmespath                           | 85.8 (9.1x) |  253 (4.3x) |   418 (3.1x) |    656 (4.9x) |  1,103 (3.5x) |  283 (4.7x) |    357 (5.0x) |
| sift                               | 87.2 (9.2x) |  355 (6.1x) |   889 (6.6x) |  1,207 (9.1x) | 4,272 (13.7x) |  249 (4.1x) |    262 (3.6x) |
| jsonpath-plus                      | 648 (68.6x) | 988 (16.9x) | 1,305 (9.7x) | 1,910 (14.4x) |  2,963 (9.5x) | 854 (14.0x) | 1,220 (16.9x) |
| `Array.prototype.filter`, callback |   16 (1.7x) | 51.9 (0.9x) |  89.5 (0.7x) |   80.9 (0.6x) |    106 (0.3x) |  104 (1.7x) |    120 (1.7x) |
| es-toolkit, callback               | 9.56 (1.0x) | 20.4 (0.3x) |  43.8 (0.3x) |   58.8 (0.4x) |   85.9 (0.3x) | 34.9 (0.6x) |   56.9 (0.8x) |

| macOS                              |     Level 1 |     Level 2 |      Level 3 |       Level 4 |       Level 5 |     Level 6 |       Level 7 |
| ---------------------------------- | ----------: | ----------: | -----------: | ------------: | ------------: | ----------: | ------------: |
| **json-array-filter**              | 9.23 (1.0x) | 23.8 (1.0x) |   125 (1.0x) |   94.1 (1.0x) |    224 (1.0x) | 50.8 (1.0x) |   59.6 (1.0x) |
| remeda, matchers                   | 111 (12.0x) |  184 (7.8x) |   214 (1.7x) |    198 (2.1x) |    375 (1.7x) | 80.5 (1.6x) |    114 (1.9x) |
| lodash, matchers                   | 19.6 (2.1x) |  175 (7.4x) |   462 (3.7x) |    609 (6.5x) |  1,064 (4.7x) |  270 (5.3x) |    322 (5.4x) |
| jmespath                           | 73.1 (7.9x) | 327 (13.8x) |   460 (3.7x) |    456 (4.8x) |  1,024 (4.6x) |  258 (5.1x) |    352 (5.9x) |
| sift                               | 72.7 (7.9x) | 286 (12.0x) |   753 (6.0x) | 1,438 (15.3x) | 3,426 (15.3x) |  259 (5.1x) |    285 (4.8x) |
| jsonpath-plus                      | 425 (46.1x) | 974 (41.0x) | 1,051 (8.4x) | 1,019 (10.8x) | 3,098 (13.8x) | 534 (10.5x) | 1,315 (22.1x) |
| `Array.prototype.filter`, callback | 22.8 (2.5x) | 53.4 (2.2x) |  73.7 (0.6x) |     70 (0.7x) |   94.9 (0.4x) | 77.9 (1.5x) |    113 (1.9x) |
| es-toolkit, callback               | 6.67 (0.7x) |   19 (0.8x) |  46.6 (0.4x) |   55.8 (0.6x) |   70.8 (0.3x) | 30.4 (0.6x) |   49.9 (0.8x) |

Linux and Windows are from [this run](https://github.com/VPKSoft/json-array-filter/actions/runs/51565223275) (commit `f76711d`). It got no macOS runner, so macOS is from [a later run](https://github.com/VPKSoft/json-array-filter/actions/runs/51568430940) (commit `fa5b640`). Both ran on 24 December 2026 with version 0.1.0 on Node.js 26.15, and the filtering code is the same in 0.1.1. The runners are shared and differ in hardware, so the times are noisy: compare the methods within one table, not the systems with each other. The results in `bench/large`, which include 10 million objects, were measured on a desktop PC and are not from these runs.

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

## Versioning

The package follows [Semantic Versioning](https://semver.org), and [the changelog](CHANGELOG.md) lists the changes of each version.

| Change                                             | From 1.0.0 on | Before 1.0.0 |
| -------------------------------------------------- | ------------- | ------------ |
| Breaking: code or saved filters may need an update | `major`       | `minor`      |
| New feature                                        | `minor`       | `minor`      |
| Bug fix or faster code                             | `patch`       | `patch`      |

These can break: the exports and types of `json-array-filter` and `json-array-filter/builder`, what an expression matches, saved expressions and builder filters, and the supported Node.js versions.

## Publish

npm only accepts a trusted publisher for a package that already exists, so the first version is published by hand:

1. Run `npm login` and `npm publish`. It lints, type checks, builds and tests the package first.
2. Tag that commit with `git tag v0.1.0` and `git push origin v0.1.0`. Do not make a GitHub release for it, as that would try to publish the same version again.
3. On npmjs.com, open the package's Settings > Trusted publishing and add GitHub Actions with the user `VPKSoft`, the repository `json-array-filter`, the workflow `npm-publish.yml` and the environment `npm`. Allow `npm publish`. The setup expires if nothing is published with it within 2 days, so do this just before the next release.

For every later version:

1. On a new branch, run `npm version patch`, `npm version minor` or `npm version major`. It updates `package.json` and `package-lock.json` and moves the changes under "Unreleased" in `CHANGELOG.md` under the new version. It makes no commit or tag.
2. Commit, and merge the pull request to `main`.
3. Publish a GitHub release from `main` with the new tag, for example `v0.2.0`. The workflow checks that the tag, `package.json` and `CHANGELOG.md` have the same version, and publishes to npm.

## License

[MIT](LICENSE)

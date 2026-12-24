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

# JSON array filter

Filters arrays of JSON objects with a typed expression that is compiled into plain closures. It uses no `eval` or `new Function`, so it works under a strict Content Security Policy, and it has no runtime dependencies.

```ts
import { compile, filter, type Expression } from "./src/index.js";

const expression: Expression<Person> = [
    {
        id: { gt: 1 },
        address: { city: { eq: "Othertown" } },
        surname: [{ eq: "Doe" }, "or", { eq: "Smith" }],
    },
    "or",
    { id: 1, address: { city: { eq: "Anytown" } } },
];

filter(people, expression);          // compiles once, then reuses the predicate
people.filter(compile(expression));  // or keep the predicate yourself
```

Annotate the constant with `Expression<Person>` (or add `as const`). Without that, TypeScript widens `"or"` to `string` and rejects it.

## Expressions

- Fields in one object must all match. A bare value means equality.
- Arrays join conditions with `"and"` and `"or"`. `"and"` binds tighter; nest arrays to group: `[[a, "or", b], "and", c]`.
- `eq`, `ne`, `in` work on any plain value; `gt`, `gte`, `lt`, `lte` on numbers and strings; `contains`, `startsWith`, `endsWith` on strings. `contains` also finds a plain value in an array field.
- Comparisons never convert types: `{ gt: 0 }` does not match `"10"` or `null`.
- A missing property counts as `null`, so `ne` matches it.
- `{}` matches everything. A malformed expression throws `FilterExpressionError` with the path of the problem.
- If a data field is named like an operator, use the long form: `{ in: { eq: 5 } }`.

`filter` memoizes by the identity of the expression object, so do not change an expression after using it.

Conditions on objects inside an array field are not supported.

## Commands

`npm install`, then `npm test` or `npm run bench`. `npm run bench:large` compares this library with lodash, es-toolkit, Underscore, Remeda, Ramda, jsonpath-plus, jmespath and sift on 10,000 to 10 million objects; see [the comparison](bench/large/README.md). Those libraries and `mingo` are only used by the benchmarks.

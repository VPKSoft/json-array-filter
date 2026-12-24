import {
    compile,
    type Expression,
    FilterExpressionError,
    filter,
} from "../src";

/** Returns the FilterExpressionError that `run` throws. */
const thrownBy = (run: () => unknown): FilterExpressionError => {
    try {
        run();
    } catch (error) {
        expect(error).toBeInstanceOf(FilterExpressionError);
        return error as FilterExpressionError;
    }
    throw new Error("Expected a FilterExpressionError");
};

type Address = { street: string; city: string; code: number };
type Person = { id: number; name: string; surname: string; address: Address };

const people: Person[] = [
    {
        id: 1,
        name: "John",
        surname: "Smith",
        address: { street: "123 Main St", city: "Anytown", code: 50100 },
    },
    {
        id: 2,
        name: "Jane",
        surname: "Doe",
        address: { street: "456 Elm St", city: "Othertown", code: 50100 },
    },
    {
        id: 3,
        name: "Bob",
        surname: "Doe",
        address: { street: "123 Main St", city: "Anytown", code: 50670 },
    },
];
const ids = (expression: Expression<Person>) => {
    return filter(people, expression).map((p) => p.id);
};

test("the original example", () => {
    const expression: Expression<Person> = [
        {
            id: { gt: 1 },
            address: { city: { eq: "Othertown" } },
            surname: [{ eq: "Doe" }, "or", { eq: "Smith" }],
        },
        "or",
        { id: 1, address: { city: { eq: "Anytown" } } },
    ];
    expect(filter(people, expression)).toStrictEqual([people[0], people[1]]);
    expect(people.filter(compile(expression))).toStrictEqual([
        people[0],
        people[1],
    ]);
});

test("operators", () => {
    expect(ids({ id: { gt: 2 } })).toStrictEqual([3]);
    expect(ids({ id: { gte: 2 } })).toStrictEqual([2, 3]);
    expect(ids({ id: { lt: 2 } })).toStrictEqual([1]);
    expect(ids({ id: { lte: 2 } })).toStrictEqual([1, 2]);
    expect(ids({ id: { gt: 1, lt: 3 } })).toStrictEqual([2]);
    expect(ids({ id: { ne: 2 } })).toStrictEqual([1, 3]);
    expect(ids({ id: { in: [1, 3] } })).toStrictEqual([1, 3]);
    expect(ids({ name: { contains: "o" } })).toStrictEqual([1, 3]);
    expect(ids({ name: { startsWith: "J" } })).toStrictEqual([1, 2]);
    expect(ids({ address: { street: { endsWith: "Main St" } } })).toStrictEqual(
        [1, 3],
    );
    expect(ids({ name: { gt: "Bob" } })).toStrictEqual([1, 2]);
});

const matches = (value: unknown, pattern: string) => {
    return compile<any>({ v: { like: pattern } })({ v: value });
};

test("like", () => {
    expect(ids({ surname: { like: "Sm%" } })).toStrictEqual([1]);
    expect(ids({ name: { like: "J__n" } })).toStrictEqual([1]);
    expect(ids({ address: { street: { like: "%Main%" } } })).toStrictEqual([
        1, 3,
    ]);

    const cases: [value: unknown, pattern: string, expected: boolean][] = [
        ["abc", "abc", true],
        ["abcd", "abc", false],
        ["Abc", "abc%", false],
        ["", "", true],
        ["", "%", true],
        ["", "_", false],
        ["a", "", false],
        ["abc", "%%", true],
        ["abc", "%b%", true],
        ["abc", "a%c", true],
        ["aba", "ab%ba", false],
        ["abba", "ab%ba", true],
        ["a1b2c", "a%b%c", true],
        ["ab", "a%b%b", false],
        ["abab", "%ab%ab%", true],
        ["aba", "%ab%ab%", false],
        ["abc", "_%_%_", true],
        ["ab", "_%_%_", false],
        ["aab", "%a_", true],
        ["one\ntwo", "one%two", true],
        ["a\nb", "a_b", true],
        ["a😀b", "a_b", true],
        ["a😀b", "a__b", false],
        ["😀😀x", "%_x", true],
        // Regular expression characters are plain text.
        ["abc", "a.c", false],
        ["a.c", "a.c", true],
        ["(a+)[b]$", "(a+)%$", true],
        // Escapes.
        ["100%", "100\\%", true],
        ["1000", "100\\%", false],
        ["a_b", "a\\__", true],
        ["axb", "a\\__", false],
        ["a\\b", "a\\\\b", true],
        // Only strings match.
        [null, "%", false],
        [undefined, "%", false],
        [5, "5", false],
        [["a"], "%a%", false],
    ];
    for (const [value, pattern, expected] of cases) {
        expect([value, pattern, matches(value, pattern)]).toStrictEqual([
            value,
            pattern,
            expected,
        ]);
    }
});

test("like agrees with a regular expression on all short patterns", () => {
    const words = (alphabet: string[], length: number): string[] => {
        return length === 0
            ? [""]
            : words(alphabet, length - 1).flatMap((w) =>
                  w.length === length - 1
                      ? [w, ...alphabet.map((c) => w + c)]
                      : [w],
              );
    };
    const values = words(["a", "b"], 5);
    const wrong: string[] = [];
    for (const pattern of words(["a", "b", "%", "_"], 5)) {
        const test = compile<string>({ like: pattern });
        const regex = new RegExp(
            `^${pattern.replaceAll("%", ".*").replaceAll("_", ".")}$`,
        );
        for (const value of values) {
            if (test(value) !== regex.test(value))
                wrong.push(`${value} like ${pattern}`);
        }
    }
    expect(wrong).toStrictEqual([]);
});

test("like stays fast with many wildcards", () => {
    const value = "a".repeat(5000);
    const start = performance.now();
    expect(matches(value, `${"%a".repeat(30)}%b`)).toBe(false);
    expect(matches(value, `${"%a_".repeat(30)}%b`)).toBe(false);
    expect(performance.now() - start).toBeLessThan(1000);
});

test('"and" binds tighter than "or", and nesting groups', () => {
    expect(
        ids([{ id: 1 }, "or", { id: 2 }, "and", { name: "Bob" }]),
    ).toStrictEqual([1]);
    expect(
        ids([[{ id: 1 }, "or", { id: 2 }], "and", { name: "Bob" }]),
    ).toStrictEqual([]);
    expect(ids([{ id: 1 }, "or", { id: 2 }, "or", { id: 3 }])).toStrictEqual([
        1, 2, 3,
    ]);
});

test("more than three fields", () => {
    const all = {
        id: 3,
        name: "Bob",
        surname: "Doe",
        address: { code: 50670 },
    };
    expect(ids(all)).toStrictEqual([3]);
    expect(ids({ ...all, address: { code: 1 } })).toStrictEqual([]);
});

test("an empty object matches everything", () => {
    expect(ids({})).toStrictEqual([1, 2, 3]);
});

test("missing and null values", () => {
    type Row = { n?: number | null; a?: { b: string } | null };
    const rows: Row[] = [{}, { n: null, a: null }, { n: 0, a: { b: "x" } }];
    expect(filter(rows, { n: { gt: -1 } })).toStrictEqual([rows[2]]);
    expect(filter(rows, { a: { b: "x" } })).toStrictEqual([rows[2]]);
    expect(filter(rows, { a: { b: { ne: "x" } } })).toStrictEqual([
        rows[0],
        rows[1],
    ]);
    expect(filter(rows, { n: null })).toStrictEqual([rows[0], rows[1]]);
    expect(filter(rows, { n: { ne: null } })).toStrictEqual([rows[2]]);
    expect(filter(rows, { n: { in: [null, 5] } })).toStrictEqual([
        rows[0],
        rows[1],
    ]);
});

test("ordering does not coerce types", () => {
    const rows: any[] = [{ v: "10" }, { v: 10 }, { v: true }];
    expect(filter(rows, { v: { gt: 0 } })).toStrictEqual([rows[1]]);
});

test("arrays: plain items and array-valued fields", () => {
    expect(filter([1, 5, 9], [{ lt: 2 }, "or", { gt: 8 }])).toStrictEqual([
        1, 9,
    ]);
    const rows = [{ tags: ["a", "b"] }, { tags: ["ab"] }];
    expect(filter(rows, { tags: { contains: "a" } })).toStrictEqual([rows[0]]);
});

test("connector words and operator names as data", () => {
    const rows = [{ w: "and" }, { w: "or" }, { w: "x" }];
    expect(filter(rows, { w: ["and", "or", "or"] })).toStrictEqual([
        rows[0],
        rows[1],
    ]);
    const named = [{ in: 5 }, { in: 6 }];
    expect(filter(named, { in: { eq: 5 } })).toStrictEqual([named[0]]);
});

test("expressions survive a JSON round trip", () => {
    const text = JSON.stringify([{ id: { gt: 2 } }, "or", { name: "John" }]);
    expect(ids(JSON.parse(text))).toStrictEqual([1, 3]);
});

test("malformed expressions are rejected with a path", () => {
    const bad = (expression: unknown, path: string) => {
        return expect(
            thrownBy(() => compile<any>(expression as any)),
        ).toMatchObject({
            name: "FilterExpressionError",
            path,
        });
    };
    bad([], "expression");
    bad([{ id: 1 }, "or"], "expression");
    bad([{ id: 1 }, { id: 2 }], "expression[1]");
    bad({ id: { gt: 1, city: "x" } }, "expression.id");
    bad({ id: { gt: null } }, "expression.id.gt");
    bad({ id: { in: 5 } }, "expression.id.in");
    bad({ id: { eq: [1] } }, "expression.id.eq");
    bad({ name: { like: 5 } }, "expression.name.like");
    bad({ name: { like: "a\\" } }, "expression.name.like");
});

test("the types catch mistakes", () => {
    // Never called: this only has to compile.
    void (() => {
        // @ts-expect-error unknown field
        compile<Person>({ nope: 1 });
        // @ts-expect-error wrong operand type
        compile<Person>({ id: { gt: "1" } });
        // @ts-expect-error string operator on a number
        compile<Person>({ id: { startsWith: "1" } });
        // @ts-expect-error string operator on a number
        compile<Person>({ id: { like: "1%" } });
        // @ts-expect-error unknown nested field
        compile<Person>({ address: { town: "x" } });
    });
});

test("deep paths of every length", () => {
    type Deep = {
        v?: number;
        a?: {
            v?: number;
            b?: {
                v?: number;
                c?: {
                    v?: number;
                    d?: { v?: number; e?: { v?: number } | null };
                };
            };
        } | null;
    };
    const full: Deep = {
        v: 1,
        a: { v: 1, b: { v: 1, c: { v: 1, d: { v: 1, e: { v: 1 } } } } },
    };
    const cut: Deep[] = [
        {},
        { a: null },
        { a: {} },
        { a: { b: {} } },
        { a: { b: { c: {} } } },
        { a: { b: { c: { d: {} } } } },
        { a: { b: { c: { d: { e: null } } } } },
    ];
    const wrap = (condition: object, depth: number) => {
        return ["a", "b", "c", "d", "e"]
            .slice(0, depth)
            .reduceRight<object>(
                (inner, key) => ({ [key]: inner }),
                condition,
            ) as Expression<Deep>;
    };
    for (let depth = 0; depth <= 5; depth++) {
        expect(filter([full, ...cut], wrap({ v: 1 }, depth))).toStrictEqual([
            full,
        ]);
        expect(
            filter([full, ...cut], wrap({ v: { gt: 1 } }, depth)),
        ).toStrictEqual([]);
        expect(filter([full, ...cut], wrap({ v: null }, depth))).toStrictEqual(
            cut,
        );
        expect(filter([full, ...cut], wrap({}, depth)).length).toBe(8);
    }
    expect(
        thrownBy(() =>
            compile(wrap({ v: { gt: null } }, 5) as Expression<unknown>),
        ),
    ).toMatchObject({ path: "expression.a.b.c.d.e.v.gt" });
});

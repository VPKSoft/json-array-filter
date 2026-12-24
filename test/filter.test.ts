import assert from "node:assert/strict";
import { test } from "node:test";
import { compile, filter, FilterExpressionError, type Expression } from "../src/index.js";

type Address = { street: string; city: string; code: number };
type Person = { id: number; name: string; surname: string; address: Address };

const people: Person[] = [
    { id: 1, name: "John", surname: "Smith", address: { street: "123 Main St", city: "Anytown", code: 50100 } },
    { id: 2, name: "Jane", surname: "Doe", address: { street: "456 Elm St", city: "Othertown", code: 50100 } },
    { id: 3, name: "Bob", surname: "Doe", address: { street: "123 Main St", city: "Anytown", code: 50670 } },
];
const ids = (expression: Expression<Person>) => filter(people, expression).map((p) => p.id);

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
    assert.deepEqual(filter(people, expression), [people[0], people[1]]);
    assert.deepEqual(people.filter(compile(expression)), [people[0], people[1]]);
});

test("operators", () => {
    assert.deepEqual(ids({ id: { gt: 2 } }), [3]);
    assert.deepEqual(ids({ id: { gte: 2 } }), [2, 3]);
    assert.deepEqual(ids({ id: { lt: 2 } }), [1]);
    assert.deepEqual(ids({ id: { lte: 2 } }), [1, 2]);
    assert.deepEqual(ids({ id: { gt: 1, lt: 3 } }), [2]);
    assert.deepEqual(ids({ id: { ne: 2 } }), [1, 3]);
    assert.deepEqual(ids({ id: { in: [1, 3] } }), [1, 3]);
    assert.deepEqual(ids({ name: { contains: "o" } }), [1, 3]);
    assert.deepEqual(ids({ name: { startsWith: "J" } }), [1, 2]);
    assert.deepEqual(ids({ address: { street: { endsWith: "Main St" } } }), [1, 3]);
    assert.deepEqual(ids({ name: { gt: "Bob" } }), [1, 2]);
});

test('"and" binds tighter than "or", and nesting groups', () => {
    assert.deepEqual(ids([{ id: 1 }, "or", { id: 2 }, "and", { name: "Bob" }]), [1]);
    assert.deepEqual(ids([[{ id: 1 }, "or", { id: 2 }], "and", { name: "Bob" }]), []);
    assert.deepEqual(ids([{ id: 1 }, "or", { id: 2 }, "or", { id: 3 }]), [1, 2, 3]);
});

test("more than three fields", () => {
    const all = { id: 3, name: "Bob", surname: "Doe", address: { code: 50670 } };
    assert.deepEqual(ids(all), [3]);
    assert.deepEqual(ids({ ...all, address: { code: 1 } }), []);
});

test("an empty object matches everything", () => {
    assert.deepEqual(ids({}), [1, 2, 3]);
});

test("missing and null values", () => {
    type Row = { n?: number | null; a?: { b: string } | null };
    const rows: Row[] = [{}, { n: null, a: null }, { n: 0, a: { b: "x" } }];
    assert.deepEqual(filter(rows, { n: { gt: -1 } }), [rows[2]]);
    assert.deepEqual(filter(rows, { a: { b: "x" } }), [rows[2]]);
    assert.deepEqual(filter(rows, { a: { b: { ne: "x" } } }), [rows[0], rows[1]]);
    assert.deepEqual(filter(rows, { n: null }), [rows[0], rows[1]]);
    assert.deepEqual(filter(rows, { n: { ne: null } }), [rows[2]]);
    assert.deepEqual(filter(rows, { n: { in: [null, 5] } }), [rows[0], rows[1]]);
});

test("ordering does not coerce types", () => {
    const rows: any[] = [{ v: "10" }, { v: 10 }, { v: true }];
    assert.deepEqual(filter(rows, { v: { gt: 0 } }), [rows[1]]);
});

test("arrays: plain items and array-valued fields", () => {
    assert.deepEqual(filter([1, 5, 9], [{ lt: 2 }, "or", { gt: 8 }]), [1, 9]);
    const rows = [{ tags: ["a", "b"] }, { tags: ["ab"] }];
    assert.deepEqual(filter(rows, { tags: { contains: "a" } }), [rows[0]]);
});

test("connector words and operator names as data", () => {
    const rows = [{ w: "and" }, { w: "or" }, { w: "x" }];
    assert.deepEqual(filter(rows, { w: ["and", "or", "or"] }), [rows[0], rows[1]]);
    const named = [{ in: 5 }, { in: 6 }];
    assert.deepEqual(filter(named, { in: { eq: 5 } }), [named[0]]);
});

test("expressions survive a JSON round trip", () => {
    const text = JSON.stringify([{ id: { gt: 2 } }, "or", { name: "John" }]);
    assert.deepEqual(ids(JSON.parse(text)), [1, 3]);
});

test("malformed expressions are rejected with a path", () => {
    const bad = (expression: unknown, path: string) =>
        assert.throws(
            () => compile<any>(expression as any),
            (e) => e instanceof FilterExpressionError && e.path === path,
        );
    bad([], "expression");
    bad([{ id: 1 }, "or"], "expression");
    bad([{ id: 1 }, { id: 2 }], "expression[1]");
    bad({ id: { gt: 1, city: "x" } }, "expression.id");
    bad({ id: { gt: null } }, "expression.id.gt");
    bad({ id: { in: 5 } }, "expression.id.in");
    bad({ id: { eq: [1] } }, "expression.id.eq");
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
        // @ts-expect-error unknown nested field
        compile<Person>({ address: { town: "x" } });
    });
});

test("deep paths of every length", () => {
    type Deep = { v?: number; a?: { v?: number; b?: { v?: number; c?: { v?: number; d?: { v?: number; e?: { v?: number } | null } } } } | null };
    const full: Deep = { v: 1, a: { v: 1, b: { v: 1, c: { v: 1, d: { v: 1, e: { v: 1 } } } } } };
    const cut: Deep[] = [{}, { a: null }, { a: {} }, { a: { b: {} } }, { a: { b: { c: {} } } }, { a: { b: { c: { d: {} } } } }, { a: { b: { c: { d: { e: null } } } } }];
    const wrap = (condition: object, depth: number) =>
        ["a", "b", "c", "d", "e"].slice(0, depth).reduceRight<object>((inner, key) => ({ [key]: inner }), condition) as Expression<Deep>;
    for (let depth = 0; depth <= 5; depth++) {
        assert.deepEqual(filter([full, ...cut], wrap({ v: 1 }, depth)), [full]);
        assert.deepEqual(filter([full, ...cut], wrap({ v: { gt: 1 } }, depth)), []);
        assert.deepEqual(filter([full, ...cut], wrap({ v: null }, depth)), cut);
        assert.equal(filter([full, ...cut], wrap({}, depth)).length, 8);
    }
    assert.throws(() => compile(wrap({ v: { gt: null } }, 5) as Expression<unknown>), { path: "expression.a.b.c.d.e.v.gt" });
});

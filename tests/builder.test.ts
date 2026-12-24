import {
    compile,
    type Expression,
    FilterExpressionError,
    filter,
} from "../src";
import {
    createFilterBuilder,
    type FilterBuilder,
    type FilterGroup,
    type FilterNode,
    type FilterOperator,
    operatorValues,
} from "../src/builder";

type Person = {
    id: number;
    surname: string | null;
    active: boolean;
    tags: string[];
    address: { city: string; code?: number };
    in: number;
};

const builder = createFilterBuilder<Person>([
    { name: "surname", label: "Last name", type: "string" },
    { name: "id", type: "number" },
    { name: "active", type: "boolean" },
    { name: "tags", type: "string[]" },
    { name: "address.city", type: "string" },
    { name: "address.code", type: "number" },
    { name: "in", type: "number" },
]);
const { createCondition, createGroup } = builder;

const people: Person[] = [
    {
        id: 1,
        surname: "Smith",
        active: true,
        tags: ["a"],
        address: { city: "Anytown", code: 50100 },
        in: 5,
    },
    {
        id: 2,
        surname: "Doe",
        active: false,
        tags: ["a", "b"],
        address: { city: "Othertown", code: 50100 },
        in: 6,
    },
    {
        id: 3,
        surname: null,
        active: true,
        tags: [],
        address: { city: "Anytown" },
        in: 7,
    },
];
const ids = (root: FilterGroup) => {
    return filter(people, builder.toExpression(root)).map((p) => p.id);
};

/** The filter without its ids, to compare the structure. */
const shape = (node: FilterNode): unknown => {
    return node.type === "group"
        ? [node.connector, ...node.children.map(shape)]
        : [node.field, node.operator, node.value];
};

test("builds a filter step by step", () => {
    let root = createGroup();
    expect(builder.toExpression(root)).toStrictEqual({});
    expect(ids(root)).toStrictEqual([1, 2, 3]);

    const city = createCondition({ field: "address.city", value: "Anytown" });
    root = builder.add(root, root.id, city);
    expect(builder.toExpression(root)).toStrictEqual({
        address: { city: { eq: "Anytown" } },
    });
    expect(ids(root)).toStrictEqual([1, 3]);

    const group = createGroup("or");
    root = builder.add(root, root.id, group, 0);
    const smith = createCondition({ field: "surname", value: "Smith" });
    const high = createCondition({ field: "id", operator: "gt", value: 5 });
    root = builder.add(root, group.id, smith);
    root = builder.add(root, group.id, high);
    expect(builder.toExpression(root)).toStrictEqual([
        [{ surname: { eq: "Smith" } }, "or", { id: { gt: 5 } }],
        "and",
        { address: { city: { eq: "Anytown" } } },
    ]);
    expect(ids(root)).toStrictEqual([1]);

    root = builder.updateCondition(root, high.id, { value: 2 });
    expect(ids(root)).toStrictEqual([1, 3]);
    root = builder.setConnector(root, group.id, "and");
    expect(ids(root)).toStrictEqual([]);
    root = builder.remove(root, smith.id);
    expect(ids(root)).toStrictEqual([3]);
    root = builder.remove(root, group.id);
    expect(ids(root)).toStrictEqual([1, 3]);
});

test("an edit keeps the old state and everything outside the edited branch", () => {
    const inner = createCondition({ field: "id", value: 1 });
    const left = createGroup("or", [inner]);
    const right = createGroup("or", [createCondition()]);
    const root = createGroup("and", [left, right]);
    const before = structuredClone(root);

    const next = builder.updateCondition(root, inner.id, { value: 2 });
    expect(root).toStrictEqual(before);
    expect(next.id).toBe(root.id);
    expect(next.children[0]).not.toBe(left);
    expect(next.children[0]!.id).toBe(left.id);
    expect(next.children[1]).toBe(right);
});

test("moving nodes", () => {
    const [a, b, c] = [1, 2, 3].map((value) =>
        createCondition({ field: "id", value }),
    ) as [FilterNode, FilterNode, FilterNode];
    const group = createGroup("or", [c]);
    const root = createGroup("and", [a, b, group]);

    expect(builder.move(root, a.id, root.id, 1).children).toStrictEqual([
        b,
        a,
        group,
    ]);
    expect(shape(builder.move(root, a.id, group.id, 0))).toStrictEqual([
        "and",
        ["id", "eq", 2],
        ["or", ["id", "eq", 1], ["id", "eq", 3]],
    ]);
    expect(() => builder.move(root, group.id, group.id)).toThrow("itself");
    expect(() => builder.move(root, root.id, group.id)).toThrow("itself");
});

test("unfinished conditions are reported and left out", () => {
    const empty = createCondition();
    const wrong = createCondition({ field: "id", value: "5" });
    const pattern = createCondition({
        field: "surname",
        operator: "like",
        value: "100\\",
    });
    const root = createGroup("or", [
        empty,
        wrong,
        pattern,
        createGroup(),
        createCondition({ field: "id", value: 2 }),
    ]);
    expect([...builder.problems(root)]).toStrictEqual([
        [empty.id, "missing-value"],
        [wrong.id, "invalid-value"],
        [pattern.id, "invalid-value"],
    ]);
    expect(builder.toExpression(root)).toStrictEqual({ id: { eq: 2 } });
});

test("changing the field or the operator keeps the value only when it fits", () => {
    const condition = createCondition({ field: "surname", value: "Doe" });
    const root = createGroup("and", [condition]);
    const after = (changes: Parameters<typeof createCondition>[0]) => {
        const next = builder.updateCondition(root, condition.id, changes!);
        return shape(next.children[0]!);
    };
    expect(after({ field: "address.city" })).toStrictEqual([
        "address.city",
        "eq",
        "Doe",
    ]);
    expect(after({ field: "id" })).toStrictEqual(["id", "eq", undefined]);
    expect(after({ field: "tags" })).toStrictEqual(["tags", "contains", "Doe"]);
    expect(after({ operator: "in" })).toStrictEqual(["surname", "in", ["Doe"]]);
    expect(after({ operator: "isNull" })).toStrictEqual([
        "surname",
        "isNull",
        undefined,
    ]);
    expect(after({ field: "id", value: 3 })).toStrictEqual(["id", "eq", 3]);
    expect(after({ value: undefined })).toStrictEqual([
        "surname",
        "eq",
        undefined,
    ]);

    const many = createCondition({ operator: "in", value: ["a", "b"] });
    const next = builder.updateCondition(createGroup("and", [many]), many.id, {
        operator: "ne",
    });
    expect(shape(next.children[0]!)).toStrictEqual(["surname", "ne", "a"]);
});

test("reading the text of an input", () => {
    expect(builder.parseValue("id", " 12.5 ")).toBe(12.5);
    expect(builder.parseValue("id", "-")).toBeUndefined();
    expect(builder.parseValue("id", " ")).toBeUndefined();
    expect(builder.parseValue("id", "Infinity")).toBeUndefined();
    expect(builder.parseValue("active", "false")).toBe(false);
    expect(builder.parseValue("active", "")).toBeUndefined();
    expect(builder.parseValue("surname", "12")).toBe("12");
    expect(builder.parseValue("surname", "")).toBeUndefined();
    expect(builder.parseValue("tags", " a")).toBe(" a");
});

test("an expression becomes an editable filter", () => {
    const expression: Expression<Person> = [
        {
            id: { gt: 1, lt: 9 },
            address: { city: { eq: "Othertown" }, code: 50100 },
            surname: [{ eq: "Doe" }, "or", { ne: null }],
        },
        "or",
        { id: 1 },
        "and",
        { in: { eq: 5 } },
    ];
    const root = builder.fromExpression(expression);
    expect(shape(root)).toStrictEqual([
        "or",
        [
            "and",
            ["id", "gt", 1],
            ["id", "lt", 9],
            ["address.city", "eq", "Othertown"],
            ["address.code", "eq", 50100],
            [
                "or",
                ["surname", "eq", "Doe"],
                ["surname", "isNotNull", undefined],
            ],
        ],
        ["and", ["id", "eq", 1], ["in", "eq", 5]],
    ]);
    expect(ids(root)).toStrictEqual([1, 2]);
});

test("parts that match everything keep their meaning", () => {
    const read = (expression: Expression<Person>) => {
        return shape(builder.fromExpression(expression));
    };
    expect(read({})).toStrictEqual(["and"]);
    expect(read([{}, "or", { id: 1 }])).toStrictEqual(["and"]);
    expect(read([{ address: {} }, "and", { id: 1 }])).toStrictEqual([
        "and",
        ["id", "eq", 1],
    ]);
});

test("expressions that the fields cannot show are rejected", () => {
    const loose = builder as FilterBuilder<any>;
    for (const expression of [
        { other: 1 },
        { id: "1" },
        { address: null },
        { id: { contains: 1 } },
        { id: { gt: null } },
        [{ id: 1 }, "xor", { id: 2 }],
    ] as Expression<any>[]) {
        expect(() => loose.fromExpression(expression)).toThrow(
            FilterExpressionError,
        );
    }
});

test("fields with a path, and items that are plain values", () => {
    const special = createFilterBuilder([
        { name: "Version", path: ["app.version"], type: "string" },
        { name: "Prototype", path: ["__proto__"], type: "number" },
    ]);
    const root = special.createGroup("and", [
        special.createCondition({ value: "1.0" }),
    ]);
    expect(special.toExpression(root)).toStrictEqual({
        "app.version": { eq: "1.0" },
    });
    const own = special.createGroup("and", [
        special.createCondition({ field: "Prototype", value: 1 }),
    ]);
    expect(JSON.stringify(special.toExpression(own))).toBe(
        '{"__proto__":{"eq":1}}',
    );

    const plain = createFilterBuilder<number>([
        { name: "Value", path: [], type: "number" },
    ]);
    const above = plain.fromExpression([{ gt: 1 }, "and", { ne: 3 }]);
    expect(filter([1, 2, 3], plain.toExpression(above))).toStrictEqual([2]);
});

test("saving and loading", () => {
    const root = createGroup("or", [
        createCondition(),
        createCondition({ field: "id", operator: "in", value: [1, null] }),
        createGroup("and", [createCondition({ operator: "isNull" })]),
    ]);
    const loaded = builder.load(JSON.parse(JSON.stringify(root)));
    expect(loaded).toEqual(root);
    expect(builder.toExpression(loaded)).toStrictEqual(
        builder.toExpression(root),
    );

    // A field that has been removed since is reported instead of losing the whole filter.
    const old = { type: "condition", id: "x", field: "old", operator: "eq" };
    const group = { type: "group", id: "g", connector: "and" };
    const outdated = builder.load({ ...group, children: [old] });
    expect(builder.problems(outdated).get("x")).toBe("unknown-field");

    for (const saved of [
        null,
        old,
        group,
        { ...group, connector: "xor", children: [] },
        { ...group, children: [null] },
        { ...group, children: [old, old] },
        { ...group, children: [{ ...old, id: 1 }] },
        { ...group, children: [{ ...old, type: "other" }] },
        { ...group, children: [{ ...old, operator: undefined }] },
        { ...group, children: [{ ...old, value: {} }] },
    ]) {
        expect(() => builder.load(saved)).toThrow(FilterExpressionError);
    }
});

test("mistakes in the calling code throw", () => {
    const root = createGroup();
    expect(() => createFilterBuilder([])).toThrow("needs a field");
    expect(() =>
        createFilterBuilder([
            { name: "a", type: "string" },
            { name: "a", type: "number" },
        ]),
    ).toThrow("same name");
    expect(() => createCondition({ field: "nope" })).toThrow('"nope"');
    expect(() => createCondition({ field: "id", operator: "like" })).toThrow(
        '"like"',
    );
    expect(() => builder.remove(root, root.id)).toThrow("root");
    expect(() => builder.remove(root, "x")).toThrow('"x"');
});

test("the types catch wrong field names", () => {
    createFilterBuilder<Person>([{ name: "address", type: "string" }]);
    // @ts-expect-error There is no such field
    createFilterBuilder<Person>([{ name: "address.town", type: "string" }]);
});

test("every offered operator makes an expression that compiles", () => {
    const samples = { string: "a", number: 1, boolean: true };
    for (const field of builder.fields) {
        const one = samples[field.type.replace("[]", "") as "string"];
        for (const operator of field.operators) {
            const kind = operatorValues(operator);
            const value = kind === "many" ? [one, null] : one;
            const root = createGroup("and", [
                createCondition({
                    field: field.name,
                    operator,
                    value: kind === "none" ? undefined : value,
                }),
            ]);
            expect(builder.problems(root).size).toBe(0);
            const expression = builder.toExpression(root);
            expect(() => compile(expression)).not.toThrow();
            expect(shape(builder.fromExpression(expression))).toStrictEqual(
                shape(root),
            );
        }
    }
});

test("random expressions keep their meaning in both directions", () => {
    let seed = 1;
    const random = (n: number) => {
        seed = (seed * 48271) % 2147483647;
        return seed % n;
    };
    // "in" is both a field and an operator.
    const abc = createFilterBuilder([
        { name: "a", type: "number" },
        { name: "in", type: "number" },
        { name: "in.a", type: "number" },
        { name: "in.in", type: "number" },
        { name: "b.in", type: "number" },
    ]);
    const chain = (make: () => unknown): unknown => {
        const parts = [make()];
        while (random(3) === 0) parts.push(["and", "or"][random(2)], make());
        return parts;
    };
    const operand = (depth: number): unknown => {
        if (depth > 0 && random(3) === 0)
            return chain(() => operand(depth - 1));
        const value = random(5) === 0 ? null : random(3);
        const operators: FilterOperator[] = ["eq", "ne"];
        if (random(4) === 0) return { in: [value, random(3)] };
        if (random(4) === 0) return { gte: random(3), lt: random(4) };
        return { [operators[random(2)]!]: value };
    };
    const expression = (depth: number): unknown => {
        if (depth > 0 && random(2)) return chain(() => expression(depth - 1));
        const fields: Record<string, unknown> = {};
        if (random(2)) fields.a = operand(2);
        // An array here would be the operand of the operator "in", so there is none.
        if (random(3) === 0) fields.in = operand(0);
        else if (random(2)) fields.in = { in: operand(0), a: operand(1) };
        if (random(3) === 0) fields.b = chain(() => ({ in: operand(0) }));
        return fields;
    };
    const values = [undefined, null, 0, 1, 2];
    const items = values.flatMap((a) => [
        ...values.map((x) => ({ a, in: x, b: { in: x } })),
        ...values.flatMap((x) =>
            values.map((y) => ({ a, in: { a: x, in: y }, b: { in: x } })),
        ),
    ]);

    let partial = 0;
    for (let i = 0; i < 3000; i++) {
        const original = expression(3) as Expression<any>;
        const root = abc.fromExpression(original);
        expect(abc.problems(root).size).toBe(0);
        const rebuilt = abc.toExpression(root);
        const expected = items.map(compile(original));
        if (new Set(expected).size === 2) partial++;
        if (
            JSON.stringify(items.map(compile(rebuilt))) !==
            JSON.stringify(expected)
        )
            throw new Error(JSON.stringify([original, rebuilt]));
        // What the builder writes, it reads back with the same structure.
        expect(shape(abc.fromExpression(rebuilt))).toStrictEqual(shape(root));
    }
    expect(partial).toBeGreaterThan(1000);
});

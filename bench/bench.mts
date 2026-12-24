// Each method runs in its own process so that one cannot affect how V8 optimizes another.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { compile, type Expression, filter } from "json-array-filter";
import { Query } from "mingo";
import siftModule from "sift";

const sift = siftModule as unknown as (
    query: object,
) => (item: unknown) => boolean;

type Person = {
    id: number;
    name: string;
    surname: string;
    address: { street: string; city: string; code: number };
};

const expression: Expression<Person> = [
    {
        id: { gt: 1 },
        address: { city: { eq: "Othertown" } },
        surname: [{ eq: "Doe" }, "or", { eq: "Smith" }],
    },
    "or",
    { id: 1, address: { city: { eq: "Anytown" } } },
];
const mongo = {
    $or: [
        {
            id: { $gt: 1 },
            "address.city": "Othertown",
            surname: { $in: ["Doe", "Smith"] },
        },
        { id: 1, "address.city": "Anytown" },
    ],
};

// Walks the expression again for every item: the approach compiling avoids.
const interpret = (e: any, v: any): boolean => {
    if (Array.isArray(e)) {
        let result = interpret(e[0], v);
        for (let i = 1; i < e.length; i += 2) {
            result =
                e[i] === "or"
                    ? result || interpret(e[i + 1], v)
                    : result && interpret(e[i + 1], v);
        }
        return result;
    }
    if (typeof e !== "object") return v === e;
    for (const key in e) {
        if (
            key === "eq"
                ? v !== e.eq
                : key === "gt"
                  ? !(v > e.gt)
                  : !interpret(e[key], v?.[key])
        )
            return false;
    }
    return true;
};

const generatedSource = `return p.id > 1 && p.address.city === "Othertown" && (p.surname === "Doe" || p.surname === "Smith")
    || p.id === 1 && p.address.city === "Anytown"`;

const methods: Record<string, () => (rows: Person[]) => Person[]> = {
    "handwritten arrow function": () => (rows) =>
        rows.filter(
            (p) =>
                (p.id > 1 &&
                    p.address.city === "Othertown" &&
                    (p.surname === "Doe" || p.surname === "Smith")) ||
                (p.id === 1 && p.address.city === "Anytown"),
        ),
    "generated with new Function": () => {
        const f = new Function("p", generatedSource) as (p: Person) => boolean;
        return (rows) => rows.filter((p) => f(p));
    },
    "this library, filter()": () => (rows) => filter(rows, expression),
    "this library, rows.filter(compile())": () => {
        const f = compile(expression);
        return (rows) => rows.filter(f);
    },
    "interpreted for every item": () => (rows) =>
        rows.filter((p) => interpret(expression, p)),
    sift: () => {
        const f = sift(mongo);
        return (rows) => rows.filter((p) => f(p));
    },
    mingo: () => {
        const q = new Query(mongo);
        return (rows) => rows.filter((p) => q.test(p as any));
    },
};

const makeRows = (n: number): Person[] => {
    const cities = ["Anytown", "Othertown", "Thirdtown"];
    const surnames = ["Doe", "Smith", "Jones", "Brown"];
    let seed = 1;
    const random = (k: number) => {
        seed = (seed * 48271) % 2147483647;
        return seed % k;
    };
    return Array.from({ length: n }, (_, i) => ({
        id: i + 1,
        name: `N${i}`,
        surname: surnames[random(4)]!,
        address: {
            street: `${i} Main St`,
            city: cities[random(3)]!,
            code: 50000 + random(1000),
        },
    }));
};

const only = process.argv[2];
if (only) {
    const run = methods[only]!();
    const rows = makeRows(1_000_000);
    const times: number[] = [];
    let matches = 0;
    for (let i = 0; i < 25; i++) {
        const start = performance.now();
        matches = run(rows).length;
        if (i >= 5) times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    console.log(JSON.stringify({ ms: times[10], matches }));
} else {
    console.log("1,000,000 objects, median of 20 runs after warm-up");
    for (const name of Object.keys(methods)) {
        const out = execFileSync(
            process.execPath,
            [fileURLToPath(import.meta.url), name],
            { encoding: "utf8" },
        );
        const { ms, matches } = JSON.parse(out);
        console.log(
            `${name.padEnd(38)}${ms.toFixed(1).padStart(8)} ms   ${matches} matches`,
        );
    }
    const start = performance.now();
    for (let i = 0; i < 100_000; i++) compile(expression);
    console.log(
        `compiling the expression: ${((performance.now() - start) / 100).toFixed(2)} µs`,
    );
}

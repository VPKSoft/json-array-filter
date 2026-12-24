import type { Expression, Predicate, Primitive } from "./types.js";

export type {
    Chain,
    Connector,
    Expression,
    Fields,
    Operators,
    Predicate,
    Primitive,
} from "./types.js";

/** Thrown when an expression is malformed. `path` points at the offending part. */
export class FilterExpressionError extends Error {
    constructor(
        message: string,
        readonly path: string,
    ) {
        super(`${message} (at ${path})`);
        this.name = "FilterExpressionError";
    }
}

type Test = (value: any) => boolean;

const isPrimitive = (x: unknown): x is Primitive => {
    return (
        x === null ||
        typeof x === "string" ||
        typeof x === "number" ||
        typeof x === "boolean"
    );
};

// JSON has no undefined, so a missing property is treated as null.
const eq = (x: Primitive): Test => {
    return x === null ? (v) => v == null : (v) => v === x;
};
const ne = (x: Primitive): Test => {
    return x === null ? (v) => v != null : (v) => v !== x;
};

// Ordering only matches values of the operand's own type. Without the check,
// JavaScript coercion would make null > -1 and "10" > 9 true.
const ordering = (op: string, x: unknown, path: string): Test => {
    if (typeof x !== "number" && typeof x !== "string") {
        throw new FilterExpressionError(
            `"${op}" needs a number or a string`,
            path,
        );
    }
    const type = typeof x;
    switch (op) {
        case "gt":
            return (v) => typeof v === type && v > x;
        case "gte":
            return (v) => typeof v === type && v >= x;
        case "lt":
            return (v) => typeof v === type && v < x;
        default:
            return (v) => typeof v === type && v <= x;
    }
};

const text = (op: string, x: unknown, path: string): string => {
    if (typeof x !== "string")
        throw new FilterExpressionError(`"${op}" needs a string`, path);
    return x;
};

const equality = (
    op: string,
    make: (x: Primitive) => Test,
    x: unknown,
    path: string,
): Test => {
    if (!isPrimitive(x)) {
        throw new FilterExpressionError(
            `"${op}" needs a string, number, boolean or null`,
            path,
        );
    }
    return make(x);
};

const operators = new Map<string, (operand: unknown, path: string) => Test>([
    ["eq", (x, path) => equality("eq", eq, x, path)],
    ["ne", (x, path) => equality("ne", ne, x, path)],
    ["gt", (x, path) => ordering("gt", x, path)],
    ["gte", (x, path) => ordering("gte", x, path)],
    ["lt", (x, path) => ordering("lt", x, path)],
    ["lte", (x, path) => ordering("lte", x, path)],
    [
        "in",
        (x, path) => {
            if (!Array.isArray(x) || !x.every(isPrimitive)) {
                throw new FilterExpressionError(
                    '"in" needs an array of plain values',
                    path,
                );
            }
            const set = new Set<unknown>(x);
            if (set.has(null)) set.add(undefined);
            return (v) => set.has(v);
        },
    ],
    [
        "contains",
        (x, path) => {
            if (!isPrimitive(x))
                throw new FilterExpressionError(
                    '"contains" needs a plain value',
                    path,
                );
            return (v) =>
                typeof v === "string"
                    ? typeof x === "string" && v.includes(x)
                    : Array.isArray(v) && v.includes(x);
        },
    ],
    [
        "startsWith",
        (x, path) => {
            const s = text("startsWith", x, path);
            return (v) => typeof v === "string" && v.startsWith(s);
        },
    ],
    [
        "endsWith",
        (x, path) => {
            const s = text("endsWith", x, path);
            return (v) => typeof v === "string" && v.endsWith(s);
        },
    ],
]);

const always: Test = () => {
    return true;
};

const all = (tests: Test[]): Test => {
    const [a, b, c] = tests;
    if (!a) return always;
    if (!b) return a;
    if (!c) return (v) => a(v) && b(v);
    if (tests.length === 3) return (v) => a(v) && b(v) && c(v);
    return (v) => {
        for (let i = 0; i < tests.length; i++) if (!tests[i]!(v)) return false;
        return true;
    };
};

const any = (tests: Test[]): Test => {
    const [a, b, c] = tests;
    if (!b) return a!;
    if (!c) return (v) => a!(v) || b(v);
    return (v) => {
        for (let i = 0; i < tests.length; i++) if (tests[i]!(v)) return true;
        return false;
    };
};

// Splits [a, "and", b, "or", c] into or-groups of and-ed conditions.
const chain = (parts: readonly unknown[], path: string): Test => {
    if (parts.length === 0)
        throw new FilterExpressionError(
            "An empty array is not a condition",
            path,
        );
    const groups: Test[][] = [[]];
    parts.forEach((part, i) => {
        const at = `${path}[${i}]`;
        if (i % 2 === 0) {
            groups[groups.length - 1]!.push(condition(part, at));
        } else if (part === "or") {
            groups.push([]);
        } else if (part !== "and") {
            throw new FilterExpressionError(
                'Expected "and" or "or" between conditions',
                at,
            );
        }
    });
    if (parts.length % 2 === 0) {
        throw new FilterExpressionError(
            "Expected a condition after the last connector",
            path,
        );
    }
    return any(groups.map(all));
};

// Reads a whole path in one closure. Calling one closure per level is much slower, because V8 then
// sees every key of the filter at the same property access and cannot optimize it for one of them.
const field = (path: readonly string[], test: Test): Test => {
    const [a, b, c, d] = path as [string, string, string, string];
    switch (path.length) {
        case 1:
            return (v) => test(v?.[a]);
        case 2:
            return (v) => test(v?.[a]?.[b]);
        case 3:
            return (v) => test(v?.[a]?.[b]?.[c]);
        case 4:
            return (v) => test(v?.[a]?.[b]?.[c]?.[d]);
        default: {
            const rest = field(path.slice(4), test);
            return (v) => rest(v?.[a]?.[b]?.[c]?.[d]);
        }
    }
};

/** `keys` are the fields above this expression that have not been read yet. */
const condition = (
    expression: unknown,
    path: string,
    keys: readonly string[] = [],
): Test => {
    const read = (test: Test) => {
        return keys.length ? field(keys, test) : test;
    };
    if (isPrimitive(expression)) return read(eq(expression));
    if (Array.isArray(expression)) return read(chain(expression, path));
    if (typeof expression !== "object") {
        throw new FilterExpressionError(
            `Unexpected ${typeof expression}`,
            path,
        );
    }

    const entries = Object.entries(expression as object).filter(
        ([, operand]) => operand !== undefined,
    );
    // A nested object is never an operand, so a data field that happens to be
    // called "in" or "contains" can still be reached: { in: { eq: 5 } }.
    const isOperator = ([key, operand]: [string, unknown]) => {
        return (
            operators.has(key) &&
            (isPrimitive(operand) || Array.isArray(operand))
        );
    };
    const operatorCount = entries.filter(isOperator).length;
    if (operatorCount > 0 && operatorCount < entries.length) {
        throw new FilterExpressionError(
            "Operators and field names cannot be mixed in one object",
            path,
        );
    }
    // A lone nested field extends the path. Several fields share the part read so far.
    if (operatorCount === 0 && entries.length === 1) {
        const [key, operand] = entries[0]!;
        return condition(operand, `${path}.${key}`, [...keys, key]);
    }
    return read(
        all(
            entries.map(([key, operand]) => {
                const at = `${path}.${key}`;
                return operatorCount > 0
                    ? operators.get(key)!(operand, at)
                    : condition(operand, at, [key]);
            }),
        ),
    );
};

/** Compiles an expression into a reusable predicate. Uses closures only, never eval. */
export const compile = <T>(expression: Expression<T>): Predicate<T> => {
    return condition(expression, "expression");
};

const cache = new WeakMap<object, Test>();

/**
 * Filters `items`. The compiled predicate is memoized by the identity of the
 * expression object, so treat an expression as immutable once it has been used.
 */
export const filter = <T>(
    items: readonly T[],
    expression: Expression<NoInfer<T>>,
): T[] => {
    let test: Test | undefined;
    if (typeof expression === "object" && expression !== null) {
        test = cache.get(expression);
        if (!test) {
            test = condition(expression, "expression");
            cache.set(expression, test);
        }
    } else {
        test = condition(expression, "expression");
    }
    const result: T[] = [];
    for (let i = 0; i < items.length; i++) {
        const item = items[i]!;
        if (test(item)) result.push(item);
    }
    return result;
};

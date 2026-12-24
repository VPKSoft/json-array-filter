import { compile, FilterExpressionError } from "./index.js";
import type { Connector, Expression, Primitive } from "./types.js";

/** `string[]` and the like are array fields, which are searched with `contains`. */
export type FieldType =
    "string" | "number" | "boolean" | "string[]" | "number[]" | "boolean[]";

/** The operators of an expression, and two that need no value: `isNull` and `isNotNull`. */
export type FilterOperator =
    | "eq"
    | "ne"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "in"
    | "contains"
    | "startsWith"
    | "endsWith"
    | "like"
    | "isNull"
    | "isNotNull";

export type FilterValue = Primitive | readonly Primitive[];

type Names<T, Depth extends 0[] = []> = 0 extends 1 & T
    ? string
    : Depth["length"] extends 5
      ? never
      : T extends Primitive | readonly unknown[]
        ? never
        : T extends object
          ? {
                [K in keyof T & string]-?:
                    | K
                    | `${K}.${Names<NonNullable<T[K]>, [...Depth, 0]>}`;
            }[keyof T & string]
          : never;

/** Dotted names of the fields of T, five levels deep: "surname" | "address" | "address.city". */
export type FieldName<T> = Names<T>;

/** Describes a field that the user can filter by. */
export type FieldDefinition<T = any> = {
    /** Text to show to the user. The default is the name. */
    label?: string;
    type: FieldType;
    /** Operators to offer, the first one for new conditions. The default depends on the type. */
    operators?: readonly FilterOperator[];
} & (
    | { name: FieldName<T>; path?: undefined }
    /** With a path the name is free text. Use it for keys with dots, or `[]` for the item itself. */
    | { name: string; path: readonly string[] }
);

/** A field definition with the defaults filled in. */
export type FilterField = {
    readonly name: string;
    readonly label: string;
    readonly type: FieldType;
    readonly path: readonly string[];
    readonly operators: readonly FilterOperator[];
};

export type FilterCondition = {
    readonly type: "condition";
    readonly id: string;
    /** Name of the field. */
    readonly field: string;
    readonly operator: FilterOperator;
    /** Undefined until the user has given a value. */
    readonly value?: FilterValue | undefined;
};

export type FilterGroup = {
    readonly type: "group";
    readonly id: string;
    /** Joins all the children. Mixing "and" and "or" takes a group inside a group. */
    readonly connector: Connector;
    readonly children: readonly FilterNode[];
};

export type FilterNode = FilterCondition | FilterGroup;

/** Why a condition is left out of the expression. */
export type FilterProblem =
    "unknown-field" | "unknown-operator" | "missing-value" | "invalid-value";

export type ConditionInput = {
    field?: string;
    operator?: FilterOperator;
    value?: FilterValue | undefined;
};

/**
 * Edits filters that are plain, immutable JSON data. Every edit returns a new root group and keeps
 * the unchanged parts and all ids, so the root can be the state of any UI framework.
 */
export type FilterBuilder<T> = {
    readonly fields: readonly FilterField[];
    /** Creates a group with a new id. An empty one is also the root of an empty filter. */
    createGroup: (
        connector?: Connector,
        children?: readonly FilterNode[],
    ) => FilterGroup;
    /** Creates a condition with a new id. The default is the first field and its first operator. */
    createCondition: (input?: ConditionInput) => FilterCondition;
    /** Adds a node to a group, at the end unless there is an index. */
    add: (
        root: FilterGroup,
        groupId: string,
        node: FilterNode,
        index?: number,
    ) => FilterGroup;
    /**
     * Changes a condition. If the operator or the value does not fit a changed field or operator,
     * the operator becomes the first one of the field and the value is cleared.
     */
    updateCondition: (
        root: FilterGroup,
        id: string,
        changes: ConditionInput,
    ) => FilterGroup;
    setConnector: (
        root: FilterGroup,
        groupId: string,
        connector: Connector,
    ) => FilterGroup;
    /** Removes a condition or a group with everything in it. The root cannot be removed. */
    remove: (root: FilterGroup, id: string) => FilterGroup;
    /** Moves a node to a group. The index is counted without the moved node. */
    move: (
        root: FilterGroup,
        id: string,
        groupId: string,
        index?: number,
    ) => FilterGroup;
    /** The conditions that `toExpression` leaves out, by id. */
    problems: (root: FilterGroup) => Map<string, FilterProblem>;
    /** Reads the text of an input as a value of the field. Undefined when it is not one yet. */
    parseValue: (fieldName: string, text: string) => Primitive | undefined;
    /** Makes an expression for `filter` and `compile`. Unfinished conditions are left out. */
    toExpression: (root: FilterGroup) => Expression<T>;
    /**
     * Makes an editable filter of an expression. Throws a FilterExpressionError when the expression
     * is malformed or has a condition that the fields cannot show.
     */
    fromExpression: (expression: Expression<T>) => FilterGroup;
    /**
     * Checks the structure of a saved root group, for example from JSON.parse. Conditions that no
     * longer fit the fields are kept, and `problems` reports them.
     */
    load: (saved: unknown) => FilterGroup;
};

const nullOperators = ["isNull", "isNotNull"] as const;
const orderingOperators = ["gt", "gte", "lt", "lte"] as const;

/** The operators that an expression can have. */
const operatorNames: ReadonlySet<string> = new Set<FilterOperator>([
    "eq",
    "ne",
    ...orderingOperators,
    "in",
    "contains",
    "startsWith",
    "endsWith",
    "like",
]);

const defaultOperators = (type: FieldType): readonly FilterOperator[] => {
    switch (type) {
        case "string":
            return [
                "eq",
                "ne",
                "contains",
                "startsWith",
                "endsWith",
                "like",
                "in",
                ...orderingOperators,
                ...nullOperators,
            ];
        case "number":
            return ["eq", "ne", ...orderingOperators, "in", ...nullOperators];
        case "boolean":
            return ["eq", "ne", ...nullOperators];
        default:
            return ["contains", ...nullOperators];
    }
};

/** How many values an operator takes, to choose the input to show. */
export const operatorValues = (
    operator: FilterOperator,
): "none" | "one" | "many" => {
    if (operator === "isNull" || operator === "isNotNull") return "none";
    return operator === "in" ? "many" : "one";
};

// The random part keeps new ids apart from those of a filter that was saved earlier.
const idPrefix = Math.random().toString(36).slice(2, 10);
let idCount = 0;
const createId = (): string => {
    return `${idPrefix}-${(idCount++).toString(36)}`;
};

const isObject = (x: unknown): x is Record<string, unknown> => {
    return typeof x === "object" && x !== null && !Array.isArray(x);
};

const isPrimitive = (x: unknown): x is Primitive => {
    return x === null || ["string", "number", "boolean"].includes(typeof x);
};

/** Whether the type of the value is right. A pattern can still be malformed. */
const hasType = (
    type: FieldType,
    operator: FilterOperator,
    value: unknown,
): boolean => {
    const plainType = type.replace("[]", "");
    const isPlain = (x: unknown) => {
        // JSON has no NaN or Infinity.
        return (
            typeof x === plainType &&
            (typeof x !== "number" || Number.isFinite(x))
        );
    };
    return operatorValues(operator) === "many"
        ? Array.isArray(value) && value.every((x) => x === null || isPlain(x))
        : isPlain(value);
};

const operand = (condition: FilterCondition): Record<string, unknown> => {
    if (condition.operator === "isNull") return { eq: null };
    if (condition.operator === "isNotNull") return { ne: null };
    return { [condition.operator]: condition.value };
};

const problemOf = (
    condition: FilterCondition,
    field: FilterField | undefined,
): FilterProblem | undefined => {
    if (!field) return "unknown-field";
    const { operator, value } = condition;
    if (!field.operators.includes(operator)) return "unknown-operator";
    if (operatorValues(operator) === "none") return undefined;
    if (value === undefined) return "missing-value";
    if (!hasType(field.type, operator, value)) return "invalid-value";
    try {
        compile<any>(operand(condition));
        return undefined;
    } catch {
        return "invalid-value"; // Such as a "like" pattern that ends in a lone backslash
    }
};

const findNode = (node: FilterNode, id: string): FilterNode | undefined => {
    if (node.id === id) return node;
    if (node.type === "group") {
        for (const child of node.children) {
            const found = findNode(child, id);
            if (found) return found;
        }
    }
    return undefined;
};

const getNode = (root: FilterGroup, id: string): FilterNode => {
    const node = findNode(root, id);
    if (!node) throw new Error(`The filter has no node "${id}"`);
    return node;
};

const getGroup = (root: FilterGroup, id: string): FilterGroup => {
    const node = getNode(root, id);
    if (node.type !== "group") throw new Error(`"${id}" is not a group`);
    return node;
};

/** Replaces one node, or removes it. Everything outside its own branch keeps its identity. */
const replaceNode = <N extends FilterNode>(
    node: N,
    id: string,
    replacement: FilterNode | undefined,
): N => {
    if (node.type !== "group") return node;
    let changed = false;
    const children = node.children.flatMap((child) => {
        const next =
            child.id === id ? replacement : replaceNode(child, id, replacement);
        if (next !== child) changed = true;
        return next ? [next] : [];
    });
    return changed ? { ...node, children } : node;
};

const replaceGroup = (root: FilterGroup, group: FilterGroup): FilterGroup => {
    return root.id === group.id ? group : replaceNode(root, group.id, group);
};

const add = (
    root: FilterGroup,
    groupId: string,
    node: FilterNode,
    index?: number,
): FilterGroup => {
    const group = getGroup(root, groupId);
    const children = [...group.children];
    children.splice(index ?? children.length, 0, node);
    return replaceGroup(root, { ...group, children });
};

const remove = (root: FilterGroup, id: string): FilterGroup => {
    if (root.id === id) throw new Error("The root group cannot be removed");
    getNode(root, id);
    return replaceNode(root, id, undefined);
};

const move = (
    root: FilterGroup,
    id: string,
    groupId: string,
    index?: number,
): FilterGroup => {
    const node = getNode(root, id);
    if (findNode(node, groupId))
        throw new Error("A group cannot be moved into itself");
    return add(remove(root, id), groupId, node, index);
};

const setConnector = (
    root: FilterGroup,
    groupId: string,
    connector: Connector,
): FilterGroup => {
    return replaceGroup(root, { ...getGroup(root, groupId), connector });
};

const createGroup = (
    connector: Connector = "and",
    children: readonly FilterNode[] = [],
): FilterGroup => {
    return { type: "group", id: createId(), connector, children };
};

/** Joins the parts of an expression. Undefined stands for a part that matches everything. */
const join = (
    connector: Connector,
    parts: readonly (FilterNode | undefined)[],
): FilterNode | undefined => {
    const nodes = parts.filter((part) => part !== undefined);
    if (connector === "or" && nodes.length < parts.length) return undefined;
    if (nodes.length < 2) return nodes[0];
    return createGroup(
        connector,
        nodes.flatMap((node) =>
            node.type === "group" && node.connector === connector
                ? node.children
                : [node],
        ),
    );
};

const load = (saved: unknown): FilterGroup => {
    const ids = new Set<string>();
    const read = (node: unknown, path: string): FilterNode => {
        const fail = (message: string): never => {
            throw new FilterExpressionError(message, path);
        };
        if (!isObject(node)) return fail("Expected a group or a condition");
        const { type, id, connector, children, field, operator, value } = node;
        if (typeof id !== "string" || ids.has(id))
            return fail("Expected a unique id");
        ids.add(id);
        if (type === "group") {
            if (connector !== "and" && connector !== "or")
                return fail('Expected the connector "and" or "or"');
            if (!Array.isArray(children))
                return fail("Expected an array of children");
            return {
                type,
                id,
                connector,
                children: children.map((child, i) =>
                    read(child, `${path}.children[${i}]`),
                ),
            };
        }
        if (type !== "condition")
            return fail("Expected a group or a condition");
        if (typeof field !== "string" || typeof operator !== "string")
            return fail("Expected a field and an operator");
        if (
            value !== undefined &&
            !isPrimitive(value) &&
            !(Array.isArray(value) && value.every(isPrimitive))
        )
            return fail("Expected a plain value or an array of them");
        // An operator that does not exist is reported by `problems`.
        return {
            type,
            id,
            field,
            operator: operator as FilterOperator,
            value,
        };
    };
    const root = read(saved, "filter");
    if (root.type !== "group") {
        throw new FilterExpressionError("Expected a group", "filter");
    }
    return root;
};

/** Creates a builder for filters on the given fields. */
export const createFilterBuilder = <T = any>(
    definitions: readonly FieldDefinition<NoInfer<T>>[],
): FilterBuilder<T> => {
    const fields = definitions.map((definition): FilterField => {
        const { type, label, path, operators } = definition;
        const name: string = definition.name;
        return {
            name,
            label: label ?? name,
            type,
            path: path ?? name.split("."),
            operators: operators ?? defaultOperators(type),
        };
    });
    const fieldsByName = new Map(fields.map((field) => [field.name, field]));
    if (fields.length === 0) throw new Error("A filter needs a field");
    if (fieldsByName.size < fields.length)
        throw new Error("Two fields have the same name");
    if (fields.some((field) => field.operators.length === 0))
        throw new Error("A field needs an operator");

    const getField = (name: string): FilterField => {
        const field = fieldsByName.get(name);
        if (!field) throw new Error(`There is no field "${name}"`);
        return field;
    };

    const change = (
        condition: FilterCondition,
        changes: ConditionInput,
    ): FilterCondition => {
        let { operator, value } = condition;
        const field = changes.field ?? condition.field;
        if (changes.field !== undefined || changes.operator !== undefined) {
            const { type, operators } = getField(field);
            if (changes.operator && !operators.includes(changes.operator)) {
                throw new Error(
                    `The field "${field}" has no operator "${changes.operator}"`,
                );
            }
            operator = changes.operator ?? operator;
            if (!operators.includes(operator)) operator = operators[0]!;

            // Keeps what the user has typed when the operator changes to or from "in".
            const isMany = operatorValues(operator) === "many";
            if (isMany && isPrimitive(value)) value = [value];
            else if (!isMany && Array.isArray(value)) value = value[0];
            if (
                operatorValues(operator) === "none" ||
                !hasType(type, operator, value)
            )
                value = undefined;
        }
        if ("value" in changes) value = changes.value;
        return { ...condition, field, operator, value };
    };

    const createCondition = (input: ConditionInput = {}): FilterCondition => {
        const field = getField(input.field ?? fields[0]!.name);
        return change(
            {
                type: "condition",
                id: createId(),
                field: field.name,
                operator: field.operators[0]!,
            },
            input,
        );
    };

    const updateCondition = (
        root: FilterGroup,
        id: string,
        changes: ConditionInput,
    ): FilterGroup => {
        const node = getNode(root, id);
        if (node.type !== "condition")
            throw new Error(`"${id}" is not a condition`);
        return replaceNode(root, id, change(node, changes));
    };

    const problems = (root: FilterGroup): Map<string, FilterProblem> => {
        const found = new Map<string, FilterProblem>();
        const visit = (node: FilterNode) => {
            if (node.type === "group") {
                node.children.forEach(visit);
                return;
            }
            const problem = problemOf(node, fieldsByName.get(node.field));
            if (problem) found.set(node.id, problem);
        };
        visit(root);
        return found;
    };

    const parseValue = (
        fieldName: string,
        text: string,
    ): Primitive | undefined => {
        const trimmed = text.trim();
        switch (getField(fieldName).type.replace("[]", "")) {
            case "number":
                return trimmed && Number.isFinite(Number(trimmed))
                    ? Number(trimmed)
                    : undefined;
            case "boolean":
                return trimmed === "true" || trimmed === "false"
                    ? trimmed === "true"
                    : undefined;
            default:
                return text || undefined;
        }
    };

    const toExpression = (root: FilterGroup): Expression<T> => {
        const write = (node: FilterNode): unknown => {
            if (node.type === "condition") {
                const field = fieldsByName.get(node.field);
                if (!field || problemOf(node, field)) return undefined;
                // An operator always gets its own object, so that a data field named like an
                // operator stays a field.
                return field.path.reduceRight<unknown>(
                    (inner, key) => ({ [key]: inner }),
                    operand(node),
                );
            }
            const parts = node.children
                .map(write)
                .filter((part) => part !== undefined);
            if (parts.length < 2) return parts[0];
            return parts.flatMap((part, i) =>
                i === 0 ? [part] : [node.connector, part],
            );
        };
        return (write(root) ?? {}) as Expression<T>;
    };

    const fromExpression = (expression: Expression<T>): FilterGroup => {
        compile(expression); // Rejects a malformed expression, so the code below can trust it.

        const readOperator = (
            key: string,
            value: unknown,
            path: readonly string[],
        ): FilterNode => {
            let operator = key as FilterOperator;
            if (value === null && key === "eq") operator = "isNull";
            if (value === null && key === "ne") operator = "isNotNull";
            for (const field of fields) {
                if (
                    field.path.length !== path.length ||
                    field.path.some((part, i) => part !== path[i])
                )
                    continue;
                const condition: FilterCondition = {
                    type: "condition",
                    id: createId(),
                    field: field.name,
                    operator,
                    value:
                        operatorValues(operator) === "none"
                            ? undefined
                            : (value as FilterValue),
                };
                if (!problemOf(condition, field)) return condition;
            }
            throw new FilterExpressionError(
                `No field can show the condition "${key}": ${JSON.stringify(value)}`,
                ["expression", ...path].join("."),
            );
        };

        const read = (
            part: unknown,
            path: readonly string[],
        ): FilterNode | undefined => {
            if (isPrimitive(part)) return readOperator("eq", part, path);
            if (Array.isArray(part)) {
                const groups: (FilterNode | undefined)[][] = [[]];
                part.forEach((item, i) => {
                    if (i % 2 === 0) groups.at(-1)!.push(read(item, path));
                    else if (item === "or") groups.push([]);
                });
                return join(
                    "or",
                    groups.map((group) => join("and", group)),
                );
            }
            const entries = Object.entries(part as object).filter(
                ([, value]) => value !== undefined,
            );
            return join(
                "and",
                entries.map(([key, value]) =>
                    // The same rule as in `compile`: a nested object is never an operand.
                    operatorNames.has(key) && !isObject(value)
                        ? readOperator(key, value, path)
                        : read(value, [...path, key]),
                ),
            );
        };

        const node = read(expression, []);
        if (node?.type === "group") return node;
        return createGroup("and", node ? [node] : []);
    };

    return {
        fields,
        createGroup,
        createCondition,
        add,
        updateCondition,
        setConnector,
        remove,
        move,
        problems,
        parseValue,
        toExpression,
        fromExpression,
        load,
    };
};

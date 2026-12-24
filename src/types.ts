export type Primitive = string | number | boolean | null;
export type Connector = "and" | "or";

/** Operators that make sense for a value of type V. */
export type Operators<V> = {
    eq?: V | null;
    ne?: V | null;
    in?: readonly (V | null)[];
} & ([V] extends [string | number]
    ? { gt?: V; gte?: V; lt?: V; lte?: V }
    : unknown) &
    ([V] extends [string]
        ? {
              contains?: string;
              startsWith?: string;
              endsWith?: string;
              /** SQL LIKE pattern: `%` is any text, `_` is one character, `\` escapes. */
              like?: string;
          }
        : unknown);

/**
 * One condition, or conditions joined by connectors: [a, "or", b, "and", c].
 * "and" binds tighter than "or"; nest arrays to group explicitly.
 */
export type Chain<C> = C | readonly (Chain<C> | Connector)[];

// `string extends "a" | "b"` style unions are widened so that { gt: "a" } works on them.
type Widen<V> = V extends string
    ? string
    : V extends number
      ? number
      : V extends boolean
        ? boolean
        : V;

type Condition<V> = [V] extends [Primitive]
    ?
          | V
          | null
          | Operators<Exclude<V, null>>
          | Operators<Widen<Exclude<V, null>>>
    : [V] extends [readonly (infer E)[]]
      ? { contains: Extract<E, Primitive> }
      : V extends object
        ? Fields<V>
        : V extends Primitive
          ? V | Operators<V>
          : never;

export type Fields<T> = {
    [K in keyof T]?: Chain<Condition<NonNullable<T[K]> | Extract<T[K], null>>>;
};

/** A filter expression for array items of type T. */
export type Expression<T> = Chain<Condition<T>>;

export type Predicate<T> = (item: T) => boolean;

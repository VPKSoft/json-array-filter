import * as compat from "es-toolkit/compat";
import jmespath from "jmespath";
import { type Expression, filter } from "json-array-filter";
import { JSONPath } from "jsonpath-plus";
import lodash from "lodash";
import * as R from "ramda";
import * as remeda from "remeda";
import siftModule from "sift";
import underscore from "underscore";
import type { Row } from "./data.mts";

type Run = (rows: Row[]) => Row[];
type Test = (row: Row) => boolean;
const sift = siftModule as unknown as (
    query: object,
) => (item: unknown) => boolean;

/** The same filter written for every library. */
export type Level = {
    title: string;
    conditions: number;
    ours: Expression<Row>;
    /** Plain JavaScript, also used as the callback of the utility libraries. */
    callback: Test;
    sift: object;
    jmespath: string;
    jsonpath: string;
    /** lodash and es-toolkit/compat share an API, so they share the definition. */
    lodashStyle: (_: typeof lodash) => any;
    ramda: () => Test;
    remeda: () => Test;
    /** Underscore only matches top-level values, so just the first level can be written without a callback. */
    underscore?: object;
};

// Checks that lodash, Ramda and Remeda have no function for, shared so that none gets a better version.
const between = (low: number, high: number) => {
    return (v: unknown) => typeof v === "number" && v >= low && v < high;
};
const above = (x: number) => {
    return (v: unknown) => typeof v === "number" && v > x;
};
const below = (x: number) => {
    return (v: unknown) => typeof v === "number" && v < x;
};
const oneOf = (...list: unknown[]) => {
    return (v: unknown) => list.includes(v);
};
const is = (x: unknown) => {
    return (v: unknown) => v === x;
};
const not = (x: unknown) => {
    return (v: unknown) => v !== x;
};
const starts = (s: string) => {
    return (v: unknown) => typeof v === "string" && v.startsWith(s);
};
const ends = (s: string) => {
    return (v: unknown) => typeof v === "string" && v.endsWith(s);
};
const has = (x: string) => {
    return (v: unknown) => Array.isArray(v) && v.includes(x);
};
const present = (v: unknown) => {
    return v != null;
};
const absent = (v: unknown) => {
    return v == null;
};
/** Remeda has no path matchers, so a part of the row is picked with a function. */
const on = <V,>(get: (row: Row) => V, test: (value: any) => boolean): Test => {
    return (row) => test(get(row));
};

export const levels: Record<string, Level> = {
    "1": {
        title: "One equality",
        conditions: 1,
        ours: { status: "active" },
        callback: (r) => r.status === "active",
        sift: { status: "active" },
        jmespath: "[?status=='active']",
        jsonpath: "$[?(@.status === 'active')]",
        lodashStyle: () => ({ status: "active" }),
        ramda: () => R.propEq("active", "status") as Test,
        remeda: () => remeda.hasSubObject({ status: "active" }) as Test,
        underscore: { status: "active" },
    },
    "2": {
        title: "Boolean and a nested number range",
        conditions: 3,
        ours: { active: true, profile: { age: { gte: 30, lt: 40 } } },
        callback: (r) =>
            r.active === true && r.profile.age >= 30 && r.profile.age < 40,
        sift: { active: true, "profile.age": { $gte: 30, $lt: 40 } },
        jmespath: "[?active==`true` && profile.age>=`30` && profile.age<`40`]",
        jsonpath:
            "$[?(@.active === true && @.profile.age >= 30 && @.profile.age < 40)]",
        lodashStyle: (_) =>
            _.overEvery([
                _.matches({ active: true }),
                _.flow(_.property("profile.age"), between(30, 40)),
            ]),
        ramda: () =>
            R.allPass([
                R.propEq(true, "active"),
                R.pathSatisfies(between(30, 40), ["profile", "age"]),
            ]) as Test,
        remeda: () =>
            remeda.allPass([
                remeda.hasSubObject({ active: true }) as Test,
                on((r) => r.profile.age, between(30, 40)),
            ]),
    },
    "3": {
        title: "List, text and fields up to three levels deep",
        conditions: 5,
        ours: {
            status: { in: ["active", "trial"] },
            profile: {
                verified: true,
                address: { country: "FI", city: { startsWith: "H" } },
            },
            settings: { notifications: { email: true } },
        },
        callback: (r) =>
            (r.status === "active" || r.status === "trial") &&
            r.profile.verified === true &&
            r.profile.address.country === "FI" &&
            r.profile.address.city.startsWith("H") &&
            r.settings.notifications.email === true,
        sift: {
            status: { $in: ["active", "trial"] },
            "profile.verified": true,
            "profile.address.country": "FI",
            "profile.address.city": /^H/,
            "settings.notifications.email": true,
        },
        jmespath:
            "[?(status=='active' || status=='trial') && profile.verified==`true` && profile.address.country=='FI'" +
            " && starts_with(profile.address.city,'H') && settings.notifications.email==`true`]",
        jsonpath:
            "$[?((@.status === 'active' || @.status === 'trial') && @.profile.verified === true && @.profile.address.country === 'FI'" +
            " && @.profile.address.city.startsWith('H') && @.settings.notifications.email === true)]",
        lodashStyle: (_) =>
            _.overEvery([
                _.conforms({ status: oneOf("active", "trial") } as any),
                _.matches({
                    profile: { verified: true, address: { country: "FI" } },
                    settings: { notifications: { email: true } },
                }),
                _.flow(_.property("profile.address.city"), starts("H")),
            ]),
        ramda: () =>
            R.where({
                status: oneOf("active", "trial"),
                profile: R.where({
                    verified: R.equals(true),
                    address: R.where({
                        country: R.equals("FI"),
                        city: starts("H"),
                    }),
                }),
                settings: R.where({
                    notifications: R.whereEq({ email: true }),
                }),
            }) as unknown as Test,
        remeda: () =>
            remeda.allPass([
                on((r) => r.status, oneOf("active", "trial")),
                on((r) => r.profile, remeda.hasSubObject({ verified: true })),
                on(
                    (r) => r.profile.address,
                    remeda.hasSubObject({ country: "FI" }),
                ),
                on((r) => r.profile.address.city, starts("H")),
                on(
                    (r) => r.settings.notifications,
                    remeda.hasSubObject({ email: true }),
                ),
            ]),
    },
    "4": {
        title: "Two alternatives with missing data, mixed types and an array",
        conditions: 5,
        ours: [
            {
                company: { industry: "Software", size: { gt: 500 } },
                tags: { contains: "vip" },
            },
            "or",
            { score: { gt: 90 }, status: { ne: "closed" } },
        ],
        callback: (r) =>
            (r.company?.industry === "Software" &&
                r.company.size > 500 &&
                r.tags.includes("vip")) ||
            (typeof r.score === "number" &&
                r.score > 90 &&
                r.status !== "closed"),
        sift: {
            $or: [
                {
                    "company.industry": "Software",
                    "company.size": { $gt: 500 },
                    tags: "vip",
                },
                { score: { $gt: 90 }, status: { $ne: "closed" } },
            ],
        },
        jmespath:
            "[?(company.industry=='Software' && company.size>`500` && contains(tags,'vip')) || (type(score)=='number' && score>`90` && status!='closed')]",
        jsonpath:
            "$[?((@.company && @.company.industry === 'Software' && @.company.size > 500 && @.tags.includes('vip'))" +
            " || (typeof @.score === 'number' && @.score > 90 && @.status !== 'closed'))]",
        lodashStyle: (_) =>
            _.overSome([
                _.overEvery([
                    _.matches({ company: { industry: "Software" } }),
                    _.flow(_.property("company.size"), above(500)),
                    _.flow(_.property("tags"), has("vip")),
                ]),
                _.conforms({ score: above(90), status: not("closed") } as any),
            ]),
        ramda: () =>
            R.anyPass([
                R.allPass([
                    R.pathEq("Software", ["company", "industry"]),
                    R.pathSatisfies(above(500), ["company", "size"]),
                    R.propSatisfies(has("vip"), "tags"),
                ]),
                R.where({ score: above(90), status: not("closed") }),
            ] as any) as Test,
        remeda: () =>
            remeda.anyPass([
                remeda.allPass([
                    on((r) => r.company?.industry, is("Software")),
                    on((r) => r.company?.size, above(500)),
                    on((r) => r.tags, has("vip")),
                ]),
                remeda.allPass([
                    on((r) => r.score, above(90)),
                    on((r) => r.status, not("closed")),
                ]),
            ]),
    },
    "5": {
        title: "Four alternatives, most operators, fields up to four levels deep",
        conditions: 17,
        ours: [
            {
                status: { in: ["active", "trial"] },
                profile: {
                    age: { gte: 25, lt: 35 },
                    address: {
                        country: { in: ["FI", "SE"] },
                        geo: { lat: { gt: 0 } },
                    },
                },
                settings: { notifications: { frequency: { ne: "never" } } },
            },
            "or",
            {
                company: {
                    industry: { in: ["Finance", "Energy"] },
                    size: { gte: 1000 },
                },
                tags: { contains: "partner" },
                createdAt: { startsWith: "2024-" },
            },
            "or",
            {
                company: null,
                score: { lt: 10 },
                profile: { email: { endsWith: "@example.org" } },
                active: true,
            },
            "or",
            {
                name: { last: "Virtanen" },
                settings: { theme: "dark", notifications: { sms: true } },
            },
        ],
        callback: (r) =>
            ((r.status === "active" || r.status === "trial") &&
                r.profile.age >= 25 &&
                r.profile.age < 35 &&
                (r.profile.address.country === "FI" ||
                    r.profile.address.country === "SE") &&
                r.profile.address.geo.lat > 0 &&
                r.settings.notifications.frequency !== "never") ||
            (r.company != null &&
                (r.company.industry === "Finance" ||
                    r.company.industry === "Energy") &&
                r.company.size >= 1000 &&
                r.tags.includes("partner") &&
                r.createdAt.startsWith("2024-")) ||
            (r.company == null &&
                typeof r.score === "number" &&
                r.score < 10 &&
                r.profile.email.endsWith("@example.org") &&
                r.active === true) ||
            (r.name.last === "Virtanen" &&
                r.settings.theme === "dark" &&
                r.settings.notifications.sms === true),
        sift: {
            $or: [
                {
                    status: { $in: ["active", "trial"] },
                    "profile.age": { $gte: 25, $lt: 35 },
                    "profile.address.country": { $in: ["FI", "SE"] },
                    "profile.address.geo.lat": { $gt: 0 },
                    "settings.notifications.frequency": { $ne: "never" },
                },
                {
                    "company.industry": { $in: ["Finance", "Energy"] },
                    "company.size": { $gte: 1000 },
                    tags: "partner",
                    createdAt: /^2024-/,
                },
                {
                    company: null,
                    score: { $lt: 10 },
                    "profile.email": /@example\.org$/,
                    active: true,
                },
                {
                    "name.last": "Virtanen",
                    "settings.theme": "dark",
                    "settings.notifications.sms": true,
                },
            ],
        },
        jmespath:
            "[?((status=='active' || status=='trial') && profile.age>=`25` && profile.age<`35`" +
            " && (profile.address.country=='FI' || profile.address.country=='SE') && profile.address.geo.lat>`0`" +
            " && settings.notifications.frequency!='never')" +
            " || ((company.industry=='Finance' || company.industry=='Energy') && company.size>=`1000`" +
            " && contains(tags,'partner') && starts_with(createdAt,'2024-'))" +
            " || (company==`null` && type(score)=='number' && score<`10` && ends_with(profile.email,'@example.org') && active==`true`)" +
            " || (name.last=='Virtanen' && settings.theme=='dark' && settings.notifications.sms==`true`)]",
        jsonpath:
            "$[?(((@.status === 'active' || @.status === 'trial') && @.profile.age >= 25 && @.profile.age < 35" +
            " && (@.profile.address.country === 'FI' || @.profile.address.country === 'SE') && @.profile.address.geo.lat > 0" +
            " && @.settings.notifications.frequency !== 'never')" +
            " || (@.company && (@.company.industry === 'Finance' || @.company.industry === 'Energy') && @.company.size >= 1000" +
            " && @.tags.includes('partner') && @.createdAt.startsWith('2024-'))" +
            " || (!@.company && typeof @.score === 'number' && @.score < 10 && @.profile.email.endsWith('@example.org') && @.active === true)" +
            " || (@.name.last === 'Virtanen' && @.settings.theme === 'dark' && @.settings.notifications.sms === true))]",
        lodashStyle: (_) =>
            _.overSome([
                _.overEvery([
                    _.conforms({ status: oneOf("active", "trial") } as any),
                    _.flow(_.property("profile.age"), between(25, 35)),
                    _.flow(
                        _.property("profile.address.country"),
                        oneOf("FI", "SE"),
                    ),
                    _.flow(_.property("profile.address.geo.lat"), above(0)),
                    _.flow(
                        _.property("settings.notifications.frequency"),
                        not("never"),
                    ),
                ]),
                _.overEvery([
                    _.flow(
                        _.property("company.industry"),
                        oneOf("Finance", "Energy"),
                    ),
                    _.flow(_.property("company.size"), between(1000, Infinity)),
                    _.conforms({
                        tags: has("partner"),
                        createdAt: starts("2024-"),
                    } as any),
                ]),
                _.overEvery([
                    _.flow(_.property("company"), absent),
                    _.conforms({ score: below(10) } as any),
                    _.flow(_.property("profile.email"), ends("@example.org")),
                    _.matches({ active: true }),
                ]),
                _.matches({
                    name: { last: "Virtanen" },
                    settings: { theme: "dark", notifications: { sms: true } },
                }),
            ]),
        ramda: () =>
            R.anyPass([
                R.where({
                    status: oneOf("active", "trial"),
                    profile: R.where({
                        age: between(25, 35),
                        address: R.where({
                            country: oneOf("FI", "SE"),
                            geo: R.where({ lat: above(0) }),
                        }),
                    }),
                    settings: R.where({
                        notifications: R.where({ frequency: not("never") }),
                    }),
                }),
                R.allPass([
                    R.propSatisfies(present, "company"),
                    R.where({
                        company: R.where({
                            industry: oneOf("Finance", "Energy"),
                            size: between(1000, Infinity),
                        }),
                        tags: has("partner"),
                        createdAt: starts("2024-"),
                    }),
                ] as any),
                R.allPass([
                    R.propSatisfies(absent, "company"),
                    R.where({
                        score: below(10),
                        profile: R.where({ email: ends("@example.org") }),
                        active: R.equals(true),
                    }),
                ] as any),
                R.where({
                    name: R.whereEq({ last: "Virtanen" }),
                    settings: R.where({
                        theme: R.equals("dark"),
                        notifications: R.whereEq({ sms: true }),
                    }),
                }),
            ] as any) as Test,
        remeda: () =>
            remeda.anyPass([
                remeda.allPass([
                    on((r) => r.status, oneOf("active", "trial")),
                    on((r) => r.profile.age, between(25, 35)),
                    on((r) => r.profile.address.country, oneOf("FI", "SE")),
                    on((r) => r.profile.address.geo.lat, above(0)),
                    on((r) => r.settings.notifications.frequency, not("never")),
                ]),
                remeda.allPass([
                    on((r) => r.company?.industry, oneOf("Finance", "Energy")),
                    on((r) => r.company?.size, between(1000, Infinity)),
                    on((r) => r.tags, has("partner")),
                    on((r) => r.createdAt, starts("2024-")),
                ]),
                remeda.allPass([
                    on((r) => r.company, absent),
                    on((r) => r.score, below(10)),
                    on((r) => r.profile.email, ends("@example.org")),
                    remeda.hasSubObject({ active: true }) as Test,
                ]),
                remeda.allPass([
                    on(
                        (r) => r.name,
                        remeda.hasSubObject({ last: "Virtanen" }),
                    ),
                    on(
                        (r) => r.settings,
                        remeda.hasSubObject({ theme: "dark" }),
                    ),
                    on(
                        (r) => r.settings.notifications,
                        remeda.hasSubObject({ sms: true }),
                    ),
                ]),
            ]),
    },
    // Levels 6 and 7 are the same filter with another limit, so only the number of matches differs.
    "6": {
        title: "One nested comparison that matches almost nothing",
        conditions: 1,
        ours: { profile: { address: { geo: { lat: { gt: 89.8 } } } } },
        callback: (r) => r.profile.address.geo.lat > 89.8,
        sift: { "profile.address.geo.lat": { $gt: 89.8 } },
        jmespath: "[?profile.address.geo.lat>`89.8`]",
        jsonpath: "$[?(@.profile.address.geo.lat > 89.8)]",
        lodashStyle: (_) =>
            _.flow(_.property("profile.address.geo.lat"), above(89.8)),
        ramda: () =>
            R.pathSatisfies(above(89.8), [
                "profile",
                "address",
                "geo",
                "lat",
            ]) as Test,
        remeda: () => on((r) => r.profile.address.geo.lat, above(89.8)),
    },
    "7": {
        title: "One nested comparison that matches almost everything",
        conditions: 1,
        ours: { profile: { address: { geo: { lat: { gt: -89.8 } } } } },
        callback: (r) => r.profile.address.geo.lat > -89.8,
        sift: { "profile.address.geo.lat": { $gt: -89.8 } },
        jmespath: "[?profile.address.geo.lat>`-89.8`]",
        jsonpath: "$[?(@.profile.address.geo.lat > -89.8)]",
        lodashStyle: (_) =>
            _.flow(_.property("profile.address.geo.lat"), above(-89.8)),
        ramda: () =>
            R.pathSatisfies(above(-89.8), [
                "profile",
                "address",
                "geo",
                "lat",
            ]) as Test,
        remeda: () => on((r) => r.profile.address.geo.lat, above(-89.8)),
    },
};

export const groups = {
    base: "Plain JavaScript",
    callback: "Utility libraries with a handwritten callback",
    blocks: "Utility libraries with their own matchers and combinators",
    query: "Libraries where the filter is data or a query string",
} as const;

export type Method = {
    group: keyof typeof groups;
    prepare: (level: Level) => Run | undefined;
};

export const methods: Record<string, Method> = {
    "Array.prototype.filter": {
        group: "base",
        prepare: (l) => (rows) => rows.filter(l.callback),
    },
    "json-array-filter": {
        group: "query",
        prepare: (l) => (rows) => filter(rows, l.ours),
    },
    "lodash, callback": {
        group: "callback",
        prepare: (l) => (rows) => lodash.filter(rows, l.callback),
    },
    "es-toolkit, callback": {
        group: "callback",
        prepare: (l) => (rows) => compat.filter(rows, l.callback) as Row[],
    },
    "underscore, callback": {
        group: "callback",
        prepare: (l) => (rows) => underscore.filter(rows, l.callback),
    },
    "remeda, callback": {
        group: "callback",
        prepare: (l) => (rows) => remeda.filter(rows, l.callback),
    },
    "ramda, callback": {
        group: "callback",
        prepare: (l) => (rows) => R.filter(l.callback, rows),
    },
    "lodash, matchers": {
        group: "blocks",
        prepare: (l) => {
            const test = l.lodashStyle(lodash);
            return (rows) => lodash.filter(rows, test);
        },
    },
    "es-toolkit, matchers": {
        group: "blocks",
        prepare: (l) => {
            const test = l.lodashStyle(compat as unknown as typeof lodash);
            return (rows) => compat.filter(rows, test) as Row[];
        },
    },
    "underscore, matchers": {
        group: "blocks",
        prepare: (l) =>
            l.underscore &&
            ((rows) => underscore.filter(rows, l.underscore as any)),
    },
    "remeda, matchers": {
        group: "blocks",
        prepare: (l) => {
            const test = l.remeda();
            return (rows) => remeda.filter(rows, test);
        },
    },
    "ramda, matchers": {
        group: "blocks",
        prepare: (l) => {
            const test = l.ramda();
            return (rows) => R.filter(test, rows);
        },
    },
    "jsonpath-plus": {
        group: "query",
        prepare: (l) => (rows) =>
            JSONPath({
                path: l.jsonpath,
                json: rows as any,
                wrap: true,
            }) as Row[],
    },
    jmespath: {
        group: "query",
        prepare: (l) => (rows) => jmespath.search(rows, l.jmespath) as Row[],
    },
    sift: {
        group: "query",
        prepare: (l) => {
            const test = sift(l.sift);
            return (rows) => rows.filter((r) => test(r));
        },
    },
};

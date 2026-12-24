import { availableParallelism } from "node:os";
import {
    isMainThread,
    parentPort,
    Worker,
    workerData,
} from "node:worker_threads";

/** One row of the large benchmark: nested objects, optional parts, mixed types and arrays. */
export type Row = {
    id: number;
    guid: string;
    status: "active" | "trial" | "paused" | "closed" | "banned";
    active: boolean;
    /** Deliberately mixed: 70 % numbers, 15 % numbers stored as text, 15 % null. */
    score: number | string | null;
    name: { first: string; last: string };
    profile: {
        age: number;
        email: string;
        verified: boolean;
        address: {
            city: string;
            country: string;
            zip: string;
            geo: { lat: number; lng: number };
        };
    };
    /** 10 % null and 10 % missing. */
    company?: { name: string; industry: string; size: number } | null;
    tags: string[];
    orders: { sku: string; quantity: number; price: number }[];
    createdAt: string;
    settings: {
        theme: string;
        notifications: { email: boolean; sms: boolean; frequency: string };
    };
};

const statuses = ["active", "trial", "paused", "closed", "banned"] as const;
const firsts = [
    "Anna",
    "Mikko",
    "Liisa",
    "John",
    "Mary",
    "Juhani",
    "Sofia",
    "Peter",
    "Elena",
    "Omar",
];
const lasts = [
    "Virtanen",
    "Korhonen",
    "Smith",
    "Doe",
    "Garcia",
    "Nieminen",
    "Brown",
    "Jones",
    "Laine",
    "Rossi",
];
const places = [
    ["Helsinki", "FI"],
    ["Hamina", "FI"],
    ["Tampere", "FI"],
    ["Oulu", "FI"],
    ["Stockholm", "SE"],
    ["Uppsala", "SE"],
    ["Hamburg", "DE"],
    ["Berlin", "DE"],
    ["London", "GB"],
    ["Leeds", "GB"],
    ["Houston", "US"],
    ["Boston", "US"],
] as const;
const industries = [
    "Software",
    "Finance",
    "Healthcare",
    "Retail",
    "Energy",
    "Manufacturing",
];
const tagPool = [
    "vip",
    "new",
    "beta",
    "partner",
    "newsletter",
    "overdue",
    "export",
    "legacy",
];
const domains = ["example.com", "example.org", "example.net", "test.example"];
const themes = ["dark", "light", "system"];
const frequencies = ["daily", "weekly", "monthly", "never"];

const blockSize = 10_000;

/** One block of rows as JSON. The seed depends on the block, so blocks can be made in any order. */
const makeBlock = (start: number, size: number): string => {
    let seed = 20261224 + start;
    const random = (k: number) => {
        seed = (seed * 48271) % 2147483647;
        return seed % k;
    };
    const pick = <T,>(list: readonly T[]): T => {
        return list[random(list.length)]!;
    };
    const two = (n: number) => {
        return String(n).padStart(2, "0");
    };
    const make = (id: number): Row => {
        const first = pick(firsts);
        const last = pick(lasts);
        const [city, country] = pick(places);
        const kind = random(100);
        const number = random(1001) / 10;
        const work = random(10);
        return {
            id,
            guid: `${id.toString(16).padStart(8, "0")}-${random(65536).toString(16)}-${random(2147483646).toString(16)}`,
            status: pick(statuses),
            active: random(2) === 0,
            score: kind < 70 ? number : kind < 85 ? String(number) : null,
            name: { first, last },
            profile: {
                age: 18 + random(70),
                email: `${first}.${last}${id}@${pick(domains)}`.toLowerCase(),
                verified: random(3) > 0,
                address: {
                    city,
                    country,
                    zip: String(10000 + random(90000)),
                    geo: {
                        lat: random(180000) / 1000 - 90,
                        lng: random(360000) / 1000 - 180,
                    },
                },
            },
            ...(work === 0
                ? {}
                : {
                      company:
                          work === 1
                              ? null
                              : {
                                    name: `Company ${random(50000)}`,
                                    industry: pick(industries),
                                    size: 1 + random(5000),
                                },
                  }),
            tags: Array.from({ length: random(5) }, () => pick(tagPool)),
            orders: Array.from({ length: 1 + random(2) }, () => ({
                sku: `SKU-${random(10000)}`,
                quantity: 1 + random(9),
                price: random(100000) / 100,
            })),
            createdAt: `${2018 + random(9)}-${two(1 + random(12))}-${two(1 + random(28))}T${two(random(24))}:${two(random(60))}:00Z`,
            settings: {
                theme: pick(themes),
                notifications: {
                    email: random(2) === 0,
                    sms: random(4) === 0,
                    frequency: pick(frequencies),
                },
            },
        };
    };
    return JSON.stringify(
        Array.from({ length: size }, (_, i) => make(start + i + 1)),
    );
};

/**
 * Deterministic rows. Worker threads write them as JSON and this thread parses that, so the objects
 * have the same memory layout and separate string instances that rows from a file or an API have.
 * The workers have ended when the promise resolves, so they do not disturb a measurement.
 */
export const makeRows = async (count: number): Promise<Row[]> => {
    const rows = new Array<Row>(count);
    let next = 0;
    const run = () => {
        return new Promise<void>((resolve, reject) => {
            const worker = new Worker(new URL(import.meta.url), {
                workerData: "makeRows",
            });
            const request = () => {
                if (next >= count)
                    return void worker.terminate().then(() => resolve());
                worker.postMessage([next, Math.min(blockSize, count - next)]);
                next += blockSize;
            };
            worker.on("message", ([start, json]: [number, string]) => {
                request();
                const parsed = JSON.parse(json) as Row[];
                for (let i = 0; i < parsed.length; i++)
                    rows[start + i] = parsed[i]!;
            });
            worker.on("error", reject);
            request();
        });
    };
    await Promise.all(
        Array.from({ length: Math.min(6, availableParallelism()) }, run),
    );
    return rows;
};

if (!isMainThread && workerData === "makeRows") {
    parentPort!.on("message", ([start, size]: [number, number]) =>
        parentPort!.postMessage([start, makeBlock(start, size)]),
    );
}

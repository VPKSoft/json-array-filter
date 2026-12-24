// Usage: npm run bench:large -- [rows, or "all"] [part of a method name, or ""] [level]
// New results replace the same ones in the results folder and leave the others in place.
// Every method and level runs in a process of its own, so that none affects how V8 optimizes another.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, totalmem } from "node:os";
import { fileURLToPath } from "node:url";
import { makeRows, type Row } from "./data.mts";
import { levels, methods } from "./filters.mts";
import { writeReport } from "./report.mts";

const sizes = [10_000, 100_000, 1_000_000, 10_000_000];

export type Result = {
    method: string;
    level: string;
    ms: number;
    min: number;
    max: number;
    runs: number;
    matches: number;
    checksum: number;
};

const checksum = (rows: Row[]) => {
    return rows.reduce((sum, r, i) => (sum * 31 + r.id + i) % 2147483647, 7);
};

const measure = async (
    method: string,
    level: string,
    count: number,
): Promise<Omit<Result, "method" | "level">> => {
    const run = methods[method]!.prepare(levels[level]!)!;
    const rows = await makeRows(count);
    // Warm up on a small part, so that slow methods are optimized too without taking minutes.
    const sample = rows.slice(0, Math.min(count, 100_000));
    for (let i = 0; i < 15; i++) run(sample);
    run(rows);
    // Small data needs more rounds to be optimized, and several filterings per timing to be measurable.
    let repeats = 1;
    if (count <= 1_000_000) {
        let rounds = 0;
        const begin = performance.now();
        while (performance.now() - begin < 500) {
            run(rows);
            rounds++;
        }
        repeats = Math.max(
            1,
            Math.ceil((20 * rounds) / (performance.now() - begin)),
        );
    }
    const times: number[] = [];
    let found: Row[] = [];
    const begin = performance.now();
    while (
        times.length < 3 ||
        (times.length < 9 && performance.now() - begin < 10_000)
    ) {
        found = [];
        const start = performance.now();
        for (let i = 0; i < repeats; i++) found = run(rows);
        times.push((performance.now() - start) / repeats);
    }
    times.sort((a, b) => a - b);
    return {
        ms: times[times.length >> 1]!,
        min: times[0]!,
        max: times[times.length - 1]!,
        runs: times.length,
        matches: found.length,
        checksum: checksum(found),
    };
};

const runAll = (
    count: number,
    methodPart: string,
    onlyLevel: string | undefined,
): void => {
    console.log(`${count} rows`);
    const file = `bench/large/results/${count}.json`;
    const fresh: Result[] = [];
    // Level by level, so that a slow change in the computer's load does not hit only one method.
    for (const level of Object.keys(levels)) {
        if (onlyLevel && level !== onlyLevel) continue;
        for (const method of Object.keys(methods)) {
            if (
                !method.includes(methodPart) ||
                !methods[method]!.prepare(levels[level]!)
            )
                continue;
            const child = spawnSync(
                process.execPath,
                [
                    "--max-old-space-size=26000",
                    fileURLToPath(import.meta.url),
                    "--one",
                    method,
                    level,
                    String(count),
                ],
                { encoding: "utf8", maxBuffer: 1e8 },
            );
            if (child.status !== 0) {
                console.log(
                    `FAILED ${method}, level ${level}: ${child.stderr.trim().slice(0, 600)}`,
                );
                process.exitCode = 1;
                continue;
            }
            const result: Result = {
                method,
                level,
                ...JSON.parse(child.stdout),
            };
            fresh.push(result);
            console.log(
                `level ${level}  ${method.padEnd(24)}${result.ms.toFixed(3).padStart(10)} ms  ` +
                    `(${result.min.toFixed(3)}-${result.max.toFixed(3)}, ${result.runs} runs)  ${result.matches} matches`,
            );
        }
    }
    const old: Result[] = existsSync(file)
        ? JSON.parse(readFileSync(file, "utf8")).results
        : [];
    const all = [
        ...fresh,
        ...old.filter(
            (o) =>
                !fresh.some(
                    (f) => f.method === o.method && f.level === o.level,
                ),
        ),
    ];
    const names = Object.keys(methods);
    all.sort(
        (a, b) =>
            Number(a.level) - Number(b.level) ||
            names.indexOf(a.method) - names.indexOf(b.method),
    );
    let same = true;
    for (const r of all) {
        const reference = all.find((x) => x.level === r.level)!;
        if (
            r.matches === reference.matches &&
            r.checksum === reference.checksum
        )
            continue;
        console.log(`DIFFERENT MATCHES: ${r.method}, level ${r.level}`);
        process.exitCode = 1;
        same = false;
    }
    if (same)
        console.log("All methods returned the same rows in the same order.");
    const machine = {
        cpu: cpus()[0]!.model.trim(),
        memoryGB: Math.round(totalmem() / 2 ** 30),
        node: process.version,
    };
    mkdirSync("bench/large/results", { recursive: true });
    writeFileSync(
        file,
        `${JSON.stringify(
            {
                date: new Date().toISOString().slice(0, 10),
                rows: count,
                machine,
                results: all,
            },
            null,
            2,
        )}\n`,
    );
};

const [first, second, third] = process.argv.slice(2);
if (first === "--one") {
    console.log(
        JSON.stringify(await measure(second!, third!, Number(process.argv[5]))),
    );
} else {
    const chosen = !first || first === "all" ? sizes : [Number(first)];
    for (const count of chosen) runAll(count, second ?? "", third);
    writeReport();
}

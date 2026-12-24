// Usage: npm run bench:large -- [rows] [part of a method name]
// Every method and level runs in a process of its own, so that none affects how V8 optimizes another.
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { cpus, totalmem } from "node:os";
import { fileURLToPath } from "node:url";
import { makeRows, type Row } from "./data.js";
import { groups, levels, methods } from "./filters.js";

type Result = { method: string; level: string; ms: number; min: number; max: number; runs: number; matches: number; checksum: number };

const checksum = (rows: Row[]) => rows.reduce((sum, r, i) => (sum * 31 + r.id + i) % 2147483647, 7);

async function measure(method: string, level: string, count: number): Promise<Omit<Result, "method" | "level">> {
    const run = methods[method]!.prepare(levels[level]!)!;
    const rows = await makeRows(count);
    // Warm up on a small part, so that slow methods are optimized too without taking minutes.
    const sample = rows.slice(0, Math.min(count, 100_000));
    for (let i = 0; i < 15; i++) run(sample);
    run(rows);
    const times: number[] = [];
    let found: Row[] = [];
    const begin = performance.now();
    while (times.length < 3 || (times.length < 9 && performance.now() - begin < 10_000)) {
        found = [];
        const start = performance.now();
        found = run(rows);
        times.push(performance.now() - start);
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
}

const [first, second, third] = process.argv.slice(2);
if (first === "--one") {
    console.log(JSON.stringify(await measure(second!, third!, Number(process.argv[5]))));
} else {
    const count = Number(first ?? 10_000_000);
    const results: Result[] = [];
    const failures: string[] = [];
    // Level by level, so that a slow change in the computer's load does not hit only one method.
    for (const level of Object.keys(levels)) {
        for (const method of Object.keys(methods)) {
            if (second && !method.includes(second)) continue;
            if (!methods[method]!.prepare(levels[level]!)) continue;
            const child = spawnSync(
                process.execPath,
                ["--max-old-space-size=26000", fileURLToPath(import.meta.url), "--one", method, level, String(count)],
                { encoding: "utf8", maxBuffer: 1e8 },
            );
            if (child.status !== 0) {
                failures.push(`${method}, level ${level}: ${child.stderr.trim().split("\n").slice(0, 8).join(" | ").slice(0, 600)}`);
                console.log(`FAILED ${failures.at(-1)}`);
                continue;
            }
            const result: Result = { method, level, ...JSON.parse(child.stdout) };
            results.push(result);
            console.log(
                `level ${level}  ${method.padEnd(24)}${result.ms.toFixed(0).padStart(8)} ms  ` +
                    `(${result.min.toFixed(0)}-${result.max.toFixed(0)}, ${result.runs} runs)  ${result.matches} matches`,
            );
        }
    }
    const differing = results.filter((r) => {
        const reference = results.find((x) => x.level === r.level)!;
        return r.matches !== reference.matches || r.checksum !== reference.checksum;
    });
    for (const r of differing) console.log(`DIFFERENT MATCHES: ${r.method}, level ${r.level}`);
    if (!differing.length) console.log("All methods returned the same rows in the same order.");

    const machine = { cpu: cpus()[0]!.model.trim(), memoryGB: Math.round(totalmem() / 2 ** 30), node: process.version };
    mkdirSync("bench/large/results", { recursive: true });
    writeFileSync(
        `bench/large/results/${count}${second ? `-${second}` : ""}.json`,
        JSON.stringify(
            {
                date: new Date().toISOString().slice(0, 10),
                rows: count,
                machine,
                levels: Object.fromEntries(Object.entries(levels).map(([k, l]) => [k, { title: l.title, conditions: l.conditions }])),
                groups,
                results: results.map((r) => ({ ...r, group: methods[r.method]!.group })),
                failures,
            },
            null,
            2,
        ) + "\n",
    );
    if (differing.length || failures.length) process.exitCode = 1;
}

// Writes results.md from the JSON files in the results folder.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { groups, levels, methods } from "./filters.mts";
import type { Result } from "./run.mts";

const ours = "json-array-filter";
const folder = "bench/large/results";
const whole = (n: number) => {
    return n.toLocaleString("en-US");
};
const time = (ms: number) => {
    return ms >= 100
        ? whole(Math.round(ms))
        : String(Number(ms.toPrecision(3)));
};
const line = (cells: string[]) => {
    return `| ${cells.join(" | ")} |`;
};

export const writeReport = (): void => {
    const files = readdirSync(folder)
        .filter((f) => f.endsWith(".json"))
        .map(
            (f) =>
                JSON.parse(readFileSync(`${folder}/${f}`, "utf8")) as {
                    date: string;
                    rows: number;
                    machine: any;
                    results: Result[];
                },
        )
        .sort((a, b) => b.rows - a.rows);
    const keys = Object.keys(levels);
    const header = (first: string) => {
        return [
            line([first, ...keys.map((k) => `Level ${k}`)]),
            line(["---", ...keys.map(() => "---:")]),
        ];
    };
    const { machine } = files[0]!;
    const out = [
        "# Results",
        "",
        `Written by \`npm run bench:large\`. Measured on ${machine.cpu}, ${machine.memoryGB} GB of memory, Node ${machine.node}.`,
        "Times are medians in milliseconds. The number in brackets is relative to this library, so below 1.0x is faster than it.",
        "",
        "| Level | Filter | Conditions |",
        "|---|---|---:|",
        ...keys.map((k) =>
            line([k, levels[k]!.title, String(levels[k]!.conditions)]),
        ),
    ];
    for (const file of files) {
        const find = (method: string, level: string) => {
            return file.results.find(
                (r) => r.method === method && r.level === level,
            );
        };
        out.push(
            "",
            `## ${whole(file.rows)} objects`,
            "",
            `Measured ${file.date}.`,
            "",
            ...header("Matches"),
        );
        out.push(
            line([
                "all methods",
                ...keys.map((k) => whole(find(ours, k)?.matches ?? 0)),
            ]),
        );
        const row = (method: string) => {
            return line([
                method === ours ? `**${ours}**` : method,
                ...keys.map((k) => {
                    const r = find(method, k);
                    const base = find(ours, k);
                    return r && base
                        ? `${time(r.ms)} (${(r.ms / base.ms).toFixed(1)}x)`
                        : "-";
                }),
            ]);
        };
        for (const group of ["query", "blocks", "callback", "base"] as const) {
            const names = Object.keys(methods).filter(
                (m) => m !== ours && methods[m]!.group === group,
            );
            out.push(
                "",
                ...header(groups[group]),
                row(ours),
                ...names.map(row),
            );
        }
    }
    writeFileSync("bench/large/results.md", `${out.join("\n")}\n`);
};

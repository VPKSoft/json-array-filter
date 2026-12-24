// Runs as part of "npm version", in the package folder:
// - "check" runs before the version changes and stops it when no changes are listed under "Unreleased"
// - "release" runs after it and moves those changes under the new version
import { readFileSync, writeFileSync } from "node:fs";

const file = "CHANGELOG.md";
const heading = "## Unreleased";

const fail = (message) => {
    console.error(message);
    process.exit(1);
};

const text = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const parts = text.split(`\n${heading}\n`);
if (parts.length !== 2) {
    fail(`${file} must have one "${heading}" heading.`);
}

const [before, after] = parts;
if (after.split("\n## ")[0].trim() === "") {
    fail(`List the changes under "${heading}" in ${file} first.`);
}

if (process.argv[2] === "release") {
    const { version } = JSON.parse(readFileSync("package.json", "utf8"));
    const date = new Date().toISOString().slice(0, 10);
    writeFileSync(
        file,
        `${before}\n${heading}\n\n## ${version} - ${date}\n${after}`,
    );
}

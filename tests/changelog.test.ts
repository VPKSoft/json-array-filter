import { spawnSync } from "node:child_process";
import {
    copyFileSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(__dirname, "..");
const { scripts } = JSON.parse(
    readFileSync(join(root, "package.json"), "utf8"),
);
let folder: string;

beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "changelog-"));
    mkdirSync(join(folder, "scripts"));
    for (const file of [".npmrc", "scripts/changelog.mjs"]) {
        copyFileSync(join(root, file), join(folder, file));
    }
    writeFileSync(
        join(folder, "package.json"),
        JSON.stringify({
            name: "example",
            version: "0.1.0",
            scripts: {
                preversion: scripts.preversion,
                version: scripts.version,
            },
        }),
    );
});

afterEach(() => {
    rmSync(folder, { recursive: true, force: true });
});

const npmVersion = (changelog: string) => {
    writeFileSync(join(folder, "CHANGELOG.md"), changelog);
    const { status } = spawnSync("npm version minor", {
        cwd: folder,
        shell: true,
    });
    return {
        status,
        version: JSON.parse(readFileSync(join(folder, "package.json"), "utf8"))
            .version,
        changelog: readFileSync(join(folder, "CHANGELOG.md"), "utf8"),
    };
};

test("npm version moves the unreleased changes under the new version", () => {
    const result = npmVersion(
        "# Changelog\n\n## Unreleased\n\n- New\n\n## 0.1.0\n\n- Old\n",
    );
    expect(result.status).toBe(0);
    expect(result.version).toBe("0.2.0");
    expect(result.changelog).toMatch(
        /^# Changelog\n\n## Unreleased\n\n## 0\.2\.0 - \d{4}-\d\d-\d\d\n\n- New\n\n## 0\.1\.0\n\n- Old\n$/,
    );
}, 30_000);

test("npm version changes nothing when no changes are listed", () => {
    const changelog = "# Changelog\n\n## Unreleased\n\n## 0.1.0\n\n- Old\n";
    const result = npmVersion(changelog);
    expect(result.status).not.toBe(0);
    expect(result.version).toBe("0.1.0");
    expect(result.changelog).toBe(changelog);
}, 30_000);

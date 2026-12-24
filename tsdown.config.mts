import { defineConfig } from "tsdown";

export default defineConfig({
    entry: ["src/index.ts", "src/builder.ts"],
    format: ["cjs", "esm"],
    dts: true,
    sourcemap: true,
    clean: true,
});

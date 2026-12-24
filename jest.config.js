module.exports = {
    testEnvironment: "node",
    // The source imports "./index.js", as TypeScript wants, but only index.ts exists.
    moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
    transform: {
        "^.+\\.(t|j)sx?$": "@swc/jest",
    },
};

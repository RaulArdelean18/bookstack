/** @type {import("jest").Config} */
module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
  transform: { "^.+\\.ts$": ["ts-jest", { tsconfig: { module: "node16", moduleResolution: "node16", esModuleInterop: true, strict: true, target: "ES2022" } }] },
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
};

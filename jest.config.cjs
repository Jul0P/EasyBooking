module.exports = {
  testEnvironment: "node",
  testMatch: [
    "<rootDir>/tests/unit/**/*.test.ts",
    "<rootDir>/tests/integration/**/*.test.ts",
    "<rootDir>/tests/security/**/*.test.ts",
  ],
  transform: { "^.+\\.ts$": ["ts-jest", { tsconfig: "tsconfig.jest.json" }] },
  collectCoverageFrom: [
    "apps/api/src/app.ts",
    "apps/api/src/auth/**/*.ts",
    "apps/api/src/rooms/**/*.ts",
    "apps/api/src/reservations/**/*.ts",
  ],
};

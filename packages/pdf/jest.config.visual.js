/** @type {import("jest").Config} */

/**
 * Visual / appearance tests generate real PDFs with Puppeteer (not mocked).
 * Requires Chrome for Testing (`npx puppeteer browsers install chrome`).
 */
module.exports = {
  testEnvironment: "node",
  moduleNameMapper: {
    "^@src/(.*)$": "<rootDir>/src/$1",
  },
  rootDir: ".",
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: "<rootDir>/tsconfig.test.json",
      },
    ],
  },
  testMatch: ["<rootDir>/tests/visual/**/*.test.ts"],
  testTimeout: 60000,
};

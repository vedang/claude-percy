import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      include: ["src/**/*.ts"],
      provider: "v8",
      reporter: ["text", "lcov", "html"],
      reportsDirectory: "coverage",
    },
    environment: "node",
    exclude: [
      "**/*.integration.test.ts",
      "**/*.llm.test.ts",
      "node_modules/**",
    ],
    include: ["tests/**/*.test.ts"],
  },
});

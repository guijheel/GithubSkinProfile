import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
};

export default defineConfig({
  resolve: { alias },
  // tsconfig keeps `jsx: preserve` for Next; tests need the automatic runtime
  // because the JSX transform runs through esbuild here.
  esbuild: { jsx: "automatic" },
  test: {
    projects: [
      {
        // Domain logic, server actions and route handlers: no DOM needed.
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        // Client components rendered with Testing Library.
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["./vitest.setup.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts"],
      exclude: ["src/lib/**/*.test.ts", "src/lib/**/*.d.ts"],
      reporter: ["text-summary", "lcov"],
      // The rest of the app is reported for information only: components and
      // pages are covered by the Playwright suite instead.
      thresholds: { lines: 75 },
    },
  },
});

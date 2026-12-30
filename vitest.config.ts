import path from "node:path";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

export default defineConfig({
  resolve: {
    alias: {
      "server-only": path.join(root, "tests/stubs/server-only.ts"),
      "@": root,
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary"],
      include: ["lib/cms/**/*.ts"],
      // Bound to the Next request (cookies, headers) or to a live Supabase project: covered by the browser tests instead.
      exclude: ["lib/cms/auth/index.ts", "lib/cms/paths.ts", "lib/cms/server.ts", "lib/cms/store/index.ts", "lib/cms/i18n/**"],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 },
    },
  },
});

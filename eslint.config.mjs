import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "drizzle/**",
    "playwright-report/**",
    "test-results/**",
  ]),
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExpressionStatement[directive='use server']",
          message:
            "Mutations go through /api route handlers wrapped in apiRoute(). Server actions can be posted to public paths and skip the passcode gate.",
        },
      ],
    },
  },
  {
    files: ["src/features/**", "src/components/**", "src/contracts/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/contracts/server",
                "@/contracts/server/*",
                "./server",
                "./server/*",
                "@/db/*",
                "@/server/*",
                "@/fixtures/*",
              ],
              message:
                "Client-facing code only sees client-safe contracts. Load data in the page or route handler and pass it in.",
            },
          ],
        },
      ],
    },
  },
  // Playwright fixtures take a `use` callback, which this rule mistakes for React's.
  { files: ["e2e/**"], rules: { "react-hooks/rules-of-hooks": "off" } },
]);

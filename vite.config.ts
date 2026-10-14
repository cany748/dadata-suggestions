/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { playwright } from "@vitest/browser-playwright";
import dts from "unplugin-dts/vite";

const pkg = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8")) as { version: string };

// `vite build --mode iife` builds a bundle for `<script>` without a bundler
export default defineConfig(({ mode }) => ({
  define: {
    __VERSION__: JSON.stringify(pkg.version),
  },
  build:
    mode === "iife"
      ? {
          lib: { entry: "./src/iife.ts", formats: ["iife"], name: "DadataSuggestions", fileName: () => "dadata-suggestions.iife.js" },
          emptyOutDir: false,
        }
      : {
          lib: {
            entry: { "dadata-suggestions": "./src/main.ts", jquery: "./src/jquery.ts" },
            formats: ["es"],
          },
          rolldownOptions: {
            output: { chunkFileNames: "[name].js" },
          },
        },
  plugins:
    mode === "iife"
      ? []
      : [
          dts({
            tsconfigPath: "./tsconfig.app.json",
            include: ["./src/**/*", "./env.d.ts"],
            entryRoot: "./src",
            exclude: ["./src/iife.ts"],
          }),
        ],
  test: {
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
      screenshotFailures: false,
    },
    coverage: { include: ["src/**/*"] },
    include: ["test/specs/*.js"],
    setupFiles: ["test/setup.js"],
    globals: true,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("src", import.meta.url)),
    },
  },
}));

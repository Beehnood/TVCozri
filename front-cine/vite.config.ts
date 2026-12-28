import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
/// <reference types="vitest" />

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({

  plugins: [react(), {
    name: "symfony-entry",
    apply: "build",
    writeBundle(options) {
      const dir = options.dir!;
      const html = readFileSync(resolve(dir, "index.html"), "utf8");
      const shell = html.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, "<!--seo-->");
      if (shell === html) throw new Error("Missing SEO insertion point");
      writeFileSync(resolve(dir, "app-shell.html"), shell);
    },
  }],

  test: {
    globals: true,
    environment: "jsdom",

    setupFiles: "./src/setupTests.ts",

    coverage: {
      provider: "v8",
      reporter: ["text", "html"],

      exclude: [
        "node_modules/",
        "src/main.tsx",
        "src/vite-env.d.ts",
        "dist/",
        "*.config.*",
        "coverage/"
      ]
    }
  }
});
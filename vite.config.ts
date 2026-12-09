// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// GitHub Pages build: BASE_PATH is set by .github/workflows/deploy.yml (e.g. "/repo-name/").
const vercel = process.env["VERCEL"] === "1";
const base = vercel ? "/" : process.env["BASE_PATH"] || "/";
const githubPages = !vercel && Boolean(process.env["BASE_PATH"]);

export default defineConfig({
  vite: {
    base,
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
    },
    preview: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
    },
  },
  nitro: vercel ? { preset: "vercel" } : false,
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    server: { entry: "server" },
    // GitHub Pages is static hosting: emit a client-only SPA shell.
    ...(githubPages ? { spa: { enabled: true } } : {}),
  },
});

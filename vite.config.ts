import { defineConfig, normalizePath, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { securityHeaders } from "./shared/security-headers";
import { cardText } from "./scripts/lib/news.mjs";

/**
 * Cuts each announcement text in content/announcements.json to what its
 * news card shows, as the build cuts Facebook posts. It runs here, in Node,
 * for the dev server, the tests and both bundles alike: the cutting code
 * uses Intl.Segmenter and a regex lookbehind, which some browsers this
 * site supports lack (Firefox before 125, Safari before 16.4), so it must
 * not reach the browser bundle.
 */
function announcementCards(): Plugin {
  const file = normalizePath(
    path.resolve(__dirname, "content/announcements.json"),
  );
  return {
    name: "announcement-cards",
    // Before Vite turns the JSON into a module.
    enforce: "pre",
    transform(code, id) {
      // The dev server marks the browser's import with "?import"; other
      // queries (?raw, ?url) don't hold the JSON itself.
      if (id !== file && id !== `${file}?import`) return;
      const content = JSON.parse(code);
      for (const item of content.items ?? []) {
        for (const lang of ["ru", "en"]) {
          const text = item.text?.[lang];
          if (typeof text === "string") item.text[lang] = cardText(text);
        }
      }
      return { code: JSON.stringify(content), map: null };
    },
  };
}

// One config for the dev server, the browser bundle, the SSR bundle that
// scripts/prerender.mjs renders pages with, `vite preview` and the tests.
export default defineConfig({
  server: {
    port: 8080,
  },
  // `vite preview` sends the same security headers as Vercel, so a too-strict
  // policy shows up locally. Not on the dev server: hot reload needs inline
  // scripts.
  preview: {
    headers: securityHeaders,
  },
  build: {
    outDir: "dist/spa",
  },
  define: {
    // Same value in the prerendered HTML and in the browser bundle.
    __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()),
  },
  plugins: [react(), announcementCards()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./client"),
    },
  },
});

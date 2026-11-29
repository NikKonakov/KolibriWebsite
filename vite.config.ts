import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { securityHeaders } from "./shared/security-headers";

// One config for the dev server, the browser bundle, the SSR bundle that
// scripts/prerender.mjs renders pages with, and `vite preview`.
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
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./client"),
    },
  },
});

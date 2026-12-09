import { defineConfig } from "astro/config";

// Served from GitHub Pages at https://0-draft.github.io/codename/
export default defineConfig({
  site: "https://0-draft.github.io",
  base: "/codename",
  trailingSlash: "always",
  build: { format: "directory" },
});

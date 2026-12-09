import { defineConfig } from "astro/config";

// Served from GitHub Pages at https://kanywst.github.io/codename/
export default defineConfig({
  site: "https://kanywst.github.io",
  base: "/codename",
  trailingSlash: "always",
  build: { format: "directory" },
});

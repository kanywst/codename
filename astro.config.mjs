import { defineConfig } from "astro/config";

// Served from GitHub Pages at https://kanywst.github.io/coined/
export default defineConfig({
  site: "https://kanywst.github.io",
  base: "/coined",
  trailingSlash: "always",
  build: { format: "directory" },
});

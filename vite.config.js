import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves the site from /<repo-name>/. A trial version can be
// built into a sub-folder with BASE=/dugun-davetiye/yeni/ (see deploy.yml).
export default defineConfig({
  base: process.env.BASE || "/dugun-davetiye/",
  plugins: [react()],
});

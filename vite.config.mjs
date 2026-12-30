import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  appType: "mpa",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), "index.html"),
        adminLogin: resolve(process.cwd(), "admin/login.html"),
        adminDashboard: resolve(process.cwd(), "admin/dashboard/index.html")
      }
    }
  }
});

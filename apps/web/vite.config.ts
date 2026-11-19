import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    host: "127.0.0.1",
    port: mode === "test" ? 5174 : 5173,
    strictPort: true,
    proxy: {
      "/api": `http://127.0.0.1:${mode === "test" ? 3002 : 3001}`,
    },
  },
}));

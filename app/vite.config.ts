import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    alias: {
      "@legacy-assets": path.resolve(__dirname, "../assets"),
    },
  },
  server: {
    fs: {
      allow: [path.resolve(__dirname, "..")],
    },
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/, /assets\//],
    },
    rollupOptions: {
      output: {
        manualChunks: {
          three: ["three"],
          echarts: ["echarts"],
          motion: ["framer-motion"],
        },
      },
    },
  },
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "node:path";

export default defineConfig({ base: "./", plugins: [react(), tailwind(), viteSingleFile()], resolve: { alias: { "@": path.resolve(__dirname, "src") } } });

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  // Load environment variables from the project root.
  envDir: "../",

  server: {
    port: 5173,
    host: "localhost",
  },
});
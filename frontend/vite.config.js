import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path'; //

export default defineConfig({
  plugins: [react()],
  // Pre-render build (scripts/prerender.mjs): bundle this CommonJS package
  // so Node can import its named exports.
  ssr: {
    noExternal: ["react-helmet-async"],
  },
  resolve: {
    alias: {
      // This tells Vite that "@" means the "src" folder
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
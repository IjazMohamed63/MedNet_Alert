import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://localhost:5035" },
    port: 5185, // Set your desired port here
  },
  optimizeDeps: {
    exclude: ["lucide-react"],
  },
});

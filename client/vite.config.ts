import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from "@tailwindcss/vite";

const to = (port: number, prefix: string) => ({
  target: `http://localhost:${port}`,
  changeOrigin: true,
  rewrite: (p: string) => p.replace(new RegExp("^" + prefix), ""),
});

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/svc/user": to(3000, "/svc/user"),
      "/svc/admin": to(4000, "/svc/admin"),
      "/svc/music": to(5000, "/svc/music"),
    },
  },
});
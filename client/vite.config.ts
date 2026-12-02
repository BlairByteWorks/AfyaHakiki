import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    allowedHosts: ['.lhr.life', '.trycloudflare.com'],
    proxy: { '/api': { target: 'http://127.0.0.1:5000', changeOrigin: true } },
  },
  // A same-origin browser URL is proxied to the local Express API.
  // No database credentials or signing secrets are present in this file.
  preview: { port: 4173, proxy: { '/api': { target: 'http://127.0.0.1:5000', changeOrigin: true } } },
})

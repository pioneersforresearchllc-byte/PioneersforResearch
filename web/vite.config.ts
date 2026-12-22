import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // The "p2-" prefix gives every script a new address. On 2026-12-22 a
        // Cloudflare edge cached the site's HTML under some old script
        // addresses (served during a deploy), which left dashboards blank.
        // New addresses are never in that bad cache.
        entryFileNames: 'assets/p2-[name]-[hash].js',
        chunkFileNames: 'assets/p2-[name]-[hash].js',
        assetFileNames: 'assets/p2-[name]-[hash][extname]',
      },
    },
  },
})

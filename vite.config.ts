import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { serviceWorker } from './scripts/service-worker-plugin.ts'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the app from /<repo>/, so the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), serviceWorker()],
  // The lazy 3D chunk is mostly three.js's WebGL renderer (about 610 KB, 152 KB gzipped).
  build: { chunkSizeWarningLimit: 650 },
})

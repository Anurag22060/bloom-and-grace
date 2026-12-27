import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// The API is served from the same origin in development and production,
// which keeps the refresh cookie first-party.
const proxy = { '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:8080' }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
  test: { environment: 'jsdom' },
})

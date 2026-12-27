import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  define: mode === 'desktop' ? { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/') } : {},
  // The app's CSP allows only bundled files, so fonts must not be inlined as data: URLs.
  build: { assetsInlineLimit: mode === 'desktop' ? 0 : undefined },
  plugins: [react()],
}))

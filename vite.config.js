import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  define: mode === 'desktop' ? { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/') } : {},
  plugins: [react()],
}))

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base, so the same build works at any path (such as a GitHub Pages project page).
  base: './',
  plugins: [react()],
})

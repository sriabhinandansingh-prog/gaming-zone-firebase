import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// BASE_PATH lets the same source build for Firebase Hosting ("/") and for a
// sub-path preview such as GitHub Pages ("/gaming-zone-firebase/").
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
})

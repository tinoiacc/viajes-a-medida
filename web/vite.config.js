import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
  port: 5173,
  allowedHosts: ['.trycloudflare.com', '.devtunnels.ms'],
  proxy: { '/api': 'http://localhost:3000' },
},
})

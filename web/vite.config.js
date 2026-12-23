import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Solo para desarrollo: permite abrir la web por un túnel (Cloudflare o Dev Tunnels) y
  // manda los pedidos a /api a la API local
  server: {
    port: 5173,
    allowedHosts: ['.trycloudflare.com', '.devtunnels.ms'],
    proxy: { '/api': 'http://localhost:3000' },
  },
})

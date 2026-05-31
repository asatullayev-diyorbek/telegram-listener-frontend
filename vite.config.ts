import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api.php':  'http://localhost:8000',
      '/media.php': 'http://localhost:8000',
      '/auth.php':     'http://localhost:8000',
      '/accounts.php': 'http://localhost:8000',
    },
  },
})

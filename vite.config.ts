import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // Pre-bundle up front: discovering it at the first upload would reload the page and drop the photo.
  optimizeDeps: { include: ['@huggingface/transformers'] },
  worker: { format: 'es' },
})

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' keeps the build working from any static host path (GitHub Pages, Cloudflare Pages, Netlify).
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: { dedupe: ['react', 'react-dom', 'three'] },
  build: {
    rollupOptions: { output: { manualChunks: (id) => (id.includes('three') || id.includes('@react-three') ? 'three' : undefined) } },
  },
});

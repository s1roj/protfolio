import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

const api = 'http://127.0.0.1:5050';

export default defineConfig({
  resolve: { alias: { '@shared': fileURLToPath(new URL('../shared', import.meta.url)) } },
  build: { target: 'es2022' },
  server: {
    port: 5180,
    strictPort: true,
    host: true,
    fs: { allow: ['..'] },
    proxy: { '/api': api, '/uploads': api, '/ws': { target: api.replace('http', 'ws'), ws: true } },
  },
});

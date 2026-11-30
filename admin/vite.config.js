import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

const api = 'http://127.0.0.1:5050';

export default defineConfig({
  base: '/admin/',
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@shared': fileURLToPath(new URL('../shared', import.meta.url)) } },
  server: {
    port: 5181,
    strictPort: true,
    host: true,
    fs: { allow: ['..'] },
    proxy: { '/api': api, '/uploads': api },
  },
});

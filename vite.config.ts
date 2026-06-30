import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    port: 3000,
    proxy: {
      // Durante "npm run dev" local, redireciona /api para o Netlify Dev (porta padrão 8888)
      // Use `netlify dev` para rodar frontend + functions juntos localmente.
      '/api': 'http://localhost:8888',
    },
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base "./" lets the built site work from any GitHub Pages path (e.g. /ftep/).
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { target: 'es2022' },
});

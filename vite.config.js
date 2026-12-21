import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
// GitHub Actions provides the commit; locally this is "dev".
const build = (process.env.GITHUB_SHA || 'dev').slice(0, 7);

// base "./" lets the built site work from any GitHub Pages path (e.g. /ftep/).
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { target: 'es2022' },
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __BUILD_ID__: JSON.stringify(build),
  },
});

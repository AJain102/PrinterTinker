import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Served from https://ajain102.github.io/PrinterTinker/. On a custom domain, set base to '/'.
export default defineConfig({
  site: 'https://ajain102.github.io',
  base: '/PrinterTinker/',
  trailingSlash: 'always',
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});

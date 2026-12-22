import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Served from https://ajain102.github.io/PrinterTinker/. On a custom domain, set base to '/'.
export default defineConfig({
  site: 'https://ajain102.github.io',
  base: '/PrinterTinker/',
  trailingSlash: 'always',
  // Pages from the first two versions that are now sections of the home page.
  redirects: { '/work': '/PrinterTinker/#projects', '/experience': '/PrinterTinker/#experience', '/about': '/PrinterTinker/#about' },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});

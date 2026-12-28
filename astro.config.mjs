import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Served from https://ajain102.github.io/PrinterTinker/. On a custom domain, set base to '/'.
export default defineConfig({
  site: 'https://ajain102.github.io',
  base: '/PrinterTinker/',
  trailingSlash: 'always',
  // These two robots have no pictures, so their text is on the Experience page.
  redirects: {
    '/work/vex-iq-robot': '/PrinterTinker/experience/#vex-iq',
    '/work/fll-robot': '/PrinterTinker/experience/#fll',
  },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});

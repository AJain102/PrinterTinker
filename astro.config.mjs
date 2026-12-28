import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// The models that had a page under /work/ in the first version of the site.
const moved = [
  'jss-temple', 'laptop-stand', 'airpods-case', 'mom-gift', 'cable-winder', 'phone-stand-v2', 'phone-stand-v1', 'key-holder', 'worm-fidget', 'spiral-fidget', 'head-scratcher',
  'desk-organizer', 'headphone-hook', 'kitchen-sign', 'bag-clip', 'fidget-grid', 'star-fidget', 'planetary-gear-spinner', 'infinity-cube', 'double-cone-passthrough', 'flexi-octopus',
  'iris-shutter-fidget', 'orbit-gyro', 'rocker-switch-board', 'star-bearing-spinner', 'peekaboo-turtle', 'pumpkin-passthrough', 'mini-racer', 'star-pop-fidget', 'thumb-joystick-fidget',
  'square-airloop-gyro', 'spinner-ring',
];

// Served from https://ajain102.github.io/PrinterTinker/. On a custom domain, set base to '/'.
export default defineConfig({
  site: 'https://ajain102.github.io',
  base: '/PrinterTinker/',
  trailingSlash: 'always',
  // Addresses from the first version of the site.
  redirects: {
    '/work': '/PrinterTinker/models/',
    ...Object.fromEntries(moved.map((slug) => [`/work/${slug}`, `/PrinterTinker/models/${slug}/`])),
    '/work/herc-rover': '/PrinterTinker/team/herc-rover/',
    '/work/suas-aircraft': '/PrinterTinker/team/suas-aircraft/',
    '/work/vex-iq-robot': '/PrinterTinker/experience/#vex-iq',
    '/work/fll-robot': '/PrinterTinker/experience/#fll',
  },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});

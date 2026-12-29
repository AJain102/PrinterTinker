import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The 3D code sits behind two imports, so browsers find it late. This lists it in the head of every page that has something in 3D. */
const early = {
  name: 'early-3d',
  hooks: {
    'astro:build:done'({ dir, pages }) {
      const out = fileURLToPath(dir);
      const files = readdirSync(`${out}_astro`).filter((file) => /^(three|parts|world|meshopt_decoder\.module)\..*js$/.test(file));
      if (!files.some((file) => file.startsWith('three.'))) throw new Error('early-3d: the 3D code has another name now');
      const links = files.map((file) => `<link rel="modulepreload" href="/PrinterTinker/_astro/${file}">`).join('');
      for (const { pathname } of pages) {
        if (pathname.startsWith('feedback')) continue;
        const page = `${out}${pathname}index.html`;
        try {
          writeFileSync(page, readFileSync(page, 'utf8').replace('</head>', `${links}</head>`));
        } catch {} // 404.html has no 3D
      }
    },
  },
};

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
  integrations: [react(), early],
  vite: {
    plugins: [tailwindcss()],
    build: { rollupOptions: { output: { manualChunks: (id) => (/node_modules\/three\/build\//.test(id) ? 'three' : undefined) } } },
  },
});

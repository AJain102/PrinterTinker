import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import renders from '../data/renders.json' with { type: 'json' };
import { kinds, models } from './models.ts';
import { months } from './months.ts';
import { resume } from './resume.ts';
import shop from '../data/shop.json' with { type: 'json' };
import { stories } from './stories.ts';
import { team } from './team.ts';

const missing = (files: string[]) => files.filter((file) => !existsSync(`public/${file}`));

test('every model has its own address and all of its files', () => {
  assert.equal(new Set(models.map((m) => m.slug)).size, models.length);
  for (const { slug, kind, photos, video, see } of models) {
    assert.ok(kinds.includes(kind), `${slug} is in a group that does not exist: ${kind}`);
    assert.ok(!see || models.some((m) => m.slug === see), `${slug} points at ${see}, which does not exist`);
    const files = (photos ?? []).flatMap(({ src }) => [`media/${src}.webp`, `media/${src}-s.webp`]);
    if (video) files.push(`media/${video.src}.mp4`, `media/${video.src}.webp`);
    // The kitchen sign is the only one without a 3D file.
    if (slug !== 'kitchen-sign') {
      assert.ok(slug in renders, `${slug} is missing in src/data/renders.json`);
      files.push(...['', '-m', '-s', '-close', '-close-s'].map((size) => `render/${slug}${size}.webp`), `3d/${slug}.glb`);
      assert.ok(['stl', 'zip'].some((ext) => existsSync(`public/files/${slug}.${ext}`)), `${slug} has no download`);
    }
    assert.deepEqual(missing(files), [], slug);
  }
});

test('every team project has its picture and 3D file', () => {
  assert.deepEqual(missing(team.flatMap(({ slug }) => [`render/${slug}.webp`, `render/${slug}-s.webp`, `render/${slug}-poster.webp`, `3d/${slug}.glb`])), []);
});

test('every download belongs to a model, so no team file is ever published', () => {
  const slugs = new Set(models.map((m) => m.slug));
  assert.deepEqual(readdirSync('public/files').filter((file) => !slugs.has(file.replace(/\.(stl|zip)$/, ''))), []);
});

test('every list of models only names models that exist', () => {
  const slugs = new Set(models.map((m) => m.slug));
  // The lists on these pages are written in the page itself.
  const inPage = (file: string, list: RegExp) => [...readFileSync(file, 'utf8').match(list)![1].matchAll(/'([^']+)'/g)].map(([, slug]) => slug);
  const lists = {
    months: months.map((m) => m.slug),
    stories: stories.map((s) => s.slug),
    shop: Object.keys(shop),
    'front page': inPage('src/pages/index.astro', /const shows = \[(.*?)\]/),
    pile: inPage('src/components/Pile.astro', /const picks = \[(.*?)\]/),
    resume: resume.flatMap(({ entries }) => entries.flatMap(({ see }) => see ?? [])).filter((slug) => !team.some((t) => t.slug === slug)),
  };
  assert.equal(months.length, 12);
  for (const [name, list] of Object.entries(lists)) {
    assert.ok(list.length, `${name} is empty`);
    assert.deepEqual(list.filter((slug) => !slugs.has(slug)), [], name);
  }
  assert.deepEqual(stories.filter(({ slug }) => !existsSync(`src/pages/models/${slug}/story.astro`)), []);
});

test('every model with a 3D file goes around the Earth', () => {
  for (const file of ['orbit.glb', 'orbit-s.glb']) {
    const glb = readFileSync(`public/3d/${file}`);
    const names = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12))).nodes.map((n: { name: string }) => n.name);
    assert.deepEqual(Object.keys(renders).filter((slug) => !names.includes(slug)), [], `${file}: run "npm run orbit" in tools/`);
  }
});

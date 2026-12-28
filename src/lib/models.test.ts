import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import renders from '../data/renders.json' with { type: 'json' };
import { kinds, models } from './models.ts';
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

test('every model that is thrown on the home page has its small file', () => {
  const picks = readFileSync('src/pages/index.astro', 'utf8').match(/const picks = \[(.+?)\]/)![1].match(/[\w-]+/g)!;
  assert.deepEqual(missing(picks.map((slug) => `3d/pile/${slug}.glb`)), []);
});

test('every team project has its picture and 3D file', () => {
  assert.deepEqual(missing(team.flatMap(({ slug }) => [`render/${slug}.webp`, `render/${slug}-s.webp`, `render/${slug}-poster.webp`, `3d/${slug}.glb`])), []);
});

test('every download belongs to a model, so no team file is ever published', () => {
  const slugs = new Set(models.map((m) => m.slug));
  assert.deepEqual(readdirSync('public/files').filter((file) => !slugs.has(file.replace(/\.(stl|zip)$/, ''))), []);
});

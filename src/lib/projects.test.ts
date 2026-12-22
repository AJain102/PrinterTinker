import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { allProjects, projects } from './projects.ts';

test('every project has a unique address and all of its files', () => {
  assert.equal(new Set(allProjects.map((p) => p.slug)).size, allProjects.length);
  for (const p of projects) assert.ok(p.photos.length, `${p.name} needs a photo`);
  for (const p of allProjects) {
    const files = p.photos.flatMap(({ src }) => [`media/${src}.webp`, `media/${src}-s.webp`]);
    if (p.video) files.push(`media/${p.video.src}.mp4`, `media/${p.video.src}.webp`);
    if (p.model) files.push(`models/${p.slug}.glb`);
    for (const file of files) assert.ok(existsSync(`public/${file}`), `${p.name} is missing public/${file}`);
  }
});

test('every download is named after a print', () => {
  const names = new Set(projects.map((p) => p.slug));
  for (const file of readdirSync('public/files')) assert.ok(names.has(file.replace(/\.(stl|zip)$/, '')), `public/files/${file} does not match a print`);
});

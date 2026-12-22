import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { projects } from './projects.ts';

test('every project has a unique address and all of its files', () => {
  assert.equal(new Set(projects.map((p) => p.slug)).size, projects.length);
  for (const p of projects) {
    const files = p.photos.flatMap(({ src }) => [`media/${src}.webp`, `media/${src}-s.webp`]);
    if (p.video) files.push(`media/${p.video.src}.mp4`, `media/${p.video.src}.webp`);
    if (p.model) files.push(`models/${p.slug}.glb`);
    for (const file of files) assert.ok(existsSync(`public/${file}`), `${p.name} is missing public/${file}`);
  }
});

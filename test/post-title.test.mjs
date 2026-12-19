import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Google prints the site name above a result, so a post title does not repeat it.
test('a blog post title is the post title alone', () => {
  const page = readFileSync(new URL('../src/pages/blog/[slug].astro', import.meta.url), 'utf8');
  assert.match(page, /title=\{post\.data\.title\}/);
});

/**
 * The Worker, run in Node against a fake asset layer. These are the headers no
 * browser shows and the build check cannot see.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { isIndexableHost, withNoindex } from '../src/lib/indexing.ts';
import { site } from '../src/site.config.ts';
import worker from '../worker/index.ts';

const files = {
  '/': ['<!doctype html><p>home</p>', 'text/html'],
  '/index.md': ['# Home', 'text/markdown'],
  '/about': ['<!doctype html><p>about</p>', 'text/html'],
  '/about.md': ['# About', 'text/markdown'],
  '/no-twin': ['<!doctype html><p>no twin</p>', 'text/html'],
};
const env = {
  ASSETS: {
    async fetch(request) {
      const { pathname } = new URL(request instanceof Request ? request.url : request);
      const file = files[pathname];
      return file
        ? new Response(file[0], { headers: { 'Content-Type': file[1] } })
        : new Response('not found', { status: 404 });
    },
  },
};
/* Not `site.url`: the request comes in on another host, as on a preview. */
const host = 'https://preview.example.net';
const get = (path, headers = {}) => worker.fetch(new Request(host + path, { headers }), env);
const markdown = { Accept: 'text/markdown, text/html;q=0.5' };
const canonical = path => `<${new URL(path, site.url).href}>; rel="canonical"`;

test('a browser gets HTML that names its twin and varies on Accept', async () => {
  const response = await get('/about', { Accept: 'text/html,*/*;q=0.8' });
  assert.equal(response.headers.get('content-type'), 'text/html');
  assert.equal(response.headers.get('vary'), 'Accept');
  assert.match(response.headers.get('link'), /about\.md>; rel="alternate"; type="text\/markdown"/);
  assert.doesNotMatch(response.headers.get('link'), /rel="canonical"/);
});

test('both doors answer the same Markdown, with a charset, CORS and the canonical', async () => {
  for (const [path, headers] of [['/about.md', {}], ['/about', markdown]]) {
    const response = await get(path, headers);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'text/markdown; charset=utf-8');
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    assert.equal(response.headers.get('vary'), 'Accept');
    assert.ok(response.headers.get('link').includes(canonical('/about')));
    assert.equal(await response.text(), '# About');
  }
});

test('headers name the site, never the host the request came in on', async () => {
  for (const path of ['/about', '/about.md', '/', '/index.md']) {
    assert.doesNotMatch((await get(path)).headers.get('link'), /preview\.example\.net/);
  }
});

test('the home page twin is /index.md, through both doors', async () => {
  for (const [path, headers] of [['/index.md', {}], ['/', markdown]]) {
    const response = await get(path, headers);
    assert.ok(response.headers.get('link').includes(canonical('/')));
    assert.equal(await response.text(), '# Home');
  }
});

test('a page with no twin falls back to HTML, a missing page stays a 404', async () => {
  assert.match(await (await get('/no-twin', markdown)).text(), /no twin/);
  for (const path of ['/nope', '/nope.md']) {
    const response = await get(path, markdown);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('link'), null);
  }
});

test('a trailing slash is a permanent redirect that stays on the site', async () => {
  const response = await get('/about/?a=1', markdown);
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), `${host}/about?a=1`);
  const hostile = await get('//evil.example/');
  assert.equal(new URL(hostile.headers.get('location')).host, 'preview.example.net');
});

test('only a listed host is indexable, and an empty list closes nothing', async () => {
  assert.equal(isIndexableHost('anything.dev', []), true);
  assert.equal(isIndexableHost('Example.com', ['example.com']), true);
  assert.equal(isIndexableHost('x.workers.dev', ['example.com']), false);
  assert.equal(withNoindex(new Response('x')).headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('a path that starts with // never names another site', async () => {
  for (const path of ['//evil.example/about', '//evil.example/about.md']) {
    const response = await get(path, markdown);
    assert.doesNotMatch(response.headers.get('link') ?? '', /<https?:\/\/evil/);
  }
});

test('a HEAD sends no body, and a 304 keeps the headers', async () => {
  const asked = [];
  const cached = { ASSETS: { async fetch(request) { asked.push(request); return new Response(null, { status: 304 }); } } };
  for (const accept of ['text/html', 'text/markdown']) {
    const request = new Request(`${host}/about`, { method: 'HEAD', headers: { Accept: accept, 'If-None-Match': '"x"' } });
    const response = await worker.fetch(request, cached);
    assert.equal(response.status, 304);
    assert.equal(response.headers.get('vary'), 'Accept');
  }
  for (const request of asked) {
    assert.equal(request.method, 'HEAD');
    assert.equal(request.headers.get('if-none-match'), '"x"');
  }
});

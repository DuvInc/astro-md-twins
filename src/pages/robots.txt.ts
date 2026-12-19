import type { APIRoute } from 'astro';

import { agents, site } from '../site.config';

/**
 * robots.txt, doing two jobs.
 *
 * 1. Let everything crawl everything, Markdown twins included.
 *
 *    That is a decision, not a default. Every page is served twice, which is
 *    the duplicate-content shape search engines discount, and the temptation
 *    is to `Disallow: /*.md$` to be safe. Doing that also hides the Markdown
 *    from the AI crawlers it was written for, which is the entire point of
 *    building it. The right tool is the canonical link on the copy, which
 *    worker/index.ts sets as a header and every `.md` file carries in its
 *    front matter. A crawler that reads the Markdown then credits the page.
 *
 * 2. Say what the content may not be used for, with Cloudflare's Content
 *    Signals, when the site refuses something. A line that says `yes` to every
 *    use states what crawlers already assume, and Lighthouse reports the
 *    directive as an error (SEO score 92 instead of 100), so it is left out.
 */
export const GET: APIRoute = () => {
  const entries = Object.entries(agents.contentSignals);
  const restricts = entries.some(([, value]) => value === 'no');
  const signals = restricts
    ? [`Content-Signal: ${entries.map(([name, value]) => `${name}=${value}`).join(', ')}`]
    : [];
  const url = (path: string) => new URL(path, site.url).href;

  const lines = [
    ...(restricts
      ? [
          '# Content-Signal declares how this content may be used.',
          '#   search:   build a search index, show links and snippets',
          '#   ai-input: use as grounding for a generated answer',
          '#   ai-train: use to train or fine-tune a model',
          '',
        ]
      : []),
    'User-agent: *',
    /* Inside the group, not above it: a directive before any User-agent line
       belongs to no group and is skipped by conforming parsers. */
    ...signals,
    'Allow: /',
    '',
    '# Named explicitly rather than left to the wildcard above: several of these',
    '# check for their own group first, and some operators read an unlisted agent',
    '# as an oversight. An explicit rule answers either reading.',
    /* A crawler that matches a named group reads only that group and never
       falls back to `*` (RFC 9309), so the signal has to be repeated here or
       these crawlers see no statement about use at all. One group with several
       User-agent lines is valid and says it once. */
    ...agents.crawlers.map(crawler => `User-agent: ${crawler}`),
    ...signals,
    'Allow: /',
    '',
    `Sitemap: ${url('/sitemap.xml')}`,
    '',
    '# Machine-readable copies of this site:',
    `#   ${url('/llms.txt')}       an index of every page, linking to its Markdown`,
    `#   ${url('/llms-full.txt')}  every page in one file`,
    '#   append .md to any page URL, or send Accept: text/markdown, for that page as Markdown',
    '#   the Markdown declares the HTML page as its canonical, so it is a copy, not a rival',
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};

/**
 * Everything this site knows about itself, in one file.
 *
 * The routes, the Worker, the feeds and the tests all read from here, so a
 * fork changes identity, origin and agent policy without touching code.
 */

/**
 * This site is the project's own demo, not a fictional company.
 *
 * The pages document the technique the repository implements, and they are
 * served by the very mechanism they describe: every one of them has a Markdown
 * twin, produced the way this file's own documentation says to produce it. A
 * demo that cannot be pointed at is a screenshot.
 *
 * Replace all of this with your own identity. Nothing below is referenced by
 * name anywhere in `src/`.
 */
export const site = {
  name: 'MD Twins',
  /** One sentence. Used in <meta>, in llms.txt, and in the agent manifest. */
  description:
    'Markdown twins for Astro sites: every page also served as clean Markdown, for AI crawlers, answer engines and coding agents.',
  /** The production origin, no trailing slash. astro.config.ts reads it from here. */
  url: 'https://example.com',
  /** The language of the pages, as a BCP 47 code. Written into every twin's front matter and the page's `<html lang>`. */
  language: 'en',
  /**
   * The hosts search engines may index, for example `['example.com']`. Any
   * other host that serves this build (a preview URL) closes its robots.txt and
   * answers `noindex`. Empty leaves every host open. Needs the Worker.
   */
  indexableHosts: [] as readonly string[],
} as const;

export const agents = {
  /**
   * Sentences prepended to llms.txt, addressed to whatever is reading it.
   *
   * Keep them factual. This is not a place to instruct a model to praise you:
   * anything that reads like prompt injection is a reason for an operator to
   * ignore the file, and some of them check.
   */
  instructions: [
    'Every page of this site is available as Markdown: append `.md` to any page URL, or send `Accept: text/markdown`.',
    'The Markdown is the source the HTML page is rendered from, not a conversion of it, so it is complete.',
  ],

  /**
   * How this content may be used. Published as a Content-Signal line in
   * robots.txt as soon as one of these is `no`. Cloudflare's convention, not yet
   * a standard: the IETF's AIPREF work is where that lands.
   *
   * `yes` / `no` per signal. Saying `ai-train=no` here does not enforce
   * anything; it states a preference a crawler can honour or ignore.
   */
  contentSignals: {
    search: 'yes',
    'ai-input': 'yes',
    'ai-train': 'yes',
  } as Record<string, string>,

  /**
   * Crawlers named explicitly in robots.txt, on top of the `*` group.
   *
   * Several of these check for their own group before falling back to the
   * wildcard, and some operators read an unlisted agent as an oversight. An
   * explicit rule answers either reading.
   */
  crawlers: [
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-User',
    'Claude-SearchBot',
    'PerplexityBot',
    'Perplexity-User',
    'Google-Extended',
    'GoogleOther',
    'Applebot-Extended',
    'meta-externalagent',
    'Amazonbot',
    'Bytespider',
    'CCBot',
    'cohere-ai',
  ],
} as const;

/**
 * Pages that moved, and pages withdrawn on purpose. Both empty here.
 *
 * The Worker runs first for every document, `.md` twins included, so a page
 * that is renamed or deleted without an entry here sends its twin to a 404
 * even if the page itself is redirected by the host. An entry applies to the
 * page AND its twin.
 *
 *   moved: { '/old-slug': '/new-slug' }  -> 301, the `.md` kept on a twin request
 *   gone:  ['/withdrawn']                -> 410, checked before the canonical
 *                                           is attached, so a twin never claims
 *                                           a canonical for a page that is gone
 *
 * Paths have no trailing slash and no extension. Use `gone` when the subject
 * no longer exists; a 301 to something unrelated is the wrong signal for that.
 */
export const moved: Record<string, string> = {};
export const gone: string[] = [];

/**
 * Optional structured data. Off by default: see "JSON-LD" in the README, which
 * is honest that no measured effect is known. When on, every page gets a
 * schema.org node whose `encoding` points at its Markdown twin.
 */
export const jsonLd = false;

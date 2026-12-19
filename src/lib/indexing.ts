/**
 * Which hosts search engines may index, decided without a runtime.
 *
 * A preview host (`<version>-<worker>.<account>.workers.dev`) serves the same
 * build as production, including a robots.txt that says `Allow: /`. Its pages
 * name the real site as their canonical, which keeps most of them out of
 * search, and does nothing to stop a crawler that reads what robots.txt allows.
 */

/** An empty list leaves every host open, so a forgotten setting cannot take a site out of search. */
export function isIndexableHost(hostname: string, hosts: readonly string[]): boolean {
  return hosts.length === 0 || hosts.some(host => host.toLowerCase() === hostname.toLowerCase());
}

export const DISALLOW_ALL = 'User-agent: *\nDisallow: /\n';

export function withNoindex(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

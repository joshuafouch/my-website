/**
 * Which card leads a list (the big one on top of /projects and /blog): a random one each visit.
 *
 * Public pages are cached at the CDN for an hour, so a pick made on the server would show every
 * visitor the same card for that hour. The pick is made in the browser instead. The first page a
 * browser loads is the server's HTML, though, and changing the order while it hydrates would make
 * the cards jump: there the newest leads, and every page reached from inside the site picks at
 * random as it is built.
 */

let started = false;

/** Called once the app has hydrated (root +layout's onMount): later pages may pick at random. */
export function markStarted() {
  started = true;
}

/** The slug that leads, or null for the newest. Pick once, when the page is created. */
export function pickFeatured(slugs: string[]): string | null {
  if (!started || slugs.length < 2) return null;
  return slugs[Math.floor(Math.random() * slugs.length)];
}

/** The list with the featured item first (if it is in it) and the rest in their order. */
export function featuredFirst<T extends { slug: string }>(
  items: T[],
  featured: string | null
): T[] {
  const index = featured ? items.findIndex((item) => item.slug === featured) : -1;
  if (index <= 0) return items;
  return [items[index], ...items.slice(0, index), ...items.slice(index + 1)];
}

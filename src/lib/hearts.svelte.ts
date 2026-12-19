/**
 * One post's hearts, shared by every heart button on its page (the one under the title and the
 * one after the post), so pressing either fills both. Post pages are cached for everyone, so the
 * count and this browser's own heart are fetched after the page loads.
 */
export class PostHearts {
  count = $state(0);
  hearted = $state(false);
  loaded = $state(false);
  #slug: string;
  #pending = 0;

  constructor(slug: string) {
    this.#slug = slug;
  }

  get #endpoint() {
    return `/api/hearts/${encodeURIComponent(this.#slug)}`;
  }

  async load() {
    try {
      const response = await fetch(this.#endpoint);
      if (!response.ok) return;
      this.#apply(await response.json());
    } catch {
      // Hearts are extra: without them the page still reads fine.
    }
  }

  /** Flips at once, then settles to what the server says (or flips back if it fails). */
  async toggle() {
    const want = !this.hearted;
    this.hearted = want;
    this.count = Math.max(0, this.count + (want ? 1 : -1));
    const ticket = ++this.#pending;

    try {
      const response = await fetch(this.#endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ hearted: want })
      });
      if (!response.ok) throw new Error(`hearts: ${response.status}`);
      const state = await response.json();
      // A later click is already on its way: let that answer settle it.
      if (ticket === this.#pending) this.#apply(state);
    } catch {
      if (ticket === this.#pending) {
        this.hearted = !want;
        this.count = Math.max(0, this.count + (want ? -1 : 1));
      }
    }
  }

  #apply(state: { count?: unknown; hearted?: unknown }) {
    if (typeof state.count === 'number') this.count = state.count;
    if (typeof state.hearted === 'boolean') this.hearted = state.hearted;
    this.loaded = true;
  }
}

/** Below this the number stays hidden, so a post with no hearts shows no "0". */
export const SHOW_COUNT_FROM = 1;

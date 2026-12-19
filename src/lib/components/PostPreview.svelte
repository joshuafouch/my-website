<script lang="ts">
  import type { Snippet } from 'svelte';
  import { formatDate } from '#lib/utils.ts';
  import { withInitial } from '#lib/initial.ts';
  import Lightbox, { type Picture } from '#lib/components/Lightbox.svelte';

  let {
    title,
    description = '',
    date,
    categories = [],
    image = '',
    html = '',
    compact = false,
    factsEnd
  }: {
    title: string;
    description?: string;
    date: string;
    categories?: string[];
    image?: string;
    html?: string;
    compact?: boolean;
    /** Ends the posted/tags strip (the post page puts its heart there). */
    factsEnd?: Snippet;
  } = $props();

  const when = $derived(/^\d{4}-\d{2}-\d{2}/.test(date) ? formatDate(date.slice(0, 10)) : date);
  const tags = $derived(categories.map((category) => category.trim()).filter(Boolean));
  const body = $derived(withInitial(html));

  // Clicking the cover or a picture in the body opens it in the lightbox. Not in the admin
  // editor's preview (compact). The cover, when there is one, is fig. 1, as in the captions.
  let bodyEl = $state<HTMLElement | null>(null);
  let inline = $state<Picture[]>([]);
  let shown = $state(-1);
  const zoomable = $derived(!compact);
  const pictures = $derived([...(image ? [{ src: image, alt: '' }] : []), ...inline]);

  // The body is {@html}, so its pictures are made openable here, after each render: focusable,
  // announced as buttons, and opened by click, Enter or Space. Only a picture that is a paragraph's
  // own child (a figure, app.css) counts; one inside a link keeps going to the link.
  $effect(() => {
    void body;
    const el = bodyEl;
    if (!el || !zoomable) {
      inline = [];
      return;
    }
    const images = [...el.querySelectorAll<HTMLImageElement>(':scope > p > img')];
    inline = images.map((img) => ({ src: img.src, alt: caption(img.alt) }));
    images.forEach((img, i) => {
      const alt = caption(img.alt);
      img.dataset.zoom = String(i);
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', alt ? `Enlarge picture: ${alt}` : 'Enlarge picture');
    });

    const first = image ? 1 : 0;
    const open = (event: Event) => {
      const img = (event.target as Element).closest<HTMLImageElement>('img[data-zoom]');
      if (!img) return false;
      shown = first + Number(img.dataset.zoom);
      return true;
    };
    const click = (event: MouseEvent) => open(event);
    const keydown = (event: KeyboardEvent) => {
      if ((event.key === 'Enter' || event.key === ' ') && open(event)) event.preventDefault();
    };
    el.addEventListener('click', click);
    el.addEventListener('keydown', keydown);
    return () => {
      el.removeEventListener('click', click);
      el.removeEventListener('keydown', keydown);
    };
  });

  /** The editor's placeholder alt ("image") isn't a caption (#lib/figure-alt.ts). */
  function caption(alt: string): string {
    const text = alt.trim();
    return text.toLowerCase() === 'image' ? '' : text;
  }
</script>

<article class="post figures font-serif" class:compact>
  <header class="rise" style:--i={0}>
    <h1>{title || 'Untitled'}</h1>
    {#if description.trim()}
      <p class="lede">{description}</p>
    {/if}
    {#if when || tags.length > 0 || factsEnd}
      <dl class="facts">
        {#if when}
          <div>
            <dt class="font-mono">posted</dt>
            <dd>{when}</dd>
          </div>
        {/if}
        {#if tags.length > 0}
          <div>
            <dt class="font-mono">tags</dt>
            <dd class="tags">{tags.join(' · ')}</dd>
          </div>
        {/if}
        {#if factsEnd}
          <div class="end">
            <dt class="sr-only">hearts</dt>
            <dd>{@render factsEnd()}</dd>
          </div>
        {/if}
      </dl>
    {/if}
  </header>
  {#if image}
    <figure class="fig rise" style:--i={1}>
      <!-- The largest thing on a post page: fetch it ahead of scripts and other images. -->
      {#if zoomable}
        <button
          type="button"
          class="mat zoom"
          onclick={() => (shown = 0)}
          aria-label="Enlarge the cover picture"
        >
          <img src={image} alt="" fetchpriority="high" />
        </button>
      {:else}
        <span class="mat"><img src={image} alt="" fetchpriority="high" /></span>
      {/if}
      <figcaption class="font-mono"></figcaption>
    </figure>
  {/if}
  {#if body}
    <div
      bind:this={bodyEl}
      class="body prose prose-invert font-reading rise max-w-none"
      style:--i={2}
    >
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitized by renderMarkdown -->
      {@html body}
    </div>
  {/if}
</article>

{#if zoomable && pictures.length > 0}
  <Lightbox {pictures} bind:index={shown} />
{/if}

<style>
  .post {
    max-width: var(--page-width);
    margin-inline: auto;
    padding: 2.25rem 1.5rem 1rem;
    color: var(--ink);
  }

  .compact {
    padding: 0.25rem 1.5rem 2rem;
  }

  h1 {
    margin: 0;
    font-size: clamp(2.3rem, 4.6vw, 3.2rem);
    font-weight: 500;
    line-height: 1.06;
  }

  .lede {
    max-width: 40rem;
    margin: 0.9rem 0 0;
    color: var(--ink-muted);
    font-size: 1.35rem;
    line-height: 1.45;
  }

  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 2rem;
    margin: 1.5rem 0 0;
    padding: 0.75rem 0;
    border-top: 1px solid var(--border-strong);
    border-bottom: 1px solid var(--border-subtle);
  }

  .facts div {
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
  }

  .facts .end {
    align-items: center;
    margin-left: auto;
  }

  dt {
    color: var(--ink-faint);
    font-size: 0.78rem;
    letter-spacing: 0.04em;
  }

  dd {
    margin: 0;
    font-size: 1.12rem;
  }

  .tags {
    color: var(--ink-muted);
    font-variant: small-caps;
    letter-spacing: 0.1em;
  }

  .fig {
    margin: 2.25rem 0 0;
  }

  .fig img {
    display: block;
    width: 100%;
    max-height: 28rem;
    aspect-ratio: 2 / 1;
    object-fit: cover;
  }

  button.mat {
    width: 100%;
    margin: 0;
    font: inherit;
    color: inherit;
  }

  .zoom,
  .body :global(img[data-zoom]) {
    cursor: zoom-in;
  }

  .zoom:focus-visible,
  .body :global(img[data-zoom]:focus-visible) {
    outline: 2px solid var(--ink-accent);
    outline-offset: 3px;
  }

  figcaption {
    margin-top: 0.6rem;
    color: var(--ink-faint);
    font-size: 0.78rem;
    letter-spacing: 0.04em;
  }

  .body {
    max-width: 40rem;
    margin-top: 2.75rem;
    font-family: 'Source Serif 4', 'EB Garamond', Georgia, serif;
    font-size: 1.15rem;
    line-height: 1.75;
    --tw-prose-body: var(--ink-muted);
    --tw-prose-headings: var(--ink);
    --tw-prose-bold: var(--ink);
    --tw-prose-links: var(--ink-accent);
    --tw-prose-quotes: var(--ink-muted);
    --tw-prose-code: var(--nord8);
    --tw-prose-counters: var(--ink-muted);
    --tw-prose-bullets: var(--ink-muted);
  }

  .body :global(h1),
  .body :global(h2),
  .body :global(h3),
  .body :global(h4) {
    font-family: 'DM Serif Text', serif;
    font-weight: 400;
  }

  .body :global(code),
  .body :global(pre) {
    font-family: 'IBM Plex Mono', monospace;
  }

  /* Inline pictures sit on the same mat as the cover. */
  .body :global(img) {
    padding: 0.5rem;
    border: 1px solid var(--card-border);
    background: var(--mat);
  }

  /* A tall picture (a phone photo) would run past the screen at full column width, so a figure's
     picture is capped in height and keeps its shape; a wide one stays full width, as it rarely
     reaches the cap. The figure shrinks to the picture and centres in the column. Its alt-text
     caption (::before, app.css) wraps to that width instead of widening the figure. */
  .body :global(p:has(> img)) {
    width: fit-content;
    max-width: 100%;
    margin-inline: auto;
  }

  .body :global(p:has(> img) > img) {
    width: auto;
    max-height: min(65svh, 32rem);
  }

  .body :global(p[data-alt]:has(> img)::before) {
    contain: inline-size;
  }

  /* Tailwind Typography's top margin would push the initial's paragraph down. */
  .body :global(.has-initial) {
    margin-top: 0;
  }
</style>

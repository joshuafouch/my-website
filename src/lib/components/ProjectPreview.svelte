<script lang="ts">
  import { resolve } from '$app/paths';
  import { safeHref } from '#lib/links.ts';
  import { withInitial } from '#lib/initial.ts';
  import Lightbox from '#lib/components/Lightbox.svelte';
  import { openable, type Picture } from '#lib/zoom.ts';

  // Takes finished, sanitized HTML: the project page renders it on the server
  // (projects/[slug]/+page.server.ts), the admin editor in the browser (#lib/markdown.ts).
  // Rendering here would ship marked and a sanitizer to every visitor.
  let {
    title,
    description = '',
    detailsHtml = '',
    image = '',
    images = [],
    tags = [],
    types = [],
    sourceUrl = '',
    date = '',
    compact = false
  }: {
    title: string;
    description?: string;
    detailsHtml?: string;
    image?: string;
    images?: string[];
    tags?: string[];
    /** What kind of project it is: each links to /projects filtered by it. */
    types?: string[];
    sourceUrl?: string;
    date?: string;
    /** In the admin editor: a smaller heading and no page padding. */
    compact?: boolean;
  } = $props();

  const pictures = $derived(
    [image, ...images].filter((src, index, all) => src && all.indexOf(src) === index)
  );
  const code = $derived(safeHref(sourceUrl));
  const codeLabel = $derived(
    code ? code.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : ''
  );
  const year = $derived(/^\d{4}/.test(date) ? date.slice(0, 4) : '');
  const html = $derived(withInitial(detailsHtml));
  const typeHref = (type: string) => `${resolve('/projects')}?type=${encodeURIComponent(type)}`;

  // Clicking the hero, a picture in the write-up or one in the gallery opens it in the lightbox,
  // in page order (the order of the fig. N captions). Not in the admin editor's preview (compact).
  let detailsEl = $state<HTMLElement | null>(null);
  let inline = $state<Picture[]>([]);
  let shown = $state(-1);
  const zoomable = $derived(!compact);
  const hero = $derived(pictures.slice(0, 1).map((src) => ({ src, alt: '' })));
  const gallery = $derived(pictures.slice(1).map((src) => ({ src, alt: '' })));
  const all = $derived([...hero, ...inline, ...gallery]);

  $effect(() => {
    void html;
    const el = detailsEl;
    if (!el || !zoomable) {
      inline = [];
      return;
    }
    const first = hero.length;
    const zoom = openable(el, (index) => (shown = first + index));
    inline = zoom.pictures;
    return zoom.destroy;
  });
</script>

<article class="project figures font-serif" class:compact>
  <header class="rise" style:--i={0}>
    <svelte:element this={compact ? 'h2' : 'h1'} class="title">{title || 'Untitled'}</svelte:element
    >
    {#if description.trim()}
      <p class="lede">{description}</p>
    {/if}
    {#if year || types.length > 0 || tags.length > 0 || code}
      <dl class="facts">
        {#if year}
          <div>
            <dt class="font-mono">year</dt>
            <dd>{year}</dd>
          </div>
        {/if}
        {#if types.length > 0}
          <div>
            <dt class="font-mono">type</dt>
            <dd class="types">
              {#each types as type, index (type)}
                {#if index > 0}<span class="sep" aria-hidden="true">·</span>{/if}
                {#if compact}
                  <span>{type}</span>
                {:else}
                  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in typeHref -->
                  <a class="quiet-link" href={typeHref(type)}>{type}</a>
                {/if}
              {/each}
            </dd>
          </div>
        {/if}
        {#if tags.length > 0}
          <div>
            <dt class="font-mono">tags</dt>
            <dd class="tags">{tags.join(' · ')}</dd>
          </div>
        {/if}
        {#if code}
          <div>
            <dt class="font-mono">source</dt>
            <dd>
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external URL -->
              <a class="quiet-link" href={code} target="_blank" rel="noopener noreferrer"
                >{codeLabel}</a
              >
            </dd>
          </div>
        {/if}
      </dl>
    {/if}
  </header>

  {#if pictures[0]}
    <figure class="fig hero rise" style:--i={1}>
      {#if zoomable}
        <button
          type="button"
          class="mat zoom"
          onclick={() => (shown = 0)}
          aria-label="Enlarge the main picture"
        >
          <img src={pictures[0]} alt="" fetchpriority="high" />
        </button>
      {:else}
        <span class="mat"><img src={pictures[0]} alt="" fetchpriority="high" /></span>
      {/if}
      <figcaption class="font-mono"></figcaption>
    </figure>
  {/if}

  {#if html}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitized by renderMarkdown -->
    <div bind:this={detailsEl} class="details prose rise" style:--i={2}>{@html html}</div>
  {/if}

  {#if pictures.length > 1}
    <div class="gallery">
      {#each gallery as picture, index (picture.src)}
        <figure class="fig">
          {#if zoomable}
            <button
              type="button"
              class="mat zoom"
              onclick={() => (shown = hero.length + inline.length + index)}
              aria-label="Enlarge picture"
            >
              <img src={picture.src} alt="" loading="lazy" />
            </button>
          {:else}
            <span class="mat"><img src={picture.src} alt="" loading="lazy" /></span>
          {/if}
          <figcaption class="font-mono"></figcaption>
        </figure>
      {/each}
    </div>
  {/if}
</article>

{#if zoomable && all.length > 0}
  <Lightbox pictures={all} bind:index={shown} />
{/if}

<style>
  .project {
    color: var(--ink);
  }

  .title {
    margin: 0;
    font-size: clamp(2.5rem, 5vw, 3.5rem);
    font-weight: 500;
    line-height: 1.04;
  }

  .compact .title {
    font-size: 2.2rem;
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

  .facts a {
    color: var(--ink-accent);
  }

  .types {
    display: flex;
    flex-wrap: wrap;
    gap: 0 0.5rem;
    color: var(--ink-accent);
  }

  .sep {
    color: var(--ink-faint);
  }

  .fig {
    margin: 2.25rem 0 0;
  }

  .fig img {
    display: block;
    width: 100%;
    height: auto;
  }

  button.mat {
    width: 100%;
    margin: 0;
    font: inherit;
    color: inherit;
  }

  .zoom,
  .details :global(img[data-zoom]) {
    cursor: zoom-in;
  }

  .zoom:focus-visible,
  .details :global(img[data-zoom]:focus-visible) {
    outline: 2px solid var(--ink-accent);
    outline-offset: 3px;
  }

  .hero img {
    aspect-ratio: 2 / 1;
    object-fit: cover;
  }

  figcaption {
    margin-top: 0.6rem;
    color: var(--ink-faint);
    font-size: 0.78rem;
    letter-spacing: 0.04em;
  }

  .details {
    max-width: 40rem;
    margin-top: 2.75rem;
    color: var(--ink-muted);
    font-family: 'Source Serif 4', 'EB Garamond', Georgia, serif;
    font-size: 1.15rem;
    line-height: 1.75;
  }

  .details :global(h2),
  .details :global(h3) {
    margin: 2.5rem 0 0.6rem;
    color: var(--ink);
    font-family: 'DM Serif Text', serif;
    font-weight: 400;
  }

  .details :global(h2) {
    font-size: 1.75rem;
  }

  .details > :global(:first-child) {
    margin-top: 0;
  }

  .details :global(p) {
    margin: 0 0 1.25rem;
  }

  .details :global(img) {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 1.25rem 0;
    padding: 0.5rem;
    border: 1px solid var(--card-border);
    background: var(--mat);
  }

  /* As on posts (PostPreview.svelte): a tall picture is capped in height and keeps its shape, and
     its figure shrinks to it and centres, so phone photos fit on one screen. Wide ones stay full
     width. The gallery is wider than the write-up, so its cap is higher. */
  .details :global(p:has(> img)) {
    width: fit-content;
    max-width: 100%;
    margin-inline: auto;
  }

  .details :global(p:has(> img) > img) {
    width: auto;
    max-height: min(65svh, 32rem);
  }

  .details :global(p[data-alt]:has(> img)::before) {
    contain: inline-size;
  }

  .gallery .fig {
    justify-self: center;
    width: fit-content;
    max-width: 100%;
  }

  .gallery .fig img {
    width: auto;
    max-width: 100%;
    max-height: min(75svh, 40rem);
  }

  .details :global(code) {
    color: var(--nord8);
    font-family: 'IBM Plex Mono', monospace;
    font-size: 0.9em;
  }

  .gallery {
    display: grid;
    gap: 0.5rem;
    margin-top: 1rem;
  }
</style>

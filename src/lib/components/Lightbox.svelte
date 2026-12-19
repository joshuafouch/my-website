<script lang="ts">
  import type { Picture } from '#lib/zoom.ts';

  /**
   * A post's or project's pictures shown one at a time, fitted to the screen. `index` is the picture showing;
   * -1 keeps it shut. Esc, a click outside the picture or the close button shuts it; the arrow
   * keys, the arrow buttons and a sideways swipe step through, and a swipe down shuts it. A native
   * modal <dialog>, so focus stays inside while it's open and goes back to the picture after.
   */
  let { pictures, index = $bindable(-1) }: { pictures: Picture[]; index?: number } = $props();

  let dialog = $state<HTMLDialogElement | null>(null);
  const current = $derived(index >= 0 ? pictures[index] : undefined);
  const many = $derived(pictures.length > 1);

  $effect(() => {
    const el = dialog;
    if (!el) return;
    if (current && !el.open) el.showModal();
    if (!current && el.open) el.close();
  });

  function step(by: number) {
    if (!many) return;
    index = (index + by + pictures.length) % pictures.length;
  }

  function shut() {
    index = -1;
  }

  function keydown(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
    else return;
    event.preventDefault();
  }

  // Anywhere but the picture and the buttons counts as outside it.
  function click(event: MouseEvent) {
    const target = event.target as Element;
    if (!target.closest('img, button')) shut();
  }

  let start: { x: number; y: number } | null = null;

  function touchstart(event: TouchEvent) {
    const touch = event.touches[0];
    start = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function touchend(event: TouchEvent) {
    const touch = event.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    else if (dy > 80 && dy > Math.abs(dx)) shut();
  }
</script>

<dialog
  class="lightbox"
  bind:this={dialog}
  aria-label={current ? `fig. ${index + 1} of ${pictures.length}` : 'Picture'}
  onclose={shut}
  onclick={click}
  onkeydown={keydown}
  ontouchstart={touchstart}
  ontouchend={touchend}
>
  {#if current}
    <p class="count font-mono">fig. {index + 1} of {pictures.length}</p>
    <button type="button" class="icon ticked close" onclick={shut} aria-label="Close picture">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 7l10 10M17 7 7 17" />
      </svg>
    </button>
    {#if many}
      <button
        type="button"
        class="icon ticked prev"
        onclick={() => step(-1)}
        aria-label="Previous picture"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14.5 6 8.5 12l6 6" />
        </svg>
      </button>
      <button
        type="button"
        class="icon ticked next"
        onclick={() => step(1)}
        aria-label="Next picture"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9.5 6l6 6-6 6" />
        </svg>
      </button>
    {/if}
    <img src={current.src} alt={current.alt} />
    {#if current.alt}
      <p class="caption font-mono">{current.alt}</p>
    {/if}
  {/if}
</dialog>

<style>
  /* Photos read best on near-black whatever the theme, so the colours here are fixed. */
  .lightbox {
    width: 100vw;
    height: 100dvh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0.75rem 1rem 1.25rem;
    border: 0;
    background: transparent;
    color: #eceff4;
    overscroll-behavior: contain;
  }

  .lightbox[open] {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'count count close'
      'prev picture next'
      'caption caption caption';
    gap: 1rem;
    animation: fade 180ms ease;
  }

  .lightbox::backdrop {
    background: rgb(10 12 16 / 0.97);
    animation: fade 180ms ease;
  }

  /* Phones: the arrows move under the picture, either side of the caption. */
  @media (max-width: 40rem) {
    .lightbox[open] {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas:
        'count count close'
        'picture picture picture'
        'prev caption next';
      gap: 0.75rem;
    }
  }

  :global(html:has(dialog.lightbox[open])) {
    overflow: hidden;
  }

  .count {
    grid-area: count;
    align-self: center;
    margin: 0 0 0 0.25rem;
    color: #9aa2b1;
    font-size: 0.8rem;
    letter-spacing: 0.04em;
  }

  img {
    grid-area: picture;
    place-self: center;
    max-width: 100%;
    max-height: 100%;
    width: auto;
    height: auto;
    object-fit: contain;
    box-shadow: 0 1.25rem 3.75rem rgb(0 0 0 / 0.5);
  }

  .caption {
    grid-area: caption;
    align-self: center;
    justify-self: center;
    max-width: 40rem;
    margin: 0;
    color: #d8dee9;
    font-size: 0.82rem;
    line-height: 1.5;
    letter-spacing: 0.03em;
    text-align: center;
  }

  /* The site's icon buttons (.ticked, app.css; like back to top): no box, two corner ticks that
     reach out and take the accent on hover. The lightbox is always dark, so the ticks and accent
     are the dark theme's whatever the theme. */
  .icon {
    --tick: 0.5rem;
    --border-strong: color-mix(in oklab, var(--nord4) 40%, transparent);
    --ink-accent: var(--nord14);
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: rgb(216 222 233 / 0.75);
    cursor: pointer;
    transition: color 200ms ease;
  }

  .icon:hover,
  .icon:focus-visible {
    color: #eceff4;
    outline: none;
  }

  .icon svg {
    width: 1.05rem;
    height: 1.05rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .close {
    grid-area: close;
  }

  .prev {
    grid-area: prev;
    align-self: center;
  }

  .next {
    grid-area: next;
    align-self: center;
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lightbox[open],
    .lightbox::backdrop {
      animation: none;
    }

    .icon {
      transition: none;
    }
  }
</style>

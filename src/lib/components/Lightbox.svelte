<script module lang="ts">
  export type Picture = { src: string; alt: string };
</script>

<script lang="ts">
  /**
   * A post's pictures shown one at a time, fitted to the screen. `index` is the picture showing;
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
    <button type="button" class="round close" onclick={shut} aria-label="Close picture">
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
    {#if many}
      <button
        type="button"
        class="round prev"
        onclick={() => step(-1)}
        aria-label="Previous picture"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <button type="button" class="round next" onclick={() => step(1)} aria-label="Next picture">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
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

  .round {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid rgb(216 222 233 / 0.3);
    border-radius: 999px;
    background: rgb(19 22 28 / 0.6);
    color: #eceff4;
    cursor: pointer;
    transition: background-color 200ms ease;
  }

  .round:hover {
    background: rgb(236 239 244 / 0.14);
  }

  .round:focus-visible {
    outline: 2px solid var(--nord8);
    outline-offset: 2px;
  }

  .round svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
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

    .round {
      transition: none;
    }
  }
</style>

/** A picture the lightbox (#lib/components/Lightbox.svelte) can show. */
export type Picture = { src: string; alt: string };

/** The editor's placeholder alt ("image") isn't a caption (#lib/figure-alt.ts). */
export function caption(alt: string): string {
  const text = alt.trim();
  return text.toLowerCase() === 'image' ? '' : text;
}

/**
 * Makes the figure pictures in a rendered write-up ({@html}) open in the lightbox: focusable,
 * announced as buttons, and opened by click, Enter or Space, which calls `open` with the
 * picture's place among them. Only a picture that is a paragraph's own child (a figure, app.css)
 * counts; one inside a link keeps going to the link. Returns the pictures, in order, and a
 * function that takes the listeners off again.
 */
export function openable(
  body: HTMLElement,
  open: (index: number) => void
): { pictures: Picture[]; destroy: () => void } {
  const images = [...body.querySelectorAll<HTMLImageElement>(':scope > p > img')];
  const pictures = images.map((img, index) => {
    const alt = caption(img.alt);
    img.dataset.zoom = String(index);
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', alt ? `Enlarge picture: ${alt}` : 'Enlarge picture');
    return { src: img.src, alt };
  });

  const opened = (event: Event) => {
    const img = (event.target as Element).closest<HTMLImageElement>('img[data-zoom]');
    if (!img) return false;
    open(Number(img.dataset.zoom));
    return true;
  };
  const click = (event: MouseEvent) => opened(event);
  const keydown = (event: KeyboardEvent) => {
    if ((event.key === 'Enter' || event.key === ' ') && opened(event)) event.preventDefault();
  };
  body.addEventListener('click', click);
  body.addEventListener('keydown', keydown);

  return {
    pictures,
    destroy: () => {
      body.removeEventListener('click', click);
      body.removeEventListener('keydown', keydown);
    }
  };
}

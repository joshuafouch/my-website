<script lang="ts">
  import { reducedMotion } from '#lib/motion.svelte.ts';
  import { SHOW_COUNT_FROM, type PostHearts } from '#lib/hearts.svelte.ts';

  let {
    hearts,
    variant = 'row'
  }: {
    hearts: PostHearts;
    /** row: the button after the post, with a word when there's no count. strip: under the title. */
    variant?: 'row' | 'strip';
  } = $props();

  let icon = $state<SVGSVGElement>();
  let ring = $state<HTMLSpanElement>();
  let dots = $state<HTMLSpanElement[]>([]);

  const showCount = $derived(hearts.count >= SHOW_COUNT_FROM);
  const word = $derived(hearts.hearted ? 'thanks' : 'heart');
  const label = $derived(
    (hearts.hearted ? 'Remove your heart' : 'Heart this post') +
      (showCount ? ` (${hearts.count} hearts)` : '')
  );

  function animate(love: boolean) {
    if (reducedMotion() || !icon?.animate) return;
    if (love) {
      icon.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.45)', offset: 0.35 },
          { transform: 'scale(0.9)', offset: 0.65 },
          { transform: 'scale(1)' }
        ],
        { duration: 480, easing: 'ease-out' }
      );
      ring?.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0.9 },
          { transform: 'translate(-50%, -50%) scale(1.7)', opacity: 0 }
        ],
        { duration: 520, easing: 'ease-out' }
      );
      dots.forEach((dot, i) => {
        const angle = (i * Math.PI) / 3 - Math.PI / 2;
        const x = Math.round(Math.cos(angle) * 19);
        const y = Math.round(Math.sin(angle) * 19);
        dot?.animate(
          [
            { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
            {
              transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(0.4)`,
              opacity: 0
            }
          ],
          { duration: 560, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }
        );
      });
    } else {
      icon.animate(
        [
          { transform: 'scale(1) rotate(0deg)' },
          { transform: 'scale(0.7) rotate(-10deg)', offset: 0.4 },
          { transform: 'scale(1.06) rotate(0deg)', offset: 0.75 },
          { transform: 'scale(1) rotate(0deg)' }
        ],
        { duration: 380, easing: 'ease-in-out' }
      );
    }
  }

  function press() {
    animate(!hearts.hearted);
    hearts.toggle();
  }
</script>

<button
  type="button"
  class="heart ticked font-mono {variant}"
  class:on={hearts.hearted}
  aria-pressed={hearts.hearted}
  aria-label={label}
  onclick={press}
>
  <span class="burst" aria-hidden="true">
    <span class="ring" bind:this={ring}></span>
    {#each [0, 1, 2, 3, 4, 5] as i (i)}
      <span class="dot" class:alt={i % 2 === 1} bind:this={dots[i]}></span>
    {/each}
    <svg bind:this={icon} width="20" height="20" viewBox="0 0 24 24">
      <path
        d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"
      />
    </svg>
  </span>
  {#if showCount}
    <span aria-hidden="true">{hearts.count}</span>
  {:else if variant === 'row'}
    <span aria-hidden="true">{word}</span>
  {/if}
</button>

<style>
  .heart {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
    padding: 0 1rem;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 0.875rem;
    letter-spacing: 0.02em;
    cursor: pointer;
    transition: color 220ms ease;
  }

  .heart.on {
    color: var(--ink-accent);
  }

  .heart.on::before,
  .heart.on::after {
    border-color: var(--ink-accent);
  }

  /* Under the title: sits in the posted/tags strip without making it taller. */
  .heart.strip {
    min-width: 2.75rem;
    margin-block: -0.6rem;
    padding: 0 0.7rem;
  }

  .burst {
    position: relative;
    display: block;
    width: 20px;
    height: 20px;
  }

  svg {
    position: relative;
    display: block;
  }

  path {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linejoin: round;
    transition: fill 180ms ease;
  }

  .on path {
    fill: currentColor;
  }

  .ring,
  .dot {
    position: absolute;
    top: 50%;
    left: 50%;
    opacity: 0;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }

  .ring {
    width: 30px;
    height: 30px;
    box-sizing: border-box;
    border: 1.5px solid var(--ink-accent);
    border-radius: 50%;
  }

  .dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--ink-accent);
  }

  .dot.alt {
    background: var(--nord8, #88c0d0);
  }
</style>

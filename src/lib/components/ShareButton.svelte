<script lang="ts">
  let { url }: { url: string } = $props();

  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return; // No clipboard access: nothing to confirm.
    }
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 2000);
  }

  $effect(() => () => clearTimeout(timer));
</script>

<button type="button" class="share ticked font-mono" class:on={copied} onclick={copy}>
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M21 3 10 14" />
    <path d="M21 3l-7 18-4-7-7-4 18-7z" />
  </svg>
  <span>{copied ? 'link copied' : 'send to a friend'}</span>
  <span class="sr-only" aria-live="polite">{copied ? 'Link copied' : ''}</span>
</button>

<style>
  .share {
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

  .share.on {
    color: var(--ink-accent);
  }

  .share.on::before,
  .share.on::after {
    border-color: var(--ink-accent);
  }
</style>

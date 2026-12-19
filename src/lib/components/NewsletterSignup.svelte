<script lang="ts">
  import { enhance } from '$app/forms';

  /**
   * The newsletter signup, in the blog's ruled-line style. Posts to /newsletter?/subscribe; with
   * JavaScript it answers in place, without it /newsletter shows the answer. The markup is the same
   * for every visitor, so pages that carry it stay cacheable.
   */
  let {
    variant = 'card',
    source = 'blog'
  }: {
    /** mini: one short line and no heading, for the top of /blog. */
    variant?: 'card' | 'inline' | 'compact' | 'bare' | 'mini';
    source?: 'blog' | 'post' | 'footer';
  } = $props();

  let phase = $state<'idle' | 'sending' | 'done' | 'error'>('idle');
  let message = $state('');
  const id = $props.id();
  const headless = $derived(variant === 'bare' || variant === 'mini');
</script>

<section
  class="signup font-serif {variant}"
  aria-labelledby={headless ? undefined : `${id}-title`}
  aria-label={headless ? 'Subscribe to the newsletter' : undefined}
>
  {#if variant === 'card'}
    <p class="kicker font-mono">newsletter</p>
    <h2 id="{id}-title">Sub to my newsletter</h2>
    <p class="note">Subscribe if you'd like. I post sporadically.</p>
  {:else if variant === 'inline'}
    <h2 id="{id}-title">Get the next one by email</h2>
  {:else if variant === 'compact'}
    <h2 id="{id}-title" class="small font-mono">sub to my newsletter</h2>
  {/if}

  {#if phase === 'done'}
    <p class="done" role="status">{message}</p>
  {:else}
    <form
      method="POST"
      action="/newsletter?/subscribe"
      use:enhance={() => {
        phase = 'sending';
        return async ({ result }) => {
          if (result.type === 'success') {
            phase = 'done';
            message = String(
              result.data?.message ??
                'Check your email for the confirmation link to finish subscribing.'
            );
          } else if (result.type === 'failure') {
            phase = 'error';
            message = String(result.data?.error ?? 'Something went wrong. Try again.');
          } else {
            phase = 'error';
            message = 'Something went wrong. Try again.';
          }
        };
      }}
    >
      <input type="hidden" name="source" value={source} />
      <!-- Left empty by people; bots that fill every field are dropped. -->
      <label class="trap" aria-hidden="true">
        Website <input name="website" tabindex="-1" autocomplete="off" />
      </label>
      <label class="field">
        <span class="prompt font-mono" aria-hidden="true">›</span>
        <span class="sr-only">Email address</span>
        <input
          class="font-mono"
          type="email"
          name="email"
          required
          maxlength="254"
          autocomplete="email"
          placeholder={variant === 'mini' ? 'email me new posts' : 'your@email.com'}
        />
      </label>
      <button class="go ticked font-mono" type="submit" disabled={phase === 'sending'}>
        {phase === 'sending' ? 'sending…' : 'subscribe'}
      </button>
    </form>
    {#if phase === 'error'}
      <p class="error" role="alert">{message}</p>
    {/if}
  {/if}
</section>

<style>
  .signup {
    color: var(--ink);
  }

  .card {
    max-width: 34rem;
  }

  .kicker {
    margin: 0 0 0.4rem;
    color: var(--ink-faint);
    font-size: 0.78rem;
    letter-spacing: 0.04em;
  }

  h2 {
    margin: 0;
    font-size: 1.85rem;
    font-weight: 500;
    line-height: 1.15;
  }

  .inline h2 {
    font-size: 1.6rem;
  }

  h2.small {
    color: var(--ink-faint);
    font-size: 0.78rem;
    font-weight: 400;
    letter-spacing: 0.04em;
  }

  .note {
    margin: 0.45rem 0 0;
    color: var(--ink-muted);
    font-size: 1.15rem;
    line-height: 1.45;
  }

  form {
    display: flex;
    align-items: stretch;
    margin-top: 1rem;
    border-top: 1px solid var(--border-strong);
    border-bottom: 1px solid var(--border-subtle);
    transition: border-color 300ms ease;
  }

  .compact form {
    margin-top: 0.4rem;
  }

  .bare form,
  .mini form {
    margin-top: 0;
  }

  .mini input,
  .mini .go {
    min-height: 2.3rem;
    font-size: 0.78rem;
  }

  .mini .prompt {
    font-size: 0.8rem;
  }

  .mini .go {
    padding: 0 0.8rem;
  }

  .mini .done {
    margin-top: 0;
    padding: 0.5rem 0;
    font-size: 0.95rem;
  }

  form:focus-within {
    border-bottom-color: var(--ink-accent);
  }

  .field {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 0.6rem;
    min-width: 0;
  }

  .prompt {
    color: var(--ink-accent);
    font-size: 0.9rem;
  }

  input {
    flex: 1;
    min-width: 0;
    min-height: 2.9rem;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 0.88rem;
    letter-spacing: 0.02em;
    outline: none;
  }

  input::placeholder {
    color: var(--ink-faint);
  }

  .go {
    flex: none;
    min-height: 2.9rem;
    padding: 0 1rem;
    border: 0;
    border-left: 1px solid var(--border-subtle);
    background: none;
    color: var(--ink-muted);
    font-size: 0.85rem;
    letter-spacing: 0.02em;
    cursor: pointer;
    transition: color 220ms ease;
  }

  .go:hover,
  .go:focus-visible {
    color: var(--ink-accent);
    outline: none;
  }

  .go:disabled {
    cursor: progress;
  }

  .done {
    margin: 1rem 0 0;
    padding: 0.75rem 0;
    border-top: 1px solid var(--border-strong);
    border-bottom: 1px solid var(--border-subtle);
    color: var(--ink);
    font-size: 1.15rem;
  }

  .compact .done {
    margin-top: 0.4rem;
    font-size: 1rem;
  }

  .error {
    margin: 0.5rem 0 0;
    color: var(--color-error);
    font-size: 1rem;
  }

  .trap {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
</style>

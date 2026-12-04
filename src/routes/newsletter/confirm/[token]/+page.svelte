<script lang="ts">
  import { enhance } from '$app/forms';
  import { resolve } from '$app/paths';

  let { data, form } = $props();
</script>

<svelte:head>
  <title>Confirm subscription - Joshua Fouch</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="newsletter-step font-serif">
  {#if form?.confirmed}
    <p class="kicker font-mono">you're on the list</p>
    <h1>Welcome aboard</h1>
    <p class="lede">You'll get an email when there's a new post.</p>
    <p class="back"><a href={resolve('/blog')}>› read the blog</a></p>
  {:else if !data.valid}
    <h1>This link isn't valid</h1>
    <p class="lede">Sign up again from the <a href={resolve('/blog')}>blog</a>.</p>
  {:else}
    <p class="kicker font-mono">one more step</p>
    <h1>Confirm your subscription</h1>
    <p class="lede">New posts from joshuafouch.com, by email.</p>
    {#if form?.error}
      <p class="error" role="alert">{form.error}</p>
    {/if}
    <form method="POST" use:enhance>
      <button class="ticked font-mono" type="submit">› confirm subscription</button>
    </form>
  {/if}
</div>

<style>
  .newsletter-step {
    max-width: var(--page-width);
    margin-inline: auto;
    padding: 3rem 1.5rem 4rem;
    color: var(--ink);
  }

  .kicker {
    margin: 0 0 0.6rem;
    color: var(--ink-faint);
    font-size: 0.8rem;
    letter-spacing: 0.04em;
  }

  h1 {
    margin: 0;
    font-size: clamp(2.3rem, 4.6vw, 3.2rem);
    font-weight: 500;
    line-height: 1.06;
  }

  .lede {
    margin: 0.9rem 0 0;
    color: var(--ink-muted);
    font-size: 1.35rem;
    line-height: 1.45;
  }

  form,
  .back {
    margin-top: 2rem;
  }

  button {
    min-height: 2.9rem;
    padding: 0 1.25rem;
    border: 1px solid var(--border-strong);
    background: none;
    color: var(--ink-accent);
    font-size: 0.9rem;
    letter-spacing: 0.02em;
    cursor: pointer;
  }

  .back a {
    color: var(--ink-accent);
    font-family: 'IBM Plex Mono', ui-monospace, monospace;
    font-size: 0.9rem;
  }

  .error {
    margin: 1rem 0 0;
    color: var(--color-error);
  }
</style>

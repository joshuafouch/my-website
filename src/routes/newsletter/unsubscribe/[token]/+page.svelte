<script lang="ts">
  import { enhance } from '$app/forms';
  import { resolve } from '$app/paths';

  let { data, form } = $props();
</script>

<svelte:head>
  <title>Unsubscribe - Joshua Fouch</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="newsletter-step font-serif">
  {#if form?.unsubscribed}
    <p class="kicker font-mono">unsubscribed</p>
    <h1>You're off the list</h1>
    <p class="lede">No more emails from joshuafouch.com. Thanks for reading.</p>
    <p class="back"><a href={resolve('/blog')}>› back to the blog</a></p>
  {:else if form?.unknown || !data.valid}
    <h1>This link isn't valid</h1>
    <p class="lede">
      It doesn't match a subscription, so nothing changed. Test emails sent to someone who isn't
      subscribed use a link like this. To unsubscribe, use the link at the bottom of a newsletter
      email you received as a subscriber.
    </p>
  {:else}
    <p class="kicker font-mono">newsletter</p>
    <h1>Unsubscribe?</h1>
    <p class="lede">You'll stop getting emails about new posts.</p>
    {#if form?.error}
      <p class="error" role="alert">{form.error}</p>
    {/if}
    <form method="POST" use:enhance>
      <button class="ticked font-mono" type="submit">› unsubscribe</button>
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

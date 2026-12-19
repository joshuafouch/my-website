<script lang="ts">
  import { resolve } from '$app/paths';
  import Metadata from '#lib/components/Metadata.svelte';
  import NewsletterSignup from '#lib/components/NewsletterSignup.svelte';

  let { form } = $props();
</script>

<Metadata
  title="Newsletter - Joshua Fouch"
  description="Subscribe to Joshua Fouch's newsletter. New posts by email, sent sporadically."
  url="/newsletter"
/>

<div class="newsletter font-serif">
  <header class="rise" style:--i={0}>
    <h1>Newsletter</h1>
    <p>Subscribe if you'd like. I post sporadically.</p>
  </header>

  {#if form?.message}
    <p class="answer rise" role="status" style:--i={1}>{form.message}</p>
  {:else}
    {#if form?.error}
      <p class="answer error" role="alert">{form.error}</p>
    {/if}
    <div class="rise" style:--i={1}><NewsletterSignup variant="bare" source="blog" /></div>
  {/if}

  <p class="back"><a class="font-mono" href={resolve('/blog')}>← back to the blog</a></p>
</div>

<style>
  .newsletter {
    max-width: var(--page-width);
    margin-inline: auto;
    padding: 2.25rem 1.5rem 3rem;
    color: var(--ink);
  }

  h1 {
    margin: 0;
    font-size: 3rem;
    font-weight: 500;
    line-height: 1;
  }

  .newsletter > :not(header, .back) {
    max-width: 34rem;
  }

  header > p {
    margin: 0.5rem 0 2rem;
    color: var(--ink-muted);
    font-size: 1.3rem;
  }

  .answer {
    max-width: 34rem;
    margin: 0 0 1.5rem;
    padding: 0.75rem 0;
    border-top: 1px solid var(--border-strong);
    border-bottom: 1px solid var(--border-subtle);
    font-size: 1.2rem;
  }

  .error {
    color: var(--color-error);
  }

  .back {
    margin-top: 2.5rem;
    font-size: 1.1rem;
  }

  .back a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0 1.1rem;
    border: 1px solid var(--border-strong);
    color: var(--ink-muted);
    font-size: 0.88rem;
    letter-spacing: 0.02em;
    text-decoration: none;
    transition:
      color 220ms ease,
      border-color 220ms ease;
  }

  .back a:hover,
  .back a:focus-visible {
    border-color: var(--ink-accent);
    color: var(--ink-accent);
    outline: none;
  }
</style>

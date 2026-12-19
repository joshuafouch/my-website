<script lang="ts">
  import { page } from '$app/state';
  import NewsletterSignup from '#lib/components/NewsletterSignup.svelte';
</script>

<footer class="site-footer font-serif">
  <p>
    &copy; {new Date().getFullYear()} Joshua Fouch
    <br />
    <em>Omnia ad Jesum per Mariam!</em>
  </p>
  <!-- /newsletter is the signup itself, and /blog has one at the top and one at the end. -->
  {#if page.url.pathname !== '/newsletter' && page.url.pathname !== '/blog'}
    <div class="subscribe">
      <NewsletterSignup variant="compact" source="footer" />
    </div>
  {/if}
</footer>

<style>
  .site-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    justify-content: space-between;
    gap: 1.5rem;
    margin-top: 4rem;
    padding: 2.5rem 1.5rem calc(2rem + env(safe-area-inset-bottom));
    border-top: 1px solid var(--border-subtle);
    color: var(--ink-muted);
  }

  .subscribe {
    flex: 0 1 22rem;
    min-width: min(100%, 16rem);
  }

  p {
    margin: 0;
    line-height: 1.5;
  }
</style>

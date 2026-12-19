<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { formatDate } from '#lib/utils.ts';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import Metadata from '#lib/components/Metadata.svelte';
  import NewsletterSignup from '#lib/components/NewsletterSignup.svelte';
  import { FALLBACK_COVER, FALLBACK_COVER_SRCSET } from '#lib/fallback-cover.ts';

  let { data } = $props();

  let query = $state('');

  const tags = $derived(
    [...new Set(data.posts.flatMap((post) => post.categories))].sort((a, b) => a.localeCompare(b))
  );

  // The tag lives in the URL (/blog?tag=theology) so it can be linked, and so the header's
  // breadcrumb can show it.
  const tag = $derived(page.url.searchParams.get('tag') ?? 'all');

  const visible = $derived(
    data.posts.filter((post) => {
      const needle = query.trim().toLowerCase();
      const matchesQuery =
        needle.length === 0 ||
        post.title.toLowerCase().includes(needle) ||
        post.description.toLowerCase().includes(needle);
      const matchesTag = tag === 'all' || post.categories.includes(tag);
      return matchesQuery && matchesTag;
    })
  );
</script>

<Metadata
  title="Blog - Joshua Fouch"
  description="Notes on what I'm working on."
  url="/blog"
  image="/assets/backgrounds/IMG_1797.webp"
  imageAlt="Dog on a dock"
/>

<div class="blog font-serif">
  <header class="rise" style:--i={0}>
    <div>
      <h1>The Blog</h1>
      <p>Ideas, rants, and other things worth writing down.</p>
    </div>
    <div class="top-signup">
      <NewsletterSignup variant="mini" source="blog" />
    </div>
  </header>

  <FilterBar
    bind:query
    placeholder="search posts"
    searchLabel="Search posts"
    menus={[{ label: 'tags', param: 'tag', options: tags }]}
    rise={1}
  />

  {#if visible.length === 0}
    <p class="empty">Nothing matched.</p>
  {:else}
    <ul class="posts">
      {#each visible as post, index (post.slug)}
        <!-- The newest post (of those shown) leads, wider and larger, like the newest project. -->
        <li class="rise" class:feature={index === 0} style:--i={index + 2}>
          <a class="card" href={resolve('/[slug]', { slug: post.slug })}>
            <span class="mat">
              <span class="frame">
                <img
                  src={post.image || FALLBACK_COVER}
                  srcset={post.image ? undefined : FALLBACK_COVER_SRCSET}
                  sizes={post.image
                    ? undefined
                    : index === 0
                      ? '(min-width: 700px) 60rem, 100vw'
                      : '(min-width: 700px) 28rem, 100vw'}
                  alt=""
                  loading={index > 1 ? 'lazy' : undefined}
                  decoding="async"
                />
              </span>
            </span>
            <span class="copy">
              <!-- Two columns on the leading card (title and date | description and tags); one
                   column, as if these spans weren't there, on the others. -->
              <span class="head">
                <span class="title">{post.title}</span>
                <span class="date font-mono">{formatDate(post.date).toLowerCase()}</span>
              </span>
              <span class="body">
                {#if post.description}
                  <span class="desc">{post.description}</span>
                {/if}
                <span class="tags">{post.categories.join(' · ')}</span>
              </span>
            </span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="subscribe">
    <NewsletterSignup variant="card" source="blog" />
  </div>
</div>

<style>
  .blog {
    max-width: var(--page-width);
    margin-inline: auto;
    padding: 2.25rem 1.5rem 2rem;
    color: var(--ink);
  }

  h1 {
    margin: 0;
    font-size: 3rem;
    font-weight: 500;
    line-height: 1;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1.5rem 2.5rem;
  }

  header p {
    margin: 0.5rem 0 0;
    color: var(--ink-muted);
    font-size: 1.3rem;
  }

  .top-signup {
    flex: 1 1 15rem;
    max-width: 17rem;
  }

  @media (max-width: 40rem) {
    .top-signup {
      max-width: none;
    }
  }

  .subscribe {
    margin-top: 4rem;
  }

  .posts {
    display: grid;
    gap: 3.25rem;
    margin: 2.75rem 0 0;
    padding: 0;
    list-style: none;
  }

  .card {
    display: grid;
    grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
    gap: 2.25rem;
    align-items: end;
    color: inherit;
    text-decoration: none;
    transition: transform 220ms var(--ease-out);
  }

  .frame {
    display: block;
    overflow: hidden;
    aspect-ratio: 16 / 10;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 480ms var(--ease-out);
  }

  .copy {
    display: flex;
    flex-direction: column;
    padding-bottom: 0.25rem;
  }

  .title {
    font-size: 1.85rem;
    font-weight: 500;
    line-height: 1.15;
    transition: color 180ms ease;
  }

  .date {
    margin-top: 0.45rem;
    color: var(--ink-faint);
    font-size: 0.78rem;
    letter-spacing: 0.04em;
  }

  .desc {
    margin-top: 0.6rem;
    color: var(--ink-muted);
    font-size: 1.15rem;
    line-height: 1.45;
  }

  .tags {
    margin-top: 0.85rem;
    padding-bottom: 0.6rem;
    border-bottom: 1px solid var(--border-subtle);
    color: var(--ink-muted);
    font-size: 1.03rem;
    font-variant: small-caps;
    letter-spacing: 0.12em;
  }

  .head,
  .body {
    display: contents;
  }

  /* The leading post: the cover across the page, the copy in two columns under it. */
  .feature .card {
    display: block;
  }

  .feature .frame {
    aspect-ratio: 21 / 9;
  }

  .feature .copy {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem 2.5rem;
    align-items: start;
    margin-top: 1.4rem;
    padding-bottom: 0.9rem;
    border-bottom: 1px solid var(--border-subtle);
  }

  .feature .head,
  .feature .body {
    display: flex;
    flex-direction: column;
  }

  .feature .title {
    font-size: 2.5rem;
    line-height: 1.1;
  }

  .feature .date {
    margin-top: 0.55rem;
  }

  .feature .desc {
    margin-top: 0;
    font-size: 1.25rem;
  }

  .feature .tags {
    padding-bottom: 0;
    border-bottom: 0;
  }

  .card:hover,
  .card:focus-visible {
    transform: translateY(-2px);
    outline: none;
  }

  .card:hover .mat,
  .card:focus-visible .mat {
    border-color: var(--border-strong);
  }

  .card:hover .mat::before,
  .card:hover .mat::after,
  .card:focus-visible .mat::before,
  .card:focus-visible .mat::after {
    border-color: var(--ink-accent);
  }

  .card:hover img,
  .card:focus-visible img {
    transform: scale(1.03);
  }

  .card:hover .title,
  .card:focus-visible .title {
    color: var(--ink-accent);
  }

  .empty {
    margin-top: 2.5rem;
    color: var(--ink-muted);
    font-size: 1.25rem;
  }

  @media (max-width: 700px) {
    .card {
      grid-template-columns: minmax(0, 1fr);
      gap: 1rem;
    }

    .title {
      font-size: 1.6rem;
    }

    /* On a phone every card is one column, so the leading one keeps the others' shape and
       stands out by its larger title. A 21:9 cover at this width is only a thin strip. */
    .feature .frame {
      aspect-ratio: 16 / 10;
    }

    .feature .copy {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
      margin-top: 1rem;
    }

    .feature .desc {
      margin-top: 0.6rem;
      font-size: 1.15rem;
    }

    .feature .title {
      font-size: 2rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .card,
    img {
      transition: none;
    }

    .card:hover,
    .card:focus-visible,
    .card:hover img,
    .card:focus-visible img {
      transform: none;
    }
  }
</style>

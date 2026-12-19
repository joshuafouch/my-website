<script lang="ts">
  import { resolve } from '$app/paths';
  import PostEditor from '#lib/components/PostEditor.svelte';

  let { data, form } = $props();
</script>

<svelte:head>
  <title>Edit post</title>
</svelte:head>

<header class="head">
  <div>
    <h1>Edit post</h1>
    {#if data.saved}
      <p class="ok">
        Saved.{#if data.emailed !== null}
          Emailed to {data.emailed} subscriber{data.emailed === '1' ? '' : 's'} so far; the rest follow
          with the daily run.{/if}
      </p>
    {/if}
    {#if data.emailError}
      <p class="error">Saved, but the email didn't go out. Check the post's issue in Newsletter.</p>
    {/if}
  </div>
  <a class="quiet-link" href={resolve('/admin/blog')}>All posts</a>
</header>

{#if data.post.published}
  <p class="note">
    <a class="quiet-link" href={resolve('/[slug]', { slug: data.post.slug })}>View on site</a>
    {#if data.newsletter.issueId}
      ·
      <a
        class="quiet-link"
        href={resolve('/admin/newsletter/issues/[id]', { id: data.newsletter.issueId })}
        >Emailed to subscribers</a
      >
    {/if}
  </p>
{/if}

<PostEditor
  post={data.post}
  {form}
  images={data.images}
  imageError={data.imageError}
  newsletter={data.newsletter}
  tagSuggestions={data.tagSuggestions}
/>

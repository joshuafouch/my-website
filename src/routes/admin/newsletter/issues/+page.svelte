<script lang="ts">
  import { enhance } from '$app/forms';
  import { resolve } from '$app/paths';

  let { data, form } = $props();

  const day = (value: string | null) =>
    value
      ? new Date(value).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        })
      : '';

  function describe(issue: (typeof data.issues)[number]) {
    if (issue.status === 'draft') return `Draft · edited ${day(issue.updated_at)}`;
    if (issue.status === 'sending') return `Sending since ${day(issue.queued_at)}`;
    return `Sent ${day(issue.completed_at ?? issue.queued_at)}`;
  }
</script>

<svelte:head>
  <title>Newsletter issues</title>
</svelte:head>

<header class="head">
  <div>
    <h1>Issues</h1>
    <p class="note">Letters you write here, and the emails sent for blog posts.</p>
  </div>
  <nav class="nl-tabs" aria-label="Newsletter">
    <a href={resolve('/admin/newsletter')}>Subscribers</a>
    <a href={resolve('/admin/newsletter/issues')} aria-current="page">Issues</a>
  </nav>
</header>

{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

<form method="POST" action="?/create" use:enhance class="bar">
  <button class="solid" type="submit">Write a letter</button>
</form>

{#if data.issues.length === 0}
  <p class="note">
    Nothing yet. Write a letter here, or use “Publish &amp; email subscribers” when you publish a
    post.
  </p>
{:else}
  <ul class="nl-issues">
    {#each data.issues as issue (issue.id)}
      {@const total = issue.stats.queued + issue.stats.sent + issue.stats.failed}
      <li>
        <a href={resolve('/admin/newsletter/issues/[id]', { id: issue.id })}>
          <span class="nl-issue-copy">
            <span class="name">{issue.subject}</span>
            <span class="meta">
              {issue.kind === 'post' ? 'Blog post' : 'Letter'} · {describe(issue)}
            </span>
          </span>
          {#if total > 0}
            <span class="nl-progress">
              <span
                class="nl-bar"
                role="img"
                aria-label="{issue.stats.sent} of {total} sent, {issue.stats.failed} failed"
              >
                <span class="sent" style:width="{(issue.stats.sent / total) * 100}%"></span>
                <span class="failed" style:width="{(issue.stats.failed / total) * 100}%"></span>
              </span>
              <span class="meta"
                >{issue.stats.sent} sent · {issue.stats.queued} queued · {issue.stats.failed} failed</span
              >
            </span>
          {/if}
          <span class="badge {issue.status}">{issue.status}</span>
        </a>
      </li>
    {/each}
  </ul>
{/if}

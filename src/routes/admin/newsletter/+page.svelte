<script lang="ts">
  import { enhance } from '$app/forms';
  import { resolve } from '$app/paths';
  import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';

  let { data, form } = $props();

  type Status = 'all' | 'confirmed' | 'pending' | 'unsubscribed';
  let filter = $state<Status>('all');
  let query = $state('');
  let deleting = $state<{ id: string; email: string } | null>(null);
  let deleteOpen = $state(false);
  let deleteForm = $state<HTMLFormElement | null>(null);

  const counts = $derived({
    all: data.subscribers.length,
    confirmed: data.subscribers.filter((s) => s.status === 'confirmed').length,
    pending: data.subscribers.filter((s) => s.status === 'pending').length,
    unsubscribed: data.subscribers.filter((s) => s.status === 'unsubscribed').length
  });

  const visible = $derived(
    data.subscribers.filter(
      (s) =>
        (filter === 'all' || s.status === filter) &&
        s.email.toLowerCase().includes(query.trim().toLowerCase())
    )
  );

  const day = (value: string | null) =>
    value
      ? new Date(value).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        })
      : '—';

  const SOURCES: Record<string, string> = {
    blog: 'Blog',
    post: 'Post end',
    footer: 'Footer',
    admin: 'Admin'
  };
</script>

<svelte:head>
  <title>Newsletter</title>
</svelte:head>

<header class="head">
  <div>
    <h1>Newsletter</h1>
    <p class="note">Who's subscribed, and who still needs to confirm.</p>
  </div>
  <nav class="nl-tabs" aria-label="Newsletter">
    <a href={resolve('/admin/newsletter')} aria-current="page">Subscribers</a>
    <a href={resolve('/admin/newsletter/issues')}>Issues</a>
  </nav>
</header>

{#if !data.configured}
  <p class="error">
    Mailtrap isn't configured, so nothing is sent: set MAILTRAP_API_TOKEN and NEWSLETTER_FROM_EMAIL.
  </p>
{/if}
{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
{#if form?.message}<p class="note nl-flash" role="status">{form.message}</p>{/if}

<section class="obs-grid nl-counts">
  <article class="obs-stat nl-confirmed">
    <p class="obs-label">Confirmed</p>
    <p class="obs-value">{counts.confirmed}</p>
    <p class="meta">Get every email</p>
  </article>
  <article class="obs-stat nl-pending">
    <p class="obs-label">Pending</p>
    <p class="obs-value">{counts.pending}</p>
    <p class="meta">Haven't clicked the link</p>
  </article>
  <article class="obs-stat">
    <p class="obs-label">Unsubscribed</p>
    <p class="obs-value">{counts.unsubscribed}</p>
    <p class="meta">Never emailed again</p>
  </article>
  <article class="obs-stat">
    <p class="obs-label">Mailtrap today</p>
    {#if data.quota}
      <p class="obs-value">{data.quota.today}<small> / {data.quota.dailyLimit}</small></p>
      <p class="meta">{data.quota.month} / {data.quota.monthlyLimit.toLocaleString()} this month</p>
    {:else}
      <p class="obs-value">—</p>
    {/if}
  </article>
</section>

<div class="nl-toolbar">
  <div class="nl-filters" role="group" aria-label="Filter by status">
    {#each ['all', 'confirmed', 'pending', 'unsubscribed'] as const as status (status)}
      <button
        type="button"
        class="text"
        aria-pressed={filter === status}
        onclick={() => (filter = status)}
      >
        {status} · {counts[status]}
      </button>
    {/each}
  </div>
  <label class="nl-search">
    <span class="sr-only">Search by email</span>
    <input type="search" placeholder="search email" bind:value={query} />
  </label>
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- a download, not a page -->
  <a class="nl-export" href="/admin/newsletter/subscribers.csv" download>Export CSV</a>
</div>

{#if visible.length === 0}
  <p class="note">
    {data.subscribers.length === 0 ? 'No subscribers yet.' : 'No subscribers match.'}
  </p>
{:else}
  <div class="nl-table-wrap">
    <table class="nl-table">
      <thead>
        <tr>
          <th scope="col">Email</th>
          <th scope="col">Status</th>
          <th scope="col">Signed up</th>
          <th scope="col">Confirmed</th>
          <th scope="col">From</th>
          <th scope="col"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {#each visible as s (s.id)}
          <tr class:gone={s.status === 'unsubscribed'}>
            <td class="email">{s.email}</td>
            <td>
              {#if s.status === 'confirmed'}
                <span class="badge confirmed">
                  <svg viewBox="0 0 12 12" aria-hidden="true"
                    ><path
                      d="M2 6.5l2.5 2.5L10 3.5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    /></svg
                  >Confirmed
                </span>
              {:else if s.status === 'pending'}
                <span class="badge pending">
                  <svg viewBox="0 0 12 12" aria-hidden="true"
                    ><circle
                      cx="6"
                      cy="6"
                      r="4.5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.4"
                    /><path
                      d="M6 3.5V6l1.8 1.2"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.4"
                    /></svg
                  >Pending
                </span>
              {:else}
                <span class="badge unsubscribed">Unsubscribed</span>
              {/if}
            </td>
            <td class="date">{day(s.created_at)}</td>
            <td class="date">{day(s.confirmed_at)}</td>
            <td class="date">{SOURCES[s.source] ?? s.source}</td>
            <td class="actions">
              {#if s.status === 'pending'}
                <form method="POST" action="?/resend" use:enhance>
                  <input type="hidden" name="id" value={s.id} />
                  <button class="text" type="submit">Resend</button>
                </form>
              {/if}
              {#if s.status !== 'unsubscribed'}
                <form method="POST" action="?/unsubscribe" use:enhance>
                  <input type="hidden" name="id" value={s.id} />
                  <button class="text" type="submit">Unsubscribe</button>
                </form>
              {/if}
              <button
                class="text danger"
                type="button"
                onclick={() => {
                  deleting = { id: s.id, email: s.email };
                  deleteOpen = true;
                }}>Delete</button
              >
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<form method="POST" action="?/remove" use:enhance bind:this={deleteForm} hidden>
  <input type="hidden" name="id" value={deleting?.id ?? ''} />
</form>

<ConfirmDialog
  bind:open={deleteOpen}
  title="Delete this subscriber?"
  message={`${deleting?.email ?? ''} and their send history are removed for good. Unsubscribe instead to keep a record.`}
  confirmLabel="Delete"
  onconfirm={() => deleteForm?.requestSubmit()}
/>

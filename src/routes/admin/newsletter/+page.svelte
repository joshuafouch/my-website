<script lang="ts">
  import { enhance } from '$app/forms';
  import { resolve } from '$app/paths';

  let { data, form } = $props();

  type Status = 'all' | 'confirmed' | 'pending' | 'unsubscribed';
  let filter = $state<Status>('all');
  let query = $state('');
  // Unsubscribe and Delete both open this dialog, and only go through once the subscriber's
  // email is typed in full (the server checks it too).
  type Guarded = { action: 'unsubscribe' | 'remove'; id: string; email: string };
  let guarded = $state<Guarded | null>(null);
  let typed = $state('');
  let guardDialog = $state<HTMLDialogElement | null>(null);
  const typedMatches = $derived(
    !!guarded && typed.trim().toLowerCase() === guarded.email.toLowerCase()
  );

  function ask(action: Guarded['action'], subscriber: { id: string; email: string }) {
    guarded = { action, id: subscriber.id, email: subscriber.email };
    typed = '';
    guardDialog?.showModal();
  }

  function closeGuard() {
    guardDialog?.close();
  }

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
                <button class="text" type="button" onclick={() => ask('unsubscribe', s)}
                  >Unsubscribe…</button
                >
              {/if}
              <button class="text danger" type="button" onclick={() => ask('remove', s)}
                >Delete…</button
              >
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<dialog
  class="confirm nl-guard font-serif"
  bind:this={guardDialog}
  aria-labelledby="guard-title"
  onclick={(event) => event.target === guardDialog && closeGuard()}
  onclose={() => (guarded = null)}
>
  {#if guarded}
    <h2 id="guard-title">
      {guarded.action === 'remove' ? 'Delete this subscriber?' : 'Unsubscribe this person?'}
    </h2>
    <p>
      {#if guarded.action === 'remove'}
        <strong>{guarded.email}</strong> and their send history are removed for good. This can't be undone.
        Unsubscribe instead if you want to keep a record.
      {:else}
        <strong>{guarded.email}</strong> stops getting every email, and anything queued for them is dropped.
        Only they can subscribe again.
      {/if}
    </p>
    <form
      method="POST"
      action="?/{guarded.action}"
      use:enhance={() =>
        async ({ update }) => {
          closeGuard();
          await update();
        }}
    >
      <input type="hidden" name="id" value={guarded.id} />
      <label class="field">
        <span>Type <strong>{guarded.email}</strong> to confirm</span>
        <input
          name="confirm"
          bind:value={typed}
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          placeholder={guarded.email}
        />
      </label>
      <div class="bar">
        <button type="button" class="solid" onclick={closeGuard}>Cancel</button>
        <button type="submit" class="text danger" disabled={!typedMatches}>
          {guarded.action === 'remove' ? 'Delete for good' : 'Unsubscribe'}
        </button>
      </div>
    </form>
  {/if}
</dialog>

<style>
  .nl-guard {
    width: min(30rem, calc(100vw - 2rem));
    margin: auto;
    padding: 1.25rem 1.35rem 1.35rem;
    border: 1px solid var(--card-border);
    background: var(--dialog-bg);
    color: var(--ink);
  }

  .nl-guard::backdrop {
    background: var(--dialog-backdrop);
  }

  .nl-guard h2 {
    margin: 0;
    font-size: 1.8rem;
    font-weight: 500;
  }

  .nl-guard p {
    margin: 0.8rem 0 1rem;
    color: var(--ink-muted);
    font-size: 1.15rem;
    line-height: 1.4;
  }

  .nl-guard strong {
    color: var(--ink);
    font-weight: 500;
    overflow-wrap: anywhere;
  }

  .nl-guard .field {
    display: grid;
    gap: 0.4rem;
  }

  .nl-guard .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1rem;
    margin-top: 1.25rem;
  }

  .nl-guard button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
</style>

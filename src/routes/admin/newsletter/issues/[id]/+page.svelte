<script lang="ts">
  import { browser } from '$app/env';
  import { enhance } from '$app/forms';
  import { resolve } from '$app/paths';
  import { untrack } from 'svelte';
  import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
  import MarkdownField from '#lib/components/MarkdownField.svelte';
  import EmailPreview from '#lib/components/admin/EmailPreview.svelte';
  import { renderMarkdown } from '#lib/markdown.ts';
  import { issueEmail } from '#lib/newsletter/email.ts';

  let { data, form } = $props();

  const editable = $derived(data.issue.kind === 'custom' && data.issue.status === 'draft');

  let subject = $state(untrack(() => data.issue.subject));
  let preheader = $state(untrack(() => data.issue.preheader));
  let body = $state(untrack(() => data.issue.body));
  let bodyHtml = $state('');
  // Previews load /email/*.png from this site (the admin's CSP only allows its own images).
  const origin = browser ? window.location.origin : '';
  let composer = $state<HTMLFormElement | null>(null);
  let sendButton = $state<HTMLButtonElement | null>(null);
  let sendOpen = $state(false);
  let busy = $state(false);
  // Where "Send test" goes: your own address by default, or anyone you type.
  let testTo = $state(untrack(() => form?.testTo ?? data.adminEmail));

  // Letters re-render as you type, with the same template the server sends.
  $effect(() => {
    if (data.issue.kind !== 'custom') return;
    const source = body;
    let stale = false;
    const timer = setTimeout(async () => {
      const html = source.trim() ? await renderMarkdown(source) : '';
      if (!stale) bodyHtml = html;
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  });

  const preview = $derived.by(() => {
    if (data.issue.kind === 'post') return { html: data.previewHtml, subject, preheader };
    if (!origin) return null;
    const email = issueEmail(
      {
        subject,
        preheader,
        bodyHtml,
        bodyMarkdown: body,
        date: data.issue.queued_at ? new Date(data.issue.queued_at) : new Date()
      },
      { unsubscribeUrl: '#unsubscribe', assetOrigin: origin, webFonts: false }
    );
    return { html: email.html, subject: email.subject, preheader: email.preheader };
  });

  const total = $derived(data.stats.queued + data.stats.sent + data.stats.failed);
  const daysLeft = $derived(
    data.stats.queued > 0 ? Math.max(1, Math.ceil(data.stats.queued / 130)) : 0
  );

  const submitting = () => {
    busy = true;
    return async ({ update }: { update: (options?: { reset?: boolean }) => Promise<void> }) => {
      await update({ reset: false });
      busy = false;
    };
  };
</script>

<svelte:head>
  <title>{subject || 'Issue'} · Newsletter</title>
</svelte:head>

<header class="head">
  <div>
    <p class="note">
      <a href={resolve('/admin/newsletter/issues')}>← Issues</a>
    </p>
    <h1>
      {data.issue.kind === 'post' ? 'Blog post email' : editable ? 'Write a letter' : 'Letter'}
    </h1>
    {#if data.post}
      <p class="note">
        For <a href={resolve('/admin/blog/[slug]', { slug: data.post.slug })}>{data.post.title}</a>
      </p>
    {/if}
  </div>
  <span class="badge {data.issue.status}">{data.issue.status}</span>
</header>

{#if !data.configured}
  <p class="error">Mailtrap isn't configured, so nothing can be sent yet.</p>
{/if}
{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
{#if form?.message}<p class="note nl-flash" role="status">{form.message}</p>{/if}

{#if total > 0}
  <section class="nl-sending" aria-label="Sending progress">
    <div class="nl-bar" role="img" aria-label="{data.stats.sent} of {total} sent">
      <span class="sent" style:width="{(data.stats.sent / total) * 100}%"></span>
      <span class="failed" style:width="{(data.stats.failed / total) * 100}%"></span>
    </div>
    <p class="meta">
      {data.stats.sent} sent · {data.stats.queued} queued · {data.stats.failed} failed
      {#if daysLeft}· about {daysLeft} more day{daysLeft === 1 ? '' : 's'} at the free plan's pace{/if}
    </p>
    <div class="bar">
      {#if data.stats.queued > 0}
        <form method="POST" action="?/resume" use:enhance={submitting}>
          <button class="text" type="submit" disabled={busy}>Send what today's quota allows</button>
        </form>
      {/if}
      {#if data.stats.failed > 0}
        <form method="POST" action="?/retry" use:enhance={submitting}>
          <button class="text" type="submit" disabled={busy}>Retry failed</button>
        </form>
      {/if}
    </div>
    {#if data.failures.length}
      <details>
        <summary>Failed sends</summary>
        <ul class="obs-list">
          {#each data.failures as failure (failure.id)}
            <li><span>{failure.email}</span><span class="meta">{failure.error}</span></li>
          {/each}
        </ul>
      </details>
    {/if}
  </section>
{/if}

{#snippet testRow()}
  <fieldset class="nl-test">
    <legend>Dry run</legend>
    <p class="note">
      One copy, marked [Test], to the address below. Nothing goes to subscribers and nothing is
      queued.
    </p>
    <div class="nl-test-row">
      <label class="field">
        <span class="sr-only">Send a test to</span>
        <input
          name="test_to"
          type="text"
          inputmode="email"
          autocomplete="email"
          spellcheck="false"
          maxlength="254"
          bind:value={testTo}
        />
      </label>
      <button
        class="text"
        type="submit"
        formaction="?/test"
        disabled={busy || !data.configured || !testTo.trim()}>Send test</button
      >
    </div>
  </fieldset>
{/snippet}

<div class="nl-issue">
  <div class="nl-issue-form">
    {#if editable}
      <form method="POST" action="?/save" use:enhance={submitting} bind:this={composer}>
        <label class="field">
          <span>Subject</span>
          <input name="subject" required maxlength="200" bind:value={subject} />
        </label>
        <label class="field">
          <span>Preview text <small>(the grey line after the subject in inbox lists)</small></span>
          <input name="preheader" maxlength="200" bind:value={preheader} />
        </label>
        <div class="field">
          <label for="issue-body">Body (markdown)</label>
          <MarkdownField id="issue-body" name="body" rows={16} bind:value={body} />
        </div>
        {@render testRow()}
        <div class="bar">
          <button class="solid" type="submit" disabled={busy}>Save draft</button>
          <button
            class="text"
            type="button"
            disabled={busy || !data.configured || data.confirmed === 0}
            onclick={() => (sendOpen = true)}>Send to {data.confirmed} confirmed…</button
          >
          <button
            bind:this={sendButton}
            type="submit"
            formaction="?/send"
            hidden
            tabindex="-1"
            aria-hidden="true">Send</button
          >
        </div>
      </form>
      <form method="POST" action="?/delete" class="bar nl-delete">
        <button class="text danger" type="submit">Delete draft</button>
      </form>
    {:else}
      <dl class="nl-facts">
        <div>
          <dt>Subject</dt>
          <dd>{data.issue.subject}</dd>
        </div>
        {#if data.issue.preheader}<div>
            <dt>Preview text</dt>
            <dd>{data.issue.preheader}</dd>
          </div>{/if}
        <div>
          <dt>Going to</dt>
          <dd>{data.confirmed} confirmed subscribers (pending and unsubscribed are skipped)</dd>
        </div>
      </dl>
      {#if data.issue.status === 'draft'}
        <form method="POST" action="?/send" use:enhance={submitting}>
          {@render testRow()}
          <div class="bar">
            <button class="solid" type="submit" disabled={busy || !data.configured}
              >Send to {data.confirmed} confirmed</button
            >
          </div>
        </form>
      {/if}
    {/if}
  </div>

  <aside class="nl-issue-preview" aria-label="Email preview">
    <h2>Preview</h2>
    {#if preview}
      <EmailPreview html={preview.html} subject={preview.subject} preheader={preview.preheader} />
    {/if}
  </aside>
</div>

<ConfirmDialog
  bind:open={sendOpen}
  title="Send to {data.confirmed} confirmed subscribers?"
  message="Up to 130 go out now (Mailtrap's free plan allows 150 a day); the rest follow with the daily run. This can't be undone."
  confirmLabel="Send"
  onconfirm={() => sendButton && composer?.requestSubmit(sendButton)}
/>

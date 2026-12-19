<script lang="ts">
  import { beforeNavigate } from '$app/navigation';
  import { tick, untrack } from 'svelte';
  import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
  import EmailPreview from '#lib/components/admin/EmailPreview.svelte';
  import { postEmail } from '#lib/newsletter/email.ts';
  import ImagePicker from '#lib/components/ImagePicker.svelte';
  import PostPreview from '#lib/components/PostPreview.svelte';
  import TagInput from '#lib/components/TagInput.svelte';
  import MarkdownField from '#lib/components/MarkdownField.svelte';
  import { insertImageMarkdown } from '#lib/insert-image.ts';
  import { openLinks } from '#lib/links.ts';
  import { renderMarkdown } from '#lib/markdown.ts';
  import { slugify } from '#lib/slug.ts';
  import { resolve } from '$app/paths';
  import { placeCaret } from '#lib/textarea-caret.ts';
  import type { BlogImage, TagSuggestion } from '#lib/types.ts';

  type Fields = {
    title?: string;
    slug?: string;
    description?: string;
    date?: string;
    categories?: string;
    image?: string;
    body?: string;
    published?: boolean;
    error?: string;
  };

  type PostFields = {
    title: string;
    slug: string;
    description: string;
    date: string;
    categories: string[];
    image: string | null;
    body: string;
    published: boolean;
  };

  type Newsletter = {
    configured: boolean;
    confirmed: number;
    issueId: string | null;
    adminEmail: string;
  };

  let {
    post = null,
    form = null,
    images = [],
    imageError = null,
    newsletter = null,
    tagSuggestions = []
  }: {
    post?: PostFields | null;
    form?: Fields | null;
    images?: BlogImage[];
    imageError?: string | null;
    /** Null hides the "email subscribers" button. */
    newsletter?: Newsletter | null;
    tagSuggestions?: TagSuggestion[];
  } = $props();

  const today = new Date().toISOString().slice(0, 10);
  let title = $state(untrack(() => form?.title ?? post?.title ?? ''));
  let slug = $state(untrack(() => form?.slug ?? post?.slug ?? ''));
  let slugTouched = $state(untrack(() => Boolean(post?.slug || form?.slug)));
  let description = $state(untrack(() => form?.description ?? post?.description ?? ''));
  let date = $state(untrack(() => (form?.date ?? post?.date ?? today).slice(0, 10)));
  let categories = $state<string[]>(
    untrack(() =>
      form?.categories != null
        ? form.categories
            .split(',')
            .map((category) => category.trim())
            .filter(Boolean)
        : [...(post?.categories ?? [])]
    )
  );
  let image = $state(untrack(() => form?.image ?? post?.image ?? ''));
  let body = $state(untrack(() => form?.body ?? post?.body ?? ''));
  let published = $state(untrack(() => form?.published ?? post?.published ?? false));
  let library = $state<BlogImage[]>(untrack(() => images));
  let previewHtml = $state('');
  let view = $state<'write' | 'preview'>('write');
  let pickerOpen = $state(false);
  let pickerMode = $state<'cover' | 'body'>('body');
  let caret = $state({ start: 0, end: 0 });
  let leaveDialog = $state<HTMLDialogElement | null>(null);
  let leaving = $state(false);
  let pendingHref: string | null = null;
  let pendingForm: HTMLFormElement | null = null;
  let confirmOpen = $state(false);
  let saveForm = $state<HTMLFormElement | null>(null);
  let notifyButton = $state<HTMLButtonElement | null>(null);
  let emailDialog = $state<HTMLDialogElement | null>(null);
  let emailOpen = $state(false);
  // What goes under the title in the email: the post's description, or a note written for it.
  let noteMode = $state<'description' | 'custom'>('description');
  let emailNote = $state('');
  /** The note sent with the email; empty means the description. */
  const noteToSend = $derived(noteMode === 'custom' ? emailNote.trim() : '');
  const emailPreview = $derived(
    emailOpen
      ? postEmail(
          { title, description, image, slug: slug || slugify(title), note: noteToSend },
          { unsubscribeUrl: '#unsubscribe', assetOrigin: window.location.origin, webFonts: false }
        )
      : null
  );
  // The dry run in the email dialog: one [Test] copy of this post's email to any address.
  let testTo = $state(untrack(() => newsletter?.adminEmail ?? ''));
  let testing = $state(false);
  let testResult = $state<{ ok: boolean; text: string } | null>(null);
  // Opened from "Send test email": the dialog only offers the dry run, never the real send.
  let testOnly = $state(false);

  /** Already published when the page loaded: the button only emails, it doesn't publish. */
  const wasPublished = untrack(() => post?.published ?? false);
  const canEmail = $derived(Boolean(newsletter && !newsletter.issueId));

  function openEmailDialog(onlyTest = false) {
    testOnly = onlyTest;
    testResult = null;
    emailOpen = true;
    emailDialog?.showModal();
  }

  async function sendTest() {
    testing = true;
    testResult = null;
    try {
      const response = await fetch(resolve('/admin/newsletter/test-post'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: testTo,
          title,
          description,
          image,
          slug: slug || slugify(title),
          note: noteToSend
        })
      });
      const result: { message?: string; error?: string } = await response.json().catch(() => ({}));
      testResult = response.ok
        ? { ok: true, text: result.message ?? 'Test sent.' }
        : { ok: false, text: result.error ?? 'The test could not be sent.' };
    } catch {
      testResult = { ok: false, text: 'The test could not be sent.' };
    } finally {
      testing = false;
    }
  }

  function publishAndEmail() {
    emailDialog?.close();
    if (saveForm && notifyButton && saveForm.reportValidity()) {
      saveForm.requestSubmit(notifyButton);
    }
  }

  const initial = untrack(() => ({
    title,
    slug,
    description,
    date,
    categories: categories.join(', '),
    image,
    body,
    published
  }));

  const dirty = $derived(
    title !== initial.title ||
      slug !== initial.slug ||
      description !== initial.description ||
      date !== initial.date ||
      categories.join(', ') !== initial.categories ||
      image !== initial.image ||
      body !== initial.body ||
      published !== initial.published
  );

  $effect(() => {
    const source = body;
    let stale = false;
    const timer = setTimeout(
      async () => {
        const rendered = source.trim() ? await renderMarkdown(source) : '';
        if (!stale) previewHtml = openLinks(rendered);
      },
      previewHtml ? 200 : 0
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  });

  function onTitleInput(event: Event) {
    title = (event.currentTarget as HTMLInputElement).value;
    if (!slugTouched) slug = slugify(title);
  }

  function openPicker(next: 'cover' | 'body') {
    if (next === 'body') {
      const area = document.getElementById('post-body') as HTMLTextAreaElement | null;
      caret = {
        start: area?.selectionStart ?? body.length,
        end: area?.selectionEnd ?? body.length
      };
    }
    pickerMode = next;
    pickerOpen = true;
  }

  async function focusCaret(cursor: number) {
    await tick();
    const area = document.getElementById('post-body') as HTMLTextAreaElement | null;
    if (!area) return;
    const settle = () => placeCaret(area, cursor);
    settle();
    requestAnimationFrame(settle);
  }

  function formFromEvent(event?: Event | null) {
    const target = event?.target;
    if (target instanceof HTMLFormElement) return target;
    if (target instanceof Element) return target.closest('form');
    return null;
  }

  function keepsDraft(navigation: { type: string; event?: Event | null }) {
    if (navigation.type !== 'form') return false;
    const action = formFromEvent(navigation.event)?.getAttribute('action') ?? '';
    return action === '?/save' || action === '?/upload';
  }

  function allowSave() {
    leaving = true;
  }

  function rememberLeave(navigation: {
    type: string;
    event?: Event | null;
    to: { url: URL } | null;
  }) {
    const form = formFromEvent(navigation.event);
    if (navigation.type === 'form' && form) {
      pendingForm = form;
      pendingHref = null;
      return;
    }
    pendingForm = null;
    pendingHref = navigation.to?.url.href ?? null;
  }

  function stay() {
    if (leaving) return;
    pendingHref = null;
    pendingForm = null;
    leaveDialog?.close();
  }

  function confirmLeave() {
    const href = pendingHref;
    const form = pendingForm;
    pendingHref = null;
    pendingForm = null;
    leaving = true;
    leaveDialog?.close();
    if (form) {
      form.requestSubmit();
      return;
    }
    if (href) window.location.assign(href);
  }

  beforeNavigate((navigation) => {
    if (!dirty || leaving || keepsDraft(navigation) || navigation.willUnload) return;
    rememberLeave(navigation);
    if (!pendingHref && !pendingForm) return;
    navigation.cancel();
    if (!leaveDialog?.open) leaveDialog?.showModal();
  });

  function useImage(url: string, alt: string) {
    if (!library.some((item) => item.url === url)) {
      library = [
        {
          url,
          name: url.split('/').pop() || 'image',
          folder: pickerMode === 'cover' ? 'covers' : 'inline'
        },
        ...library
      ];
    }

    if (pickerMode === 'cover') {
      image = url;
      pickerOpen = false;
      return;
    }

    const next = insertImageMarkdown(body, caret.start, caret.end, url, alt);
    body = next.body;
    pickerOpen = false;
    void focusCaret(next.cursor);
  }
</script>

<div class="post-editor">
  <div class="split" data-view={view}>
    <div class="split-tabs" role="group" aria-label="Editor view">
      <button type="button" aria-pressed={view === 'write'} onclick={() => (view = 'write')}
        >Write</button
      >
      <button type="button" aria-pressed={view === 'preview'} onclick={() => (view = 'preview')}
        >Preview</button
      >
    </div>

    <div class="split-write">
      <form method="POST" action="?/save" onsubmit={allowSave} bind:this={saveForm}>
        {#if form?.error}
          <p class="error">{form.error}</p>
        {/if}

        <label class="field">
          <span>Title</span>
          <input name="title" required value={title} oninput={onTitleInput} />
        </label>

        <label class="field">
          <span>Slug</span>
          <input
            name="slug"
            required
            value={slug}
            oninput={(event) => {
              slugTouched = true;
              slug = (event.currentTarget as HTMLInputElement).value;
            }}
          />
        </label>

        <label class="field">
          <span>Description</span>
          <textarea name="description" rows="3" required bind:value={description}></textarea>
        </label>

        <div class="meta-row">
          <label class="field">
            <span>Date</span>
            <input type="date" name="date" required bind:value={date} />
          </label>

          <TagInput
            id="post-categories"
            name="categories"
            label="Categories"
            placeholder="theology, philosophy"
            suggestions={tagSuggestions}
            bind:values={categories}
          />
        </div>

        <div class="cover-card">
          {#if image}
            <img src={image} alt="" />
          {:else}
            <div class="cover-empty">No cover</div>
          {/if}
          <div>
            <input type="hidden" name="image" value={image} />
            <div class="bar">
              <button type="button" class="solid" onclick={() => openPicker('cover')}
                >Choose image</button
              >
              {#if image}
                <button type="button" class="text" onclick={() => (confirmOpen = true)}
                  >Remove</button
                >
              {/if}
            </div>
          </div>
        </div>

        <div class="field body-field">
          <div class="body-label">
            <label for="post-body">Body</label>
            <button type="button" class="solid" onclick={() => openPicker('body')}>Image</button>
          </div>
          <MarkdownField id="post-body" name="body" required rows={18} bind:value={body} />
        </div>

        <label class="check">
          <input type="checkbox" name="published" bind:checked={published} />
          Published
        </label>

        <div class="bar">
          <button class="solid" type="submit">Save post</button>
          {#if newsletter}
            <button
              class="solid"
              type="button"
              disabled={!newsletter.configured || !title.trim()}
              title={newsletter.configured
                ? title.trim()
                  ? undefined
                  : 'Give the post a title first'
                : 'Mailtrap is not configured'}
              onclick={() => openEmailDialog(true)}>Send test email</button
            >
          {/if}
          {#if canEmail}
            <button
              class="solid"
              type="button"
              disabled={!newsletter?.configured}
              title={newsletter?.configured ? undefined : 'Mailtrap is not configured'}
              onclick={() => openEmailDialog()}
              >{wasPublished ? 'Save & email subscribers' : 'Publish & email subscribers'}</button
            >
            <button
              bind:this={notifyButton}
              type="submit"
              name="notify"
              value="1"
              hidden
              tabindex="-1"
              aria-hidden="true">Publish and email</button
            >
            <input type="hidden" name="email_note" value={noteToSend} />
          {/if}
        </div>
      </form>
    </div>

    <aside class="split-preview" aria-label="Live preview">
      <PostPreview compact {title} {description} {date} {categories} {image} html={previewHtml} />
    </aside>
  </div>

  {#if pickerOpen}
    <ImagePicker
      mode={pickerMode}
      images={library}
      {imageError}
      onuse={useImage}
      onclose={() => (pickerOpen = false)}
    />
  {/if}

  <ConfirmDialog
    bind:open={confirmOpen}
    title="Clear this image?"
    message="The cover will be cleared until you choose another."
    onconfirm={() => {
      image = '';
    }}
  />

  <dialog
    class="email-dialog"
    bind:this={emailDialog}
    aria-labelledby="email-title"
    onclose={() => (emailOpen = false)}
  >
    {#if testOnly}
      <h2 id="email-title">Send a test of this post's email</h2>
      <p>
        One [Test] copy goes to the address below. Nothing is published, saved or sent to
        subscribers.
      </p>
    {:else}
      <h2 id="email-title">
        {wasPublished ? 'Email' : 'Publish and email'} to {newsletter?.confirmed ?? 0} confirmed subscriber{newsletter?.confirmed ===
        1
          ? ''
          : 's'}?
      </h2>
      <p>
        {wasPublished ? 'The post is saved,' : 'The post goes live,'} and this email goes to everyone
        confirmed. Up to 130 send now (Mailtrap's free plan allows 150 a day); the rest follow with the
        daily run. A post can only be emailed once.
      </p>
    {/if}
    <fieldset class="note">
      <legend>Under the title</legend>
      <label class="note-choice">
        <input type="radio" name="email-note-mode" value="description" bind:group={noteMode} />
        The post's short description
      </label>
      <label class="note-choice">
        <input type="radio" name="email-note-mode" value="custom" bind:group={noteMode} />
        A note of my own
      </label>
      {#if noteMode === 'custom'}
        <label class="field note-field">
          <span class="sr-only">Your note</span>
          <textarea
            rows="4"
            maxlength="2000"
            placeholder={description || 'Write a note for this email…'}
            bind:value={emailNote}></textarea>
        </label>
        <p class="note-hint">
          {emailNote.trim()
            ? 'Only in this email; the post keeps its description. A blank line starts a new paragraph.'
            : 'Left empty, the email uses the description.'}
        </p>
      {/if}
    </fieldset>
    <fieldset class="dry-run">
      <legend>{testOnly ? 'Send to' : 'Dry run first'}</legend>
      {#if !testOnly}
        <p>
          Send one [Test] copy to yourself or anyone. Nothing is published or sent to subscribers.
        </p>
      {/if}
      <div class="dry-run-row">
        <label class="field">
          <span class="sr-only">Send a test to</span>
          <input
            type="text"
            inputmode="email"
            autocomplete="email"
            spellcheck="false"
            maxlength="254"
            bind:value={testTo}
          />
        </label>
        <button
          type="button"
          class="text"
          disabled={testing || !testTo.trim() || !title.trim()}
          onclick={sendTest}>{testing ? 'Sending…' : 'Send test'}</button
        >
      </div>
      {#if testResult}
        <p class={testResult.ok ? 'dry-run-ok' : 'error'} role={testResult.ok ? 'status' : 'alert'}>
          {testResult.text}
        </p>
      {/if}
    </fieldset>
    {#if emailPreview}
      <EmailPreview html={emailPreview.html} subject={title} preheader={emailPreview.preheader} />
    {/if}
    <div class="bar">
      <button type="button" class="solid" onclick={() => emailDialog?.close()}
        >{testOnly ? 'Done' : 'Cancel'}</button
      >
      {#if !testOnly}
        <button type="button" class="text" onclick={publishAndEmail}
          >{wasPublished ? 'Save & email' : 'Publish & email'}</button
        >
      {/if}
    </div>
  </dialog>

  <dialog class="leave" bind:this={leaveDialog} aria-labelledby="leave-title" onclose={stay}>
    <h2 id="leave-title">Leave without saving?</h2>
    <p>This post has not been saved. Leaving now discards what you've written.</p>
    <div class="bar">
      <button type="button" class="solid" onclick={stay}>Keep writing</button>
      <button type="button" class="text" onclick={confirmLeave}>Leave</button>
    </div>
  </dialog>
</div>

<svelte:window
  onbeforeunload={(event) => {
    if (!dirty || leaving) return;
    event.preventDefault();
  }}
/>

<style>
  .email-dialog {
    width: min(44rem, calc(100vw - 2rem));
    max-height: calc(100dvh - 2rem);
    margin: auto;
    padding: 1.25rem 1.35rem 1.35rem;
    overflow-y: auto;
    border: 1px solid var(--card-border);
    background: var(--dialog-bg);
    color: var(--ink);
  }

  .email-dialog::backdrop {
    background: var(--dialog-backdrop);
  }

  .email-dialog h2 {
    margin: 0;
    font-size: 1.7rem;
    font-weight: 500;
  }

  .email-dialog > p {
    margin: 0.7rem 0 1rem;
    color: var(--ink-muted);
    font-size: 1.1rem;
    line-height: 1.4;
  }

  .note {
    margin: 0 0 1rem;
    padding: 0.8rem 0 0.9rem;
    border: 0;
    border-top: 1px solid var(--border-strong);
  }

  .note legend {
    padding: 0;
    color: var(--ink-faint);
    font-family: 'IBM Plex Mono', ui-monospace, monospace;
    font-size: 0.75rem;
    letter-spacing: 0.04em;
    text-transform: lowercase;
  }

  .note-choice {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0.4rem 0 0;
    font-size: 1.05rem;
    cursor: pointer;
  }

  .note-field {
    margin: 0.7rem 0 0;
  }

  .note-field textarea {
    width: 100%;
    resize: vertical;
  }

  .note-hint {
    margin: 0.4rem 0 0;
    color: var(--ink-muted);
    font-size: 0.95rem;
  }

  .dry-run {
    margin: 0 0 1rem;
    padding: 0.8rem 0 0.9rem;
    border: 0;
    border-top: 1px solid var(--border-strong);
    border-bottom: 1px solid var(--border-subtle);
  }

  .dry-run legend {
    padding: 0;
    color: var(--ink-faint);
    font-family: 'IBM Plex Mono', ui-monospace, monospace;
    font-size: 0.75rem;
    letter-spacing: 0.04em;
    text-transform: lowercase;
  }

  .dry-run p {
    margin: 0.3rem 0 0.6rem;
    color: var(--ink-muted);
    font-size: 1rem;
  }

  .dry-run-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
  }

  .dry-run-row .field {
    flex: 1 1 16rem;
    margin: 0;
  }

  .dry-run .dry-run-ok {
    margin: 0.6rem 0 0;
    color: var(--ink);
  }

  .dry-run .error {
    margin: 0.6rem 0 0;
  }

  .leave {
    width: min(28rem, calc(100vw - 2rem));
    margin: auto;
    padding: 1.25rem 1.35rem 1.35rem;
    border: 1px solid var(--card-border);
    background: var(--dialog-bg);
    color: var(--ink);
  }

  .leave::backdrop {
    background: var(--dialog-backdrop);
  }

  .leave h2 {
    margin: 0;
    font-size: 1.8rem;
    font-weight: 500;
  }

  .leave p {
    margin: 0.8rem 0 0;
    color: var(--ink-muted);
    font-size: 1.2rem;
    line-height: 1.4;
  }

  .leave .bar {
    margin-top: 1.25rem;
  }
</style>

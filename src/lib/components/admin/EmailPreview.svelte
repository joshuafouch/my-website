<script lang="ts">
  /**
   * An email exactly as it will be sent, in a sandboxed frame (no scripts). The light switch
   * forces the email's own prefers-color-scheme: light styles, so both themes can be checked
   * whatever the admin's system theme is.
   */
  let {
    html,
    subject = '',
    preheader = ''
  }: { html: string; subject?: string; preheader?: string } = $props();

  let theme = $state<'dark' | 'light'>('dark');
  let width = $state<'desktop' | 'phone'>('desktop');
  let frameHeight = $state(900);

  const LIGHT_QUERY = '@media (prefers-color-scheme: light){';
  const doc = $derived(
    theme === 'light'
      ? html.replace(LIGHT_QUERY, '@media all{')
      : html.replace(LIGHT_QUERY, '@media not all{')
  );

  function fit(event: Event) {
    const frame = event.currentTarget as HTMLIFrameElement;
    const body = frame.contentDocument?.documentElement;
    if (body) frameHeight = Math.max(400, body.scrollHeight + 4);
  }
</script>

<div class="email-preview">
  <div class="controls" role="group" aria-label="Preview options">
    <button
      type="button"
      class="text"
      aria-pressed={theme === 'dark'}
      onclick={() => (theme = 'dark')}>Dark</button
    >
    <button
      type="button"
      class="text"
      aria-pressed={theme === 'light'}
      onclick={() => (theme = 'light')}>Light</button
    >
    <span class="sep" aria-hidden="true">·</span>
    <button
      type="button"
      class="text"
      aria-pressed={width === 'desktop'}
      onclick={() => (width = 'desktop')}>Desktop</button
    >
    <button
      type="button"
      class="text"
      aria-pressed={width === 'phone'}
      onclick={() => (width = 'phone')}>Phone</button
    >
  </div>

  {#if subject}
    <dl class="envelope">
      <div>
        <dt>Subject</dt>
        <dd>{subject}</dd>
      </div>
      {#if preheader}<div>
          <dt>Preview text</dt>
          <dd>{preheader}</dd>
        </div>{/if}
    </dl>
  {/if}

  <div class="stage">
    <iframe
      title="Email preview"
      sandbox="allow-same-origin"
      srcdoc={doc}
      style:width={width === 'phone' ? '375px' : '100%'}
      style:height="{frameHeight}px"
      onload={fit}
    ></iframe>
  </div>
</div>

<style>
  .email-preview {
    display: grid;
    gap: 0.75rem;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.75rem;
  }

  .controls button[aria-pressed='true'] {
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 0.3em;
  }

  .sep {
    color: var(--ink-faint);
  }

  .envelope {
    display: grid;
    gap: 0.35rem;
    margin: 0;
    padding: 0.6rem 0;
    border-top: 1px solid var(--border-strong);
    border-bottom: 1px solid var(--border-subtle);
  }

  .envelope div {
    display: flex;
    gap: 0.75rem;
    align-items: baseline;
  }

  .envelope dt {
    flex: none;
    width: 6.5rem;
    color: var(--ink-faint);
    font-family: 'IBM Plex Mono', ui-monospace, monospace;
    font-size: 0.75rem;
    letter-spacing: 0.04em;
    text-transform: lowercase;
  }

  .envelope dd {
    margin: 0;
    min-width: 0;
  }

  .stage {
    display: flex;
    justify-content: center;
    padding: 0.75rem;
    border: 1px solid var(--card-border);
    background: var(--ground);
    overflow-x: auto;
  }

  iframe {
    display: block;
    max-width: 100%;
    border: 0;
    background: transparent;
  }
</style>

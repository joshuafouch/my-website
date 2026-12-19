<script lang="ts">
  import type { TagSuggestion } from '#lib/types.ts';

  /**
   * A list of tags as chips, with a box to add more. Typing suggests tags used before (most used
   * first); Enter or a click adds the highlighted one, or a new tag when nothing matches. A tag
   * that only differs in case from one used before takes the earlier spelling, so "react" becomes
   * "React" instead of a second tag. The form gets the list as one comma-separated field.
   */
  let {
    id,
    name,
    label,
    values = $bindable([]),
    suggestions = [],
    placeholder = '',
    hint = ''
  }: {
    id: string;
    name: string;
    label: string;
    values?: string[];
    suggestions?: TagSuggestion[];
    placeholder?: string;
    hint?: string;
  } = $props();

  type Option = { kind: 'existing' | 'new'; value: string; count: number };

  let query = $state('');
  let open = $state(false);
  let input: HTMLInputElement | undefined = $state();

  const listId = $derived(`${id}-list`);
  const chosen = $derived(new Set(values.map((value) => value.toLowerCase())));

  const options = $derived.by((): Option[] => {
    const needle = query.trim().toLowerCase();
    const matches = suggestions
      .filter((item) => {
        const key = item.value.toLowerCase();
        return !chosen.has(key) && (!needle || key.includes(needle));
      })
      .map((item) => ({ ...item, starts: item.value.toLowerCase().startsWith(needle) }))
      .sort((a, b) => Number(b.starts) - Number(a.starts) || b.count - a.count)
      .slice(0, 8)
      .map((item): Option => ({ kind: 'existing', value: item.value, count: item.count }));

    const known =
      chosen.has(needle) || suggestions.some((item) => item.value.toLowerCase() === needle);
    if (needle && !known) matches.push({ kind: 'new', value: query.trim(), count: 0 });
    return matches;
  });

  const expanded = $derived(open && options.length > 0);
  // A new query highlights the best match, so Enter does what the list shows. The arrow keys and
  // the mouse move it from there.
  let active = $derived(query.trim() && options.length > 0 ? 0 : -1);

  /** A tag without commas (the form joins tags with them), in the spelling used before. */
  function clean(raw: string): string {
    const value = raw.replaceAll(',', ' ').replace(/\s+/g, ' ').trim();
    const earlier = suggestions.find((item) => item.value.toLowerCase() === value.toLowerCase());
    return earlier?.value ?? value;
  }

  function add(raw: string) {
    const value = clean(raw);
    if (value && !chosen.has(value.toLowerCase())) values = [...values, value];
    query = '';
  }

  function remove(value: string) {
    values = values.filter((item) => item !== value);
    input?.focus();
  }

  function pick(option: Option) {
    add(option.value);
    input?.focus();
  }

  function onInput(event: Event) {
    const text = (event.currentTarget as HTMLInputElement).value;
    open = true;
    // A comma, typed or pasted, ends a tag: "a, b, c" adds a and b and keeps c in the box.
    if (text.includes(',')) {
      const parts = text.split(',');
      for (const part of parts.slice(0, -1)) add(part);
      query = parts.at(-1)?.trimStart() ?? '';
      return;
    }
    query = text;
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open = true;
      if (options.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      active = (active + step + options.length) % options.length;
    } else if (event.key === 'Enter') {
      // Enter never submits the whole form from here.
      event.preventDefault();
      if (expanded && active >= 0) pick(options[active]);
      else if (query.trim()) add(query);
    } else if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      open = false;
    } else if (event.key === 'Backspace' && query === '' && values.length > 0) {
      values = values.slice(0, -1);
    }
  }

  function onBlur() {
    open = false;
    // Whatever is left in the box still counts when you move on or save.
    if (query.trim()) add(query);
  }
</script>

<div class="tag-field">
  <label for={id}>{label}</label>
  <!-- Clicking the box's empty space types into it, as with a plain field. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="box" onclick={() => input?.focus()}>
    {#each values as value (value)}
      <span class="chip">
        {value}
        <button
          type="button"
          class="remove"
          aria-label={`Remove ${value}`}
          onclick={(event) => {
            event.stopPropagation();
            remove(value);
          }}>×</button
        >
      </span>
    {/each}
    <input
      bind:this={input}
      {id}
      type="text"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      aria-expanded={expanded}
      aria-controls={listId}
      aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
      placeholder={values.length === 0 ? placeholder : ''}
      value={query}
      oninput={onInput}
      onkeydown={onKeydown}
      onfocus={() => (open = true)}
      onblur={onBlur}
    />
  </div>
  <input type="hidden" {name} value={values.join(', ')} />

  <ul
    id={listId}
    class="list"
    role="listbox"
    aria-label={`${label} used before`}
    hidden={!expanded}
  >
    {#each options as option, index (option.kind + option.value)}
      <li
        id={`${id}-option-${index}`}
        role="option"
        aria-selected={index === active}
        class:new={option.kind === 'new'}
        onmousedown={(event) => {
          // Keep focus in the box, so blurring doesn't add the half-typed text first.
          event.preventDefault();
          pick(option);
        }}
        onmousemove={() => (active = index)}
      >
        {#if option.kind === 'new'}
          <span>Add “{option.value}”</span>
          <span class="count">new</span>
        {:else}
          <span>{option.value}</span>
          <span class="count">{option.count} {option.count === 1 ? 'use' : 'uses'}</span>
        {/if}
      </li>
    {/each}
  </ul>

  {#if hint}
    <p class="hint">{hint}</p>
  {/if}
</div>

<style>
  .tag-field {
    position: relative;
    display: grid;
    gap: 0.3rem;
    margin-top: 1.15rem;
    color: var(--ink-muted);
    font-size: 1.02rem;
  }

  .box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.75rem;
    padding: 0.35rem 0.5rem;
    border: 1px solid color-mix(in oklab, var(--ink) 42%, transparent);
    background: color-mix(in oklab, var(--ground) 68%, var(--ink));
    cursor: text;
  }

  .box:focus-within {
    border-color: var(--ink-accent);
    outline: 2px solid color-mix(in oklab, var(--ink-accent) 45%, transparent);
    outline-offset: 1px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.15rem;
    min-height: 1.9rem;
    padding: 0 0.1rem 0 0.6rem;
    border: 1px solid color-mix(in oklab, var(--ink-accent) 60%, transparent);
    background: color-mix(in oklab, var(--ink-accent) 12%, transparent);
    color: var(--ink);
    font-size: 1.05rem;
  }

  .remove {
    display: grid;
    place-items: center;
    width: 1.7rem;
    height: 1.7rem;
    border: 0;
    background: none;
    color: var(--ink-muted);
    font: inherit;
    font-size: 1.15rem;
    line-height: 1;
    cursor: pointer;
  }

  .remove:hover,
  .remove:focus-visible {
    color: var(--ink);
    outline: 1px solid var(--ink-accent);
  }

  input[type='text'] {
    flex: 1 1 8rem;
    min-width: 6rem;
    min-height: 1.9rem;
    border: 0;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 1.2rem;
    outline: none;
  }

  .list {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    z-index: 5;
    max-height: 18rem;
    overflow-y: auto;
    margin: 0.3rem 0 0;
    padding: 0.3rem 0;
    list-style: none;
    border: 1px solid var(--border-strong);
    background: var(--surface-raised);
    box-shadow: 0 18px 48px color-mix(in oklab, var(--nord0) 35%, transparent);
  }

  .list[hidden] {
    display: none;
  }

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-height: 2.5rem;
    padding: 0 0.85rem;
    color: var(--ink);
    font-size: 1.1rem;
    cursor: pointer;
  }

  li[aria-selected='true'] {
    background: color-mix(in oklab, var(--ink-accent) 16%, transparent);
  }

  li.new {
    color: var(--ink-accent);
  }

  .count {
    color: var(--ink-muted);
    font-family: 'IBM Plex Mono', monospace;
    font-size: 0.8rem;
  }

  .hint {
    margin: 0.1rem 0 0;
    font-size: 0.95rem;
  }
</style>

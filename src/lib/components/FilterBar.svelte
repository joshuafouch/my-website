<script lang="ts">
  import { page } from '$app/state';

  /** One dropdown on the bar. Its choice lives in the URL (?tag=theology) so it can be linked. */
  export type FilterMenu = {
    /** What the menu says before the choice: "tags", "type". */
    label: string;
    /** The URL parameter it sets: "tag", "type". */
    param: string;
    options: string[];
  };

  let {
    query = $bindable(''),
    placeholder,
    searchLabel,
    menus,
    rise
  }: {
    query?: string;
    placeholder: string;
    searchLabel: string;
    menus: FilterMenu[];
    /** Its place in the page's entrance (the .rise --i order), if it takes part. */
    rise?: number;
  } = $props();

  let openMenu = $state<string | null>(null);
  let bar: HTMLDivElement | undefined = $state();

  const chosen = (menu: FilterMenu) => page.url.searchParams.get(menu.param) ?? 'all';

  /** This page with one menu's choice changed and the others kept. */
  function hrefFor(menu: FilterMenu, value: string) {
    const pairs = [...page.url.searchParams].filter(([key]) => key !== menu.param);
    if (value !== 'all') pairs.push([menu.param, value]);
    const search = pairs
      .map(([key, item]) => `${encodeURIComponent(key)}=${encodeURIComponent(item)}`)
      .join('&');
    return search ? `${page.url.pathname}?${search}` : page.url.pathname;
  }

  function onWindowClick(event: MouseEvent) {
    if (openMenu && bar && !bar.contains(event.target as Node)) openMenu = null;
  }
</script>

<svelte:window
  onclick={onWindowClick}
  onkeydown={(event) => {
    if (event.key === 'Escape') openMenu = null;
  }}
/>

<!-- One ruled line: a prompt to search, and a menu for each filter. -->
<div
  class="bar"
  class:rise={rise != null}
  class:multi={menus.length > 1}
  style:--i={rise}
  role="search"
  bind:this={bar}
>
  <label class="search">
    <span class="prompt font-mono" aria-hidden="true">›</span>
    <span class="sr-only">{searchLabel}</span>
    <input class="font-mono" type="search" {placeholder} bind:value={query} />
  </label>

  {#each menus as menu (menu.param)}
    {@const value = chosen(menu)}
    {@const open = openMenu === menu.param}
    <div class="picker" class:open>
      <button
        type="button"
        class="toggle font-mono"
        aria-expanded={open}
        aria-controls={`${menu.param}-menu`}
        onclick={() => (openMenu = open ? null : menu.param)}
      >
        <span class="key">{menu.label}</span>
        <span class="value">{value}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 6 8 10.5 12.5 6" fill="none" stroke="currentColor" stroke-width="1.3" />
        </svg>
      </button>
      {#if open}
        <ul id={`${menu.param}-menu`} class="menu font-mono">
          {#each ['all', ...menu.options] as item (item)}
            <li>
              <!-- eslint-disable svelte/no-navigation-without-resolve -- built from the current URL -->
              <a
                href={hrefFor(menu, item)}
                aria-current={item === value ? 'true' : undefined}
                data-sveltekit-noscroll
                data-sveltekit-replacestate
                data-sveltekit-keepfocus
                onclick={() => (openMenu = null)}
              >
                {item}
                <span class="mark" aria-hidden="true"></span>
              </a>
              <!-- eslint-enable svelte/no-navigation-without-resolve -->
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/each}
</div>

<style>
  .bar {
    position: relative;
    z-index: 3;
    display: flex;
    align-items: stretch;
    margin-top: 1.75rem;
    border-top: 1px solid var(--border-strong);
    border-bottom: 1px solid var(--border-subtle);
    transition: border-color 300ms ease;
  }

  .bar:focus-within {
    border-bottom-color: var(--ink-accent);
  }

  .search {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 0.6rem;
    min-width: 0;
  }

  .prompt {
    color: var(--ink-accent);
    font-size: 0.9rem;
  }

  input {
    flex: 1;
    min-width: 0;
    min-height: 2.9rem;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 0.88rem;
    letter-spacing: 0.02em;
    outline: none;
  }

  input::placeholder {
    color: var(--ink-faint);
  }

  input::-webkit-search-cancel-button {
    display: none;
  }

  .picker {
    position: relative;
    display: flex;
    align-items: center;
    padding-left: 1.1rem;
    border-left: 1px solid var(--border-subtle);
  }

  .picker + .picker {
    margin-left: 1.1rem;
  }

  /* Two or more menus: on a phone the search gets its own line and the menus sit under it. */
  @media (max-width: 40rem) {
    .multi {
      flex-wrap: wrap;
    }

    .multi .search {
      flex-basis: 100%;
      border-bottom: 1px solid var(--border-subtle);
    }

    .multi .picker:first-of-type {
      padding-left: 0;
      border-left: 0;
    }
  }

  .toggle {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    min-height: 2.9rem;
    padding: 0 0.15rem;
    border: 0;
    background: none;
    color: var(--ink-muted);
    font-size: 0.85rem;
    letter-spacing: 0.02em;
    cursor: pointer;
    transition: color 220ms ease;
  }

  .toggle:hover,
  .toggle:focus-visible {
    color: var(--ink);
    outline: none;
  }

  .key {
    color: var(--ink-faint);
  }

  .value {
    color: var(--ink);
  }

  .toggle svg {
    width: 0.75rem;
    height: 0.75rem;
    transition: rotate 220ms var(--ease-out);
  }

  .open .toggle svg {
    rotate: 180deg;
  }

  .menu {
    position: absolute;
    top: calc(100% + 0.75rem);
    right: 0;
    min-width: 13rem;
    margin: 0;
    padding: 0.35rem 0;
    list-style: none;
    border: 1px solid var(--border-strong);
    background: var(--surface-raised);
    box-shadow: 0 18px 48px color-mix(in oklab, var(--nord0) 35%, transparent);
    animation: vt-rise 200ms var(--ease-out) both;
  }

  .menu::before,
  .menu::after {
    content: '';
    position: absolute;
    width: 0.6rem;
    height: 0.6rem;
    border: 0 solid var(--ink-accent);
  }

  .menu::before {
    top: -0.45rem;
    left: -0.45rem;
    border-width: 1px 0 0 1px;
  }

  .menu::after {
    right: -0.45rem;
    bottom: -0.45rem;
    border-width: 0 1px 1px 0;
  }

  .menu a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-height: 2.5rem;
    padding: 0 1.1rem;
    color: var(--ink-muted);
    font-size: 0.85rem;
    letter-spacing: 0.02em;
    text-decoration: none;
    transition:
      color 220ms ease,
      translate 320ms var(--ease-out);
  }

  .menu a:hover,
  .menu a:focus-visible {
    color: var(--ink-accent);
    translate: 0.3rem 0;
    outline: none;
  }

  .menu a[aria-current='true'] {
    color: var(--ink);
  }

  .mark {
    width: 0.75rem;
    height: 1px;
    background: var(--ink-accent);
    opacity: 0;
  }

  [aria-current='true'] .mark {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .menu,
    .menu a {
      transition: none;
      animation: none;
    }

    .menu a:hover {
      translate: none;
    }
  }
</style>

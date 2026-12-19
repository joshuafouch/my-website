import type { TagSuggestion } from '#lib/types.ts';

/**
 * Every value used across these lists, with how many rows use it, most used first. Values that
 * differ only in case count as one, under the spelling used most (so "react" and "React" merge).
 * Worked out from the rows themselves: no separate table to keep in step.
 */
export function countTags(lists: (string[] | null | undefined)[]): TagSuggestion[] {
  const groups = new Map<string, { count: number; spellings: Map<string, number> }>();

  for (const list of lists) {
    // A row counts once per value, even if it lists the value twice.
    const seen = new Set<string>();
    for (const raw of list ?? []) {
      const value = raw.trim();
      const key = value.toLowerCase();
      if (!value || seen.has(key)) continue;
      seen.add(key);
      const group = groups.get(key) ?? { count: 0, spellings: new Map() };
      group.count += 1;
      group.spellings.set(value, (group.spellings.get(value) ?? 0) + 1);
      groups.set(key, group);
    }
  }

  return [...groups.values()]
    .map(({ count, spellings }) => ({
      value: [...spellings.entries()].sort((a, b) => b[1] - a[1])[0][0],
      count
    }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

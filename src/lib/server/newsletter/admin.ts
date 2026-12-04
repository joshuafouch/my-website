import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '#lib/database.types.ts';

type Client = SupabaseClient<Database>;
export type DeliveryStats = { queued: number; sent: number; failed: number };

/** Queued / sent / failed counts per issue. */
export async function deliveryStats(
  db: Client,
  issueIds: string[]
): Promise<Map<string, DeliveryStats>> {
  const stats = new Map<string, DeliveryStats>();
  if (issueIds.length === 0) return stats;

  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await db
      .from('newsletter_deliveries')
      .select('issue_id, status')
      .in('issue_id', issueIds)
      .order('id')
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`Could not count deliveries: ${error.message}`);

    for (const row of data ?? []) {
      const entry = stats.get(row.issue_id) ?? { queued: 0, sent: 0, failed: 0 };
      entry[row.status] += 1;
      stats.set(row.issue_id, entry);
    }
    if (!data || data.length < pageSize) break;
  }
  return stats;
}

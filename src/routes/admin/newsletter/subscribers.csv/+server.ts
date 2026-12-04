import { error } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/admin-posts.ts';
import type { RequestHandler } from './$types';

const cell = (value: string | null) => {
  const text = value ?? '';
  // Quote everything; neutralise spreadsheet formulas (=, +, -, @ at the start).
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const GET: RequestHandler = async ({ locals }) => {
  await requireAdmin(locals.supabase);

  const { data, error: listError } = await locals.supabase
    .from('subscribers')
    .select('email, status, source, created_at, confirmed_at, unsubscribed_at')
    .order('created_at', { ascending: true })
    .limit(10000);
  if (listError) error(500, 'Failed to export subscribers');

  const rows = [
    ['email', 'status', 'source', 'signed_up', 'confirmed', 'unsubscribed'].join(','),
    ...(data ?? []).map((s) =>
      [s.email, s.status, s.source, s.created_at, s.confirmed_at, s.unsubscribed_at]
        .map(cell)
        .join(',')
    )
  ];

  return new Response(rows.join('\n') + '\n', {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`
    }
  });
};

import { error, fail, redirect } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/admin-posts.ts';
import { deliveryStats } from '#lib/server/newsletter/admin.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  await requireAdmin(locals.supabase);

  const { data: issues, error: listError } = await locals.supabase
    .from('newsletter_issues')
    .select('id, kind, subject, status, created_at, updated_at, queued_at, completed_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (listError) {
    console.error('[newsletter] failed to list issues', listError);
    error(500, 'Failed to load issues');
  }

  const stats = await deliveryStats(
    locals.supabase,
    (issues ?? []).map((issue) => issue.id)
  );
  return {
    issues: (issues ?? []).map((issue) => ({
      ...issue,
      stats: stats.get(issue.id) ?? { queued: 0, sent: 0, failed: 0 }
    }))
  };
};

export const actions: Actions = {
  create: async ({ locals }) => {
    await requireAdmin(locals.supabase);
    const { data, error: insertError } = await locals.supabase
      .from('newsletter_issues')
      .insert({ kind: 'custom', subject: 'Untitled letter' })
      .select('id')
      .single();
    if (insertError) return fail(500, { error: insertError.message });
    redirect(303, `/admin/newsletter/issues/${data.id}`);
  }
};

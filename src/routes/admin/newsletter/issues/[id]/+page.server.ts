import { ADMIN_EMAIL } from '$app/env/private';
import { error, fail, redirect } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/admin-posts.ts';
import { deliveryStats } from '#lib/server/newsletter/admin.ts';
import { mailtrapConfigured, sendEmail } from '#lib/server/newsletter/mailtrap.ts';
import {
  confirmedCount,
  drainQueue,
  getQuota,
  prepareIssueEmail,
  sendIssue
} from '#lib/server/newsletter/service.ts';
import type { Actions, PageServerLoad } from './$types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadIssue(locals: App.Locals, id: string) {
  if (!UUID.test(id)) error(404, 'Issue not found');
  const { data, error: loadError } = await locals.supabase
    .from('newsletter_issues')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (loadError) error(500, 'Failed to load the issue');
  if (!data) error(404, 'Issue not found');
  return data;
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
  await requireAdmin(locals.supabase);
  const issue = await loadIssue(locals, params.id);

  const [stats, confirmed, quota, failures, post] = await Promise.all([
    deliveryStats(locals.supabase, [issue.id]),
    confirmedCount(locals.supabase),
    getQuota(locals.supabase).catch(() => null),
    locals.supabase
      .from('newsletter_deliveries')
      .select('id, error, subscriber:subscribers(email)')
      .eq('issue_id', issue.id)
      .eq('status', 'failed')
      .limit(50),
    issue.post_id
      ? locals.supabase.from('posts').select('title, slug').eq('id', issue.post_id).maybeSingle()
      : Promise.resolve({ data: null })
  ]);

  // Blog-post emails are previewed as built on the server; letters render live in the browser.
  let previewHtml = '';
  if (issue.kind === 'post') {
    const build = await prepareIssueEmail(locals.supabase, issue, {
      assetOrigin: url.origin,
      webFonts: false
    });
    previewHtml = build('#unsubscribe').html;
  }

  return {
    issue,
    post: post.data,
    stats: stats.get(issue.id) ?? { queued: 0, sent: 0, failed: 0 },
    confirmed,
    quota,
    failures: (failures.data ?? []).map((row) => ({
      id: row.id,
      email: row.subscriber?.email ?? '(deleted)',
      error: row.error ?? ''
    })),
    previewHtml,
    adminEmail: ADMIN_EMAIL,
    configured: mailtrapConfigured()
  };
};

function fields(form: FormData) {
  return {
    subject: String(form.get('subject') ?? '').trim(),
    preheader: String(form.get('preheader') ?? '').trim(),
    body: String(form.get('body') ?? '')
  };
}

/** Saves the form first (drafts only), so test and send always use what is on screen. */
async function saveDraft(locals: App.Locals, id: string, form: FormData) {
  const issue = await loadIssue(locals, id);
  if (issue.status !== 'draft' || issue.kind !== 'custom') return { issue };

  const values = fields(form);
  if (!values.subject) return { error: 'Give the letter a subject.' };

  const { data, error: saveError } = await locals.supabase
    .from('newsletter_issues')
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();
  if (saveError) return { error: saveError.message };
  return { issue: data };
}

export const actions: Actions = {
  save: async ({ request, locals, params }) => {
    await requireAdmin(locals.supabase);
    const saved = await saveDraft(locals, params.id, await request.formData());
    if ('error' in saved) return fail(400, { error: saved.error });
    return { message: 'Saved.' };
  },

  test: async ({ request, locals, params }) => {
    await requireAdmin(locals.supabase);
    if (!mailtrapConfigured()) return fail(400, { error: 'Mailtrap is not configured.' });
    const saved = await saveDraft(locals, params.id, await request.formData());
    if ('error' in saved) return fail(400, { error: saved.error });

    const build = await prepareIssueEmail(locals.supabase, saved.issue);
    const email = build(null);
    const sent = await sendEmail(
      ADMIN_EMAIL,
      { ...email, subject: `[Test] ${email.subject}` },
      { stream: 'transactional', category: 'test' }
    );
    if (!sent.ok) return fail(502, { error: `Test failed: ${sent.error}` });
    await locals.supabase.from('newsletter_sends').insert({ kind: 'test' });
    return { message: `Test sent to ${ADMIN_EMAIL}.` };
  },

  send: async ({ request, locals, params }) => {
    await requireAdmin(locals.supabase);
    if (!mailtrapConfigured()) return fail(400, { error: 'Mailtrap is not configured.' });
    const saved = await saveDraft(locals, params.id, await request.formData());
    if ('error' in saved) return fail(400, { error: saved.error });
    if (saved.issue.status === 'sent') return fail(400, { error: 'This issue was already sent.' });

    try {
      const result = await sendIssue(locals.supabase, saved.issue.id);
      return {
        message: `${result.sent} sent now${result.queuedForIssue > result.sent ? `, the rest go out with the daily run` : ''}.`
      };
    } catch (sendError) {
      console.error('[newsletter] send failed', sendError);
      return fail(500, { error: sendError instanceof Error ? sendError.message : 'Send failed.' });
    }
  },

  resume: async ({ locals }) => {
    await requireAdmin(locals.supabase);
    if (!mailtrapConfigured()) return fail(400, { error: 'Mailtrap is not configured.' });
    try {
      const result = await drainQueue(locals.supabase);
      return {
        message: `${result.sent} sent, ${result.failed} failed, ${result.queued} still queued.`
      };
    } catch (sendError) {
      return fail(500, { error: sendError instanceof Error ? sendError.message : 'Send failed.' });
    }
  },

  retry: async ({ locals, params }) => {
    await requireAdmin(locals.supabase);
    const issue = await loadIssue(locals, params.id);
    const { error: retryError } = await locals.supabase
      .from('newsletter_deliveries')
      .update({ status: 'queued', error: null })
      .eq('issue_id', issue.id)
      .eq('status', 'failed');
    if (retryError) return fail(500, { error: retryError.message });
    await locals.supabase
      .from('newsletter_issues')
      .update({ status: 'sending' })
      .eq('id', issue.id);
    const result = await drainQueue(locals.supabase).catch(() => null);
    return {
      message: result ? `Retried: ${result.sent} sent, ${result.failed} failed.` : 'Queued again.'
    };
  },

  delete: async ({ locals, params }) => {
    await requireAdmin(locals.supabase);
    const issue = await loadIssue(locals, params.id);
    if (issue.status !== 'draft') return fail(400, { error: 'Only drafts can be deleted.' });
    const { error: deleteError } = await locals.supabase
      .from('newsletter_issues')
      .delete()
      .eq('id', issue.id);
    if (deleteError) return fail(500, { error: deleteError.message });
    redirect(303, '/admin/newsletter/issues');
  }
};

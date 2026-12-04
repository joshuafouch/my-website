import { error, fail } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/admin-posts.ts';
import { mailtrapConfigured } from '#lib/server/newsletter/mailtrap.ts';
import { getQuota, sendConfirmation } from '#lib/server/newsletter/service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  await requireAdmin(locals.supabase);

  const [{ data: subscribers, error: listError }, quota] = await Promise.all([
    locals.supabase
      .from('subscribers')
      .select(
        'id, email, status, source, created_at, confirmed_at, unsubscribed_at, confirm_sent_at'
      )
      .order('created_at', { ascending: false })
      .limit(5000),
    getQuota(locals.supabase).catch((quotaError: unknown) => {
      console.error('[newsletter] quota lookup failed', quotaError);
      return null;
    })
  ]);

  if (listError) {
    console.error('[newsletter] failed to list subscribers', listError);
    error(500, 'Failed to load subscribers');
  }

  return { subscribers: subscribers ?? [], quota, configured: mailtrapConfigured() };
};

async function subscriberFrom(locals: App.Locals, form: FormData) {
  const id = String(form.get('id') ?? '');
  const { data } = await locals.supabase
    .from('subscribers')
    .select('id, email, status, token, confirm_sent_at')
    .eq('id', id)
    .maybeSingle();
  return data;
}

/** Unsubscribe and delete only go through when the admin typed the subscriber's email. */
function typedEmailMatches(form: FormData, email: string) {
  return (
    String(form.get('confirm') ?? '')
      .trim()
      .toLowerCase() === email.toLowerCase()
  );
}

export const actions: Actions = {
  resend: async ({ request, locals }) => {
    await requireAdmin(locals.supabase);
    const subscriber = await subscriberFrom(locals, await request.formData());
    if (!subscriber) return fail(404, { error: 'Subscriber not found.' });
    if (subscriber.status !== 'pending') {
      return fail(400, { error: 'Only pending subscribers get a confirmation email.' });
    }
    if (!mailtrapConfigured()) return fail(400, { error: 'Mailtrap is not configured.' });
    if (
      subscriber.confirm_sent_at &&
      Date.now() - new Date(subscriber.confirm_sent_at).getTime() < 10 * 60_000
    ) {
      return fail(400, { error: 'A confirmation went out less than 10 minutes ago.' });
    }

    const sent = await sendConfirmation(subscriber.email, subscriber.token);
    if (!sent.ok) return fail(502, { error: `Could not send: ${sent.error}` });

    await Promise.all([
      locals.supabase
        .from('subscribers')
        .update({ confirm_sent_at: new Date().toISOString() })
        .eq('id', subscriber.id),
      locals.supabase.from('newsletter_sends').insert({ kind: 'confirm' })
    ]);
    return { message: `Confirmation re-sent to ${subscriber.email}.` };
  },

  unsubscribe: async ({ request, locals }) => {
    await requireAdmin(locals.supabase);
    const form = await request.formData();
    const subscriber = await subscriberFrom(locals, form);
    if (!subscriber) return fail(404, { error: 'Subscriber not found.' });
    if (!typedEmailMatches(form, subscriber.email)) {
      return fail(400, { error: "Type the subscriber's email exactly to confirm." });
    }

    const { error: updateError } = await locals.supabase
      .from('subscribers')
      .update({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString() })
      .eq('id', subscriber.id);
    if (updateError) return fail(500, { error: updateError.message });

    await locals.supabase
      .from('newsletter_deliveries')
      .delete()
      .eq('subscriber_id', subscriber.id)
      .eq('status', 'queued');
    return { message: `${subscriber.email} is unsubscribed.` };
  },

  remove: async ({ request, locals }) => {
    await requireAdmin(locals.supabase);
    const form = await request.formData();
    const subscriber = await subscriberFrom(locals, form);
    if (!subscriber) return fail(404, { error: 'Subscriber not found.' });
    if (!typedEmailMatches(form, subscriber.email)) {
      return fail(400, { error: "Type the subscriber's email exactly to confirm." });
    }

    const { error: deleteError } = await locals.supabase
      .from('subscribers')
      .delete()
      .eq('id', subscriber.id);
    if (deleteError) return fail(500, { error: deleteError.message });
    return { message: `${subscriber.email} was deleted.` };
  }
};

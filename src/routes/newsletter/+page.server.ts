import { fail } from '@sveltejs/kit';
import { sendConfirmation } from '#lib/server/newsletter/service.ts';
import { mailtrapConfigured } from '#lib/server/newsletter/mailtrap.ts';
import type { Actions } from './$types';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SOURCES = new Set(['blog', 'post', 'footer']);

/** The same answer whether the address is new, pending or already confirmed. */
const CHECK_INBOX =
  "Almost there! Check your email for the confirmation link to finish subscribing. (If you don't see it, check your spam folder.)";

export const actions: Actions = {
  subscribe: async ({ request, locals }) => {
    const form = await request.formData();
    const email = String(form.get('email') ?? '')
      .trim()
      .toLowerCase();
    const source = String(form.get('source') ?? 'blog');

    // Honeypot: people never see this field.
    if (String(form.get('website') ?? '')) return { message: CHECK_INBOX };

    if (!EMAIL.test(email) || email.length > 254) {
      return fail(400, { error: "That doesn't look like an email address." });
    }

    if (!mailtrapConfigured()) {
      return fail(503, { error: 'Signups are not open yet. Try again soon.' });
    }

    const { data: token, error } = await locals.supabase.rpc('newsletter_subscribe', {
      p_email: email,
      p_source: SOURCES.has(source) ? source : 'blog'
    });

    if (error) {
      console.error('[newsletter] subscribe failed', error);
      return fail(500, { error: 'Something went wrong. Try again in a minute.' });
    }

    if (token) {
      const sent = await sendConfirmation(email, token);
      if (!sent.ok) {
        console.error('[newsletter] confirmation email failed', sent.error);
        return fail(502, { error: "Couldn't send the confirmation email. Try again later." });
      }
    }

    return { message: CHECK_INBOX };
  }
};

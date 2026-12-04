import { fail } from '@sveltejs/kit';
import { sendWelcome } from '#lib/server/newsletter/service.ts';
import type { Actions, PageServerLoad } from './$types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Confirming takes a click (a POST): mail scanners that open every link must not subscribe anyone.
export const load: PageServerLoad = ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
  return { valid: UUID.test(params.token) };
};

export const actions: Actions = {
  default: async ({ params, locals }) => {
    if (!UUID.test(params.token)) return fail(400, { error: 'This link is not valid.' });

    const { data: email, error } = await locals.supabase.rpc('newsletter_confirm', {
      p_token: params.token
    });
    if (error) {
      console.error('[newsletter] confirm failed', error);
      return fail(500, { error: 'Something went wrong. Try the link again in a minute.' });
    }

    if (email) {
      const sent = await sendWelcome(email, params.token);
      if (!sent.ok) console.error('[newsletter] welcome email failed', sent.error);
    }

    // Already confirmed, or an unknown token: either way there's nothing more to do.
    return { confirmed: true };
  }
};

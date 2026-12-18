import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET shows a button; POST unsubscribes. Mail apps' one-click unsubscribe (RFC 8058) POSTs
 * "List-Unsubscribe=One-Click" to this same URL from their own servers, which is why
 * hooks.server.ts lets cross-site form posts through to this route only.
 */
export const load: PageServerLoad = ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
  return { valid: UUID.test(params.token) };
};

export const actions: Actions = {
  default: async ({ params, locals }) => {
    if (!UUID.test(params.token)) return fail(400, { error: 'This link is not valid.' });

    const { data: matched, error } = await locals.supabase.rpc('newsletter_unsubscribe', {
      p_token: params.token
    });
    if (error) {
      console.error('[newsletter] unsubscribe failed', error);
      return fail(500, { error: 'Something went wrong. Try again in a minute.' });
    }

    // False when the token matches no one, e.g. a dry-run email sent to someone not subscribed.
    if (!matched) return { unknown: true };
    return { unsubscribed: true };
  }
};

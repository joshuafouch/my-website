import { CRON_SECRET } from '$app/env/private';
import { json } from '@sveltejs/kit';
import { mailtrapConfigured } from '#lib/server/newsletter/mailtrap.ts';
import { drainQueue, serviceClient } from '#lib/server/newsletter/service.ts';
import type { RequestHandler } from './$types';

/**
 * Daily (vercel.json crons): sends whatever is still queued, up to the day's Mailtrap quota.
 * Vercel calls it with `Authorization: Bearer $CRON_SECRET`.
 */
export const GET: RequestHandler = async ({ request, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });

  if (!CRON_SECRET || request.headers.get('authorization') !== `Bearer ${CRON_SECRET}`) {
    return json({ error: 'unauthorized' }, { status: 401 });
  }

  const db = serviceClient();
  if (!db || !mailtrapConfigured()) {
    return json({ skipped: 'newsletter is not configured' });
  }

  try {
    return json(await drainQueue(db));
  } catch (error) {
    console.error('[newsletter] cron drain failed', error);
    return json({ error: 'drain failed' }, { status: 500 });
  }
};

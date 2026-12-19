import { error, json } from '@sveltejs/kit';
import { isSlugLike } from '#lib/slug.ts';
import type { Cookies } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * Hearts on a post. GET answers the count and whether this browser has hearted it; POST
 * `{ hearted: boolean }` sets that and answers the same. Post pages are cached at the CDN for
 * everyone, so this is fetched separately and never cached.
 */

const COOKIE = 'visitor';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_STORE = { 'cache-control': 'private, no-store' };

function readVisitor(cookies: Cookies) {
  const value = cookies.get(COOKIE);
  return value && UUID.test(value) ? value : null;
}

export const GET: RequestHandler = async ({ params, cookies, locals }) => {
  if (!isSlugLike(params.slug)) error(404, 'No such post');

  const { data, error: dbError } = await locals.supabase.rpc('post_heart_state', {
    p_slug: params.slug,
    p_visitor: readVisitor(cookies)
  });
  if (dbError) {
    console.error('[hearts] could not read', dbError);
    error(500, 'Could not load hearts');
  }
  const row = data?.[0];
  if (!row) error(404, 'No such post');

  return json({ count: row.heart_count, hearted: row.is_hearted }, { headers: NO_STORE });
};

export const POST: RequestHandler = async ({ params, cookies, locals, request }) => {
  if (!isSlugLike(params.slug)) error(404, 'No such post');
  // JSON only: another site can't send this content type without a CORS preflight, which fails,
  // so it can't post hearts from its visitors' browsers.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    error(415, 'Expected JSON');
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.hearted !== 'boolean') error(400, 'Expected { hearted: boolean }');

  let visitor = readVisitor(cookies);
  if (!visitor) {
    visitor = crypto.randomUUID();
    cookies.set(COOKIE, visitor, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 400
    });
  }

  const { data, error: dbError } = await locals.supabase.rpc('post_heart_set', {
    p_slug: params.slug,
    p_visitor: visitor,
    p_hearted: body.hearted
  });
  if (dbError) {
    console.error('[hearts] could not save', dbError);
    error(500, 'Could not save your heart');
  }
  const row = data?.[0];
  if (!row) error(404, 'No such post');

  return json({ count: row.heart_count, hearted: row.is_hearted }, { headers: NO_STORE });
};

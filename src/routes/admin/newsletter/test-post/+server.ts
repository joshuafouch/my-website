import { error, json } from '@sveltejs/kit';
import { postEmail } from '#lib/newsletter/email.ts';
import { requireAdmin } from '#lib/server/admin-posts.ts';
import { mailtrapConfigured } from '#lib/server/newsletter/mailtrap.ts';
import { sendTestEmail } from '#lib/server/newsletter/service.ts';
import type { RequestHandler } from './$types';

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.slice(0, max) : '';

/**
 * A dry run of a blog-post email from the post editor, built from what is on screen (the post
 * needn't be saved). One copy to one address; nothing is published, queued or recorded as sent.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
  await requireAdmin(locals.supabase);
  if (!mailtrapConfigured()) return json({ error: 'Mailtrap is not configured.' }, { status: 400 });

  const body: Record<string, unknown> = await request.json().catch(() => error(400, 'Bad request'));
  const post = {
    title: text(body.title, 300).trim(),
    description: text(body.description, 1000),
    image: text(body.image, 2000) || null,
    slug: text(body.slug, 200),
    note: text(body.note, 2000)
  };
  if (!post.title || !post.slug) {
    return json({ error: 'Give the post a title first.' }, { status: 400 });
  }

  const to = text(body.to, 254);
  const sent = await sendTestEmail(locals.supabase, to, (unsubscribeUrl) =>
    postEmail(post, { unsubscribeUrl })
  );
  if (!sent.ok) return json({ error: `Test failed: ${sent.error}` }, { status: 502 });
  return json({
    message: `Test sent to ${to.trim()}. Nothing was published or sent to subscribers.`
  });
};

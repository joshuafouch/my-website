import { error, fail, redirect } from '@sveltejs/kit';
import {
  getAdminPostBySlug,
  getPostTagSuggestions,
  listBlogImages,
  requireAdmin,
  savePostFromForm,
  uploadBlogImageFromForm
} from '#lib/server/admin-posts.ts';
import { mailtrapConfigured } from '#lib/server/newsletter/mailtrap.ts';
import { emailPost, postNewsletterState } from '#lib/server/newsletter/service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
  await requireAdmin(locals.supabase);
  const post = await getAdminPostBySlug(locals.supabase, params.slug);
  if (!post) error(404, `Could not find ${params.slug}`);

  const [images, newsletter, tagSuggestions] = await Promise.all([
    listBlogImages(locals.supabase),
    postNewsletterState(locals.supabase, post.id),
    getPostTagSuggestions(locals.supabase)
  ]);
  return {
    post,
    saved: url.searchParams.has('saved'),
    emailed: url.searchParams.get('emailed'),
    emailError: url.searchParams.get('emailError'),
    newsletter,
    tagSuggestions,
    ...images
  };
};

export const actions: Actions = {
  save: async ({ request, locals, params }) => {
    await requireAdmin(locals.supabase);
    const existing = await getAdminPostBySlug(locals.supabase, params.slug);
    if (!existing) error(404, `Could not find ${params.slug}`);

    const form = await request.formData();
    const notify = form.get('notify') === '1';
    const emailNote = String(form.get('email_note') ?? '').slice(0, 2000);
    if (notify) {
      if (!mailtrapConfigured()) return fail(400, { error: 'Mailtrap is not configured.' });
      form.set('published', 'on');
    }
    const result = await savePostFromForm(locals.supabase, form, existing.id);

    if ('error' in result) {
      return fail(400, { error: result.error, ...result.values });
    }

    if (notify) {
      // The post is saved either way; the email's outcome rides along in the URL.
      const outcome = await emailPost(locals.supabase, result.slug, emailNote).then(
        (sent) => `&emailed=${sent.sent}`,
        (emailError: unknown) => {
          console.error('[newsletter] emailing the post failed', emailError);
          return '&emailError=1';
        }
      );
      redirect(303, `/admin/blog/${result.slug}?saved=1${outcome}`);
    }

    redirect(303, `/admin/blog/${result.slug}?saved=1`);
  },

  upload: async ({ request, locals }) => {
    await requireAdmin(locals.supabase);
    const form = await request.formData();
    const uploaded = await uploadBlogImageFromForm(locals.supabase, form);
    if ('error' in uploaded) return fail(400, { error: uploaded.error });
    return { url: uploaded.url };
  }
};

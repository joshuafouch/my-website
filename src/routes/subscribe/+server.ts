import { redirect } from '@sveltejs/kit';

/** A short link to share: joshuafouch.com/subscribe opens the newsletter signup. */
export const GET = () => redirect(308, '/newsletter');

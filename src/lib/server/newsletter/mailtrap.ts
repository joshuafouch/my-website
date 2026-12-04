import {
  MAILTRAP_API_TOKEN,
  MAILTRAP_SANDBOX_INBOX_ID,
  NEWSLETTER_FROM_EMAIL
} from '$app/env/private';
import type { Email } from '#lib/newsletter/email.ts';

/**
 * Mailtrap's Email API over fetch (no SDK). Transactional mail (confirm, welcome, tests) and
 * newsletter issues go through separate streams, as Mailtrap asks. With MAILTRAP_SANDBOX_INBOX_ID
 * set, everything lands in that Sandbox inbox instead.
 */

const FROM_NAME = 'Joshua Fouch';

export type Stream = 'transactional' | 'bulk';

export function mailtrapConfigured(): boolean {
  return Boolean(MAILTRAP_API_TOKEN.trim() && NEWSLETTER_FROM_EMAIL);
}

function endpoint(stream: Stream) {
  if (MAILTRAP_SANDBOX_INBOX_ID) {
    return `https://sandbox.api.mailtrap.io/api/send/${encodeURIComponent(MAILTRAP_SANDBOX_INBOX_ID)}`;
  }
  return stream === 'bulk'
    ? 'https://bulk.api.mailtrap.io/api/send'
    : 'https://send.api.mailtrap.io/api/send';
}

export type SendResult = { ok: true } | { ok: false; error: string };

export async function sendEmail(
  to: string,
  email: Email,
  {
    stream,
    category,
    unsubscribeUrl
  }: { stream: Stream; category: string; unsubscribeUrl?: string | null }
): Promise<SendResult> {
  if (!mailtrapConfigured()) return { ok: false, error: 'Mailtrap is not configured.' };

  const headers: Record<string, string> = {};
  if (unsubscribeUrl) {
    // One-click unsubscribe (RFC 8058), which Gmail and Yahoo require for bulk mail.
    headers['List-Unsubscribe'] = `<${unsubscribeUrl}>`;
    headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  }

  try {
    const response = await fetch(endpoint(stream), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${MAILTRAP_API_TOKEN.trim()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: { email: NEWSLETTER_FROM_EMAIL, name: FROM_NAME },
        to: [{ email: to }],
        subject: email.subject,
        html: email.html,
        text: email.text,
        category,
        ...(Object.keys(headers).length ? { headers } : {})
      }),
      signal: AbortSignal.timeout(15_000)
    });

    if (response.ok) return { ok: true };
    const detail = await response.text().catch(() => '');
    return { ok: false, error: `Mailtrap ${response.status}: ${detail.slice(0, 300)}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

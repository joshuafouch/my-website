import { PUBLIC_SUPABASE_URL } from '$app/env/public';
import { ADMIN_EMAIL, SUPABASE_SERVICE_ROLE_KEY } from '$app/env/private';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '#lib/database.types.ts';
import {
  confirmEmail,
  confirmUrlFor,
  issueEmail,
  postEmail,
  unsubscribeUrlFor,
  welcomeEmail,
  type Email
} from '#lib/newsletter/email.ts';
import { renderMarkdown } from '#lib/server/markdown.ts';
import { mailtrapConfigured, sendEmail, type SendResult } from '#lib/server/newsletter/mailtrap.ts';

type Client = SupabaseClient<Database>;
type Issue = Database['public']['Tables']['newsletter_issues']['Row'];

/** Mailtrap's free plan: mail over 150 a day is rejected. */
export const DAILY_LIMIT = 150;
export const MONTHLY_LIMIT = 4000;
/** Kept free each day for confirmations and welcomes, so signups never wait on an issue. */
const TRANSACTIONAL_RESERVE = 20;
const CONCURRENCY = 4;

const startOfUtcDay = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};
const startOfUtcMonth = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
};

async function sentSince(db: Client, since: Date): Promise<number> {
  const iso = since.toISOString();
  const [bulk, transactional] = await Promise.all([
    db
      .from('newsletter_deliveries')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'sent')
      .gte('sent_at', iso),
    db.from('newsletter_sends').select('id', { count: 'exact', head: true }).gte('sent_at', iso)
  ]);
  if (bulk.error || transactional.error) {
    throw new Error(`Could not count sent mail: ${(bulk.error ?? transactional.error)?.message}`);
  }
  return (bulk.count ?? 0) + (transactional.count ?? 0);
}

export async function getQuota(db: Client) {
  const [today, month] = await Promise.all([
    sentSince(db, startOfUtcDay()),
    sentSince(db, startOfUtcMonth())
  ]);
  return {
    today,
    month,
    dailyLimit: DAILY_LIMIT,
    monthlyLimit: MONTHLY_LIMIT,
    issueBudgetLeft: Math.max(
      0,
      Math.min(DAILY_LIMIT - TRANSACTIONAL_RESERVE - today, MONTHLY_LIMIT - month)
    )
  };
}

/** Client for the cron, which runs without an admin session. Null when not configured. */
export function serviceClient(): Client | null {
  if (!SUPABASE_SERVICE_ROLE_KEY) return null;
  return createClient<Database>(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

/**
 * Loads what an issue's email needs (the post, or the rendered markdown) once, and returns a
 * builder for each recipient: only the unsubscribe link differs.
 */
export async function prepareIssueEmail(
  db: Client,
  issue: Pick<Issue, 'kind' | 'post_id' | 'subject' | 'preheader' | 'body' | 'queued_at'>,
  options: { assetOrigin?: string; webFonts?: boolean } = {}
): Promise<(unsubscribeUrl: string | null) => Email> {
  if (issue.kind === 'post' && issue.post_id) {
    const { data: post, error } = await db
      .from('posts')
      .select('title, description, image, slug')
      .eq('id', issue.post_id)
      .maybeSingle();
    if (error) throw new Error(`Could not load the post: ${error.message}`);
    // A post's issue keeps the personal note written for its email (if any) in its body.
    const note = issue.body.trim() || null;
    if (post)
      return (unsubscribeUrl) => postEmail({ ...post, note }, { unsubscribeUrl, ...options });
  }
  const bodyHtml = await renderMarkdown(issue.body);
  const date = issue.queued_at ? new Date(issue.queued_at) : new Date();
  return (unsubscribeUrl) =>
    issueEmail(
      {
        subject: issue.subject,
        preheader: issue.preheader,
        bodyHtml,
        bodyMarkdown: issue.body,
        date
      },
      { unsubscribeUrl, ...options }
    );
}

export type DrainResult = { sent: number; failed: number; queued: number; budgetLeft: number };

/**
 * Send queued deliveries, oldest first, up to what today's quota allows. Safe to run twice at
 * once only in the sense that each delivery is claimed by an update before it is sent.
 */
export async function drainQueue(db: Client): Promise<DrainResult> {
  const quota = await getQuota(db);
  let budget = quota.issueBudgetLeft;
  let sent = 0;
  let failed = 0;

  if (budget > 0) {
    const { data: rows, error } = await db
      .from('newsletter_deliveries')
      .select(
        'id, attempts, issue:newsletter_issues(id, kind, post_id, subject, preheader, body, queued_at), subscriber:subscribers(email, token, status)'
      )
      .eq('status', 'queued')
      .order('created_at', { ascending: true })
      .limit(budget);
    if (error) throw new Error(`Could not read the queue: ${error.message}`);

    const builders = new Map<string, Promise<(unsubscribeUrl: string | null) => Email>>();
    const builderFor = (issue: NonNullable<NonNullable<typeof rows>[number]['issue']>) => {
      let builder = builders.get(issue.id);
      if (!builder) {
        builder = prepareIssueEmail(db, issue);
        builders.set(issue.id, builder);
      }
      return builder;
    };

    const touched = new Set<string>();
    let stop = false;
    const work = [...(rows ?? [])];

    const next = async (): Promise<void> => {
      while (!stop && work.length > 0 && budget > 0) {
        const row = work.shift()!;
        const issue = row.issue;
        const subscriber = row.subscriber;
        if (!issue || !subscriber) continue;
        touched.add(issue.id);

        if (subscriber.status !== 'confirmed') {
          await db.from('newsletter_deliveries').delete().eq('id', row.id);
          continue;
        }

        // Claim it, so a parallel run (cron + admin) can't send it too.
        const { data: claimed } = await db
          .from('newsletter_deliveries')
          .update({ attempts: row.attempts + 1 })
          .eq('id', row.id)
          .eq('status', 'queued')
          .eq('attempts', row.attempts)
          .select('id');
        if (!claimed?.length) continue;

        budget -= 1;
        const unsubscribeUrl = unsubscribeUrlFor(subscriber.token);
        let result: SendResult;
        try {
          const build = await builderFor(issue);
          result = await sendEmail(subscriber.email, build(unsubscribeUrl), {
            stream: 'bulk',
            category: issue.kind === 'post' ? 'new-post' : 'issue',
            unsubscribeUrl
          });
        } catch (error) {
          result = { ok: false, error: error instanceof Error ? error.message : String(error) };
        }

        if (result.ok) {
          sent += 1;
          await db
            .from('newsletter_deliveries')
            .update({ status: 'sent', sent_at: new Date().toISOString(), error: null })
            .eq('id', row.id);
        } else if (/\b429\b|limit/i.test(result.error)) {
          // Over Mailtrap's quota: leave it queued for tomorrow and stop for today.
          stop = true;
          await db.from('newsletter_deliveries').update({ error: result.error }).eq('id', row.id);
        } else {
          failed += 1;
          await db
            .from('newsletter_deliveries')
            .update({ status: 'failed', error: result.error })
            .eq('id', row.id);
        }
      }
    };

    await Promise.all(Array.from({ length: CONCURRENCY }, next));
    await finishIssues(db, [...touched]);
  }

  const { count } = await db
    .from('newsletter_deliveries')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'queued');

  return { sent, failed, queued: count ?? 0, budgetLeft: Math.max(0, budget) };
}

/** Mark issues with nothing left in the queue as sent. */
async function finishIssues(db: Client, ids: string[]) {
  for (const id of ids) {
    const { count } = await db
      .from('newsletter_deliveries')
      .select('id', { count: 'exact', head: true })
      .eq('issue_id', id)
      .eq('status', 'queued');
    if ((count ?? 0) === 0) {
      await db
        .from('newsletter_issues')
        .update({ status: 'sent', completed_at: new Date().toISOString() })
        .eq('id', id)
        .eq('status', 'sending');
    }
  }
}

/** Queue an issue for every confirmed subscriber and send what today's quota allows. */
export async function sendIssue(db: Client, issueId: string) {
  const { data: queued, error } = await db.rpc('newsletter_queue_issue', { p_issue: issueId });
  if (error) throw new Error(`Could not queue the issue: ${error.message}`);
  if (!queued) await finishIssues(db, [issueId]);
  const drained = await drainQueue(db);
  return { queuedForIssue: queued ?? 0, sent: drained.sent, failed: drained.failed };
}

/**
 * The post's issue, created on first use, carrying `note` (the email's personal note; empty means
 * the post's description). Null if it was already sent (or is sending).
 */
export async function issueForPost(
  db: Client,
  post: { id: string; title: string; description: string },
  note = ''
): Promise<Issue | null> {
  const preheader = note.trim() || post.description;
  const { data: existing, error } = await db
    .from('newsletter_issues')
    .select('*')
    .eq('post_id', post.id)
    .maybeSingle();
  if (error) throw new Error(`Could not look up the post's email: ${error.message}`);
  if (existing) {
    if (existing.status !== 'draft') return null;
    const { data: updated, error: updateError } = await db
      .from('newsletter_issues')
      .update({
        subject: post.title,
        preheader,
        body: note.trim(),
        updated_at: new Date().toISOString()
      })
      .eq('id', existing.id)
      .eq('status', 'draft')
      .select('*')
      .maybeSingle();
    if (updateError) throw new Error(`Could not update the post's email: ${updateError.message}`);
    return updated;
  }

  const { data: created, error: insertError } = await db
    .from('newsletter_issues')
    .insert({ kind: 'post', post_id: post.id, subject: post.title, preheader, body: note.trim() })
    .select('*')
    .single();
  if (insertError) throw new Error(`Could not create the post's email: ${insertError.message}`);
  return created;
}

export async function confirmedCount(db: Client): Promise<number> {
  const { count, error } = await db
    .from('subscribers')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'confirmed');
  if (error) throw new Error(`Could not count subscribers: ${error.message}`);
  return count ?? 0;
}

export function sendConfirmation(to: string, token: string) {
  return sendEmail(to, confirmEmail(confirmUrlFor(token), {}), {
    stream: 'transactional',
    category: 'confirm'
  });
}

export function sendWelcome(to: string, token: string) {
  const unsubscribeUrl = unsubscribeUrlFor(token);
  return sendEmail(to, welcomeEmail({ unsubscribeUrl }), {
    stream: 'transactional',
    category: 'welcome',
    unsubscribeUrl
  });
}

const TEST_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/**
 * For test addresses that aren't subscribed: a token that matches no one, so the link opens the
 * unsubscribe page, which says it matched no subscription.
 */
const TEST_UNSUBSCRIBE = unsubscribeUrlFor('00000000-0000-0000-0000-000000000000');

/**
 * A dry run: one copy of an issue to any address. It goes out on the bulk stream with the same
 * headers as the real send, so it also checks Mailtrap's bulk setup. Nothing is queued; it counts
 * against today's quota like any other email.
 */
export async function sendTestEmail(
  db: Client,
  to: string,
  build: (unsubscribeUrl: string | null) => Email
): Promise<SendResult> {
  const address = to.trim();
  if (!TEST_ADDRESS.test(address) || address.length > 254) {
    return { ok: false, error: "That doesn't look like an email address." };
  }
  // A test to someone already on the list carries their real unsubscribe link, so testing it
  // works exactly like it will in a real issue.
  const { data: subscriber } = await db
    .from('subscribers')
    .select('token')
    .ilike('email', address.replace(/[\\%_]/g, '\\$&'))
    .neq('status', 'unsubscribed')
    .maybeSingle();
  const unsubscribeUrl = subscriber ? unsubscribeUrlFor(subscriber.token) : TEST_UNSUBSCRIBE;

  const email = build(unsubscribeUrl);
  const sent = await sendEmail(
    address,
    { ...email, subject: `[Test] ${email.subject}` },
    { stream: 'bulk', category: 'test', unsubscribeUrl }
  );
  if (sent.ok) await db.from('newsletter_sends').insert({ kind: 'test' });
  return sent;
}

/** Newsletter facts the post editor needs: whether this post was emailed, and to how many. */
export async function postNewsletterState(db: Client, postId: string | null) {
  const [confirmed, issue] = await Promise.all([
    confirmedCount(db).catch(() => 0),
    postId
      ? db
          .from('newsletter_issues')
          .select('id, status')
          .eq('post_id', postId)
          .maybeSingle()
          .then(({ data }) => data)
      : Promise.resolve(null)
  ]);
  return {
    configured: mailtrapConfigured(),
    confirmed,
    adminEmail: ADMIN_EMAIL,
    issueId: issue && issue.status !== 'draft' ? issue.id : null
  };
}

/**
 * After a "Publish & email" save: email the post to everyone confirmed, with `note` (if any) in
 * place of the post's description.
 */
export async function emailPost(db: Client, slug: string, note = '') {
  const { data: post, error } = await db
    .from('posts')
    .select('id, title, description, published')
    .eq('slug', slug)
    .maybeSingle();
  if (error || !post) throw new Error('Could not load the saved post.');
  if (!post.published) throw new Error('Only published posts can be emailed.');

  const issue = await issueForPost(db, post, note);
  if (!issue) return { issueId: null, sent: 0, queued: 0 };
  const result = await sendIssue(db, issue.id);
  return { issueId: issue.id, sent: result.sent, queued: result.queuedForIssue };
}

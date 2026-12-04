# my-website

Built with SvelteKit, Tailwind, and Supabase. Hosted on Vercel.

## Setup

```sh
pnpm install
cp .env.example .env   # fill in the Supabase values
pnpm dev
```

## Scripts

| Command        | What it does          |
| -------------- | --------------------- |
| `pnpm dev`     | Start the dev server  |
| `pnpm build`   | Build for production  |
| `pnpm preview` | Preview the build     |
| `pnpm check`   | Type-check            |
| `pnpm lint`    | Lint and format check |
| `pnpm format`  | Format the code       |

## Database

Migrations live in `supabase/`. Apply them with:

```sh
supabase db push
```

## Deploy

- `main` deploys to production
- `staging` gets preview deploys

## Newsletter

Readers subscribe from `/blog` (top and bottom), the end of each post, the footer, or the share link
**joshuafouch.com/subscribe**. Mail goes out through Mailtrap's free plan: 4,000 emails a month, at most
150 a day.

### Setup

1. **Mailtrap:** add the sending domain under **Sending Domains** and fill in the sender details
   (a PO box works for the address).
2. **Cloudflare DNS:** add every record Mailtrap lists (SPF, DKIM, DMARC, return-path).
   - Set each one to **DNS only** (grey cloud). Proxied records fail verification.
   - A domain can have only one SPF record and one DMARC record. If one already exists, add Mailtrap's
     `include:` to it instead of making a second.
   - Then click **Verify** in Mailtrap and wait for every record to turn green.
3. **Vercel env vars** (Production; see `.env.example`):
   - `MAILTRAP_API_TOKEN`
   - `NEWSLETTER_FROM_EMAIL`, an address on the verified domain
   - `CRON_SECRET` (`openssl rand -hex 32`)
   - `SUPABASE_SERVICE_ROLE_KEY`, used only by the daily cron. It bypasses RLS on every table, so never
     expose it to the browser. Without it, big sends wait for you to click "Send what today's quota
     allows".
4. **Database:** `supabase db push --remote`.
5. **Locally:** set `MAILTRAP_SANDBOX_INBOX_ID` with a Sandbox token, so every email lands in Mailtrap's
   test inbox instead of a real one. Local signups still write to the shared Supabase project, so delete
   test rows afterwards.

### Sending

- **A blog post:** in the post editor, **Publish & email subscribers** (or **Save & email** once it's
  live). A post can only be emailed once.
- **A letter:** Admin → Newsletter → Issues → **Write a letter**.
- **Dry run first:** both places have a **Dry run** box. It sends one `[Test]` copy to your address or
  anyone you type, without publishing, queueing or emailing a subscriber.
- **Large lists:** up to 130 go out right away. The cron at `/api/cron/newsletter` sends the rest daily,
  keeping 20 a day for confirmation emails.

### How subscribers are protected

- **Double opt-in:** only people who clicked **Confirm** in their email get anything. Pending and
  unsubscribed people are skipped on every send.
- **No double sends:** the database allows one delivery per person per issue, even if a send is resumed,
  retried, or the cron runs at the same time.
- **Sends need a deliberate click:** sending to everyone goes through a confirmation dialog. Unsubscribing
  or deleting someone in the admin means typing their email exactly, and the server checks it too.
- **The daily cap limits any mistake** to about 130 emails a day.
- **Easy unsubscribe:** there's a link in every email, plus Gmail's and Yahoo's one-click unsubscribe button
  (RFC 8058). It takes effect immediately and cancels anything still queued for that person.
- **Signups are hard to abuse:**
  - A hidden field catches bots.
  - One address can't get a second confirmation within 10 minutes.
  - No more than 30 confirmation emails go out an hour in total.
- **Confirm and unsubscribe links need a button click,** so mail scanners that open every link can't act
  on them.
- **The form doesn't reveal who's subscribed:** it gives the same answer whether an address is new, pending
  or already confirmed.
- **Only you can see the list:** the tables are admin-only under RLS with MFA. Anonymous visitors can only
  call the subscribe, confirm and unsubscribe functions.

**Known edge case:** if Mailtrap times out after accepting an email, the send shows as failed, and **Retry
failed** would send that person a second copy. Check Mailtrap's logs before retrying.

### Before the first real send

1. Subscribe yourself from the live site and confirm.
2. Dry-run a letter and a post email to yourself.
3. In Gmail, open the test, go to ⋮ → **Show original**, and check that SPF, DKIM and DMARC all say
   **PASS**. If one doesn't, a DNS record is wrong.
4. Dry-run to the address that **mail-tester.com** gives you, and aim for 9/10 or higher.
5. After the first few real sends, check Mailtrap's dashboard. Bounces and spam complaints should stay near
   zero, and Mailtrap stops emailing addresses that bounce.
6. Never add people who didn't sign up themselves. Imported lists are what get senders flagged as spam.

### A profile picture for the emails

- **Gmail (free):** create a Google account with the `NEWSLETTER_FROM_EMAIL` address. On Google's sign-up
  page, choose **Use my current email address instead**, then set a profile photo (for example the jaf
  logo). Gmail usually shows it next to your emails. It doesn't affect Apple Mail or Outlook, and Google
  can change how it works.
- **BIMI (official):**
  - It needs a DNS record pointing to your logo, the logo saved in the strict "SVG Tiny PS" format, and a
    DMARC policy of `p=quarantine` or `p=reject`. Only tighten DMARC after tests have passed for a while.
  - Yahoo and some others then show the logo.
  - Gmail and Apple Mail also require a paid certificate: a VMC (needs a trademarked logo, around $1,000+
    a year) or a CMC (cheaper, still paid). That isn't worth it for a personal blog.

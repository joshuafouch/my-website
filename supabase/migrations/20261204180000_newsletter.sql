-- Newsletter: subscribers (double opt-in), issues (a blog post or a custom letter), and one
-- delivery row per subscriber per issue. Mail goes out through Mailtrap's free plan (150/day), so
-- an issue is queued and drained over as many days as it needs.
--
-- Nobody but the admin can read these tables. The public signup, confirm and unsubscribe flows
-- go through the security definer functions below, which take a token or an address and reveal
-- nothing about who else is subscribed.

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  status text not null default 'pending',
  source text not null default 'blog',
  -- In every confirm and unsubscribe link; unguessable, never shown in the admin.
  token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  confirm_sent_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  constraint subscribers_status_check check (status in ('pending', 'confirmed', 'unsubscribed')),
  constraint subscribers_source_check check (source in ('blog', 'post', 'footer', 'admin')),
  constraint subscribers_email_check check (
    length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  ),
  constraint subscribers_token_unique unique (token)
);

create unique index subscribers_email_unique on public.subscribers (lower(email));
create index subscribers_status_idx on public.subscribers (status);

create table public.newsletter_issues (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'custom',
  -- One issue per post: a post can only be emailed once.
  post_id uuid references public.posts (id) on delete set null,
  subject text not null,
  preheader text not null default '',
  body text not null default '',
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  queued_at timestamptz,
  completed_at timestamptz,
  constraint newsletter_issues_kind_check check (kind in ('post', 'custom')),
  constraint newsletter_issues_status_check check (status in ('draft', 'sending', 'sent')),
  constraint newsletter_issues_subject_check check (length(btrim(subject)) > 0),
  constraint newsletter_issues_post_unique unique (post_id)
);

create table public.newsletter_deliveries (
  id bigint generated always as identity primary key,
  issue_id uuid not null references public.newsletter_issues (id) on delete cascade,
  subscriber_id uuid not null references public.subscribers (id) on delete cascade,
  status text not null default 'queued',
  attempts integer not null default 0,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  constraint newsletter_deliveries_status_check check (status in ('queued', 'sent', 'failed')),
  -- A retry can never send the same issue to the same person twice.
  constraint newsletter_deliveries_unique unique (issue_id, subscriber_id)
);

create index newsletter_deliveries_queue_idx on public.newsletter_deliveries (status, created_at);
create index newsletter_deliveries_sent_idx on public.newsletter_deliveries (sent_at);
create index newsletter_deliveries_subscriber_idx on public.newsletter_deliveries (subscriber_id);

-- Transactional mail (confirmations, welcomes) counted against the same daily Mailtrap cap.
create table public.newsletter_sends (
  id bigint generated always as identity primary key,
  kind text not null,
  sent_at timestamptz not null default now()
);

create index newsletter_sends_sent_idx on public.newsletter_sends (sent_at);

alter table public.subscribers enable row level security;
alter table public.newsletter_issues enable row level security;
alter table public.newsletter_deliveries enable row level security;
alter table public.newsletter_sends enable row level security;

-- Admin only, every operation. MFA is enforced below with the same restrictive policies the
-- other tables carry (20261103200000_require_mfa_for_writes.sql).
do $$
declare
  t text;
begin
  foreach t in array array['subscribers', 'newsletter_issues', 'newsletter_deliveries', 'newsletter_sends'] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      'Author manage ' || t, t
    );
    execute format(
      'create policy %I on public.%I as restrictive for insert to authenticated with check ((select private.mfa_satisfied()))',
      'Require MFA insert', t
    );
    execute format(
      'create policy %I on public.%I as restrictive for update to authenticated using ((select private.mfa_satisfied())) with check ((select private.mfa_satisfied()))',
      'Require MFA update', t
    );
    execute format(
      'create policy %I on public.%I as restrictive for delete to authenticated using ((select private.mfa_satisfied()))',
      'Require MFA delete', t
    );
  end loop;
end
$$;

-- Signup. Returns the token to email a confirmation link to, or null when no email should go out
-- (already confirmed, a confirmation went out in the last 10 minutes, or more than 30 went out in
-- the last hour). The caller answers the visitor the same way either way.
create or replace function public.newsletter_subscribe(p_email text, p_source text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_source text := case when p_source in ('blog', 'post', 'footer') then p_source else 'blog' end;
  v_row public.subscribers;
begin
  if length(v_email) > 254 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    return null;
  end if;

  if (
    select count(*) from public.subscribers
    where confirm_sent_at > now() - interval '1 hour'
  ) >= 30 then
    return null;
  end if;

  select * into v_row from public.subscribers where lower(email) = v_email for update;

  if not found then
    insert into public.subscribers (email, source, confirm_sent_at)
    values (v_email, v_source, now())
    returning * into v_row;
    insert into public.newsletter_sends (kind) values ('confirm');
    return v_row.token;
  end if;

  if v_row.status = 'confirmed' then
    return null;
  end if;

  if v_row.confirm_sent_at is not null and v_row.confirm_sent_at > now() - interval '10 minutes' then
    return null;
  end if;

  update public.subscribers
  set status = 'pending', unsubscribed_at = null, confirm_sent_at = now()
  where id = v_row.id;
  insert into public.newsletter_sends (kind) values ('confirm');
  return v_row.token;
end;
$$;

-- Confirm by token. Returns the address only when this call confirmed it (so the caller sends one
-- welcome email); null for an unknown token or one already confirmed.
create or replace function public.newsletter_confirm(p_token uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  update public.subscribers
  set status = 'confirmed', confirmed_at = now(), unsubscribed_at = null
  where token = p_token and status = 'pending'
  returning email into v_email;

  if v_email is not null then
    insert into public.newsletter_sends (kind) values ('welcome');
  end if;
  return v_email;
end;
$$;

-- Unsubscribe by token. True when the token matched a subscriber (already unsubscribed counts).
create or replace function public.newsletter_unsubscribe(p_token uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_found boolean;
begin
  update public.subscribers
  set status = 'unsubscribed', unsubscribed_at = coalesce(unsubscribed_at, now())
  where token = p_token
  returning true into v_found;

  -- Nothing still queued goes to them.
  delete from public.newsletter_deliveries d
  using public.subscribers s
  where s.token = p_token and d.subscriber_id = s.id and d.status = 'queued';

  return coalesce(v_found, false);
end;
$$;

revoke all on function public.newsletter_subscribe(text, text) from public;
revoke all on function public.newsletter_confirm(uuid) from public;
revoke all on function public.newsletter_unsubscribe(uuid) from public;
grant execute on function public.newsletter_subscribe(text, text) to anon, authenticated;
grant execute on function public.newsletter_confirm(uuid) to anon, authenticated;
grant execute on function public.newsletter_unsubscribe(uuid) to anon, authenticated;

-- Queue an issue for every confirmed subscriber (invoker: RLS makes it admin-only).
create or replace function public.newsletter_queue_issue(p_issue uuid)
returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.newsletter_deliveries (issue_id, subscriber_id)
  select p_issue, s.id from public.subscribers s where s.status = 'confirmed'
  on conflict (issue_id, subscriber_id) do nothing;
  get diagnostics v_count = row_count;

  update public.newsletter_issues
  set status = 'sending', queued_at = coalesce(queued_at, now()), updated_at = now()
  where id = p_issue;

  return v_count;
end;
$$;

revoke all on function public.newsletter_queue_issue(uuid) from public, anon;
grant execute on function public.newsletter_queue_issue(uuid) to authenticated, service_role;

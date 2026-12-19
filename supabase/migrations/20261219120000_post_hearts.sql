-- Hearts on blog posts: one per post per browser, no sign-in. The browser is known by a random id
-- in an httpOnly cookie the site sets on the first heart, so a heart can be taken back. Anyone
-- can clear the cookie and heart again; the count is a friendly signal, not a vote.
--
-- Visitors never touch the table: they go through the two security definer functions below,
-- which only accept published posts. The signed-in admin can read the rows.

create table public.post_hearts (
  post_id uuid not null references public.posts (id) on delete cascade,
  visitor uuid not null,
  created_at timestamptz not null default now(),
  primary key (post_id, visitor)
);

-- For the burst cap in post_heart_set.
create index post_hearts_post_recent on public.post_hearts (post_id, created_at);

alter table public.post_hearts enable row level security;

revoke all on table public.post_hearts from public, anon, authenticated;
grant select on table public.post_hearts to authenticated;
grant select, insert, delete on table public.post_hearts to service_role;

create policy "Author read" on public.post_hearts
  for select to authenticated using ((select private.is_admin()));

-- The count for a published post, and whether this visitor has hearted it. No row for a slug that
-- isn't a published post.
create or replace function public.post_heart_state(p_slug text, p_visitor uuid)
returns table (heart_count integer, is_hearted boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*)::integer from public.post_hearts h where h.post_id = p.id),
    p_visitor is not null and exists (
      select 1 from public.post_hearts h where h.post_id = p.id and h.visitor = p_visitor
    )
  from public.posts p
  where p.slug = p_slug and p.published;
$$;

-- Heart or un-heart a published post, then return its state. Hearting twice or un-hearting a post
-- never hearted change nothing. Past 100 new hearts on one post in 10 minutes (a script, not
-- readers), further hearts are ignored until the burst passes.
create or replace function public.post_heart_set(p_slug text, p_visitor uuid, p_hearted boolean)
returns table (heart_count integer, is_hearted boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_post uuid;
begin
  if p_visitor is null then
    return;
  end if;

  select p.id into v_post from public.posts p where p.slug = p_slug and p.published;
  if v_post is null then
    return;
  end if;

  if p_hearted then
    if (
      select count(*) from public.post_hearts h
      where h.post_id = v_post and h.created_at > now() - interval '10 minutes'
    ) < 100 then
      insert into public.post_hearts (post_id, visitor)
      values (v_post, p_visitor)
      on conflict do nothing;
    end if;
  else
    delete from public.post_hearts h where h.post_id = v_post and h.visitor = p_visitor;
  end if;

  return query select s.heart_count, s.is_hearted from public.post_heart_state(p_slug, p_visitor) s;
end;
$$;

revoke all on function public.post_heart_state(text, uuid) from public;
revoke all on function public.post_heart_set(text, uuid, boolean) from public;
grant execute on function public.post_heart_state(text, uuid) to anon, authenticated;
grant execute on function public.post_heart_set(text, uuid, boolean) to anon, authenticated;

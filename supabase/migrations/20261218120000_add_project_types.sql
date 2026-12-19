-- A project's types ("full-stack", "proof of concept", ...): a free list like tags, shown on the
-- year line of its card and filterable on /projects. Existing projects start with none.
alter table public.projects
  add column types text[] not null default '{}';

begin;

create schema if not exists private;

create table private.journal_author (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users (id) on delete cascade
);

create function public.is_journal_author()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.journal_author
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_journal_author() from public, anon;
grant execute on function public.is_journal_author() to authenticated;

create table public.journal_posts (
  id uuid primary key,
  title text not null check (char_length(trim(title)) between 1 and 120),
  body text not null check (char_length(trim(body)) between 1 and 20000),
  images jsonb not null default '[]' check (
    jsonb_typeof(images) = 'array' and jsonb_array_length(images) <= 6
  ),
  created_at timestamptz not null default now()
);

alter table public.journal_posts enable row level security;
revoke all on public.journal_posts from public, anon, authenticated;
grant select on public.journal_posts to anon, authenticated;
grant insert (id, title, body, images), update (id, title, body, images)
  on public.journal_posts to authenticated;

create policy "Read journal posts" on public.journal_posts
for select to anon, authenticated using (true);
create policy "Author can publish journal posts" on public.journal_posts
for insert to authenticated with check ((select public.is_journal_author()));
create policy "Author can update journal posts" on public.journal_posts
for update to authenticated using ((select public.is_journal_author()))
with check ((select public.is_journal_author()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('journal-photos', 'journal-photos', true, 4194304, array['image/jpeg']);

create policy "Author can inspect journal photos" on storage.objects
for select to authenticated using (
  bucket_id = 'journal-photos' and (select public.is_journal_author())
);
create policy "Author can upload journal photos" on storage.objects
for insert to authenticated with check (
  bucket_id = 'journal-photos' and (select public.is_journal_author())
);
create policy "Author can replace journal photos" on storage.objects
for update to authenticated using (
  bucket_id = 'journal-photos' and (select public.is_journal_author())
) with check (
  bucket_id = 'journal-photos' and (select public.is_journal_author())
);

insert into public.journal_posts (id, title, body, created_at)
values (
  'd5dbef40-cc1c-4738-8039-ab3bc4f4ab86',
  '산업기능요원 편입 준비',
  '산업기능요원 편입 준비 열중입니다. 힘드네요',
  '2026-11-28T17:06:48Z'
);

commit;

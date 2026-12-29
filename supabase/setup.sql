-- Run once in a dedicated Supabase project.
begin;
create table public.binders (
  id uuid primary key default gen_random_uuid(),
  owner uuid unique not null default auth.uid() references auth.users on delete cascade,
  meta jsonb not null check (jsonb_typeof(meta->'pages') = 'array' and octet_length(meta::text) < 100000),
  published boolean not null default false,
  revision integer not null default 0
);
alter table public.binders enable row level security;
revoke all on public.binders from authenticated, anon;
grant select on public.binders to authenticated, anon;
grant insert(meta),update(meta,published,revision) on public.binders to authenticated;
create policy read_album on public.binders for select
  using (published or owner = auth.uid());
create policy create_album on public.binders for insert to authenticated
  with check (owner = auth.uid() and not published);
create policy edit_album on public.binders for update to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('photocards','photocards',false,5242880,array['image/jpeg']);
create policy put_card on storage.objects for insert to authenticated
  with check (bucket_id='photocards' and (storage.foldername(name))[1]=auth.uid()::text);
create policy remove_card on storage.objects for delete to authenticated
  using (bucket_id='photocards' and (storage.foldername(name))[1]=auth.uid()::text);
create policy view_card on storage.objects for select
  using (bucket_id='photocards' and (
    (storage.foldername(name))[1]=auth.uid()::text or exists (
      select 1 from public.binders b
      where b.published and b.owner::text=(storage.foldername(objects.name))[1]
      and b.meta->'pages' @> jsonb_build_array(jsonb_build_object('slots',jsonb_build_array(objects.name)))
    )
  ));
commit;

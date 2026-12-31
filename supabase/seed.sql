-- Run once in the project's SQL Editor. Safe to rerun.
begin;
create table if not exists public.newyear_memories (
 id integer primary key,
 caption text not null,
 photo text
);
alter table public.newyear_memories enable row level security;
revoke all on public.newyear_memories from public, anon, authenticated;
create or replace view public.newyear_album as
 select id,caption,photo from public.newyear_memories
 where now() >= timestamptz '2027-01-01 00:00:00+05:30';
revoke all on public.newyear_album from public, anon, authenticated;
grant select on public.newyear_album to anon;
drop policy if exists "2027 memories" on public.newyear_memories;
create policy "2027 memories" on public.newyear_memories for select to anon
 using (now() >= timestamptz '2027-01-01 00:00:00+05:30');
insert into public.newyear_memories values
 (1,'20 Dec · We met online and forgot to stop talking','1.jpg'),
 (2,'21 Dec · I proposed. Patience lasted one day.','2.jpg'),
 (3,'22 Dec · You said yes. Best notification ever.','3.jpg')
on conflict (id) do nothing;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values
 ('newyear-album','newyear-album',false,12000000,array['image/jpeg','image/png','image/webp']),
 ('newyear-strips','newyear-strips',false,3000000,array['image/jpeg'])
on conflict (id) do nothing;
drop policy if exists "2027 album" on storage.objects;
create policy "2027 album" on storage.objects for select to anon
 using (bucket_id='newyear-album' and now() >= timestamptz '2027-01-01 00:00:00+05:30');
drop policy if exists "2027 booth" on storage.objects;
create policy "2027 booth" on storage.objects for insert to anon
 with check (bucket_id='newyear-strips' and name ~ '^[a-f0-9-]{36}[.]jpg$'
 and now() >= timestamptz '2027-01-01 00:00:00+05:30');
commit;

-- Subham's private editor. Run this section too if you ran the earlier seed.
begin;
create schema if not exists newyear_private;
revoke all on schema newyear_private from public, anon, authenticated;
create table if not exists newyear_private.gifts(
 slot text primary key,
 body jsonb not null
);
alter table newyear_private.gifts drop constraint if exists gifts_slot_check;
alter table newyear_private.gifts add constraint gifts_slot_check check (slot in ('story','answers','voice','smriti_story','smriti_answers','smriti_voice','smriti_login'));
revoke all on newyear_private.gifts from public, anon, authenticated;
create or replace function public.newyear_gift(access_token text, item text, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
 if access_token is null or encode(sha256(convert_to(access_token,'UTF8')),'hex') <> 'e5cd8d18a80aebfb219d0c41f951512d210486e0f9acb9f3ee4eed85d0093b0c' then
   raise exception 'Access denied' using errcode='42501';
 end if;
 if item='smriti_login' and payload is not null then
   insert into newyear_private.gifts(slot,body) values(item,payload)
   on conflict(slot) do nothing;
   return to_jsonb(found);
 end if;
 if payload is not null then
   insert into newyear_private.gifts(slot,body) values(item,payload)
   on conflict(slot) do update set body=excluded.body;
   return 'true'::jsonb;
 end if;
 return (select body from newyear_private.gifts where slot=item);
end;
$$;
revoke all on function public.newyear_gift(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.newyear_gift(text,text,jsonb) to anon;
commit;

-- Shared photo calendar. Safe to rerun without replacing existing pictures.
begin;
create table if not exists newyear_private.photos(
 id uuid primary key default gen_random_uuid(),
 taken date not null,
 author text not null check(author in ('subham','smriti')),
 caption text not null check(char_length(caption)<=240),
 photo bytea not null,
 thumb bytea not null,
 added timestamptz not null default now()
);
create index if not exists photos_by_day on newyear_private.photos(taken desc,added desc);
revoke all on newyear_private.photos from public, anon, authenticated;

create or replace function public.newyear_photos(access_token text, action text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if access_token is null or encode(sha256(convert_to(access_token,'UTF8')),'hex') <> 'e5cd8d18a80aebfb219d0c41f951512d210486e0f9acb9f3ee4eed85d0093b0c' then
   raise exception 'Access denied' using errcode='42501';
 end if;
 if action='list' then
   select coalesce(jsonb_agg(jsonb_build_object('id',id,'day',taken,'author',author,'caption',caption) order by taken desc,added desc),'[]'::jsonb)
   into result from newyear_private.photos;
 elsif action='add' then
   insert into newyear_private.photos(taken,author,caption,photo,thumb)
   values((payload->>'day')::date,payload->>'author',payload->>'caption',
    decode(payload->>'photo','base64'),decode(payload->>'thumb','base64'))
   returning jsonb_build_object('id',id,'day',taken,'author',author,'caption',caption) into result;
 elsif action in ('photo','thumb') then
   select to_jsonb(encode(case when action='thumb' then thumb else photo end,'base64')) into result
   from newyear_private.photos where id=(payload->>'id')::uuid;
 elsif action='remove' then
   delete from newyear_private.photos where id=(payload->>'id')::uuid and author=payload->>'author';
   result:=to_jsonb(found);
 end if;
 return result;
end;
$$;
revoke all on function public.newyear_photos(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.newyear_photos(text,text,jsonb) to anon;
commit;

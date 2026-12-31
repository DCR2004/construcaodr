-- Imita o mínimo do Supabase para testar o esquema num PostgreSQL local.
create role anon; create role authenticated;
create schema extensions; create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id serial, bucket_id text, name text); alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n, '/'))[1:array_length(string_to_array(n, '/'), 1) - 1] $$;
grant usage on schema auth, storage, public to anon, authenticated; grant all on storage.objects to authenticated; grant usage on sequence storage.objects_id_seq to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-000000000001','dono@x.pt',now()),('00000000-0000-0000-0000-000000000002','enc@x.pt',now()),('00000000-0000-0000-0000-000000000003','op@x.pt',now()),('00000000-0000-0000-0000-000000000004','fora@x.pt',now()),('00000000-0000-0000-0000-000000000005','semconf@x.pt',null);

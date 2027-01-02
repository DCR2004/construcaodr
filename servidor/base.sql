-- O que o Supabase traz de origem e que num servidor próprio é preciso criar antes de db/schema.sql.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
grant anon, authenticated to current_user;
create schema if not exists extensions; create schema if not exists auth; create schema if not exists storage;
create extension if not exists pgcrypto with schema extensions;
create table if not exists auth.users (id uuid primary key default gen_random_uuid(), email text not null unique check (email = lower(email)), encrypted_password text not null, email_confirmed_at timestamptz, raw_user_meta_data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
alter table auth.users add column if not exists recuperar text;
-- Quem recebeu uma palavra-passe de outra pessoa tem de a mudar ao entrar.
alter table auth.users add column if not exists mudar boolean not null default false;
-- Aqui não há serviço de email, por isso nenhum email fica confirmado: um convite só se aceita com o seu código.
update auth.users set email_confirmed_at = null where email_confirmed_at is not null;
create table if not exists auth.nifs (nif text primary key, dados jsonb not null, em timestamptz not null default now());
create table if not exists auth.sessoes (resumo text primary key, user_id uuid not null references auth.users (id) on delete cascade, criada timestamptz not null default now(), validade timestamptz not null);
create table if not exists auth.tentativas (chave text not null, em timestamptz not null default now());
create index if not exists tentativas_chave on auth.tentativas (chave, em);
create table if not exists auth.definicoes (chave text primary key, valor text not null);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('cdr.uid', true), '')::uuid $$;
create table if not exists storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table if not exists storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text not null, tipo text, tamanho bigint, created_at timestamptz not null default now(), unique (bucket_id, name));
alter table storage.objects enable row level security;
create or replace function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n, '/'))[1 : cardinality(string_to_array(n, '/')) - 1] $$;
grant usage on schema auth, storage, public to anon, authenticated; grant execute on function auth.uid(), storage.foldername(text) to anon, authenticated;
grant select, insert, delete on storage.objects to authenticated;
revoke all on auth.users, auth.sessoes, auth.tentativas, auth.definicoes, auth.nifs from public;

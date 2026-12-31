-- ConstruçãoDR — base de dados PostgreSQL (Supabase). Pode voltar a correr: não apaga dados.
--
-- Cada empresa tem membros com uma função: dono, escritorio, encarregado ou obra.
-- Todos os registos da aplicação ficam em «registos», um por linha, com os campos em JSON.
-- Ninguém lê nem escreve essa tabela diretamente a não ser quem vê tudo (dono e escritório, só leitura):
-- a aplicação usa puxar() e empurrar(), que escondem custos, preços e dados pessoais a quem não os pode ver
-- e não deixam que esses campos se percam quando essa pessoa grava.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(btrim(nome)) between 1 and 120),
  criado_em timestamptz not null default now(),
  criado_por uuid default auth.uid() references auth.users (id) on delete set null
);
alter table public.empresas add column if not exists automacoes_em timestamptz;
create table if not exists public.membros (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  email text,
  papel text not null default 'obra' check (papel in ('dono', 'escritorio', 'encarregado', 'obra')),
  trab text check (length(trab) <= 80),
  criado_em timestamptz not null default now(),
  primary key (empresa_id, user_id)
);
create index if not exists membros_user on public.membros (user_id);
create table if not exists public.convites (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  papel text not null check (papel in ('dono', 'escritorio', 'encarregado', 'obra')),
  trab text check (length(trab) <= 80),
  criado_em timestamptz not null default now(),
  primary key (empresa_id, email)
);
create index if not exists convites_email on public.convites (email);
create table if not exists public.registos (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  colecao text not null check (colecao ~ '^[a-z]{2,20}$'),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,120}$'),
  dados jsonb not null default '{}'::jsonb check (pg_column_size(dados) < 1000000),
  atualizado timestamptz not null default now(),
  apagado boolean not null default false,
  criado_por uuid,
  alterado_por uuid,
  servidor_em timestamptz not null default clock_timestamp(),
  primary key (empresa_id, colecao, id)
);
create index if not exists registos_sync on public.registos (empresa_id, servidor_em, colecao, id);

-- Ligações privadas para clientes e fornecedores. «conteudo» é uma cópia preparada pela empresa, só com o que a pessoa pode ver.
create table if not exists public.partilhas (
  token text primary key check (token ~ '^[A-Za-z0-9_-]{32,80}$'),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  tipo text not null check (tipo in ('orcamento', 'obra', 'extra', 'escolha', 'precos', 'inquerito')),
  ref text not null check (length(ref) <= 120),
  conteudo jsonb not null check (pg_column_size(conteudo) < 4000000),
  validade date,
  unica boolean not null default false,
  criado_em timestamptz not null default now(),
  visto_em timestamptz,
  anulada boolean not null default false
);
create index if not exists partilhas_empresa on public.partilhas (empresa_id, tipo, ref);
create table if not exists public.respostas (
  id bigint generated always as identity primary key,
  token text not null references public.partilhas (token) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  tipo text not null,
  ref text not null,
  dados jsonb not null check (pg_column_size(dados) < 200000),
  criado_em timestamptz not null default now(),
  tratada boolean not null default false
);
create index if not exists respostas_empresa on public.respostas (empresa_id, tratada, id);
create index if not exists respostas_token on public.respostas (token);

-- ---------- permissões ----------
create or replace function public.papel_em(emp uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.papel from public.membros m where m.empresa_id = emp and m.user_id = (select auth.uid());
$$;
create or replace function public.ve_tudo(emp uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros m where m.empresa_id = emp and m.user_id = (select auth.uid()) and m.papel in ('dono', 'escritorio'));
$$;
create or replace function public.uuid_ou_nulo(t text) returns uuid language sql immutable set search_path = '' as $$
  select case when t ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then t::uuid end;
$$;
create or replace function public.pode_ler(papel text, col text) returns boolean language sql immutable set search_path = '' as $$
  select case papel
    when 'dono' then true when 'escritorio' then true
    when 'encarregado' then col in ('config','clientes','artigos','obras','projetos','equipa','horas','ausencias','tarefas','diario','verificacoes','modelos','defeitos','pedidos','incidentes','epi','plantas','extras','subs','fornecedores','compras','locais','movs','artinfo','equip','usos','contratos','documentos','licencas','escolhas','conversas','formacoes')
    when 'obra' then col in ('config','clientes','artigos','obras','projetos','equipa','horas','ausencias','tarefas','diario','verificacoes','modelos','defeitos','pedidos','incidentes','epi','plantas','locais','movs','artinfo','equip','usos','conversas','formacoes')
    else false end;
$$;
create or replace function public.pode_escrever(papel text, col text) returns boolean language sql immutable set search_path = '' as $$
  select case papel
    when 'dono' then true when 'escritorio' then true
    when 'encarregado' then col in ('obras','horas','ausencias','tarefas','diario','verificacoes','modelos','defeitos','pedidos','incidentes','epi','plantas','extras','compras','locais','movs','artinfo','equip','usos','licencas','conversas','formacoes')
    when 'obra' then col in ('horas','ausencias','tarefas','diario','verificacoes','defeitos','pedidos','incidentes','movs','usos','conversas')
    else false end;
$$;
-- Campos que o encarregado e o operário não veem, por coleção.
create or replace function public.campos_ocultos(col text) returns text[] language sql immutable set search_path = '' as $$
  select case col
    when 'equipa' then array['custoH','docs','fich','notas','vinculo','admissao']
    when 'horas' then array['custoH','acr'] when 'ausencias' then array['notas','fotos']
    when 'obras' then array['limite','valor'] when 'movs' then array['custo'] when 'usos' then array['custo','custoH']
    when 'equip' then array['custoH','compraV','compraD','historico'] when 'artigos' then array['custo']
    when 'extras' then array['custo','venda'] when 'subs' then array['valor','ret','fich'] when 'contratos' then array['valor']
    when 'tarefas' then array['valor'] when 'pedidos' then array['custoE'] when 'clientes' then array['nif','notas','tabela','etiquetas']
    when 'fornecedores' then array['nif','notas','docs','fich','nota10'] when 'escolhas' then array['verba','preco','opcoes']
    when 'config' then array['margem','iban','nib','email','caixa'] when 'documentos' then array['notas'] else array[]::text[] end;
$$;
create or replace function public.campos_ocultos_linha(col text) returns text[] language sql immutable set search_path = '' as $$
  select case col when 'obras' then array['venda','custo'] when 'compras' then array['preco'] else array[]::text[] end;
$$;
create or replace function public.lista_de(col text) returns text language sql immutable set search_path = '' as $$
  select case col when 'obras' then 'fases' when 'compras' then 'linhas' end;
$$;
create or replace function public.esconder(col text, d jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := d - public.campos_ocultos(col); l text := public.lista_de(col);
begin
  if l is not null and jsonb_typeof(r -> l) = 'array' then
    r := jsonb_set(r, array[l], coalesce((select jsonb_agg(case when jsonb_typeof(x) = 'object' then x - public.campos_ocultos_linha(col) else x end order by n) from jsonb_array_elements(r -> l) with ordinality t(x, n)), '[]'::jsonb));
  end if;
  return r;
end $$;
-- Junta ao que a pessoa gravou os campos que ela não viu.
create or replace function public.repor_ocultos(col text, novo jsonb, velho jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := public.esconder(col, novo); l text := public.lista_de(col); k text;
begin
  if velho is null then return r; end if;
  foreach k in array public.campos_ocultos(col) loop
    if velho ? k then r := r || jsonb_build_object(k, velho -> k); end if;
  end loop;
  if l is not null and jsonb_typeof(r -> l) = 'array' and jsonb_typeof(velho -> l) = 'array' then
    r := jsonb_set(r, array[l], coalesce((
      select jsonb_agg(case when v.x is null then t.x else t.x || coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(v.x) e where e.key = any (public.campos_ocultos_linha(col))), '{}'::jsonb) end order by t.n)
      from jsonb_array_elements(r -> l) with ordinality t(x, n)
      left join lateral (select y.x from jsonb_array_elements(velho -> l) with ordinality y(x, n)
        where coalesce(y.x ->> 'k', 'f' || (y.n - 1)) = coalesce(t.x ->> 'k', 'f' || (t.n - 1)) limit 1) v on true), '[]'::jsonb));
  end if;
  return r;
end $$;
-- O operário só vê e só mexe nas suas próprias horas, ausências, entregas de proteção e participações.
create or replace function public.e_seu(papel text, meu text, col text, d jsonb, autor uuid) returns boolean language sql stable set search_path = '' as $$
  select papel <> 'obra' or case
    when col in ('horas','ausencias','epi') then meu is not null and d ->> 'trab' = meu
    when col = 'incidentes' then autor = (select auth.uid()) else true end;
$$;

-- ---------- sincronização ----------
create or replace function public.puxar(emp uuid, desde timestamptz default null, saltar int default 0)
returns table (colecao text, id text, dados jsonb, atualizado timestamptz, apagado boolean, servidor_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare p text; meu text;
begin
  select m.papel, m.trab into p, meu from public.membros m where m.empresa_id = emp and m.user_id = auth.uid();
  if p is null then raise exception 'Sem acesso a esta empresa.' using errcode = '42501'; end if;
  return query
    select r.colecao, r.id, case when r.apagado then '{}'::jsonb when p in ('dono', 'escritorio') then r.dados else public.esconder(r.colecao, r.dados) end, r.atualizado, r.apagado, r.servidor_em
    from public.registos r
    where r.empresa_id = emp and (desde is null or r.servidor_em > desde) and public.pode_ler(p, r.colecao)
      and (r.apagado or public.e_seu(p, meu, r.colecao, r.dados, r.criado_por))
      and (p in ('dono', 'escritorio') or r.colecao <> 'config' or r.id = 'empresa')
    order by r.servidor_em, r.colecao, r.id limit 1000 offset greatest(saltar, 0);
end $$;

-- Recebe [{colecao, id, dados, atualizado, apagado}]. Vence a alteração mais recente. Devolve o que não foi aceite.
create or replace function public.empurrar(emp uuid, linhas jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p text; meu text; eu uuid := auth.uid(); l jsonb; v public.registos; d jsonb; c text; i text; ts timestamptz; ap boolean; recusas jsonb := '[]'::jsonb; mau text;
begin
  select m.papel, m.trab into p, meu from public.membros m where m.empresa_id = emp and m.user_id = eu;
  if p is null then raise exception 'Sem acesso a esta empresa.' using errcode = '42501'; end if;
  if jsonb_typeof(linhas) <> 'array' or jsonb_array_length(linhas) > 500 then raise exception 'Pedido inválido.'; end if;
  for l in select x from jsonb_array_elements(linhas) x order by x ->> 'colecao', x ->> 'id' loop
    c := l ->> 'colecao'; i := l ->> 'id'; d := coalesce(l -> 'dados', '{}'::jsonb); ap := coalesce((l ->> 'apagado')::boolean, false); mau := null; v := null;
    ts := least((l ->> 'atualizado')::timestamptz, now() + interval '2 minutes');
    if not public.pode_escrever(p, c) or jsonb_typeof(d) <> 'object' then mau := 'sem permissão';
    else
      select * into v from public.registos r where r.empresa_id = emp and r.colecao = c and r.id = i for update;
      if v.id is not null and v.atualizado > ts then continue; end if;
      if p not in ('dono', 'escritorio') then
        if v.id is not null and not v.apagado and not public.e_seu(p, meu, c, v.dados, v.criado_por) then mau := 'sem permissão';
        elsif not ap and not public.e_seu(p, meu, c, d, coalesce(v.criado_por, eu)) then mau := 'só pode registar para si';
        elsif p = 'obra' and c = 'tarefas' and v.id is null then mau := 'sem permissão';
        elsif p = 'obra' and ap and v.criado_por is distinct from eu then mau := 'só pode apagar o que criou';
        elsif not ap then
          d := public.repor_ocultos(c, d, case when v.id is null or v.apagado then null else v.dados end);
          if p = 'obra' and c = 'ausencias' and (v.id is null or v.apagado or v.dados ->> 'estado' = 'Pedida') then d := d || '{"estado":"Pedida"}'::jsonb;
          elsif p = 'obra' and c = 'ausencias' then mau := 'esta ausência já foi decidida'; end if;
          if c = 'horas' and (v.id is null or v.apagado or v.dados ->> 'trab' is distinct from d ->> 'trab') then
            d := d || jsonb_build_object('custoH', (select e.dados -> 'custoH' from public.registos e where e.empresa_id = emp and e.colecao = 'equipa' and e.id = d ->> 'trab' and not e.apagado));
          end if;
          if c in ('movs', 'usos') and (v.id is null or v.apagado) then d := d || '{"semCusto":true}'::jsonb; end if;
        end if;
      end if;
    end if;
    if mau is not null then recusas := recusas || jsonb_build_object('colecao', c, 'id', i, 'motivo', mau); continue; end if;
    -- ao apagar guarda-se o conteúdo, para o dono o poder recuperar
    insert into public.registos as r (empresa_id, colecao, id, dados, atualizado, apagado, criado_por, alterado_por, servidor_em)
    values (emp, c, i, d, ts, ap, eu, eu, clock_timestamp())
    on conflict (empresa_id, colecao, id) do update set dados = case when excluded.apagado then r.dados else excluded.dados end, atualizado = excluded.atualizado, apagado = excluded.apagado, alterado_por = eu, servidor_em = excluded.servidor_em;
  end loop;
  return recusas;
end $$;

-- ---------- empresas, equipa e convites ----------
create or replace function public.minhas_empresas() returns table (id uuid, nome text, papel text, trab text)
language plpgsql security definer set search_path = '' as $$
declare u record;
begin
  select a.id, lower(a.email) as email, a.email_confirmed_at into u from auth.users a where a.id = auth.uid();
  if u.id is null then raise exception 'Entre primeiro na sua conta.' using errcode = '42501'; end if;
  -- aceita os convites feitos a este email, que tem de estar confirmado
  if u.email_confirmed_at is not null then
    insert into public.membros (empresa_id, user_id, email, papel, trab) select c.empresa_id, u.id, u.email, c.papel, c.trab from public.convites c where c.email = u.email on conflict do nothing;
    delete from public.convites c where c.email = u.email;
  end if;
  return query select e.id, e.nome, m.papel, m.trab from public.membros m join public.empresas e on e.id = m.empresa_id where m.user_id = u.id order by e.criado_em;
end $$;
create or replace function public.criar_empresa(nome_novo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare n uuid; eu uuid := auth.uid();
begin
  if eu is null then raise exception 'Entre primeiro na sua conta.' using errcode = '42501'; end if;
  if (select count(*) from public.empresas e where e.criado_por = eu) >= 10 then raise exception 'Já criou o número máximo de empresas.'; end if;
  insert into public.empresas (nome, criado_por) values (btrim(nome_novo), eu) returning id into n;
  insert into public.membros (empresa_id, user_id, email, papel) values (n, eu, (select lower(email) from auth.users where id = eu), 'dono');
  return n;
end $$;
create or replace function public.exigir_dono(emp uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin if public.papel_em(emp) is distinct from 'dono' then raise exception 'Só o dono da empresa pode fazer isto.' using errcode = '42501'; end if; end $$;
create or replace function public.convidar(emp uuid, email_novo text, papel_novo text, trab_novo text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_dono(emp);
  if exists (select 1 from public.membros m where m.empresa_id = emp and m.email = lower(btrim(email_novo))) then raise exception 'Essa pessoa já tem acesso.'; end if;
  if (select count(*) from public.convites c where c.empresa_id = emp) >= 200 then raise exception 'Há demasiados convites por aceitar.'; end if;
  insert into public.convites (empresa_id, email, papel, trab) values (emp, lower(btrim(email_novo)), papel_novo, nullif(trab_novo, ''))
  on conflict (empresa_id, email) do update set papel = excluded.papel, trab = excluded.trab;
end $$;
create or replace function public.mudar_membro(emp uuid, alvo uuid, papel_novo text, trab_novo text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.empresas e where e.id = emp for update;
  if papel_novo is null and alvo = auth.uid() then null; else perform public.exigir_dono(emp); end if;
  if papel_novo is distinct from 'dono' and exists (select 1 from public.membros m where m.empresa_id = emp and m.user_id = alvo and m.papel = 'dono')
     and (select count(*) from public.membros m where m.empresa_id = emp and m.papel = 'dono') <= 1 then raise exception 'A empresa tem de ficar com pelo menos um dono.'; end if;
  if papel_novo is null then delete from public.membros m where m.empresa_id = emp and m.user_id = alvo;
  else update public.membros m set papel = papel_novo, trab = nullif(trab_novo, '') where m.empresa_id = emp and m.user_id = alvo; end if;
end $$;
create or replace function public.apagar_empresa(emp uuid, nome_certo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_dono(emp);
  delete from public.empresas e where e.id = emp and e.nome = nome_certo;
  if not found then raise exception 'O nome não está igual: nada foi apagado.'; end if;
end $$;

-- ---------- ligações para clientes e fornecedores ----------
create or replace function public.abrir_partilha(t text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.partilhas;
begin
  update public.partilhas x set visto_em = coalesce(x.visto_em, now()) where x.token = t and not x.anulada and (x.validade is null or x.validade >= current_date) returning * into p;
  if p.token is null then return null; end if;
  return jsonb_build_object('tipo', p.tipo, 'conteudo', p.conteudo, 'validade', p.validade,
    'respondida', case when p.unica then (select jsonb_build_object('em', r.criado_em, 'decisao', r.dados ->> 'decisao') from public.respostas r where r.token = p.token order by r.id desc limit 1) end);
end $$;
create or replace function public.responder_partilha(t text, resposta jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.partilhas;
begin
  select * into p from public.partilhas x where x.token = t and not x.anulada and (x.validade is null or x.validade >= current_date) for update;
  if p.token is null then raise exception 'Esta ligação já não está ativa.'; end if;
  if jsonb_typeof(resposta) is distinct from 'object' or length(resposta::text) > 150000 then raise exception 'Resposta inválida.'; end if;
  if (p.unica and exists (select 1 from public.respostas r where r.token = t)) then raise exception 'Já respondeu a este pedido.'; end if;
  if (select count(*) from public.respostas r where r.token = t) >= 50 then raise exception 'Já foram enviadas demasiadas respostas.'; end if;
  insert into public.respostas (token, empresa_id, tipo, ref, dados) values (t, p.empresa_id, p.tipo, p.ref, resposta);
end $$;

-- ---------- segurança por linha ----------
alter table public.empresas enable row level security;
alter table public.membros enable row level security;
alter table public.convites enable row level security;
alter table public.registos enable row level security;
alter table public.partilhas enable row level security;
alter table public.respostas enable row level security;
revoke all on public.empresas, public.membros, public.convites, public.registos, public.partilhas, public.respostas from anon, authenticated;
grant select on public.empresas, public.membros, public.convites, public.registos, public.partilhas, public.respostas to authenticated;
grant update (nome) on public.empresas to authenticated;
grant delete on public.convites, public.partilhas to authenticated;
grant insert (token, empresa_id, tipo, ref, conteudo, validade, unica), update (anulada, conteudo, validade) on public.partilhas to authenticated;
grant update (tratada) on public.respostas to authenticated;

drop policy if exists emp_ler on public.empresas; create policy emp_ler on public.empresas for select to authenticated using (public.papel_em(id) is not null);
drop policy if exists emp_mudar on public.empresas; create policy emp_mudar on public.empresas for update to authenticated using (public.papel_em(id) = 'dono') with check (public.papel_em(id) = 'dono');
drop policy if exists mem_ler on public.membros; create policy mem_ler on public.membros for select to authenticated using (user_id = (select auth.uid()) or public.ve_tudo(empresa_id));
drop policy if exists con_ler on public.convites; create policy con_ler on public.convites for select to authenticated using (public.papel_em(empresa_id) = 'dono');
drop policy if exists con_apagar on public.convites; create policy con_apagar on public.convites for delete to authenticated using (public.papel_em(empresa_id) = 'dono');
drop policy if exists reg_ler on public.registos; create policy reg_ler on public.registos for select to authenticated using (public.ve_tudo(empresa_id));
drop policy if exists par_ler on public.partilhas; create policy par_ler on public.partilhas for select to authenticated using (public.ve_tudo(empresa_id));
drop policy if exists par_criar on public.partilhas; create policy par_criar on public.partilhas for insert to authenticated with check (public.ve_tudo(empresa_id));
drop policy if exists par_mudar on public.partilhas; create policy par_mudar on public.partilhas for update to authenticated using (public.ve_tudo(empresa_id)) with check (public.ve_tudo(empresa_id));
drop policy if exists par_apagar on public.partilhas; create policy par_apagar on public.partilhas for delete to authenticated using (public.ve_tudo(empresa_id));
drop policy if exists res_ler on public.respostas; create policy res_ler on public.respostas for select to authenticated using (public.ve_tudo(empresa_id));
drop policy if exists res_mudar on public.respostas; create policy res_mudar on public.respostas for update to authenticated using (public.ve_tudo(empresa_id)) with check (public.ve_tudo(empresa_id));

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.papel_em(uuid), public.ve_tudo(uuid), public.uuid_ou_nulo(text), public.puxar(uuid, timestamptz, int), public.empurrar(uuid, jsonb),
  public.minhas_empresas(), public.criar_empresa(text), public.convidar(uuid, text, text, text), public.mudar_membro(uuid, uuid, text, text), public.apagar_empresa(uuid, text) to authenticated;
grant execute on function public.abrir_partilha(text), public.responder_partilha(text, jsonb) to anon, authenticated;

-- ---------- ficheiros: anexos/<empresa>/<obra|escritorio>/<ficheiro> ----------
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('anexos', 'anexos', false, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
    on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
    drop policy if exists cdr_anexos_ler on storage.objects;
    create policy cdr_anexos_ler on storage.objects for select to authenticated using (bucket_id = 'anexos' and (public.ve_tudo(public.uuid_ou_nulo((storage.foldername(name))[1])) or ((storage.foldername(name))[2] = 'obra' and public.papel_em(public.uuid_ou_nulo((storage.foldername(name))[1])) is not null)));
    drop policy if exists cdr_anexos_criar on storage.objects;
    create policy cdr_anexos_criar on storage.objects for insert to authenticated with check (bucket_id = 'anexos' and (public.ve_tudo(public.uuid_ou_nulo((storage.foldername(name))[1])) or ((storage.foldername(name))[2] = 'obra' and public.papel_em(public.uuid_ou_nulo((storage.foldername(name))[1])) is not null)));
    drop policy if exists cdr_anexos_apagar on storage.objects;
    create policy cdr_anexos_apagar on storage.objects for delete to authenticated using (bucket_id = 'anexos' and public.ve_tudo(public.uuid_ou_nulo((storage.foldername(name))[1])));
  end if;
end $$;

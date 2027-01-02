-- ConstruçãoDR — base de dados PostgreSQL (Supabase). Pode voltar a correr: não apaga dados.
--
-- Cada empresa tem membros com uma função de base (dono, escritorio, encarregado ou obra) e, se o dono quiser, um cargo.
-- Os cargos são registos da coleção «cargos», que só o dono escreve. Cada um traz em «s» a lista do que a pessoa lê, regista e gere,
-- preparada por permissoes.js. O que não estiver nessa lista é recusado. Quem não tem cargo fica com as regras da função.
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
alter table public.membros add column if not exists cargo text check (length(cargo) <= 120);
create index if not exists membros_user on public.membros (user_id);
create table if not exists public.convites (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  papel text not null check (papel in ('dono', 'escritorio', 'encarregado', 'obra')),
  trab text check (length(trab) <= 80),
  criado_em timestamptz not null default now(),
  primary key (empresa_id, email)
);
alter table public.convites add column if not exists cargo text check (length(cargo) <= 120);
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
  tipo text not null check (tipo in ('orcamento', 'obra', 'extra', 'escolha', 'precos', 'inquerito', 'conta')),
  ref text not null check (length(ref) <= 120),
  conteudo jsonb not null check (pg_column_size(conteudo) < 4000000),
  validade date,
  unica boolean not null default false,
  criado_em timestamptz not null default now(),
  visto_em timestamptz,
  anulada boolean not null default false
);
alter table public.partilhas drop constraint if exists partilhas_tipo_check;
alter table public.partilhas add constraint partilhas_tipo_check check (tipo in ('orcamento', 'obra', 'extra', 'escolha', 'precos', 'inquerito', 'conta'));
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
-- Tudo o que decide o acesso de uma pessoa: função, ficha de trabalhador, cargo, lista de permissões e, se só vê as suas obras, quais são.
create or replace function public.acesso_de(emp uuid, quem uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare m public.membros; cd jsonb; r jsonb; os text[];
begin
  select * into m from public.membros x where x.empresa_id = emp and x.user_id = quem; if m.papel is null then return null; end if;
  r := jsonb_build_object('papel', m.papel, 'trab', m.trab);
  if m.cargo is null or m.papel in ('dono', 'escritorio') then return r; end if;
  select g.dados into cd from public.registos g where g.empresa_id = emp and g.colecao = 'cargos' and g.id = m.cargo and not g.apagado;
  if cd is null or jsonb_typeof(cd -> 's') is distinct from 'object' then return r; end if;
  r := r || jsonb_build_object('cargo', m.cargo, 'perms', cd, 's', cd -> 's');
  if (cd -> 's' ->> 'suas')::boolean then
    select coalesce(array_agg(distinct y.o), '{}') into os from (
      select b.id as o from public.registos b where b.empresa_id = emp and b.colecao = 'obras' and not b.apagado and (b.criado_por = quem or b.dados ->> 'resp' = m.trab or b.dados -> 'equipa' ? m.trab)
      union select t.dados ->> 'obra' from public.registos t where t.empresa_id = emp and t.colecao = 'tarefas' and not t.apagado and t.dados -> 'resp' ? m.trab and coalesce(t.dados ->> 'obra', '') <> ''
      union select a.dados ->> 'obra' from public.registos a where a.empresa_id = emp and a.colecao = 'escala' and not a.apagado and a.dados ->> 'trab' = m.trab and coalesce(a.dados ->> 'obra', '') <> '') y;
    r := r || jsonb_build_object('o', to_jsonb(os),
      'p', (select coalesce(jsonb_agg(distinct b.dados ->> 'projeto'), '[]') from public.registos b where b.empresa_id = emp and b.colecao = 'obras' and b.id = any (os) and coalesce(b.dados ->> 'projeto', '') <> ''),
      'c', (select coalesce(jsonb_agg(distinct b.dados ->> 'cliente'), '[]') from public.registos b where b.empresa_id = emp and coalesce(b.dados ->> 'cliente', '') <> '' and ((b.colecao = 'obras' and b.id = any (os)) or (b.colecao = 'tarefas' and not b.apagado and b.dados -> 'resp' ? m.trab))));
  end if;
  return r;
end $$;
create or replace function public.ve_zona(emp uuid, zona text) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare a jsonb := public.acesso_de(emp, (select auth.uid()));
begin return a is not null and (a ->> 'papel' in ('dono', 'escritorio') or zona = 'obra' or (zona = 'escritorio' and coalesce((a -> 's' ->> 'escr')::boolean, false)) or (zona = 'pessoal' and coalesce((a -> 's' ->> 'pess')::boolean, false))); end $$;
create or replace function public.pode_partilhar(emp uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.ve_tudo(emp) or coalesce((public.acesso_de(emp, (select auth.uid())) -> 's' ->> 'partilha')::boolean, false);
$$;
create or replace function public.uuid_ou_nulo(t text) returns uuid language sql immutable set search_path = '' as $$
  select case when t ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then t::uuid end;
$$;
create or replace function public.pode_ler(papel text, col text) returns boolean language sql immutable set search_path = '' as $$
  select case papel
    when 'dono' then true when 'escritorio' then true
    when 'encarregado' then col in ('config','clientes','artigos','obras','projetos','equipa','horas','ausencias','tarefas','diario','verificacoes','modelos','defeitos','pedidos','incidentes','epi','plantas','extras','subs','fornecedores','compras','locais','movs','artinfo','equip','usos','contratos','documentos','licencas','escolhas','conversas','formacoes','cargos','escala','turmas','atas','externos','residuos')
    when 'obra' then col in ('config','clientes','artigos','obras','projetos','equipa','horas','ausencias','tarefas','diario','verificacoes','modelos','defeitos','pedidos','incidentes','epi','plantas','locais','movs','artinfo','equip','usos','conversas','formacoes','cargos','escala','turmas')
    else false end;
$$;
create or replace function public.pode_escrever(papel text, col text) returns boolean language sql immutable set search_path = '' as $$
  select case papel
    when 'dono' then true when 'escritorio' then true
    when 'encarregado' then col in ('obras','horas','ausencias','tarefas','diario','verificacoes','modelos','defeitos','pedidos','incidentes','epi','plantas','extras','compras','locais','movs','artinfo','equip','usos','licencas','conversas','formacoes','escala','turmas','atas','externos','residuos')
    when 'obra' then col in ('horas','ausencias','tarefas','diario','verificacoes','defeitos','pedidos','incidentes','movs','usos','conversas')
    else false end;
$$;
-- Campos com valores ou dados pessoais, por coleção. Quem não é da gestão só os vê se o cargo os tiver em «mostra» (por exemplo «obras.venda»).
create or replace function public.campos_ocultos(col text) returns text[] language sql immutable set search_path = '' as $$
  select case col
    when 'equipa' then array['custoH','docs','fich','notas','vinculo','admissao','fimContrato','salario','subAlim','nif','niss','cc','nasc','morada','iban','exame','emerg','conta']
    when 'horas' then array['custoH','acr'] when 'ausencias' then array['notas','fotos']
    when 'obras' then array['limite','valor'] when 'movs' then array['custo'] when 'usos' then array['custo','custoH']
    when 'equip' then array['custoH','compraV','compraD'] when 'artigos' then array['custo']
    when 'extras' then array['custo','venda'] when 'subs' then array['valor','ret','fich'] when 'contratos' then array['valor']
    when 'tarefas' then array['valor'] when 'pedidos' then array['custoE'] when 'clientes' then array['nif','notas','tabela','etiquetas']
    when 'fornecedores' then array['nif','notas','docs','fich','nota10'] when 'escolhas' then array['verba','preco','opcoes']
    when 'config' then array['margem','iban','nib','email','caixa'] when 'documentos' then array['notas'] else array[]::text[] end;
$$;
create or replace function public.campos_ocultos_linha(col text) returns text[] language sql immutable set search_path = '' as $$
  select case col when 'obras' then array['venda','custo'] when 'compras' then array['preco'] when 'equip' then array['custo'] else array[]::text[] end;
$$;
create or replace function public.lista_de(col text) returns text language sql immutable set search_path = '' as $$
  select case col when 'obras' then 'fases' when 'compras' then 'linhas' when 'equip' then 'historico' end;
$$;
drop function if exists public.esconder(text, jsonb); drop function if exists public.repor_ocultos(text, jsonb, jsonb);
create or replace function public.faltam(col text, campos text[], mostra jsonb) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(k), '{}') from unnest(campos) k where not coalesce(mostra ? (col || '.' || k), false);
$$;
create or replace function public.esconder(col text, d jsonb, mostra jsonb default '[]') returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := d - public.faltam(col, public.campos_ocultos(col), mostra); l text := public.lista_de(col); kl text[] := public.faltam(col, public.campos_ocultos_linha(col), mostra);
begin
  if l is not null and kl <> '{}' and jsonb_typeof(r -> l) = 'array' then
    r := jsonb_set(r, array[l], coalesce((select jsonb_agg(case when jsonb_typeof(x) = 'object' then x - kl else x end order by n) from jsonb_array_elements(r -> l) with ordinality t(x, n)), '[]'::jsonb));
  end if;
  return r;
end $$;
-- Junta ao que a pessoa gravou os campos que ela não viu.
create or replace function public.repor_ocultos(col text, novo jsonb, velho jsonb, mostra jsonb default '[]') returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := public.esconder(col, novo, mostra); l text := public.lista_de(col); k text; kl text[] := public.faltam(col, public.campos_ocultos_linha(col), mostra);
begin
  if velho is null then return r; end if;
  foreach k in array public.faltam(col, public.campos_ocultos(col), mostra) loop
    if velho ? k then r := r || jsonb_build_object(k, velho -> k); end if;
  end loop;
  if l is not null and kl <> '{}' and jsonb_typeof(r -> l) = 'array' and jsonb_typeof(velho -> l) = 'array' then
    r := jsonb_set(r, array[l], coalesce((
      select jsonb_agg(case when v.x is null then t.x else t.x || coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(v.x) e where e.key = any (kl)), '{}'::jsonb) end order by t.n)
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
-- Como a pessoa trata uma coleção: 'tudo' (gestão), 'encarregado' (gere), 'obra' (regista o seu) ou nada.
create or replace function public.modo_de(a jsonb, col text) returns text language sql immutable set search_path = '' as $$
  select case when a ->> 'papel' in ('dono', 'escritorio') then case when col = 'cargos' and a ->> 'papel' <> 'dono' then null else 'tudo' end
    when a -> 's' is null then case when public.pode_escrever(a ->> 'papel', col) then a ->> 'papel' end
    when col = 'cargos' then null when a -> 's' -> 'gere' ? col then 'encarregado' when a -> 's' -> 'regista' ? col then 'obra' end;
$$;
-- Se um registo é visível: a coleção tem de ser permitida e, conforme o cargo, só os seus registos ou só os das suas obras.
create or replace function public.visivel(a jsonb, col text, i text, d jsonb, autor uuid) returns boolean language sql stable set search_path = '' as $$
  select case when a ->> 'papel' in ('dono', 'escritorio') then true
    when a -> 's' is null then public.pode_ler(a ->> 'papel', col) and public.e_seu(a ->> 'papel', a ->> 'trab', col, d, autor) and (col <> 'config' or i = 'empresa')
    else coalesce(a -> 's' -> 'le' ? col, false)
      and public.e_seu(case when a -> 's' -> 'propria' ? col then 'obra' else 'encarregado' end, a ->> 'trab', col, d, autor)
      and (col <> 'config' or i = 'empresa' or coalesce(a -> 's' ->> 'cfg', '') <> '')
      and (col <> 'contas' or not coalesce((a -> 's' ->> 'contasObra')::boolean, false) or (d ->> 'tipo' = 'pagar' and coalesce(d ->> 'obra', '') <> ''))
      and (a -> 'o' is null or case col when 'obras' then a -> 'o' ? i when 'projetos' then a -> 'p' ? i or autor = (select auth.uid()) when 'clientes' then a -> 'c' ? i or autor = (select auth.uid())
        else case when coalesce(d ->> 'obra', '') = '' then col not in ('orcamentos', 'oportunidades', 'contas', 'compras', 'autos') or autor = (select auth.uid()) else a -> 'o' ? (d ->> 'obra') end end) end;
$$;

-- ---------- sincronização ----------
create or replace function public.puxar(emp uuid, desde timestamptz default null, saltar int default 0)
returns table (colecao text, id text, dados jsonb, atualizado timestamptz, apagado boolean, servidor_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare a jsonb := public.acesso_de(emp, auth.uid()); tudo boolean; mostra jsonb;
begin
  if a is null then raise exception 'Sem acesso a esta empresa.' using errcode = '42501'; end if;
  tudo := a ->> 'papel' in ('dono', 'escritorio'); mostra := coalesce(a -> 's' -> 'mostra', '[]');
  return query
    select r.colecao, r.id, case when r.apagado then '{}'::jsonb when tudo then r.dados else public.esconder(r.colecao, r.dados, mostra) end, r.atualizado, r.apagado, r.servidor_em
    from public.registos r
    where r.empresa_id = emp and (desde is null or r.servidor_em > desde)
      and (tudo or case when r.apagado then coalesce(a -> 's' -> 'le' ? r.colecao, public.pode_ler(a ->> 'papel', r.colecao)) else public.visivel(a, r.colecao, r.id, r.dados, r.criado_por) end)
    order by r.servidor_em, r.colecao, r.id limit 1000 offset greatest(saltar, 0);
end $$;

-- Recebe [{colecao, id, dados, atualizado, apagado}]. Vence a alteração mais recente. Devolve o que não foi aceite.
create or replace function public.empurrar(emp uuid, linhas jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a jsonb; md text; ve jsonb; aprova boolean; eu uuid := auth.uid(); l jsonb; v public.registos; d jsonb; c text; i text; ts timestamptz; ap boolean; recusas jsonb := '[]'::jsonb; mau text;
begin
  a := public.acesso_de(emp, eu);
  if a is null then raise exception 'Sem acesso a esta empresa.' using errcode = '42501'; end if;
  ve := coalesce(a -> 's' -> 'mostra', '[]'); aprova := case when a -> 's' is null then a ->> 'papel' <> 'obra' else coalesce((a -> 's' ->> 'aprova')::boolean, false) end;
  if jsonb_typeof(linhas) <> 'array' or jsonb_array_length(linhas) > 500 then raise exception 'Pedido inválido.'; end if;
  for l in select x from jsonb_array_elements(linhas) x order by x ->> 'colecao', x ->> 'id' loop
    c := l ->> 'colecao'; i := l ->> 'id'; d := coalesce(l -> 'dados', '{}'::jsonb); ap := coalesce((l ->> 'apagado')::boolean, false); mau := null; v := null; md := public.modo_de(a, c);
    ts := least((l ->> 'atualizado')::timestamptz, now() + interval '2 minutes');
    if md is null or jsonb_typeof(d) <> 'object' then mau := 'sem permissão';
    else
      select * into v from public.registos r where r.empresa_id = emp and r.colecao = c and r.id = i for update;
      if v.id is not null and v.atualizado > ts then continue; end if;
      if c = 'cargos' and ap and (exists (select 1 from public.membros m where m.empresa_id = emp and m.cargo = i) or exists (select 1 from public.convites m where m.empresa_id = emp and m.cargo = i)) then mau := 'há pessoas com este cargo'; end if;
      if md <> 'tudo' then
        if v.id is not null and not v.apagado and not public.visivel(a, c, i, v.dados, v.criado_por) then mau := 'sem permissão';
        elsif v.id is not null and not v.apagado and not public.e_seu(md, a ->> 'trab', c, v.dados, v.criado_por) then mau := 'sem permissão';
        elsif not ap and not public.e_seu(md, a ->> 'trab', c, d, coalesce(v.criado_por, eu)) then mau := 'só pode registar para si';
        elsif not ap and a -> 'o' is not null and c not in ('obras', 'projetos', 'clientes') and coalesce(d ->> 'obra', '') <> '' and not a -> 'o' ? (d ->> 'obra') then mau := 'essa obra não é sua';
        elsif c = 'config' and ((i = 'empresa' and coalesce(a -> 's' ->> 'cfg', '') <> 'tudo') or (i <> 'empresa' and coalesce(a -> 's' ->> 'cfg', '') = '')) then mau := 'sem permissão';
        elsif c = 'contas' and coalesce((a -> 's' ->> 'contasObra')::boolean, false) then mau := 'sem permissão';
        elsif md = 'obra' and c = 'tarefas' and v.id is null then mau := 'sem permissão';
        elsif md = 'obra' and ap and v.criado_por is distinct from eu then mau := 'só pode apagar o que criou';
        elsif c = 'horas' and not aprova and v.id is not null and not v.apagado and coalesce(v.dados ->> 'ok', '') not in ('', 'false') then mau := 'estas horas já foram aprovadas';
        elsif not ap then
          d := public.repor_ocultos(c, d, case when v.id is null or v.apagado then null else v.dados end, ve);
          if md = 'obra' and c = 'ausencias' and (v.id is null or v.apagado or v.dados ->> 'estado' = 'Pedida') then d := d || '{"estado":"Pedida"}'::jsonb;
          elsif md = 'obra' and c = 'ausencias' then mau := 'esta ausência já foi decidida';
          elsif c = 'ausencias' and not aprova and v.id is not null and not v.apagado and v.dados ->> 'estado' = 'Aprovada' then mau := 'esta ausência já foi decidida';
          elsif c = 'ausencias' and not aprova and d ->> 'estado' is distinct from v.dados ->> 'estado' then d := d || jsonb_build_object('estado', case when v.id is null or v.apagado then 'Pedida' else v.dados ->> 'estado' end); end if;
          if c = 'horas' and not aprova then d := d - array['ok', 'okPor', 'okEm']; end if;
          if c = 'horas' and not ve ? 'equipa.custoH' and (v.id is null or v.apagado or v.dados ->> 'trab' is distinct from d ->> 'trab') then
            d := d || jsonb_build_object('custoH', (select e.dados -> 'custoH' from public.registos e where e.empresa_id = emp and e.colecao = 'equipa' and e.id = d ->> 'trab' and not e.apagado));
          end if;
          if c in ('movs', 'usos') and not ve ? (c || '.custo') and (v.id is null or v.apagado) then d := d || '{"semCusto":true}'::jsonb; end if;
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

-- ---------- histórico ----------
-- Quem criou, mudou, apagou ou recuperou cada registo. Guarda só os campos que mudaram, durante 180 dias.
create table if not exists public.historico (
  n bigint generated always as identity primary key,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  colecao text not null, id text not null,
  acao text not null check (acao in ('criou', 'mudou', 'apagou', 'recuperou')),
  quem uuid, em timestamptz not null default clock_timestamp(),
  campos jsonb not null default '{}'::jsonb
);
create index if not exists historico_empresa on public.historico (empresa_id, n desc);
create index if not exists historico_registo on public.historico (empresa_id, colecao, id, n desc);
create or replace function public.campos_mudados(velho jsonb, novo jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, jsonb_build_array(
      case when pg_column_size(velho -> k) > 4000 then '"…"'::jsonb else velho -> k end, case when pg_column_size(novo -> k) > 4000 then '"…"'::jsonb else novo -> k end)), '{}')
  from (select jsonb_object_keys(velho || novo) as k) x where velho -> k is distinct from novo -> k and k not in ('id', 'exemplo');
$$;
create or replace function public.anotar() returns trigger language plpgsql security definer set search_path = '' as $$
declare a text; m jsonb := '{}'; u public.historico;
begin
  if new.colecao in ('feitas', 'mensagens') then return null; end if;
  if tg_op = 'INSERT' then if new.apagado then return null; end if; a := 'criou';
  elsif new.apagado and not old.apagado then a := 'apagou';
  elsif new.apagado then return null;
  elsif old.apagado then a := 'recuperou';
  else
    m := public.campos_mudados(old.dados, new.dados); if m = '{}'::jsonb then return null; end if; a := 'mudou';
    -- várias gravações seguidas da mesma pessoa no mesmo registo contam como uma
    select * into u from public.historico h where h.empresa_id = new.empresa_id and h.colecao = new.colecao and h.id = new.id order by h.n desc limit 1;
    if u.n is not null and u.quem is not distinct from new.alterado_por and u.em > clock_timestamp() - interval '10 minutes' and u.acao in ('criou', 'mudou') then
      if u.acao = 'mudou' then update public.historico h set em = clock_timestamp(), campos = u.campos || (select coalesce(jsonb_object_agg(e.key, case when u.campos ? e.key then jsonb_build_array(u.campos -> e.key -> 0, e.value -> 1) else e.value end), '{}') from jsonb_each(m) e) where h.n = u.n; end if;
      return null;
    end if;
  end if;
  insert into public.historico (empresa_id, colecao, id, acao, quem, campos) values (new.empresa_id, new.colecao, new.id, a, new.alterado_por, m);
  if random() < 0.02 then delete from public.historico h where h.empresa_id = new.empresa_id and h.em < now() - interval '180 days'; end if;
  return null;
end $$;
drop trigger if exists registos_anotar on public.registos;
create trigger registos_anotar after insert or update on public.registos for each row execute function public.anotar();
-- Só a gestão o lê. «antes» é o último número já lido, para pedir a página seguinte.
create or replace function public.ver_historico(emp uuid, col text default null, reg text default null, antes bigint default null)
returns table (n bigint, colecao text, id text, acao text, quem uuid, email text, trab text, em timestamptz, campos jsonb, dados jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.ve_tudo(emp) then raise exception 'Só a gestão vê o histórico.' using errcode = '42501'; end if;
  return query select h.n, h.colecao, h.id, h.acao, h.quem, m.email, m.trab, h.em, h.campos, r.dados
    from public.historico h left join public.membros m on m.empresa_id = emp and m.user_id = h.quem left join public.registos r on r.empresa_id = emp and r.colecao = h.colecao and r.id = h.id
    where h.empresa_id = emp and (col is null or h.colecao = col) and (reg is null or h.id = reg) and (antes is null or h.n < antes) order by h.n desc limit 100;
end $$;
create or replace function public.ver_apagados(emp uuid) returns table (colecao text, id text, dados jsonb, em timestamptz, email text, trab text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.ve_tudo(emp) then raise exception 'Só a gestão vê o que foi apagado.' using errcode = '42501'; end if;
  return query select r.colecao, r.id, r.dados, r.servidor_em, m.email, m.trab from public.registos r left join public.membros m on m.empresa_id = emp and m.user_id = r.alterado_por
    where r.empresa_id = emp and r.apagado and r.dados <> '{}'::jsonb and r.colecao not in ('feitas', 'mensagens', 'config') and (r.colecao <> 'cargos' or public.papel_em(emp) = 'dono') order by r.servidor_em desc limit 300;
end $$;
-- Apagar de vez: o conteúdo desaparece da base e do histórico. Só o dono, e só o que já estava apagado.
create or replace function public.limpar_apagado(emp uuid, col text, reg text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_dono(emp);
  update public.registos r set dados = '{}'::jsonb where r.empresa_id = emp and r.colecao = col and r.id = reg and r.apagado; if not found then raise exception 'Este registo não está apagado.'; end if;
  delete from public.historico h where h.empresa_id = emp and h.colecao = col and h.id = reg;
end $$;

-- O acesso atual de quem pede. «marca» muda quando muda a função, o cargo ou a lista das suas obras: a aplicação volta então a ler tudo.
create or replace function public.estado_acesso(emp uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select (a - array['o', 'p', 'c', 's']) || jsonb_build_object('marca', md5(a::text)) from public.acesso_de(emp, auth.uid()) a where a is not null;
$$;

-- ---------- empresas, equipa e convites ----------
drop function if exists public.minhas_empresas();
create or replace function public.minhas_empresas() returns table (id uuid, nome text, papel text, trab text, cargo text, perms jsonb, marca text)
language plpgsql security definer set search_path = '' as $$
declare u record;
begin
  select a.id, lower(a.email) as email, a.email_confirmed_at into u from auth.users a where a.id = auth.uid();
  if u.id is null then raise exception 'Entre primeiro na sua conta.' using errcode = '42501'; end if;
  -- aceita os convites feitos a este email, que tem de estar confirmado
  if u.email_confirmed_at is not null then
    insert into public.membros (empresa_id, user_id, email, papel, trab, cargo) select c.empresa_id, u.id, u.email, c.papel, c.trab, c.cargo from public.convites c where c.email = u.email on conflict do nothing;
    delete from public.convites c where c.email = u.email;
  end if;
  return query select e.id, e.nome, m.papel, m.trab, x.s ->> 'cargo', x.s -> 'perms', x.s ->> 'marca' from public.membros m join public.empresas e on e.id = m.empresa_id cross join lateral (select public.estado_acesso(e.id) as s) x where m.user_id = u.id order by e.criado_em;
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
drop function if exists public.convidar(uuid, text, text, text); drop function if exists public.mudar_membro(uuid, uuid, text, text);
-- Quem tem cargo fica com a função de base mais baixa: se o cargo faltar, a pessoa não ganha acesso a mais nada.
create or replace function public.cargo_certo(emp uuid, papel_novo text, cargo_novo text) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(cargo_novo, '') = '' or papel_novo in ('dono', 'escritorio') then return null; end if;
  if not exists (select 1 from public.registos r where r.empresa_id = emp and r.colecao = 'cargos' and r.id = cargo_novo and not r.apagado and jsonb_typeof(r.dados -> 's') = 'object') then raise exception 'Esse cargo não existe nesta empresa.'; end if;
  return cargo_novo;
end $$;
create or replace function public.convidar(emp uuid, email_novo text, papel_novo text, trab_novo text default null, cargo_novo text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_dono(emp);
  if exists (select 1 from public.membros m where m.empresa_id = emp and m.email = lower(btrim(email_novo))) then raise exception 'Essa pessoa já tem acesso.'; end if;
  if (select count(*) from public.convites c where c.empresa_id = emp) >= 200 then raise exception 'Há demasiados convites por aceitar.'; end if;
  cargo_novo := public.cargo_certo(emp, papel_novo, cargo_novo);
  insert into public.convites (empresa_id, email, papel, trab, cargo) values (emp, lower(btrim(email_novo)), case when cargo_novo is null then papel_novo else 'obra' end, nullif(trab_novo, ''), cargo_novo)
  on conflict (empresa_id, email) do update set papel = excluded.papel, trab = excluded.trab, cargo = excluded.cargo;
end $$;
create or replace function public.mudar_membro(emp uuid, alvo uuid, papel_novo text, trab_novo text default null, cargo_novo text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.empresas e where e.id = emp for update;
  if papel_novo is null and alvo = auth.uid() then null; else perform public.exigir_dono(emp); end if;
  if papel_novo is distinct from 'dono' and exists (select 1 from public.membros m where m.empresa_id = emp and m.user_id = alvo and m.papel = 'dono')
     and (select count(*) from public.membros m where m.empresa_id = emp and m.papel = 'dono') <= 1 then raise exception 'A empresa tem de ficar com pelo menos um dono.'; end if;
  if papel_novo is null then delete from public.membros m where m.empresa_id = emp and m.user_id = alvo;
  else cargo_novo := public.cargo_certo(emp, papel_novo, cargo_novo); update public.membros m set papel = case when cargo_novo is null then papel_novo else 'obra' end, trab = nullif(trab_novo, ''), cargo = cargo_novo where m.empresa_id = emp and m.user_id = alvo; end if;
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

-- ---------- documentos fiscais ----------
-- Séries, documentos numerados e assinados, anulações, impressões e registo de atos. Só o servidor (servidor/fiscal.mjs) lá escreve:
-- não há permissões para mais ninguém, e a própria base recusa mudar ou apagar um documento emitido (Despacho 8632/2014, 1.9 e 1.11).
create table if not exists public.fiscal_series (
  id uuid primary key default gen_random_uuid(), empresa_id uuid not null references public.empresas (id) on delete cascade,
  tipo text not null, serie text not null check (serie ~ '^[A-Z0-9]{1,20}$'), modo text not null check (modo in ('N', 'F', 'M', 'R')), ano int not null,
  codigo text check (codigo ~ '^[A-Z0-9]{8,20}$'), inicio date not null default current_date, ativa boolean not null default true,
  ultimo int not null default 0, ultimo_hash text not null default '', ultima_data date, ultima_entrada text, criada_em timestamptz not null default now(), criada_por uuid,
  unique (empresa_id, tipo, serie)
);
alter table public.fiscal_series add column if not exists caixa boolean not null default false;
create table if not exists public.fiscal_docs (
  n bigint generated always as identity primary key, id uuid not null unique default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade, serie_id uuid not null references public.fiscal_series (id),
  tipo text not null, fam text not null, modo text not null, num text not null, numero int not null, data date not null, entrada text not null,
  total numeric(14, 2) not null, hash text not null, controlo text not null, chave int not null, cert int not null, cliente text, autor uuid not null, dados jsonb not null,
  emitido_em timestamptz not null default clock_timestamp(), unique (empresa_id, num), unique (serie_id, numero)
);
create index if not exists fiscal_docs_data on public.fiscal_docs (empresa_id, modo, data);
create index if not exists fiscal_docs_cliente on public.fiscal_docs (empresa_id, cliente);
create table if not exists public.fiscal_anulados (doc uuid primary key references public.fiscal_docs (id) on delete cascade, em text not null, motivo text not null check (length(motivo) between 3 and 50), autor uuid not null, autor_cod text not null);
create table if not exists public.fiscal_ligacoes (doc uuid not null references public.fiscal_docs (id) on delete cascade, alvo uuid not null references public.fiscal_docs (id) on delete cascade, papel text not null check (papel in ('fatura', 'retifica', 'recebe')), valor numeric(14, 2), primary key (doc, alvo, papel));
alter table public.fiscal_ligacoes drop constraint if exists fiscal_ligacoes_papel_check; alter table public.fiscal_ligacoes add constraint fiscal_ligacoes_papel_check check (papel in ('fatura', 'origem', 'retifica', 'recebe'));
create index if not exists fiscal_ligacoes_alvo on public.fiscal_ligacoes (alvo);
create table if not exists public.fiscal_impressoes (n bigint generated always as identity primary key, doc uuid not null references public.fiscal_docs (id) on delete cascade, em timestamptz not null default clock_timestamp(), autor uuid not null);
create index if not exists fiscal_impressoes_doc on public.fiscal_impressoes (doc);
create table if not exists public.fiscal_at (n bigint generated always as identity primary key, doc uuid not null references public.fiscal_docs (id) on delete cascade, codigo text not null check (codigo ~ '^[A-Za-z0-9-]{4,200}$'), em timestamptz not null default clock_timestamp(), autor uuid not null);
create index if not exists fiscal_at_doc on public.fiscal_at (doc, n desc);
create table if not exists public.fiscal_atos (n bigint generated always as identity primary key, empresa_id uuid not null references public.empresas (id) on delete cascade, em timestamptz not null default clock_timestamp(), autor uuid, ato text not null, dados jsonb not null default '{}'::jsonb);
create index if not exists fiscal_atos_empresa on public.fiscal_atos (empresa_id, n desc);
create or replace function public.fiscal_imovel() returns trigger language plpgsql security definer set search_path = '' as $$
declare verdade boolean;
begin
  if tg_op = 'UPDATE' then raise exception 'Um documento emitido não se altera.'; end if;
  if tg_table_name = 'fiscal_docs' then verdade := old.modo <> 'F';
  elsif tg_table_name = 'fiscal_series' then verdade := old.modo <> 'F' and old.ultimo > 0;
  elsif tg_table_name = 'fiscal_atos' then verdade := exists (select 1 from public.fiscal_docs d where d.empresa_id = old.empresa_id and d.modo <> 'F');
  else verdade := exists (select 1 from public.fiscal_docs d where d.id = old.doc and d.modo <> 'F'); end if;
  if verdade then raise exception 'Esta empresa tem documentos fiscais emitidos, que a lei obriga a guardar: não podem ser apagados.'; end if;
  return old;
end $$;
-- De uma série só mudam o contador, o código enquanto não houver documentos, e o fecho.
create or replace function public.fiscal_serie_guarda() returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.id, new.empresa_id, new.tipo, new.serie, new.modo, new.ano, new.caixa) is distinct from (old.id, old.empresa_id, old.tipo, old.serie, old.modo, old.ano, old.caixa) then raise exception 'Uma série não muda de tipo nem de nome.'; end if;
  if old.ultimo > 0 and new.codigo is distinct from old.codigo then raise exception 'A série já tem documentos: o código de validação não muda.'; end if;
  if new.ultimo not in (old.ultimo, old.ultimo + 1) then raise exception 'A numeração tem de ser seguida.'; end if;
  if not old.ativa and (new.ativa or new.ultimo <> old.ultimo) then raise exception 'Uma série fechada não volta a abrir.'; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['fiscal_docs', 'fiscal_anulados', 'fiscal_ligacoes', 'fiscal_impressoes', 'fiscal_at', 'fiscal_atos'] loop
    execute format('drop trigger if exists imovel on public.%I', t); execute format('create trigger imovel before update or delete on public.%I for each row execute function public.fiscal_imovel()', t);
  end loop;
  foreach t in array array['fiscal_series', 'fiscal_docs', 'fiscal_anulados', 'fiscal_ligacoes', 'fiscal_impressoes', 'fiscal_at', 'fiscal_atos'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
drop trigger if exists guarda on public.fiscal_series; create trigger guarda before update on public.fiscal_series for each row execute function public.fiscal_serie_guarda();
drop trigger if exists imovel on public.fiscal_series; create trigger imovel before delete on public.fiscal_series for each row execute function public.fiscal_imovel();
-- Um cliente com documentos emitidos não perde o NIF nem a ficha, e sem NIF não muda de nome (Despacho 8632/2014, 3.3).
create or replace function public.fiscal_cliente() returns trigger language plpgsql security definer set search_path = '' as $$
declare v text := coalesce(old.dados ->> 'nif', '');
begin
  if new.colecao <> 'clientes' or not exists (select 1 from public.fiscal_docs d where d.empresa_id = new.empresa_id and d.cliente = new.id and d.modo <> 'F') then return new; end if;
  if new.apagado or new.dados = '{}'::jsonb then new.apagado := old.apagado; new.dados := old.dados; end if;
  if v not in ('', '999999990') and new.dados ->> 'nif' is distinct from v then new.dados := jsonb_set(new.dados, '{nif}', to_jsonb(v)); end if;
  if v in ('', '999999990') and coalesce(new.dados ->> 'nif', '') in ('', '999999990') then new.dados := jsonb_set(new.dados, '{nome}', old.dados -> 'nome'); end if;
  return new;
end $$;
drop trigger if exists fiscal_cliente on public.registos; create trigger fiscal_cliente before update on public.registos for each row when (new.colecao = 'clientes') execute function public.fiscal_cliente();

-- ---------- segurança por linha ----------
alter table public.empresas enable row level security;
alter table public.membros enable row level security;
alter table public.convites enable row level security;
alter table public.registos enable row level security;
alter table public.partilhas enable row level security;
alter table public.respostas enable row level security;
alter table public.historico enable row level security;
revoke all on public.historico from anon, authenticated;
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
drop policy if exists par_ler on public.partilhas; create policy par_ler on public.partilhas for select to authenticated using (public.pode_partilhar(empresa_id));
drop policy if exists par_criar on public.partilhas; create policy par_criar on public.partilhas for insert to authenticated with check (public.pode_partilhar(empresa_id));
drop policy if exists par_mudar on public.partilhas; create policy par_mudar on public.partilhas for update to authenticated using (public.pode_partilhar(empresa_id)) with check (public.pode_partilhar(empresa_id));
drop policy if exists par_apagar on public.partilhas; create policy par_apagar on public.partilhas for delete to authenticated using (public.pode_partilhar(empresa_id));
drop policy if exists res_ler on public.respostas; create policy res_ler on public.respostas for select to authenticated using (public.ve_tudo(empresa_id));
drop policy if exists res_mudar on public.respostas; create policy res_mudar on public.respostas for update to authenticated using (public.ve_tudo(empresa_id)) with check (public.ve_tudo(empresa_id));

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.papel_em(uuid), public.ve_tudo(uuid), public.uuid_ou_nulo(text), public.puxar(uuid, timestamptz, int), public.empurrar(uuid, jsonb), public.ver_historico(uuid, text, text, bigint), public.ver_apagados(uuid), public.limpar_apagado(uuid, text, text),
  public.minhas_empresas(), public.criar_empresa(text), public.estado_acesso(uuid), public.ve_zona(uuid, text), public.pode_partilhar(uuid), public.convidar(uuid, text, text, text, text), public.mudar_membro(uuid, uuid, text, text, text), public.apagar_empresa(uuid, text) to authenticated;
grant execute on function public.abrir_partilha(text), public.responder_partilha(text, jsonb) to anon, authenticated;

-- ---------- ficheiros: anexos/<empresa>/<obra|escritorio|pessoal>/<ficheiro> ----------
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('anexos', 'anexos', false, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
    on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
    drop policy if exists cdr_anexos_ler on storage.objects;
    create policy cdr_anexos_ler on storage.objects for select to authenticated using (bucket_id = 'anexos' and public.ve_zona(public.uuid_ou_nulo((storage.foldername(name))[1]), (storage.foldername(name))[2]));
    drop policy if exists cdr_anexos_criar on storage.objects;
    create policy cdr_anexos_criar on storage.objects for insert to authenticated with check (bucket_id = 'anexos' and public.ve_zona(public.uuid_ou_nulo((storage.foldername(name))[1]), (storage.foldername(name))[2]));
    drop policy if exists cdr_anexos_apagar on storage.objects;
    create policy cdr_anexos_apagar on storage.objects for delete to authenticated using (bucket_id = 'anexos' and public.ve_tudo(public.uuid_ou_nulo((storage.foldername(name))[1])));
  end if;
end $$;

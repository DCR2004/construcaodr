\set ON_ERROR_STOP on
\set VERBOSITY terse
-- Várias pessoas na mesma empresa, cada uma com o seu cargo. Os cargos são os que vêm prontos em permissoes.js.
create function pg_temp.ok(c boolean, t text) returns text language plpgsql as $$ begin if c is not true then raise exception 'FALHOU: %', t; end if; return 'ok   ' || t; end $$;
create function pg_temp.falha(q text, t text) returns text language plpgsql as $$ begin begin execute q; exception when others then return 'ok   ' || t || ' (' || sqlerrm || ')'; end; raise exception 'FALHOU, devia ser recusado: %', t; end $$;
create function pg_temp.sou(n int) returns void language sql as $$ select set_config('t.uid', '00000000-0000-0000-0000-0000000001' || n, false); $$;
create table e_ (e uuid); grant all on e_ to authenticated;
create function pg_temp.ve(c text) returns bigint language sql as $$ select count(*) from public.puxar((select e from e_)) where colecao = c and not apagado $$;
create function pg_temp.dados(c text, i text) returns jsonb language sql as $$ select dados from public.puxar((select e from e_)) where colecao = c and id = i $$;
create function pg_temp.grava(c text, i text, d jsonb, dia int default 2, ap boolean default false) returns text language sql as $$ select coalesce(public.empurrar((select e from e_), jsonb_build_array(jsonb_build_object('colecao', c, 'id', i, 'dados', d, 'apagado', ap, 'atualizado', '2026-02-' || lpad(dia::text, 2, '0') || 'T10:00:00Z'))) -> 0 ->> 'motivo', 'aceite') $$;
grant execute on all functions in schema pg_temp to authenticated;
insert into auth.users (id, email, email_confirmed_at) select ('00000000-0000-0000-0000-0000000001' || n)::uuid, 'p' || n || '@x.pt', now() from generate_series(10, 16) n;
set role authenticated;
select pg_temp.sou(10); insert into e_ select public.criar_empresa('Empresa B');
select pg_temp.ok(public.empurrar((select e from e_), (select jsonb_agg(jsonb_build_object('colecao', 'cargos', 'id', c ->> 'id', 'dados', c, 'atualizado', '2026-01-01T10:00:00Z')) from k_, jsonb_array_elements(j) c)) = '[]', 'todos os cargos prontos ficam guardados');
select pg_temp.ok(public.empurrar((select e from e_), '[
 {"colecao":"equipa","id":"w1","dados":{"nome":"Ana","custoH":15,"salario":1100,"nif":"1","telefone":"9"},"atualizado":"2026-01-01T10:00:00Z"},{"colecao":"equipa","id":"w2","dados":{"nome":"Rui","custoH":20},"atualizado":"2026-01-01T10:00:00Z"},
 {"colecao":"obras","id":"b1","dados":{"titulo":"Casa","limite":1000,"equipa":["w1"],"cliente":"c1","fases":[{"k":"a","venda":5,"custo":3}]},"atualizado":"2026-01-01T10:00:00Z"},{"colecao":"obras","id":"b2","dados":{"titulo":"Loja","cliente":"c2","fases":[]},"atualizado":"2026-01-01T10:00:00Z"},
 {"colecao":"clientes","id":"c1","dados":{"nome":"C1"},"atualizado":"2026-01-01T10:00:00Z"},{"colecao":"clientes","id":"c2","dados":{"nome":"C2"},"atualizado":"2026-01-01T10:00:00Z"},
 {"colecao":"contas","id":"k1","dados":{"tipo":"pagar","obra":"b1","valor":10},"atualizado":"2026-01-01T10:00:00Z"},{"colecao":"contas","id":"k2","dados":{"tipo":"receber","valor":20},"atualizado":"2026-01-01T10:00:00Z"},
 {"colecao":"orcamentos","id":"o1","dados":{"titulo":"O"},"atualizado":"2026-01-01T10:00:00Z"},
 {"colecao":"horas","id":"h1","dados":{"trab":"w1","obra":"b1","h":8,"custoH":15},"atualizado":"2026-01-01T10:00:00Z"},{"colecao":"horas","id":"h2","dados":{"trab":"w2","obra":"b2","h":8,"custoH":20},"atualizado":"2026-01-01T10:00:00Z"},
 {"colecao":"escala","id":"s2","dados":{"trab":"w2","obra":"b2","data":"2026-01-05"},"atualizado":"2026-01-01T10:00:00Z"}]') = '[]', 'dono cria a empresa');
select public.convidar((select e from e_), 'p11@x.pt', 'obra', null, 'c-fin'), public.convidar((select e from e_), 'p12@x.pt', 'obra', 'w1', 'c-of-ele'), public.convidar((select e from e_), 'p13@x.pt', 'obra', null, 'c-eele'), public.convidar((select e from e_), 'p14@x.pt', 'encarregado', 'w1', 'c-enc'), public.convidar((select e from e_), 'p15@x.pt', 'encarregado', 'w2'), public.convidar((select e from e_), 'p16@x.pt', 'obra', null, 'c-rh');
select pg_temp.falha('select public.convidar((select e from e_), ''z@x.pt'', ''obra'', null, ''nao-existe'')', 'não se convida com um cargo que não existe');
select pg_temp.ok(pg_temp.grava('cargos', 'c-fin', '{}', 3, true) = 'há pessoas com este cargo', 'cargo em uso não se apaga');
-- gestão financeira
select pg_temp.sou(11); select pg_temp.ok((select cargo from public.minhas_empresas()) = 'c-fin', 'gestão financeira entra com o seu cargo');
select pg_temp.ok(pg_temp.ve('contas') = 2 and pg_temp.ve('orcamentos') = 1 and pg_temp.dados('obras', 'b1') ->> 'limite' = '1000', 'vê contas, orçamentos e custos das obras');
select pg_temp.ok(not pg_temp.dados('equipa', 'w1') ? 'salario' and not pg_temp.dados('equipa', 'w1') ? 'nif', 'não vê salários nem dados pessoais');
select pg_temp.ok(pg_temp.grava('contas', 'k3', '{"tipo":"pagar","valor":5}') = 'aceite' and pg_temp.grava('obras', 'b1', '{"titulo":"X"}') = 'sem permissão' and pg_temp.grava('orcamentos', 'o1', '{}') = 'sem permissão', 'grava contas, mas não muda obras nem orçamentos');
select pg_temp.ok(pg_temp.grava('cargos', 'c-fin', '{"s":{"le":["tudo"]}}') = 'sem permissão', 'ninguém muda o seu próprio cargo'); select pg_temp.falha('select public.mudar_membro((select e from e_), auth.uid(), ''dono'')', 'nem se promove');
-- eletricista
select pg_temp.sou(12); select count(*) from public.minhas_empresas();
select pg_temp.ok(pg_temp.ve('contas') + pg_temp.ve('orcamentos') = 0 and not pg_temp.dados('obras', 'b1') ? 'limite' and pg_temp.dados('obras', 'b1') -> 'fases' = '[{"k":"a"}]', 'eletricista não vê contas, orçamentos nem valores');
select pg_temp.ok(pg_temp.ve('horas') = 1 and not pg_temp.dados('horas', 'h1') ? 'custoH', 'só vê as suas horas, sem o custo');
select pg_temp.ok(pg_temp.grava('horas', 'h9', '{"trab":"w1","obra":"b1","h":4,"ok":true}') = 'aceite' and not pg_temp.dados('horas', 'h9') ? 'ok', 'regista as suas horas, mas não as aprova');
select pg_temp.ok(pg_temp.grava('horas', 'h8', '{"trab":"w2","h":4}') = 'só pode registar para si' and pg_temp.grava('escala', 's1', '{"trab":"w1","obra":"b1"}') = 'sem permissão', 'não regista pelos outros nem muda a escala');
select pg_temp.ok(pg_temp.grava('ausencias', 'a1', '{"trab":"w1","tipo":"Férias","estado":"Aprovada"}') = 'aceite' and pg_temp.dados('ausencias', 'a1') ->> 'estado' = 'Pedida', 'as férias ficam pedidas');
-- engenheiro eletrotécnico
select pg_temp.sou(13); select count(*) from public.minhas_empresas();
select pg_temp.ok(pg_temp.ve('obras') = 2 and pg_temp.ve('horas') = 3 and pg_temp.dados('obras', 'b1') ->> 'limite' = '1000', 'engenheiro vê todas as obras, horas e custos');
select pg_temp.ok(pg_temp.grava('obras', 'b1', '{"titulo":"Casa","limite":1000,"equipa":["w1"],"cliente":"c1","fases":[{"k":"a","venda":5,"custo":3,"pct":50}]}', 4) = 'aceite' and pg_temp.grava('horas', 'h9', '{"trab":"w1","obra":"b1","h":4,"ok":true,"okPor":"Eng."}', 5) = 'aceite' and pg_temp.dados('horas', 'h9') ->> 'ok' = 'true', 'gere a obra e aprova as horas');
select pg_temp.ok(pg_temp.grava('ausencias', 'a1', '{"trab":"w1","tipo":"Férias","estado":"Aprovada"}', 5) = 'aceite', 'aprova as férias');
-- horas aprovadas
select pg_temp.sou(12); select pg_temp.ok(pg_temp.grava('horas', 'h9', '{"trab":"w1","h":10}', 6) = 'estas horas já foram aprovadas' and pg_temp.grava('horas', 'h9', '{}', 6, true) = 'estas horas já foram aprovadas' and pg_temp.grava('ausencias', 'a1', '{"trab":"w1","tipo":"Férias"}', 6) = 'esta ausência já foi decidida', 'o que foi aprovado já não muda');
-- encarregado de obra: só as suas obras, mesmo que o convite diga outra função
select pg_temp.sou(14); select pg_temp.ok((select papel from public.minhas_empresas()) = 'obra', 'com cargo, a função de base é a mais baixa');
select pg_temp.ok(pg_temp.ve('obras') = 1 and pg_temp.ve('horas') = 2 and pg_temp.ve('escala') = 0 and pg_temp.dados('clientes', 'c2') is null, 'encarregado só vê a obra em que está');
select pg_temp.ok(pg_temp.grava('obras', 'b2', '{"titulo":"Loja","equipa":["w1"]}', 7) = 'sem permissão' and pg_temp.grava('escala', 's3', '{"trab":"w1","obra":"b2"}') = 'essa obra não é sua', 'não se põe a si próprio noutra obra');
create temp table m_ as select public.estado_acesso((select e from e_)) ->> 'marca' as m;
select pg_temp.sou(10); select pg_temp.grava('escala', 's4', '{"trab":"w1","obra":"b2","data":"2026-02-03"}'); select pg_temp.sou(14);
select pg_temp.ok(pg_temp.ve('obras') = 2 and public.estado_acesso((select e from e_)) ->> 'marca' <> (select m from m_), 'ao entrar na escala passa a ver a obra, e a aplicação sabe que mudou');
-- recursos humanos e função antiga sem cargo
select pg_temp.sou(16); select count(*) from public.minhas_empresas(); select pg_temp.ok(pg_temp.dados('equipa', 'w1') ->> 'salario' = '1100' and pg_temp.ve('contas') = 0, 'recursos humanos veem salários, mas não as contas');
select pg_temp.sou(15); select pg_temp.ok((select cargo is null and papel = 'encarregado' from public.minhas_empresas()) and pg_temp.ve('obras') = 2 and pg_temp.ve('contas') = 0 and pg_temp.grava('horas', 'h2', '{"trab":"w2","obra":"b2","h":7}') = 'aceite', 'quem não tem cargo fica como estava');
-- mudar e tirar o cargo
select pg_temp.sou(10); select public.mudar_membro((select e from e_), '00000000-0000-0000-0000-000000000112', 'obra', 'w1', 'c-fin'); select pg_temp.sou(12); select pg_temp.ok(pg_temp.ve('contas') = 3, 'mudar o cargo muda logo o acesso');
select pg_temp.sou(10); select public.mudar_membro((select e from e_), '00000000-0000-0000-0000-000000000112', 'obra', 'w1'); select pg_temp.sou(12); select pg_temp.ok(pg_temp.ve('contas') = 0, 'sem cargo volta à função antiga');
-- histórico e recuperação
select pg_temp.sou(10); select pg_temp.grava('clientes', 'ch', '{"nome":"Ana"}'); select pg_temp.grava('clientes', 'ch', '{"nome":"Ana Maria"}', 8);
select pg_temp.ok((select count(*) = 1 and min(acao) = 'criou' from public.ver_historico((select e from e_), 'clientes', 'ch')), 'duas gravações seguidas contam como uma');
select pg_temp.grava('clientes', 'ch', '{}', 9, true); select pg_temp.ok((select acao = 'apagou' and dados ->> 'nome' = 'Ana Maria' from public.ver_historico((select e from e_), 'clientes', 'ch') limit 1) and (select count(*) = 1 from public.ver_apagados((select e from e_)) where id = 'ch'), 'o apagado fica guardado e aparece a quem gere');
select pg_temp.grava('clientes', 'ch', '{"nome":"Ana Maria"}', 10); select pg_temp.ok((select acao = 'recuperou' from public.ver_historico((select e from e_), 'clientes', 'ch') limit 1) and pg_temp.dados('clientes', 'ch') ->> 'nome' = 'Ana Maria', 'um registo apagado volta');
select pg_temp.grava('clientes', 'ch', '{"nome":"Rui","nif":"1"}', 11); select pg_temp.ok((select campos = '{"nif": [null, "1"], "nome": ["Ana Maria", "Rui"]}' from public.ver_historico((select e from e_), 'clientes', 'ch') limit 1), 'guarda o valor antigo e o novo');
select pg_temp.grava('clientes', 'ch', '{}', 12, true); select public.limpar_apagado((select e from e_), 'clientes', 'ch'); select pg_temp.ok((select count(*) = 0 from public.ver_historico((select e from e_), 'clientes', 'ch')) and not exists (select 1 from public.ver_apagados((select e from e_)) where id = 'ch'), 'apagar de vez tira o conteúdo e o histórico');
select pg_temp.sou(13); do $$ begin perform public.ver_historico((select e from e_)); raise notice 'FALHOU'; perform 1/0; exception when insufficient_privilege then null; end $$; select pg_temp.ok(true, 'quem não é da gestão não vê o histórico');
-- equipamento: quem não vê valores regista a manutenção e os custos antigos ficam
reset role;
select pg_temp.ok((select public.repor_ocultos('equip', '{"nome":"Carrinha","historico":[{"t":"Óleo"},{"k":"n","t":"Pneus"}]}', '{"nome":"Carrinha","historico":[{"t":"Óleo","custo":140}]}')) -> 'historico' = '[{"t":"Óleo","custo":140},{"k":"n","t":"Pneus"}]', 'a manutenção nova entra e os custos escondidos mantêm-se');

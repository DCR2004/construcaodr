// ConstruçãoDR — ligação ao servidor: contas, empresas, sincronização e ficheiros. Tudo o que se regista fica primeiro neste
// dispositivo (IndexedDB) e segue para o servidor quando houver rede.
(function () {
  const CF = window.CDR_CONFIG || {}, URL_ = String(CF.url || '').replace(/\/+$/, ''), K = 'cdr:', N = (window.NUVEM = { papel: '', emp: null, pend: 0, rede: true, empresas: [] });
  N.demo = /[?&]demo\b/.test(location.search);
  N.ativa = () => !N.demo && !!URL_ && !(window.claude && window.claude.use) && localStorage.getItem(K + 'so-aqui') !== '1';
  N.configurada = () => !!URL_ && !(window.claude && window.claude.use);
  const ler = (k) => { try { return JSON.parse(localStorage.getItem(K + k)); } catch (e) { return null; } }, por = (k, v) => { try { if (v == null) localStorage.removeItem(K + k); else localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) { /* sem espaço: fica só em memória */ } };

  // Ligação de um convite: #convite=CODIGO&email=pessoa@exemplo.pt
  N.convite = null; { const q = /^#convite=([A-Za-z0-9-]{4,20})(?:&email=(.+))?$/.exec(location.hash); if (q) { let em = ''; try { em = decodeURIComponent(q[2] || ''); } catch (e) { /* ligação estragada */ } N.convite = { cod: q[1], email: em }; history.replaceState(null, '', location.pathname); } }

  // ---------- pedidos ----------
  let sess = ler('sessao'), renova = null; const seg = () => Math.floor(Date.now() / 1000);
  const pedir = async (cam, o = {}) => { let r; try { r = await fetch(URL_ + cam, { ...o, headers: { apikey: CF.chave, ...(o.headers || {}) } }); } catch (e) { N.rede = false; throw Object.assign(new Error('Sem ligação à Internet.'), { semRede: true }); } N.rede = true; if (r.ok) return r; let m = '', c = ''; try { const j = await r.json(); m = j.msg || j.message || j.error_description || j.error || ''; c = j.error_code || j.code || ''; } catch (e) { /* sem corpo */ } throw Object.assign(new Error(m || 'Erro ' + r.status), { status: r.status, cod: c }); };
  const J = { 'Content-Type': 'application/json' };
  const guardaS = (j) => { sess = j ? { at: j.access_token, rt: j.refresh_token, exp: j.expires_at || seg() + (j.expires_in || 3600), id: j.user ? j.user.id : sess && sess.id, email: j.user ? j.user.email : sess && sess.email, meta: j.user ? j.user.user_metadata || {} : (sess && sess.meta) || {}, rec: j.user ? !!j.user.recuperar : sess && sess.rec, mudar: j.user ? !!j.user.mudar : sess && sess.mudar } : null; por('sessao', sess); };
  const auth = async (cam, corpo) => { const j = await (await pedir('/auth/v1/' + cam, { method: 'POST', headers: J, body: JSON.stringify(corpo) })).json(); if (j.access_token) guardaS(j); return j; };
  const token = async (forcar) => {
    const g = ler('sessao'); if (g && sess && g.id === sess.id && g.exp > sess.exp) sess = g; // outra janela já renovou
    if (!sess) throw Object.assign(new Error('A sessão terminou. Entre de novo.'), { status: 401 });
    if (forcar || sess.exp - seg() < 60) { const rt = sess.rt; renova = renova || auth('token?grant_type=refresh_token', { refresh_token: rt }).finally(() => { renova = null; }); try { await renova; } catch (e) { if (!(e.status >= 400 && e.status < 500) || e.status === 429) throw e; const h = ler('sessao'); if (h && h.rt !== rt) { sess = h; return sess.at; } guardaS(null); throw Object.assign(new Error('A sessão terminou. Entre de novo.'), { status: 401 }); } }
    return sess.at;
  };
  const com = async (cam, o = {}, rep) => { try { return await pedir(cam, { ...o, headers: { ...(o.headers || {}), Authorization: 'Bearer ' + await token() } }); } catch (e) { if (e.status === 401 && sess && !rep) { await token(true); return com(cam, o, 1); } throw e; } };
  const json = async (r) => { const t = await r.text(); return t ? JSON.parse(t) : null; };
  N.rpc = async (f, a = {}) => json(await com('/rest/v1/rpc/' + f, { method: 'POST', headers: J, body: JSON.stringify(a) }));
  N.rest = async (cam, o = {}) => json(await com('/rest/v1/' + cam, { ...o, headers: { ...J, ...(o.headers || {}) }, body: o.body ? JSON.stringify(o.body) : undefined }));
  N.sessao = () => sess;
  const aqui = () => location.origin + location.pathname;
  N.entrar = (email, senha) => auth('token?grant_type=password', { email, password: senha });
  N.registar = (email, senha, nome, codigo) => auth('signup', { email, password: senha, data: { nome, codigo } });
  const postA = async (c, b) => json(await com('/auth/v1/' + c, { method: 'POST', headers: J, body: JSON.stringify(b) }));
  N.aceitar = async (codigo) => { const r = await postA('aceitar', { codigo }); por('empresa:' + sess.id, r.empresa); return r.empresa; };
  N.recuperacao = async (password) => { const r = await postA('recuperacao', { password }); sess.rec = true; por('sessao', sess); return r.codigo; };
  N.recuperar = (email, codigo, password) => auth('recover', { email, codigo, password });
  N.fiscal = (acao, j) => N.rest('fiscal/' + acao, { method: 'POST', body: { emp: N.emp.id, ...j } });
  N.nif = async (n) => json(await com('/auth/v1/nif?n=' + n));
  N.renomear = (nome) => N.rest('empresas?id=eq.' + N.emp.id, { method: 'PATCH', body: { nome } }).then(() => { N.emp.nome = nome; por('empresas:' + sess.id, N.empresas); });
  N.codigo = async (email) => (await json(await com('/auth/v1/codigo?empresa=' + N.emp.id + '&email=' + encodeURIComponent(email)))).codigo;
  N.reporSenha = async (pessoa) => (await json(await com('/auth/v1/repor', { method: 'POST', headers: J, body: JSON.stringify({ empresa: N.emp.id, pessoa }) }))).senha;
  N.mudarConta = async (campos) => { const u = await json(await com('/auth/v1/user', { method: 'PUT', headers: J, body: JSON.stringify(campos) })); if (sess && u) { sess.meta = u.user_metadata || {}; sess.email = u.email; sess.mudar = !!u.mudar; por('sessao', sess); } return u; };

  // ---------- base deste dispositivo ----------
  let bd; const abrirBd = () => (bd = bd || new Promise((ok, mal) => { const r = indexedDB.open('construcaodr', 1); r.onupgradeneeded = () => { r.result.createObjectStore('regs', { keyPath: 'k' }).createIndex('e', 'e'); r.result.createObjectStore('fich', { keyPath: 'k' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }));
  const tx = async (l, modo, f) => { const d = await abrirBd(); return new Promise((ok, mal) => { const t = d.transaction(l, modo), r = f(t.objectStore(l)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => mal(t.error); }); };
  const pre = () => sess.id + '|' + N.emp.id; // cada conta e cada empresa têm o seu espaço
  const T = new Map(), pend = new Map(); let S, aEscrever = 0, canal = null;
  const chave = (c, id) => c + '/' + id, conta = () => { N.pend = pend.size; };
  const lim = (o) => JSON.parse(JSON.stringify(o)), canon = (o) => (o && typeof o === 'object' ? (Array.isArray(o) ? o.map(canon) : Object.fromEntries(Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => [k, canon(o[k])]))) : o), igual = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
  const gravaBd = (regs) => { aEscrever++; return tx('regs', 'readwrite', (s) => { regs.forEach((r) => s.put(r)); }).catch(() => diz('erro', 'Este dispositivo não deixou guardar. Liberte espaço e tente de novo.')).finally(() => { aEscrever--; }); };
  const reg = (c, id, v, ts, p) => ({ k: pre() + '|' + chave(c, id), e: pre(), c, id, v, ts, p: p ? 1 : 0 });
  const diz = (e, t = '') => { S.estado = e; S.erro = t; S.ouvir(); }, estado = () => { conta(); if (N.saiu) return diz('erro', 'A sessão terminou.'); diz(!N.rede || !navigator.onLine ? 'semrede' : pend.size ? 'gravar' : 'ok'); };
  N.aEscrever = () => aEscrever > 0;
  const PODE = { encarregado: 'obras horas ausencias tarefas diario verificacoes modelos defeitos pedidos incidentes epi plantas extras compras locais movs artinfo equip usos licencas conversas formacoes escala turmas atas externos residuos', obra: 'horas ausencias tarefas diario verificacoes defeitos pedidos incidentes movs usos conversas' };
  // Com cargo, vale a lista que o servidor cumpre; sem cargo, a da função.
  N.ac = null; N.pode = (c) => (c === 'cargos' ? N.papel === 'dono' : N.ac ? N.ac.s.gere.includes(c) || N.ac.s.regista.includes(c) : !PODE[N.papel] || PODE[N.papel].split(' ').includes(c)); N.partilha = () => N.veTudo() || !!(N.ac && N.ac.s.partilha); N.zona = (z) => (N.veTudo() || (N.ac && (z === 'pessoal' ? N.ac.s.pess : z === 'escritorio' && N.ac.s.escr)) ? z : 'obra');
  const marca = () => N.papel + '|' + (N.emp.trab || '') + '|' + (N.emp.marca || ''), poeAcesso = (x) => { N.papel = x.papel; N.ac = x.perms && x.perms.s && !['dono', 'escritorio'].includes(x.papel) ? x.perms : null; };
  N.veTudo = () => ['dono', 'escritorio'].includes(N.papel);
  let tS; const breve = (ms = 500) => { clearTimeout(tS); tS = setTimeout(() => N.sincronizar(), ms); };
  N.gravar = (c, id, v, ant) => {
    if (!N.pode(c)) { if (ant) S.d[c][id] = ant; else delete S.d[c][id]; setTimeout(() => APP.avisar('O seu cargo não permite alterar isto. Peça ao dono da empresa.'), 0); return; }
    const ts = Math.max(Date.now(), (T.get(chave(c, id)) || 0) + 1); T.set(chave(c, id), ts); pend.set(chave(c, id), { c, id, v, ts }); gravaBd([reg(c, id, v, ts, 1)]); if (canal) canal.postMessage([{ c, id, v, ts }]); estado(); breve();
  };

  // ---------- sincronizar ----------
  let acorrer = null, falhas = 0;
  const aplicar = (ls) => { // [{c,id,v,ts}] do servidor ou de outra janela
    let dif = false; const g = [];
    ls.forEach(({ c, id, v, ts }) => { if (!S.d[c]) return; const k = chave(c, id), p = pend.get(k), t = T.get(k) || 0; if (p && p.ts >= ts) return; if (!p && t > ts) return; if (p) pend.delete(k); const a = S.d[c][id]; if (t === ts && (v ? a && igual(a, v) : !a)) return; T.set(k, ts); g.push(reg(c, id, v, ts, 0)); if (S.emEdicao(c, id)) return; if (v) S.d[c][id] = v; else if (a) delete S.d[c][id]; else return; dif = true; });
    if (g.length) gravaBd(g); return dif;
  };
  const puxar = async (tudo) => {
    const kc = 'cursor:' + pre(), cur = tudo ? null : ler(kc), desde = cur ? new Date(Date.parse(cur) - 120000).toISOString() : null; let ult = cur, dif = false, sal = 0; const vistos = new Set();
    for (;;) { const ls = await N.rpc('puxar', { emp: N.emp.id, desde, saltar: sal }); ls.forEach((l) => { vistos.add(chave(l.colecao, l.id)); if (!ult || l.servidor_em > ult) ult = l.servidor_em; }); dif = aplicar(ls.map((l) => ({ c: l.colecao, id: l.id, v: l.apagado ? null : { ...l.dados, id: l.id }, ts: Date.parse(l.atualizado) }))) || dif; if (ls.length < 1000) break; sal += 1000; }
    if (tudo) { const fora = []; S.COLS.forEach((c) => Object.keys(S.d[c]).forEach((id) => { const k = chave(c, id); if (!vistos.has(k) && !pend.has(k)) { delete S.d[c][id]; T.delete(k); fora.push(pre() + '|' + k); dif = true; } })); if (fora.length) await tx('regs', 'readwrite', (s) => { fora.forEach((k) => s.delete(k)); }); }
    if (ult) por(kc, ult); return dif;
  };
  const enviarPend = async () => {
    let recusas = [];
    while (pend.size) {
      const l = []; let tam = 0; for (const p of pend.values()) { const n = JSON.stringify(p.v || '').length; if (l.length && (l.length >= 300 || tam + n > 1500000)) break; l.push(p); tam += n; }
      const rec = await N.rpc('empurrar', { emp: N.emp.id, linhas: l.map((p) => ({ colecao: p.c, id: p.id, dados: p.v || {}, atualizado: new Date(p.ts).toISOString(), apagado: !p.v })) }) || [];
      const g = []; l.forEach((p) => { const k = chave(p.c, p.id); if (pend.get(k) === p) { pend.delete(k); g.push(reg(p.c, p.id, p.v, p.ts, 0)); } }); await gravaBd(g); recusas = recusas.concat(rec); conta();
    }
    if (recusas.length) { await gravaBd(recusas.map((r) => { delete S.d[r.colecao][r.id]; T.delete(chave(r.colecao, r.id)); return reg(r.colecao, r.id, null, 0, 0); })); APP.avisar((recusas.length === 1 ? 'Uma alteração não foi aceite: ' : recusas.length + ' alterações não foram aceites: ') + recusas[0].motivo + '.'); }
    return recusas.length > 0;
  };
  // A função, o cargo ou as obras desta pessoa mudaram: volta a ler tudo, para aparecer o que passou a ver e sair o que deixou de ver.
  let refaz = false; const verAcesso = async () => {
    let x; try { x = await N.rpc('estado_acesso', { emp: N.emp.id }); } catch (e) { if (e.status === 404) return false; throw e; } if (!x || x.marca === N.emp.marca) return refaz;
    const f = (y) => JSON.stringify(canon([y.papel, y.trab || '', y.perms || null])), outro = f(x) !== f(N.emp); Object.assign(N.emp, { papel: x.papel, trab: x.trab, cargo: x.cargo, perms: x.perms || null, marca: x.marca }); por('empresas:' + sess.id, N.empresas); poeAcesso(N.emp); refaz = true; if (outro) N.outroAcesso = true; return true;
  };
  N.sincronizar = (tudo) => acorrer || (acorrer = (async () => {
    try { estado(); await enviarFich(); const r = await enviarPend(), ma = await verAcesso(), dif = await puxar(tudo || r || ma); falhas = 0; if (ma) { refaz = false; por('papel:' + pre(), marca()); } if (N.outroAcesso && !pend.size) { N.outroAcesso = false; APP.avisar('O seu acesso mudou. A página vai abrir de novo.'); setTimeout(() => location.reload(), 2500); } if (N.veTudo() && N.respostas) await N.respostas(); if (dif || r) S.mudou(); estado(); return true; }
    catch (e) { if (e.status === 401 && !sess) { N.saiu = true; estado(); return false; } if (e.cod === '42501' || e.status === 403) { diz('erro', 'Já não tem acesso a esta empresa. '); return false; } falhas++; if (e.semRede) estado(); else diz('erro', 'O servidor não respondeu. O que registou está guardado neste dispositivo. '); breve(Math.min(120000, 4000 * 2 ** falhas)); return false; }
    finally { acorrer = null; if (pend.size && !falhas && !N.saiu) breve(); }
  })());

  // ---------- ficheiros ----------
  const cam = (id) => N.emp.id + '/' + id, urls = new Map(), kf = (id) => pre() + '|' + id;
  const enviarFich = async () => { const ks = ler('fila:' + pre()) || []; for (const id of [...ks]) { const f = await tx('fich', 'readonly', (s) => s.get(kf(id))); if (f) { try { await com('/storage/v1/object/anexos/' + cam(id), { method: 'POST', headers: { 'Content-Type': f.b.type || 'application/pdf' }, body: f.b }); } catch (e) { if (!/exist|Duplicate/i.test(e.message)) { if (e.semRede || e.status === 401 || e.status >= 500 || e.status === 429) throw e; APP.avisar('Um ficheiro não foi aceite pelo servidor: ' + e.message); } } } por('fila:' + pre(), (ler('fila:' + pre()) || []).filter((x) => x !== id)); } };
  N.url = async (id) => { if (urls.has(id)) return urls.get(id); const p = (async () => { let f = await tx('fich', 'readonly', (s) => s.get(kf(id))).catch(() => null); if (!f) { const b = await (await com('/storage/v1/object/authenticated/anexos/' + cam(id))).blob(); f = { k: kf(id), b, t: Date.now() }; if (b.size < 3e6) tx('fich', 'readwrite', (s) => s.put(f)).catch(() => {}); } return URL.createObjectURL(f.b); })(); urls.set(id, p); p.catch(() => urls.delete(id)); return p; };
  N.ficheiros = {
    upload: async (b, o) => { const id = (o.zona || (N.veTudo() ? 'escritorio' : 'obra')) + '/' + [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join(''); if (b.size > 20971520) throw { code: 'too_large' }; const bl = b.type === o.type ? b : new Blob([b], { type: o.type }); await tx('fich', 'readwrite', (s) => s.put({ k: kf(id), b: bl, t: Date.now() })); por('fila:' + pre(), [...(ler('fila:' + pre()) || []), id]); breve(100); return { id }; },
    list: async () => { const as = []; for (const z of ['obra', 'escritorio', 'pessoal']) for (let o = 0; ; o += 1000) { const l = await json(await com('/storage/v1/object/list/anexos', { method: 'POST', headers: J, body: JSON.stringify({ prefix: N.emp.id + '/' + z, limit: 1000, offset: o }) })); l.filter((x) => x.id).forEach((x) => as.push({ id: z + '/' + x.name, createdAt: x.created_at, n: (x.metadata || {}).size || 0 })); if (l.length < 1000) break; } return { assets: as, usage: { files: as.length, bytes: as.reduce((t, x) => t + x.n, 0), maxBytes: 1073741824 } }; },
    delete: async (id) => { await com('/storage/v1/object/anexos', { method: 'DELETE', headers: J, body: JSON.stringify({ prefixes: [cam(id)] }) }); await tx('fich', 'readwrite', (s) => s.delete(kf(id))); },
  };
  // As imagens guardadas pedem conta: são lidas com a sessão e só depois mostradas.
  const encher = (r) => r.querySelectorAll && [...(r.matches && r.matches('[data-bl]') ? [r] : []), ...r.querySelectorAll('[data-bl]')].forEach((x) => { const id = x.dataset.bl; x.removeAttribute('data-bl'); N.url(id).then((u) => { x[x.tagName === 'A' ? 'href' : 'src'] = u; }, () => { x.classList.add('semfoto'); x.title = 'Sem rede: aparece quando houver ligação'; }); });
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(encher))).observe(document.documentElement, { childList: true, subtree: true });

  // ---------- arranque ----------
  N.iniciar = async (S_) => {
    S = S_; let av = ''; if (!sess) await CONTA.entrar(); if (sess.mudar) await CONTA.mudar(); if (/^#(entrar|criar)$/.test(location.hash)) history.replaceState(null, '', location.pathname);
    for (;;) {
      if (N.convite) { const k = N.convite; N.convite = null; if (k.email && k.email.toLowerCase() !== sess.email) av = 'O convite é para ' + k.email + ', mas está na conta ' + sess.email + '. Saia e entre com a conta certa.'; else try { await N.aceitar(k.cod); } catch (e) { av = e.semRede ? 'Sem rede: abra de novo a ligação do convite quando houver ligação.' : e.message; } }
      try { const guardadas = ler('empresas:' + sess.id), lento = guardadas && guardadas.length ? new Promise((_, m) => setTimeout(() => m(Object.assign(new Error('A ligação está lenta.'), { semRede: true })), 7000)) : null; N.empresas = await (lento ? Promise.race([N.rpc('minhas_empresas'), lento]) : N.rpc('minhas_empresas')); por('empresas:' + sess.id, N.empresas); } catch (e) { if (!sess) { await CONTA.entrar(e.message); continue; } N.empresas = ler('empresas:' + sess.id) || []; if (!e.semRede && !N.empresas.length) throw e; if (!N.empresas.length) { await CONTA.semRede(); continue; } }
      const q = ler('empresa:' + sess.id); N.emp = N.empresas.find((x) => x.id === q) || (N.empresas.length === 1 ? N.empresas[0] : null); if (!N.emp) { const id = await CONTA.escolher(N.empresas); if (!id) { await CONTA.entrar(); continue; } por('empresa:' + sess.id, id); continue; } break;
    }
    poeAcesso(N.emp); if (av) setTimeout(() => APP.avisar(av), 600);
    const regs = await tx('regs', 'readonly', (s) => s.index('e').getAll(pre())).catch(() => []), mudouP = ler('papel:' + pre()) !== marca();
    if (mudouP) { const v = regs.filter((r) => !r.p); if (v.length) await tx('regs', 'readwrite', (s) => { v.forEach((r) => s.delete(r.k)); }).catch(() => {}); }
    regs.forEach((r) => { if (!S.d[r.c] || (mudouP && !r.p)) return; if (r.v) S.d[r.c][r.id] = r.v; T.set(chave(r.c, r.id), r.ts); if (r.p) pend.set(chave(r.c, r.id), { c: r.c, id: r.id, v: r.v, ts: r.ts }); });
    if (window.BroadcastChannel) { canal = new BroadcastChannel('cdr:' + pre()); canal.onmessage = (ev) => { let d = false; ev.data.forEach((x) => { const k = chave(x.c, x.id); if ((T.get(k) || 0) >= x.ts) return; T.set(k, x.ts); pend.set(k, x); if (x.v) S.d[x.c][x.id] = x.v; else delete S.d[x.c][x.id]; d = true; }); if (d) S.mudou(); breve(1500); }; }
    const novo = mudouP || !ler('cursor:' + pre()); if (novo) { const ok = await N.sincronizar(true); if (ok) por('papel:' + pre(), marca()); else if (!regs.length) throw new Error('primeira'); } else breve(50);
    addEventListener('online', () => { falhas = 0; breve(50); }); addEventListener('offline', () => { N.rede = false; estado(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) breve(50); }); setInterval(() => { if (!document.hidden && navigator.onLine) N.sincronizar(); }, 45000);
  };
  N.eu = () => { const o = ler('eu:' + pre()) || (sess.meta || {}).cdr || {}; return { ...o, ...(!(o.ramos || []).length && !o.todas && N.ac ? { ramos: N.ac.ramos || [] } : {}), papel: { dono: 'gestao' }[N.papel] || N.papel, ...(N.emp.trab ? { trab: N.emp.trab } : {}) }; };
  N.guardarEu = async (v) => { por('eu:' + pre(), v); try { await N.mudarConta({ data: { cdr: v } }); return true; } catch (e) { return false; } };
  N.mudarEmpresa = (id) => { por('empresa:' + sess.id, id); location.hash = 'painel'; location.reload(); };
  N.sessoes = async () => { await com('/auth/v1/logout', { method: 'POST', headers: J, body: '{}' }); };
  // Ao sair, os dados da empresa são retirados deste dispositivo.
  N.sair = async () => { const p = sess.id + '|', faixa = IDBKeyRange.bound(p, p + '\uffff'); try { await com('/auth/v1/logout', { method: 'POST', headers: J, body: JSON.stringify({ refresh_token: sess.rt }) }); } catch (e) { /* sem rede: sai na mesma */ } await tx('regs', 'readwrite', (s) => s.delete(faixa)).catch(() => {}); await tx('fich', 'readwrite', (s) => s.delete(faixa)).catch(() => {}); const id = sess && sess.id; Object.keys(localStorage).filter((k) => k.startsWith(K) && id && k.includes(id)).forEach((k) => localStorage.removeItem(k)); guardaS(null); location.hash = 'entrar'; location.reload(); };
})();

// ConstruçãoDR — onde ficam os dados. Na página publicada: base de dados da própria página. Fora dela: este navegador.
(function () {
  const COLS = ['config', 'clientes', 'artigos', 'orcamentos', 'obras',
    'projetos', 'oportunidades', 'equipa', 'horas', 'ausencias', 'tarefas', 'diario', 'verificacoes', 'modelos', 'defeitos', 'pedidos', 'incidentes', 'epi', 'plantas', 'extras', 'autos', 'subs', 'fornecedores', 'compras', 'consultas', 'locais', 'movs', 'artinfo', 'equip', 'usos', 'contas', 'contratos', 'documentos',
    'licencas', 'escolhas', 'conversas', 'formacoes', 'inqueritos', 'mensagens', 'regras', 'feitas', 'fixas', 'extrato', 'modelosorc', 'cargos', 'turmas', 'escala', 'externos', 'atas', 'residuos'], CH = 'construcaodr:v1';
  const S = { d: {}, modo: '', estado: 'ok', erro: '', ouvir: () => {}, mudou: () => {} };
  COLS.forEach((c) => { S.d[c] = {}; });
  const limpo = (o) => JSON.parse(JSON.stringify(o));
  let db = null; const espera = new Map(), ocupado = new Set();
  const diz = (e, erro = '') => { S.estado = e; S.erro = erro; S.ouvir(); };
  const gravarLocal = () => { if (S.demo) return diz('ok'); try { localStorage.setItem(CH, JSON.stringify(S.d)); diz('ok'); } catch (e) { diz('erro', 'Este navegador não deixou guardar. Descarregue uma cópia de segurança.'); } };
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  // Uma escrita de cada vez por documento; a mais recente substitui a que está à espera.
  async function escoar(k) {
    if (ocupado.has(k)) return; ocupado.add(k); diz('gravar');
    let falhas = 0;
    while (espera.has(k)) {
      const v = espera.get(k);
      try { if (v) await db.doc(k).set(v); else await db.doc(k).delete(); if (espera.get(k) === v) espera.delete(k); falhas = 0; } catch (e) {
        const cod = e && e.code;
        if ((cod === 'unavailable' || cod === 'resource_exhausted') && ++falhas < 5) { await pausa(800 * 2 ** falhas + Math.random() * 400); continue; }
        ocupado.delete(k);
        return diz('erro', cod === 'quota_exceeded' ? 'O espaço está cheio: apague registos antigos.' : cod === 'invalid_argument' ? 'Esta conta não pode alterar os dados.' : 'Sem ligação aos dados. As alterações ainda não ficaram guardadas.');
      }
    }
    ocupado.delete(k); if (!espera.size) diz('ok'); 
  }
  const enviar = (c, id, v, ant) => { if (S.modo === 'nuvem') return NUVEM.gravar(c, id, v, ant); if (S.modo === 'local') return gravarLocal(); const k = c + '/' + id; espera.set(k, v); escoar(k); };
  S.repetir = () => { if (S.modo === 'nuvem') return NUVEM.sincronizar(); for (const k of espera.keys()) escoar(k); if (S.modo === 'local') gravarLocal(); };
  S.porGuardar = () => espera.size > 0 || (S.modo === 'nuvem' && NUVEM.aEscrever());
  S.put = (c, o) => { const a = S.d[c][o.id]; S.d[c][o.id] = o; enviar(c, o.id, limpo(o), a); return o; };
  S.del = (c, id) => { const a = S.d[c][id]; delete S.d[c][id]; enviar(c, id, null, a); };
  S.lista = (c) => Object.values(S.d[c]);
  S.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  S.copia = () => JSON.stringify({ sistema: 'ConstruçãoDR', versao: 1, data: new Date().toISOString(), dados: S.d }, null, 1);
  S.lerCopia = (texto) => {
    let j; try { j = JSON.parse(texto); } catch (e) { throw new Error('O ficheiro não é uma cópia de segurança válida.'); }
    if (!j || j.sistema !== 'ConstruçãoDR' || typeof j.dados !== 'object' || !j.dados) throw new Error('O ficheiro não é uma cópia do ConstruçãoDR.');
    const out = {}; let n = 0;
    COLS.forEach((c) => { out[c] = {}; const x = j.dados[c]; if (x && typeof x === 'object') for (const id in x) { const o = x[id]; if (/^[\w-]{1,80}$/.test(id) && o && typeof o === 'object' && !Array.isArray(o)) { out[c][id] = { ...o, id }; n++; } } });
    return { dados: out, n };
  };
  S.repor = (dados) => { COLS.forEach((c) => { Object.keys(S.d[c]).forEach((id) => { if (!dados[c][id]) S.del(c, id); }); Object.values(dados[c]).forEach((o) => S.put(c, o)); }); };
  S.iniciar = async (demora) => {
    const t = setTimeout(demora, 10000);
    if (window.claude && window.claude.use) { try { db = await window.claude.use('db'); } catch (e) { db = null; } }
    if (!db && window.NUVEM && NUVEM.demo) { S.modo = 'local'; S.demo = true; clearTimeout(t); return; }
    if (!db && window.NUVEM && NUVEM.ativa()) { S.modo = 'nuvem'; clearTimeout(t); return NUVEM.iniciar(S); }
    if (!db) {
      S.modo = 'local';
      try { const j = JSON.parse(localStorage.getItem(CH) || '{}'); COLS.forEach((c) => { S.d[c] = j[c] || {}; }); } catch (e) { S.erro = 'Não foi possível ler os dados deste navegador.'; S.estado = 'erro'; }
      clearTimeout(t); return;
    }
    S.modo = 'db';
    await Promise.all(COLS.map((c) => new Promise((ok, mal) => {
      let pronto = false;
      db.collection(c).onSnapshot((s) => {
        if (!pronto && s.metadata.fromCache) return;
        const novo = {}; s.docs.forEach((x) => { novo[x.id] = S.d[c][x.id] && JSON.stringify(S.d[c][x.id]) === JSON.stringify(x.data()) ? S.d[c][x.id] : limpo(x.data()); });
        let dif = false;
        new Set([...Object.keys(novo), ...Object.keys(S.d[c])]).forEach((id) => { if (espera.has(c + '/' + id)) { if (S.d[c][id]) novo[id] = S.d[c][id]; else delete novo[id]; } else if (novo[id] !== S.d[c][id] && !S.emEdicao(c, id)) dif = true; else if (S.emEdicao(c, id) && S.d[c][id]) novo[id] = S.d[c][id]; });
        S.d[c] = novo; if (!pronto) { pronto = true; ok(); } else if (dif) S.mudou();
      }, (e) => { if (!pronto) mal(e); else diz('erro', 'A ligação aos dados terminou. Volte a abrir a página.'); });
    })));
    clearTimeout(t);
  };
  // Preferências de quem está a usar (o seu trabalho). Na página: guardadas na conta da pessoa; fora dela: neste navegador.
  S.eu = {}; let euDoc = null;
  S.lerEu = async () => { if (S.demo) return; if (S.modo === 'nuvem') { S.eu = NUVEM.eu(); return; } try { S.eu = JSON.parse(localStorage.getItem(CH + ':eu') || '{}') || {}; } catch (e) { S.eu = {}; } if (!db) return; try { const u = await window.claude.use('user'), id = u && await u.id(); if (!id) return; euDoc = db.doc('data/users/' + id + '/eu'); const s = await euDoc.get(); if (s.exists) S.eu = limpo(s.data()); } catch (e) { euDoc = null; } };
  S.guardarEu = async (v) => { S.eu = v; if (S.demo) return true; if (S.modo === 'nuvem') return NUVEM.guardarEu(v); try { localStorage.setItem(CH + ':eu', JSON.stringify(v)); } catch (e) { /* fica na conta */ } if (euDoc) { try { await euDoc.set(limpo(v)); } catch (e) { return false; } } return true; };
  S.emEdicao = () => false; S.COLS = COLS;
  // Fotografias e ficheiros: ficam no espaço de ficheiros da página; nos registos fica só a referência.
  let fich; S.ficheiros = async () => { if (S.modo === 'nuvem') return NUVEM.ficheiros; if (fich === undefined) { fich = null; if (window.claude && window.claude.use) { try { fich = await window.claude.use('assets'); } catch (e) { fich = null; } } } return fich; };
  const encolher = (f) => new Promise((ok) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const m = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * m); c.height = Math.round(i.height * m); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob((b) => ok(b || f), 'image/jpeg', 0.82); }; i.onerror = () => { URL.revokeObjectURL(u); ok(null); }; i.src = u; });
  S.src = (id, at = 'src') => (S.modo === 'nuvem' ? 'data-bl="' : at + '="/_blob/') + String(id).replace(/[^\w\/.-]/g, '') + '"';
  S.url = async (id) => (S.modo === 'nuvem' ? NUVEM.url(id) : '/_blob/' + id);
  S.enviar = async (f, zona) => {
    const a = await S.ficheiros(); if (!a) throw new Error('Aqui não é possível guardar ficheiros: entre com a sua conta.');
    const img = /^image\//.test(f.type) && !/svg/.test(f.type); if (!img && f.type !== 'application/pdf') throw new Error('Só são aceites imagens e PDF.');
    const b = img ? await encolher(f) : f; if (!b) throw new Error('Não foi possível ler a imagem «' + f.name + '».');
    try { const r = await a.upload(b, { type: img ? b.type : 'application/pdf', ...(S.modo === 'nuvem' && zona ? { zona } : {}) }); return { id: r.id, n: f.name.slice(0, 120), t: img ? 'img' : 'pdf' }; } catch (e) { throw new Error({ too_large: 'O ficheiro é demasiado grande (máximo ' + (S.modo === 'nuvem' ? 20 : 32) + ' MB).', quota_or_state: 'O espaço para ficheiros está cheio.', rate_limited: 'Demasiados envios seguidos. Tente daqui a pouco.' }[e && e.code] || 'Não foi possível enviar o ficheiro. Tente de novo.'); }
  };
  S.usados = () => { const s = new Set(); COLS.forEach((c) => S.lista(c).forEach((o) => { [...(o.fotos || []), ...(o.fich || [])].forEach((x) => s.add(x.id)); if (o.imagem) s.add(o.imagem.id); })); return s; };
  window.S = S;
})();

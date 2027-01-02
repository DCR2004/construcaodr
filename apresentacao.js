// ConstruçãoDR — página de apresentação: ícones e, com a sessão iniciada, o «Login» abre logo o sistema.
(function () {
  // Ligações antigas e a aplicação instalada vão diretas ao sistema; a apresentação só fica com as suas secções.
  { const h = location.hash, instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone; if (instalada || h.length > 1 && !document.getElementById(h.slice(1))) { location.replace('app.html' + location.search + h); return; } }
  const $$ = (s) => [...document.querySelectorAll(s)]; $$('[data-ic]').forEach((x) => { x.innerHTML = ICON(x.dataset.ic, 26); }); $$('[data-logo]').forEach((x) => { x.innerHTML = LOGO; x.style.display = 'flex'; });
  let s = null; try { s = JSON.parse(localStorage.getItem('cdr:sessao')); } catch (e) { /* sem sessão */ } const aqui = localStorage.getItem('cdr:so-aqui') === '1', url = (window.CDR_CONFIG || {}).url;
  if (!url) { $$('a[href="app.html#entrar"]').forEach((a) => { a.textContent = 'Login'; a.href = 'app.html'; }); $$('a[href="app.html#criar"]').forEach((a) => { a.textContent = 'Começar'; a.href = 'app.html'; }); return; }
  if (!s && !aqui) return;
  $$('a[href="app.html#entrar"],a[href="app.html#criar"]').forEach((a) => { a.textContent = 'Login'; a.href = 'app.html#painel'; }); { const f = $$('footer a'); if (f.length > 1) { f[1].previousSibling.remove(); f[1].remove(); } } const um = $$('header .conta .bt'); if (um.length > 1) um[0].remove(); if (!s) return;
  const d = document.createElement('div'); d.className = 'sessao'; d.innerHTML = '<div class="wrap"><span>Tem a sessão iniciada neste navegador como <b></b>.</span> <a class="bt" href="app.html#conta">A minha conta</a></div>'; d.querySelector('b').textContent = s.email || ''; document.querySelector('header').after(d);
})();

// Glossário: procura sem acento, por sigla, por outro nome e com erro de escrita. Tudo no próprio navegador.
(() => {
  const $ = (s, r = document) => r.querySelector(s), raiz = document.documentElement;
  $('.tema').addEventListener('click', () => {
    const novo = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro'; raiz.dataset.tema = novo;
    $('meta[name=theme-color]').content = novo === 'escuro' ? '#161512' : '#faf6ee';
    try { localStorage.setItem('orq-escriba-tema', novo); } catch {}
  });
  const { categorias, fontes, grupos } = JSON.parse($('#tabelas').textContent);
  // Um caractere vira um caractere: a posição achada na forma sem acento vale na palavra escrita.
  const dobra = s => Array.from(s, c => (c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')[0] || c).toLowerCase()).join('');
  const junta = s => s.replace(/[\s\-.,()/]+/g, '');
  const som = s => junta(s).replace(/ph/g, 'f').replace(/th/g, 't').replace(/y/g, 'i').replace(/[cs]h/g, 'x').replace(/qu(?=[ei])/g, 'k').replace(/sc(?=[ei])|xc(?=[ei])|c(?=[ei])|z/g, 's')
    .replace(/c|q/g, 'k').replace(/g(?=[ei])/g, 'j').replace(/w/g, 'v').replace(/h/g, '').replace(/n(?=[pb]|$)/g, 'm').replace(/(.)\1+/g, '$1');
  const seguro = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const corpo = $('#verbetes'), original = [...corpo.children], campo = $('#campo'), resultado = $('#resultado'), limpar = $('#limpar'), contagem = $('#contagem'), guia = $('#guia'), barra = $('#buscador');
  const termos = [...corpo.querySelectorAll('li')].map(li => {
    const a = li.firstElementChild, ab = $('abbr', li), nome = a.textContent, outros = (li.dataset.t || '').split('|').filter(Boolean), ingles = (li.dataset.i || '').split('|').filter(Boolean), sigla = ab ? ab.textContent : '';
    const k = dobra(nome), nomes = [nome, ...outros];
    return { nome, sigla, outros, ingles, url: a.getAttribute('href'), cat: +li.dataset.c, fonte: +li.dataset.f, k, ks: dobra(sigla), ko: outros.map(dobra), ki: ingles.map(dobra), kj: nomes.map(n => junta(dobra(n))), sons: null, nomes };
  });
  const doGrupo = g => g === 'tudo' ? termos : g === 'siglas' ? termos.filter(t => t.sigla) : termos.filter(t => categorias[t.cat][1] === g);
  let grupo = 'tudo';

  function nota(t, q, partes) {
    if (t.ks && t.ks === q) return 100;
    if (t.k === q || t.ko.includes(q)) return 98;
    if (t.ks && t.ks.startsWith(q)) return 90 - (t.ks.length - q.length);
    if (t.k.startsWith(q)) return 80;
    const palavras = t.k.split(/[\s\-/(]+/);
    if (palavras.some(p => p.startsWith(q))) return 70;
    if (t.ko.some(o => o.split(/[\s\-/(]+/).some(p => p.startsWith(q)) || o.startsWith(q))) return 60;
    const j = junta(q);
    if (j.length > 2 && t.kj.some(x => x.includes(j))) return 50;
    const todas = [t.k, t.ks, ...t.ko, ...t.ki].join(' ').split(/[\s\-/(]+/);
    if (partes.length > 1 && partes.every(p => todas.some(w => w.startsWith(p)))) return 45;
    return t.ki.some(i => i.startsWith(q)) ? 35 : 0;
  }
  // Distância de edição com teto: para assim que não pode mais caber.
  function perto(a, b, teto) {
    if (Math.abs(a.length - b.length) > teto) return 9;
    let antes = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const linha = [i]; let menor = i;
      for (let n = 1; n <= b.length; n++) { linha[n] = Math.min(antes[n] + 1, linha[n - 1] + 1, antes[n - 1] + (a[i - 1] !== b[n - 1])); menor = Math.min(menor, linha[n]); }
      if (menor > teto) return 9;
      antes = linha;
    }
    return antes[b.length];
  }
  function parecidos(q, lista) {
    const s = som(q); if (s.length < 4) return [];
    const teto = s.length > 7 ? 2 : 1;
    return lista.map(t => {
      t.sons ||= [...new Set(t.nomes.flatMap(n => { const d = dobra(n); return [som(d), ...d.split(/[\s\-/()]+/).filter(p => p.length > 3).map(som)]; }))];
      return [t, Math.min(...t.sons.map((x, i) => perto(s, x, teto) + (i ? .5 : 0)))];
    }).filter(([, d]) => d <= teto + .5).sort((a, b) => a[1] - b[1] || a[0].nome.length - b[0].nome.length).slice(0, 12).map(([t]) => t);
  }
  function procurar(q, lista) {
    const partes = q.split(/[\s\-]+/).filter(Boolean);
    return lista.map(t => [t, nota(t, q, partes)]).filter(x => x[1]).sort((a, b) => b[1] - a[1] || a[0].nome.length - b[0].nome.length || a[0].nome.localeCompare(b[0].nome, 'pt-BR')).map(x => x[0]);
  }
  function marcar(texto, q) {
    const i = dobra(texto).indexOf(q);
    return i < 0 || !q ? seguro(texto) : seguro(texto.slice(0, i)) + '<mark>' + seguro(texto.slice(i, i + q.length)) + '</mark>' + seguro(texto.slice(i + q.length));
  }
  function linha(t, q) {
    const f = fontes[t.fonte], extra = [t.outros.length ? 'Também: ' + t.outros.map(o => marcar(o, q)).join(', ') : '', t.ingles.length ? 'Em inglês: ' + t.ingles.map(i => `<span lang="en">${marcar(i, q)}</span>`).join(', ') : ''].filter(Boolean).join('. ');
    return `<li class="achado"><p class="nome" style="color:inherit">${marcar(t.nome, q)}${t.sigla ? ` <abbr>${marcar(t.sigla, q)}</abbr>` : ''}</p>${extra ? `<p>${extra}</p>` : ''}<p class="de-onde">${seguro(categorias[t.cat][0])}<br>Fonte: <a href="${seguro(t.url)}" rel="nofollow">${seguro(f[0])}</a>, ${seguro(f[1])}</p></li>`;
  }
  const conta = n => n === 1 ? '1 termo' : n.toLocaleString('pt-BR') + ' termos';
  let vistos = 40;
  function mostrar() {
    const escrito = campo.value.trim().replace(/\s+/g, ' '), q = dobra(escrito); limpar.hidden = !campo.value;
    const url = new URL(location); escrito ? url.searchParams.set('q', escrito) : url.searchParams.delete('q'); url.hash = ''; history.replaceState(null, '', url);
    resultado.hidden = !q; corpo.hidden = !!q; $('.letras').hidden = !!q; guia.hidden = !!q;
    // Com a página rolada, a resposta começa logo abaixo da busca, e não no meio do que estava na tela.
    const alto = $('.corpo').offsetTop - barra.offsetHeight; if (scrollY > alto) scrollTo({ top: alto, behavior: 'instant' });
    if (!q) { contagem.textContent = ''; return; }
    const lista = doGrupo(grupo), certos = procurar(q, lista), onde = grupo === 'tudo' ? '' : ` em ${seguro(grupos.find(g => g[0] === grupo)[1])}`;
    const outros = certos.length ? [] : parecidos(q, lista), mostra = certos.length ? certos : outros;
    const titulo = certos.length ? `${conta(certos.length)} com <b>${seguro(escrito)}</b>${onde}` : outros.length ? `Não achei <b>${seguro(escrito)}</b>${onde}. ${outros.length === 1 ? 'Seria este?' : 'Seria um destes?'}` : `Não achei <b>${seguro(escrito)}</b>${onde}.`;
    const assunto = encodeURIComponent('Termo para o glossário do Escriba: ' + escrito);
    resultado.innerHTML = `<h2>${titulo}</h2>` + (mostra.length ? `<ul>${mostra.slice(0, vistos).map(t => linha(t, certos.length ? q : '')).join('')}</ul>` : '')
      + (mostra.length > vistos ? `<button type="button" id="mais">Mostrar mais ${conta(Math.min(40, mostra.length - vistos))}</button>` : '')
      + (certos.length ? '' : `<div class="vazio"><p>No aplicativo, você acrescenta o termo em Ajustes, e o Escriba passa a conhecê-lo.</p><p><a class="botao" href="mailto:contato@orquestrator.app?subject=${assunto}">Sugerir «${seguro(escrito.slice(0, 40))}»</a></p></div>`);
    contagem.textContent = resultado.firstChild.textContent;
    const mais = $('#mais'); if (mais) mais.onclick = () => { const n = vistos; vistos += 40; mostrar(); const li = resultado.querySelectorAll('.achado a')[n]; if (li) li.focus({ preventScroll: true }); };
  }

  // A lista de um grupo, do mesmo jeito que a página inteira vem pronta. Nas siglas, a ordem é a da sigla.
  function folhear() {
    if (grupo === 'tudo') corpo.replaceChildren(...original);
    else {
      const chave = t => grupo === 'siglas' ? t.ks : t.k, letras = new Map();
      for (const t of doGrupo(grupo).slice().sort((a, b) => chave(a).localeCompare(chave(b), 'pt-BR'))) { const l = chave(t)[0].toUpperCase(); if (!letras.has(l)) letras.set(l, []); letras.get(l).push(t); }
      corpo.innerHTML = [...letras].map(([l, v]) => `<section class="letra" id="letra-${l.toLowerCase()}"><h2>${l}</h2>${silabas(v, chave).map(([s, x]) => `<div class="silaba"><h3>${s}</h3><ul class="lista${grupo === 'siglas' ? ' por-sigla' : ''}">${x.map(t => `<li><a href="${seguro(t.url)}" rel="nofollow">${seguro(t.nome)}</a>${t.sigla ? ` <abbr>${seguro(t.sigla)}</abbr>` : ''}</li>`).join('')}</ul></div>`).join('')}</section>`).join('');
    }
    for (const a of document.querySelectorAll('.letras a')) $('#letra-' + a.dataset.l) ? a.href = '#letra-' + a.dataset.l : a.removeAttribute('href');
    olhar();
  }
  function silabas(v, chave) {
    if (v.length <= 24) return [[seguro(chave(v[0])[0].toUpperCase()), v]];
    const m = new Map(); for (const t of v) { const p = chave(t), s = p[0].toUpperCase() + (/[a-z]/.test(p[1] || '') ? p[1] : ''); if (!m.has(s)) m.set(s, []); m.get(s).push(t); }
    return [...m].map(([s, x]) => [seguro(s), x]);
  }

  // As palavras-guia do alto da página de um dicionário: a primeira e a última do trecho à vista.
  let olho;
  function olhar() {
    olho?.disconnect(); guia.textContent = ''; for (const a of document.querySelectorAll('.letras a')) a.removeAttribute('aria-current'); raiz.style.setProperty('--barra', barra.offsetHeight + 'px'); const vistas = new Set();
    olho = new IntersectionObserver(es => {
      for (const e of es) e.isIntersecting ? vistas.add(e.target) : vistas.delete(e.target);
      const topo = [...vistas].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
      if (!topo) { if (corpo.getBoundingClientRect().bottom < barra.getBoundingClientRect().bottom) { guia.textContent = ''; for (const a of document.querySelectorAll('.letras a')) a.removeAttribute('aria-current'); } return; }
      const itens = topo.querySelectorAll('li a'), l = topo.parentNode.id.slice(6); if (!itens.length) return;
      guia.textContent = itens.length > 1 ? `${itens[0].textContent} a ${itens[itens.length - 1].textContent}` : itens[0].textContent;
      for (const a of document.querySelectorAll('.letras a')) if (a.dataset.l === l) { if (!a.hasAttribute('aria-current')) { a.setAttribute('aria-current', 'true'); const n = a.parentNode; if (n.scrollWidth > n.clientWidth) n.scrollTo({ left: a.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2 }); } } else a.removeAttribute('aria-current');
    }, { rootMargin: `-${Math.round(barra.offsetHeight) + 4}px 0px -55% 0px` });
    for (const s of corpo.querySelectorAll('.silaba')) olho.observe(s);
  }

  let espera; const procurarJa = () => { vistos = 40; mostrar(); };
  campo.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(procurarJa, 70); });
  $('.buscador form').addEventListener('submit', e => { e.preventDefault(); clearTimeout(espera); procurarJa(); campo.blur(); });
  limpar.addEventListener('click', () => { campo.value = ''; procurarJa(); campo.focus(); });
  campo.addEventListener('keydown', e => { if (e.key === 'Escape' && campo.value) { e.preventDefault(); campo.value = ''; procurarJa(); } });
  addEventListener('keydown', e => { if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); campo.focus(); } });
  for (const b of document.querySelectorAll('.filtros button')) b.addEventListener('click', () => {
    grupo = b.dataset.g; for (const x of document.querySelectorAll('.filtros button')) x.setAttribute('aria-pressed', x === b);
    b.scrollIntoView({ block: 'nearest', inline: 'center' }); folhear(); campo.value.trim() ? procurarJa() : contagem.textContent = conta(doGrupo(grupo).length);
  });
  new IntersectionObserver(([e]) => barra.classList.toggle('presa', !e.isIntersecting)).observe($('.abertura'));
  const q = new URLSearchParams(location.search).get('q'); if (q) { campo.value = q; procurarJa(); }
  olhar(); let gira; addEventListener('resize', () => { clearTimeout(gira); gira = setTimeout(olhar, 200); });
})();

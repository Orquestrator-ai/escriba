(() => {
'use strict';
const raiz = document.documentElement, $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const D = JSON.parse($('#dados').textContent), calmo = matchMedia('(prefers-reduced-motion: reduce)');
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const mm = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/* Tema */
$('.tema').addEventListener('click', () => {
  const novo = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro'; raiz.dataset.tema = novo;
  $('meta[name=theme-color]').content = novo === 'escuro' ? '#161512' : '#faf6ee';
  try { localStorage.setItem('orq-escriba-tema', novo); } catch {}
  pintar();
});

/* Som: um de cada vez */
let tocandoAgora = null;
const sons = {};
function som(nome) { if (!sons[nome]) { sons[nome] = new Audio(D.sons[nome]); sons[nome].preload = 'auto'; } return sons[nome]; }
function calar() { if (tocandoAgora) { const p = tocandoAgora; tocandoAgora = null; p.parar(); } }
function assumir(parar) { calar(); tocandoAgora = { parar }; return tocandoAgora; }

/* A cena da capa */
const cenas = {
  // `final` é o que o aplicativo mostra em «Texto corrido» depois da conferência, com cada troca que ele mesmo fez.
  aula: { titulo: 'Fibrilação atrial', ouvir: 'Ouvir a aula', aba: 0, ajustes: '3 termos ajustados', de: 14.6,
    final: ['Bom pessoal, vamos lá, hoje a gente fala de anticoagulação na fibrilação atrial, que é tema de todo plantão, né? A primeira pergunta é esse doente tem prótese mecânica ou estenose mitral moderada ou grave. Se tem ', ['evarfarina', 'é varfarina'], ', não tem conversa. Se não tem a primeira escolha, é o anticoagulante direto, Rivaroxabana, ', ['a Pixabana', 'apixabana'], ', ', ['da Bigatrana', 'dabigatrana'], ' e Edoxabana. Os quatro caem na prova.'] },
  palestra: { titulo: 'Ablação por cateter', ouvir: 'Ouvir a palestra', aba: 2, ajustes: 'Tradução em português', de: 4.6,
    final: ['A ablação por cateter é agora uma opção de primeira linha para pacientes selecionados com fibrilação atrial. Mas uma ablação bem-sucedida não significa que você pode parar o anticoagulante.'] },
  reuniao: { titulo: 'Promoção da sandália', ouvir: 'Ouvir a reunião', aba: 0, ajustes: '', de: 9.4,
    final: ['Eu pensei em fazer uma promoção na sandália 30 por cento de desconto para ver se gira antes do inverno. Olha, 30 é muito, a margem já é pequena, eu faria 20 no máximo. Está fechado então, 20 por cento a partir de sexta-feira só na sandália. Renata, você faz o cartaz da vitrine. Faço, faço sim, eu entrego o cartaz na quinta de tarde.'] }
};
for (const n in cenas) {
  const p = [];
  for (const [w, t, abre] of D[n].palavras) { if (/^[.,;:!?]+$/.test(w) && p.length) p[p.length - 1][0] = p[p.length - 1][0].replace(/[.,;:!?]+$/, '') + w; else p.push([w, t, abre]); }
  cenas[n].palavras = p; cenas[n].onda = [...D[n].onda].map(c => parseInt(c, 36) / 35); cenas[n].dur = D[n].dur;
}
const cena = $('#cena'), tela = $('.tela'), vivo = $('.vivo'), papel = $('.papel'), limpo = $('.limpo'), ajustes = $('.ajustes'), relogio = $('.relogio'), botao = $('.ouvir'), falado = $('.falado'), falas = $('.falado q'), onda = $('.onda'), mini = $('.mini');
const leituras = { aula: 'Demonstração do Escriba. A pessoa fala, o rascunho aparece na hora e, no fim, o aplicativo ajusta os termos: varfarina, apixabana e dabigatrana.', palestra: 'Demonstração do Escriba. A pessoa fala em inglês e o texto aparece em português: ' + cenas.palestra.final[0], reuniao: 'Demonstração do Escriba. Uma reunião de loja vira texto enquanto as pessoas falam: ' + cenas.reuniao.final[0] };
let atual = 'aula', modo = 'parado', inicio = 0, antes = 0, bem = false, base = 0, indice = 0, agora = cenas.aula.dur, quadro = 0, spans = [], adiados = [], ingleses = [], visivel = true;

function depois(f, ms) { adiados.push(setTimeout(f, ms)); }
function montarNota(n, certo) {
  const c = cenas[n]; limpo.textContent = '';
  for (const x of c.final) {
    if (typeof x === 'string') { limpo.append(x); continue; }
    if (certo) { limpo.append(el('ins', '', x[1])); continue; }
    const t = el('span', 'troca'); t.append(el('del', '', x[0]), el('ins', '', x[1])); limpo.append(t);
  }
  $('.nota h3').textContent = c.titulo; $$('.abinhas > *').forEach((x, i) => x.classList.toggle('vale', i === c.aba)); ajustes.textContent = ''; ajustes.append(el(n === 'aula' ? 'u' : 'span', '', c.ajustes)); ajustes.style.opacity = certo ? 1 : 0;
}
function montarVivo(n) {
  vivo.textContent = ''; vivo.style.transform = ''; spans = []; let p = null;
  for (const [w, , abre] of cenas[n].palavras) { if (!p || abre) { p = el('p'); vivo.append(p); } const s = el('span', '', w); p.append(s, ' '); spans.push(s); }
  indice = 0; falas.textContent = ''; ingleses = []; cena.dataset.cena = n;
  falado.hidden = n !== 'palestra';
  if (n === 'palestra') for (const [w, t] of D.palestra.ingles) { const s = el('span', '', w); s.hidden = true; falas.append(s); ingleses.push([s, t]); }
}
function escrever(t, seco) {
  const p = cenas[atual].palavras; let mudou = false;
  if (seco) vivo.style.transition = 'none';
  while (indice < p.length && p[indice][1] <= t) { const s = spans[indice++]; if (seco) { s.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { s.style.transition = ''; })); } s.classList.add('dita'); mudou = true; }
  for (const [s, q] of ingleses) s.hidden = q > t;
  if (mudou) {
    const s = spans[indice - 1], fundo = s.offsetTop + s.offsetHeight + 6, cabe = papel.clientHeight - 4;
    vivo.style.transform = fundo > cabe ? `translateY(${cabe - fundo}px)` : '';
  }
  if (seco) requestAnimationFrame(() => { vivo.style.transition = ''; });
}
function terminar() {
  modo = 'fim'; botao.removeAttribute('data-tocando'); rotulo(); tela.dataset.fim = '';
  depois(() => { montarNota(atual, false); tela.dataset.passo = 'nota'; delete tela.dataset.fim; }, 620);
  depois(() => { const ts = $$('.troca', limpo);
    ts.forEach((t, i) => depois(() => { const ins = $('ins', t); t.style.width = t.offsetWidth + 'px'; void t.offsetWidth; t.classList.add('certa'); t.style.width = ins.offsetWidth + 'px'; depois(() => t.replaceWith(ins), 1300); }, i * 620));
    depois(() => { ajustes.style.opacity = 1; }, Math.max(300, ts.length * 620 + 500)); }, 1500);
  repousar();
}
let repouso = 0;
function repousar() { const z = performance.now(); (function anda() { repouso = Math.min(1, (performance.now() - z) / 700); pintar(); if (repouso < 1 && modo === 'fim') quadro = requestAnimationFrame(anda); })(); }
function rotulo() { const c = cenas[atual], t = modo === 'som'; botao.setAttribute('aria-label', t ? 'Parar' : c.ouvir); $('span', botao).replaceChildren(t ? 'Parar' : 'Ouvir', t ? '' : el('i', '', c.ouvir.slice(5))); botao.toggleAttribute('data-tocando', t); }
function limparEspera() { adiados.forEach(clearTimeout); adiados = []; cancelAnimationFrame(quadro); }
function comecar(n, comSom, de) {
  calar(); limparEspera(); atual = n; montarVivo(n); tela.dataset.passo = 'gravar'; delete tela.dataset.fim; $('#leitura').textContent = leituras[n]; base = de; agora = de; repouso = 0;
  escrever(de, true); modo = comSom ? 'som' : 'mudo'; rotulo();
  if (comSom) {
    const a = som(n), eu = assumir(() => { a.pause(); if (modo === 'som') parado(n); });
    a.currentTime = de; a.onended = () => { if (tocandoAgora === eu) tocandoAgora = null; };
    a.onpause = () => { if (!a.ended && tocandoAgora === eu) calar(); };   // uma ligação cortou o som
    a.play().catch(() => { if (tocandoAgora !== eu) return; tocandoAgora = null; modo = 'mudo'; inicio = antes = performance.now(); rotulo(); });
  } else inicio = antes = performance.now();
  quadro = requestAnimationFrame(passo);
}
function parado(n) { limparEspera(); atual = n; modo = 'fim'; agora = cenas[n].dur; montarNota(n, true); montarVivo(n); escrever(99, true); tela.dataset.passo = 'nota'; repouso = 1; rotulo(); pintar(); }
function passo(z) {
  const c = cenas[atual];
  // Sem som, o relógio só anda com a cena à vista e a guia aberta; e a correção espera o telefone aparecer bem.
  if (modo === 'mudo' && (!visivel || z - antes > 250 || (base + (z - inicio) / 1000 >= c.dur + .5 && !bem))) inicio += Math.max(0, z - antes);
  antes = z;
  agora = modo === 'som' ? som(atual).currentTime : base + (z - inicio) / 1000;
  if (visivel || modo === 'som') { escrever(agora); relogio.textContent = mm(Math.min(agora, c.dur)); pintar(); }
  if (agora >= c.dur + (modo === 'som' ? -.06 : .5)) { escrever(99); pintar(); terminar(); return; }
  quadro = requestAnimationFrame(passo);
}

/* As ondas: a vermelha viaja até o telefone, a de dentro é a do aplicativo */
const medida = new Map();
function preparar(cv) {
  const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1), m = medida.get(cv);
  if (!m || m.w !== r.width || m.h !== r.height || m.d !== d) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); medida.set(cv, { w: r.width, h: r.height, d }); }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, r.width, r.height); return [g, r.width, r.height];
}
function barra(g, x, m, h, l) { g.beginPath(); g.roundRect(x - l / 2, m - h / 2, l, Math.max(l, h), l / 2); g.fill(); }
function pintar() {
  const c = cenas[atual], estilo = getComputedStyle(raiz), e = c.onda, val = t => { const i = t / .04; if (i < 0 || i >= e.length) return 0; return Math.max(e[Math.floor(i)], (e[Math.floor(i) - 1] || 0) * .8); };
  const [g, w, h] = preparar(onda); if (!w) return;
  const vel = 92, larg = w > 300 ? 3.4 : 2.8, pas = w > 300 ? 9 : 7.4, seg = pas / vel, meio = h / 2, t = agora;
  const dali = botao.getBoundingClientRect().right - onda.getBoundingClientRect().left + 9;
  g.fillStyle = estilo.getPropertyValue('--sinal'); g.globalAlpha = .5; g.fillRect(dali - 20, meio - .5, w, 1); g.globalAlpha = 1;
  const k0 = Math.floor(t / seg);
  for (let k = k0; k < k0 + w / pas + 2; k++) {
    const x = w - (k * seg - t) * vel; if (x < dali || x > w + 4) continue;
    const v = val(k * seg) * (1 - repouso) + e[(k * 7) % e.length] * .66 * repouso;
    barra(g, x, meio, 3 + v * (h - 8) * (.42 + .58 * Math.sin(Math.PI * Math.min(1, .12 + x / w))), larg);
  }
  if (tela.dataset.passo === 'gravar') {
    const [m, mw, mh] = preparar(mini); if (!mw) return;
    const n = 50, p = mw / n; m.fillStyle = estilo.getPropertyValue('--tinta');
    const q = Math.floor(agora / .1);
    for (let i = 0; i < n; i++) { const tt = (q - (n - i)) * .1; m.globalAlpha = i > n - 9 ? (n - i) / 9 : .82; barra(m, i * p + p / 2, mh / 2, 1.4 + val(tt) * (mh - 2), Math.max(1.2, p * .36)); }
  }
}
botao.addEventListener('click', () => { if (modo === 'som') calar(); else comecar(atual, true, 0); });
const abas = $$('.cenas button');
function trocarAba(b, foco) {
  const estavaComSom = modo === 'som'; calar();
  abas.forEach(x => { const s = x === b; x.setAttribute('aria-selected', s); x.tabIndex = s ? 0 : -1; }); if (foco) b.focus();
  $('#fone').setAttribute('aria-labelledby', b.id);
  const n = b.dataset.cena; if (calmo.matches && !estavaComSom) parado(n); else comecar(n, estavaComSom, estavaComSom ? 0 : cenas[n].de);
}
abas.forEach((b, i) => { b.addEventListener('click', () => trocarAba(b)); b.addEventListener('keydown', ev => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { ev.preventDefault(); trocarAba(abas[(i + d + abas.length) % abas.length], true); } }); });
new IntersectionObserver(x => { const r = x[0]; visivel = r.intersectionRatio > .12; bem = r.intersectionRatio >= .5 || r.intersectionRect.height > innerHeight * .55; }, { threshold: [0, .1, .13, .2, .3, .4, .5, .6] }).observe($('#fone'));
$('.pronta').addEventListener('click', () => { calar(); parado(atual); });
new ResizeObserver(() => { if (modo === 'fim' || modo === 'parado') pintar(); }).observe(cena);

/* Errata: ouvir a mesma fala que gerou as duas leituras */
const pausa = '<svg class="pausa" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 4h3.800v16H6.500zM13.700 4h3.800v16h-3.800z"/></svg>', play = '<svg class="toca" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.2v15.6a.8.8 0 0 0 1.2.7l12.3-7.8a.8.8 0 0 0 0-1.4L8.2 3.5A.8.8 0 0 0 7 4.2z"/></svg>';
$('#linhas-errata').textContent = '';
D.errata.forEach(([ouvido, certo], i) => {
  const tr = el('tr'), a = el('td'), b = el('td', 'ouvido'), c = el('td', 'certo', certo), bt = el('button', 'pequeno-play');
  bt.type = 'button'; const solto = () => { bt.removeAttribute('data-tocando'); bt.setAttribute('aria-label', 'Ouvir a fala de ' + certo); }; solto(); bt.innerHTML = play + pausa; a.append(bt); b.append(el('span', '', ouvido)); tr.append(a, b, c); $('#linhas-errata').append(tr);
  bt.addEventListener('click', () => {
    if (bt.hasAttribute('data-tocando')) return calar();
    const s = som('e' + i), eu = assumir(() => { s.pause(); solto(); });
    bt.dataset.tocando = ''; bt.setAttribute('aria-label', 'Parar'); s.currentTime = 0; s.onended = () => { solto(); if (tocandoAgora === eu) tocandoAgora = null; }; s.play().catch(solto);
  });
});

/* Edição bilíngue */
const livro = $('#livro'), pIng = $('#em-ingles'), pPt = $('#em-portugues'), bLivro = $('#ouvir-palestra');
const emSpans = (p, lista) => { p.textContent = ''; return lista.map(([w, t]) => { const s = el('span', '', w); p.append(s, ' '); return [s, t]; }); };
const linhaIng = emSpans(pIng, D.palestra.ingles), linhaPt = emSpans(pPt, cenas.palestra.final[0].split(' ').map((w, i) => [w, (cenas.palestra.palavras[i] || cenas.palestra.palavras.at(-1))[1]]));
bLivro.addEventListener('click', () => {
  if (bLivro.hasAttribute('data-tocando')) return calar();
  const a = new Audio(D.sons.palestra); let q = 0;
  const fim = () => { cancelAnimationFrame(q); bLivro.removeAttribute('data-tocando'); $('span', bLivro).textContent = 'Ouvir a palestra'; delete livro.dataset.lendo; };
  const eu = assumir(() => { a.pause(); fim(); });
  const andar = () => { for (const [s, t] of [...linhaIng, ...linhaPt]) s.classList.toggle('dita', t <= a.currentTime + .1); q = requestAnimationFrame(andar); };
  bLivro.dataset.tocando = ''; $('span', bLivro).textContent = 'Parar'; livro.dataset.lendo = '';
  a.onended = () => { cancelAnimationFrame(q); [...linhaIng, ...linhaPt].forEach(([s]) => s.classList.add('dita')); setTimeout(() => { if (tocandoAgora !== eu) return; tocandoAgora = null; fim(); }, 900); };
  a.onpause = () => { if (!a.ended && tocandoAgora === eu) calar(); };
  a.play().then(andar).catch(fim);
});

/* Resumo: cada tópico mostra a fala de onde saiu */
const resumos = D.resumos;
const topicos = $('#topicos');
function mostrarResumo(n) {
  topicos.textContent = ''; let k = 0;
  for (const [nome, itens] of resumos[n]) {
    const bloco = el('div', nome === 'Tarefas' ? 'tarefa' : ''); if (nome) bloco.append(el('h4', '', nome));
    for (const [t, texto, fala] of itens) {
      const id = 'fala-' + n + k++, b = el('button', 'topico'), q = el('blockquote', 'origem', '«' + fala + '»'); b.type = 'button'; q.id = id; q.hidden = true;
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', id); b.append(el('span', '', texto), el('time', '', mm(t)));
      b.addEventListener('click', () => { const abrir = q.hidden; q.hidden = !abrir; b.setAttribute('aria-expanded', String(abrir)); });
      bloco.append(b, q);
    }
    topicos.append(bloco);
  }
  $$('.topico', topicos)[1].click();
}
const abasR = $$('[data-resumo]');
abasR.forEach((b, i) => { const ir = (x, foco) => { abasR.forEach(y => { y.setAttribute('aria-selected', y === x); y.tabIndex = y === x ? 0 : -1; }); topicos.setAttribute('aria-labelledby', x.id); mostrarResumo(x.dataset.resumo); if (foco) x.focus(); };
  b.addEventListener('click', () => ir(b)); b.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); ir(abasR[1 - i], true); } }); });
mostrarResumo('aula');

/* Busca de verdade, em três notas de exemplo */
const notas = D.notas;
const chave = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), campo = $('#pesquisa'), lista = $('#achados'), quantos = $('.quantos');
function grifar(p, texto, termo) {
  const a = chave(texto); if (a.length !== texto.length) { p.append(texto); return; } let i = 0, j;
  while ((j = a.indexOf(termo, i)) >= 0) { p.append(texto.slice(i, j), el('mark', '', texto.slice(j, j + termo.length))); i = j + termo.length; } p.append(texto.slice(i));
}
function buscar() {
  const q = campo.value.trim(), termo = chave(q); lista.textContent = '';
  if (termo.length < 2) { quantos.textContent = 'Três notas de exemplo: uma aula, uma reunião e uma palestra traduzida.'; return; }
  const bons = []; for (const [titulo, falas] of notas) for (const [t, f] of falas) if (chave(f).includes(termo)) bons.push([0, titulo, t, f]);
  const notasCom = new Set(bons.map(x => x[1])).size;
  quantos.textContent = bons.length ? `${bons.length} ${bons.length === 1 ? 'fala' : 'falas'} em ${notasCom} ${notasCom === 1 ? 'nota' : 'notas'}` : `Ninguém disse «${q}» nestas três notas de exemplo. Tente aspirina, desconto ou quinta.`;
  for (const [, titulo, t, f] of bons.slice(0, 5)) { const li = el('li'), d = el('div'), p = el('p'); grifar(p, f, termo); d.append(p, el('small', '', titulo)); li.append(el('time', '', mm(t)), d); lista.append(li); }
}
campo.addEventListener('input', buscar); campo.addEventListener('keydown', e => { if (e.key === 'Enter') campo.blur(); }); $$('.sugestoes button').forEach(b => b.addEventListener('click', () => { campo.value = b.textContent; buscar(); })); buscar();

/* Botão de baixar que acompanha a leitura */
const acompanha = $('#acompanha'), alvos = new Set(); let passou = false;
const olho = new IntersectionObserver(xs => { xs.forEach(x => { x.isIntersecting ? alvos.add(x.target) : alvos.delete(x.target); if (x.target.closest('.capa')) passou = !x.isIntersecting && x.boundingClientRect.top < 0; }); acompanha.toggleAttribute('data-visivel', passou && !alvos.size); });
function vigiar() { olho.disconnect(); alvos.clear(); $$('[data-baixar],.fecho .botao,.planos .botao,.rodape').filter(x => x.offsetParent).forEach(x => olho.observe(x)); }
vigiar();

/* Faixa da prévia */
const fases = $$('[data-ir-fase]'), porques = $('[data-ver-porques]');
if (porques) {
const marcar = () => { fases.forEach(b => b.setAttribute('aria-pressed', b.dataset.irFase === raiz.dataset.fase)); porques.setAttribute('aria-pressed', 'porques' in raiz.dataset); porques.textContent = 'porques' in raiz.dataset ? 'Esconder os porquês' : 'Ver os porquês'; vigiar(); };
fases.forEach(b => b.addEventListener('click', () => { raiz.dataset.fase = b.dataset.irFase; marcar(); }));
porques.addEventListener('click', () => { if ('porques' in raiz.dataset) delete raiz.dataset.porques; else raiz.dataset.porques = ''; marcar(); }); marcar();
}

/* Começa sozinha uma vez, em silêncio. Quem pediu menos movimento vê a nota pronta. */
document.fonts.ready.then(() => { if (calmo.matches || raiz.dataset.limpa === 'fim') parado('aula'); else comecar('aula', false, cenas.aula.de); });
})();

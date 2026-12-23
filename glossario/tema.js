(() => {
  const $ = s => document.querySelector(s), raiz = document.documentElement;
  $('.tema').addEventListener('click', () => {
    const novo = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro'; raiz.dataset.tema = novo;
    $('meta[name=theme-color]').content = novo === 'escuro' ? '#161512' : '#faf6ee';
    try { localStorage.setItem('orq-escriba-tema', novo); } catch {}
  });
})();

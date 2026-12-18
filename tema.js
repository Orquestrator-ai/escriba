(() => {
  'use strict';
  const chave='orq-escriba-tema';
  const raiz=document.documentElement;
  const sistema=matchMedia('(prefers-color-scheme: dark)');
  const salvo=()=>{try{return localStorage.getItem(chave)}catch{return null}};
  let preferencia=salvo();
  function aplicar(){
    const escuro=preferencia==='escuro'||(preferencia!=='claro'&&sistema.matches);
    raiz.dataset.tema=escuro?'escuro':'claro';
    raiz.classList.toggle('orq-dark',escuro);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',escuro?'#161512':'#faf6ee');
    document.querySelectorAll('[data-tema-botao]').forEach(el=>{
      el.setAttribute('aria-pressed',String(escuro));
      el.title=escuro?'Usar tema claro':'Usar tema escuro';
    });
  }
  aplicar();
  sistema.addEventListener('change',aplicar);
  addEventListener('storage',e=>{if(e.key===chave||e.key===null){preferencia=salvo();aplicar()}});
  addEventListener('pageshow',e=>{if(e.persisted){preferencia=salvo();aplicar()}});
  document.addEventListener('DOMContentLoaded',()=>{
    aplicar();
    document.querySelectorAll('[data-tema-botao]').forEach(el=>el.addEventListener('click',()=>{
      preferencia=raiz.dataset.tema==='escuro'?'claro':'escuro';
      try{localStorage.setItem(chave,preferencia)}catch{}
      aplicar();
    }));
    document.querySelector('[data-imprimir]')?.addEventListener('click',()=>window.print());
  },{once:true});
})();

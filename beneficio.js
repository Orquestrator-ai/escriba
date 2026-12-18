// A ponte é habilitada junto com a página da conta, após habilitar o emissor do atributo.
// Esta resposta personaliza o convite. O cálculo da contratação pertence ao servidor.
(() => {
  if (location.origin!=='https://escriba.orquestrator.ai' ||
      document.currentScript?.dataset.conta!=='ativa' || window.top!==window.self) return;
  const origem='https://orquestrator.ai';
  const ponte=document.createElement('iframe');
  ponte.hidden=true;
  ponte.title='Consultar benefício do MedPanel';
  ponte.referrerPolicy='no-referrer';
  ponte.src=origem+'/conta/escriba/';
  const anual=document.querySelector('.anual');
  const campos=[anual.querySelector('h3 em'),anual.querySelector('.valor').firstChild,
    anual.querySelector('.economia'),anual.querySelector('[data-plano]').firstChild];
  const padrao=campos.map(n=>n.textContent);
  const especial=['50% com MedPanel','R$ 239,40 ','Sua conta tem MedPanel anual. Você economiza R$ 239,40 em 12 meses.','Quero testar com o benefício '];
  const botao=anual.querySelector('[data-plano]');
  let id;
  function mostrar(ativo) {
    const valores=ativo?especial:padrao;
    campos.forEach((n,i)=>{n.textContent=valores[i]});
    botao.dataset.plano=ativo?'medpanel':'anual';
    document.querySelector('.beneficio').hidden=ativo;
  }
  function consultar(){
    id=crypto.randomUUID();
    ponte.contentWindow.postMessage({evento:'escriba/consultar',id},origem);
  }
  window.addEventListener('message',({origin,source,data})=>{
    if(origin!==origem || source!==ponte.contentWindow || !id || data?.id!==id || data.evento!=='escriba/oferta')return;
    mostrar(data.ativo===true);
  });
  ponte.addEventListener('load',consultar);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){id=null;mostrar(false);}
    else consultar();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)consultar()});
  document.body.append(ponte);
})();

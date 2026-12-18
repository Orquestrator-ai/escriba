(() => {
  'use strict';
  const el = selector => document.querySelector(selector);
  const todos = selector => [...document.querySelectorAll(selector)];
  const linhas = [3,6,9,7,15,24,12,7,9,18,29,14,8,4,7,14,12,6,3,5,12,20,7,3,6,10,7,14,22,17,25,35,17,39,47,26,11,19,9,12,6,4,10,7,5,3,6,11,19,10,7,4,9,8,6,11,16,27,13,7,5,10,6,4,5,2];
  linhas.forEach((h, i) => {
    const barra = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const eixo of ['x1','x2']) barra.setAttribute(eixo, 12 + i*536/(linhas.length-1));
    barra.setAttribute('y1', 56-h);
    barra.setAttribute('y2', 56+h);

    el('#barras').append(barra);
  });

  const busca=el('#pesquisa');
  const lista=el('#nota');
  const notas={
    aula:{rotulo:'aula', termo:'valva mitral',
      frases:todos('#nota li').map(li=>[li.firstElementChild.textContent,li.lastElementChild.textContent])},
    reuniao:{rotulo:'reunião',termo:'quinta-feira',frases:[
      ['02:18','Quem vai revisar a apresentação de cardiologia?'],
      ['06:45','A Marina entrega os slides até quinta-feira.'],
      ['11:07','Na sexta, às nove, a gente ensaia a apresentação.']
    ]}
  };
  const normalizar=texto=>texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  let atual='aula';
  function pesquisar(){
    const termo=normalizar(busca.value.trim());
    const nota=notas[atual];
    let acertos=0;
    lista.replaceChildren();
    for(const [hora,frase] of nota.frases){
      const li=document.createElement('li');
      const tempo=document.createElement('time');
      const [m,s]=hora.split(':');
      tempo.dateTime='PT'+m+'M'+s+'S';
      tempo.textContent=hora;
      const texto=document.createElement('span');
      const simples=normalizar(frase);
      let inicio=0;
      while(termo && inicio<frase.length){
        const achou=simples.indexOf(termo,inicio);
        if(achou===-1)break;
        if(!inicio)acertos++;
        const marca=document.createElement('mark');
        marca.textContent=frase.slice(achou,achou+termo.length);
        texto.append(frase.slice(inicio,achou),marca);
        inicio=achou+termo.length;
      }
      texto.append(frase.slice(inicio));
      li.classList.toggle('achou',inicio>0);
      li.append(tempo,texto);
      lista.append(li);
    }
    const resultado=!termo?'Busque uma palavra acima':acertos===0?'Nenhum trecho encontrado':
      acertos===1?'1 trecho encontrado':acertos+' trechos encontrados';
    el('#resultado').textContent='Exemplo de '+nota.rotulo+' · '+resultado;
  }
  todos('[data-nota]').forEach(b=>b.addEventListener('click',()=>{
    atual=b.dataset.nota;
    todos('[data-nota]').forEach(outro=>outro.setAttribute('aria-pressed',String(outro===b)));
    busca.value=notas[atual].termo;
    pesquisar();
  }));
  busca.addEventListener('input',pesquisar);
  busca.addEventListener('focus',()=>busca.select());
  pesquisar();

  const tela = el('#tela');
  const descricoes = {
    gravar: tela.alt,
    'gravar-ingles':'O Escriba em modo escuro, com o inglês como idioma da fala e o português como idioma do texto.',
    biblioteca:'Biblioteca de notas do Escriba com busca por palavra e uma nota de exemplo.'
  };
  todos('details').forEach(item => {
    const ajustar = () => {
      item.querySelector('use').setAttribute('href',item.open?'#menos':'#mais');
      if (!item.open) return;
      for (const outro of todos('details')) if (item!==outro) outro.open=false;
      tela.src='assets/'+item.dataset.tela+'.webp';
      tela.alt=descricoes[item.dataset.tela];
    };
    item.addEventListener('toggle',ajustar);
    if(item.open) ajustar();
  });
  el('#ampliar').addEventListener('click', () => {
    el('#ampliada').src=tela.src;
    el('#ampliada').alt=tela.alt;
    abrirDialogo(el('#galeria'),el('#ampliar'));
  });
  function abrirDialogo(dialogo,origem) {
    origem.focus({preventScroll:true});
    dialogo.addEventListener('close', () => {
      if (!dialogo.open) origem.focus({preventScroll:true});
    },{once:true});
    dialogo.showModal();
  }
  const pedido = el('#pedido');
  const planos = {
    mensal: 'Mensal · R$ 39,90 por mês',
    anual: 'Anual · R$ 359,00 por ano',
    medpanel: 'Anual com MedPanel · R$ 239,40 por ano'
  };
  const textoBase=el('#explica').textContent;
  const avisar=(origem,assunto,corpo)=>{
    el('#email').href='mailto:contato@orquestrator.app?subject='+encodeURIComponent(assunto)+'&body='+encodeURIComponent(corpo);
    el('#retorno').textContent='';
    abrirDialogo(pedido,origem);
  };
  todos('[data-loja]').forEach(link=>link.addEventListener('click',evento=>{
    if(typeof pedido.showModal!=='function'||evento.metaKey||evento.ctrlKey)return;
    evento.preventDefault();
    const apple=link.dataset.loja==='apple';
    const loja=apple?'App Store':'Google Play';
    el('#titulo-pedido').textContent=loja;
    el('.escolha').textContent=apple?'Escriba para iPhone':'Escriba para Android';
    el('#explica').textContent=apple
      ?'O Escriba está em preparação. Peça para receber um aviso quando o download para iPhone estiver disponível.'
      :'Ainda não há uma versão para Android confirmada. Escreva para receber um aviso caso ela seja lançada.';
    el('.exclusivo').hidden=true;
    avisar(link,'Escriba — '+loja,'Olá! Tenho interesse no Escriba. Gostaria de receber um aviso se o aplicativo ficar disponível na '+loja+'.');
  }));
  todos('[data-plano]').forEach(link=>link.addEventListener('click',evento=>{
    if(typeof pedido.showModal!=='function'||evento.metaKey||evento.ctrlKey)return;
    evento.preventDefault();
    const plano=link.dataset.plano;
    el('#titulo-pedido').textContent='Teste de 7 dias';
    el('#explica').textContent=textoBase;
    el('.escolha').textContent=planos[plano];
    el('.exclusivo').hidden=plano!=='medpanel';
    avisar(link,'Escriba — aviso de lançamento','Olá! Quero receber o aviso de lançamento do Escriba para testar por 7 dias.\n\nPlano de interesse: '+planos[plano]+'.');
  }));
  el('#copiar').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(el('.copiar span').textContent);
      el('#retorno').textContent='Endereço copiado.';
    } catch {
      const selecao=window.getSelection();
      selecao.selectAllChildren(el('.copiar span'));
      el('#retorno').textContent='Copie o endereço selecionado.';
    }
  });
  for (const modal of todos('dialog')) modal.addEventListener('click', ({target,clientX:x,clientY:y}) => {
    const r=modal.getBoundingClientRect();
    if (target===modal && (x<r.left||x>r.right||y<r.top||y>r.bottom)) modal.close();
  });
})();

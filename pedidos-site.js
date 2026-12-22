(() => {
  'use strict';
  const base='https://avelqira-atendimento.avelqira-makebeauty.workers.dev';
  const money=value=>Number(value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-labelledby','order-result-title');
  dialog.style.cssText='border:1px solid #e5c582;border-radius:16px;max-width:420px;width:calc(100vw - 40px);background:#fffdf9;color:#342a29;padding:24px;font:15px/1.55 system-ui';
  dialog.innerHTML='<h2 id="order-result-title" style="color:#691f2d;margin-top:0">Seu pedido</h2><p data-status role="status" aria-live="polite"></p><p data-detail></p><a data-continue target="_blank" rel="noopener noreferrer" hidden style="display:block;background:#0d3d35;color:white;padding:12px;text-align:center;border-radius:8px;text-decoration:none">Continuar no WhatsApp</a><button data-retry type="button" hidden>Tentar registrar novamente</button><button data-close type="button" style="margin-top:16px;padding:10px">Fechar</button>';
  document.body.append(dialog);
  const status=dialog.querySelector('[data-status]'),detail=dialog.querySelector('[data-detail]'),link=dialog.querySelector('a'),retry=dialog.querySelector('[data-retry]');
  let busy=false,current=null,memoryIntent=null;
  const newOrder=document.createElement('button');newOrder.type='button';newOrder.textContent='Fazer outro pedido';newOrder.hidden=true;newOrder.style.cssText='margin-left:10px;padding:10px';dialog.append(newOrder);
  newOrder.onclick=()=>{memoryIntent=null;try{sessionStorage.removeItem('avelqira-order-intent');}catch{}current=null;dialog.close();};
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  function pending(items,paymentMethod,type){
    const signature=JSON.stringify({paymentMethod,type,items:[...items].sort((a,b)=>a.codigo.localeCompare(b.codigo))});
    let previous=memoryIntent;try{previous=JSON.parse(sessionStorage.getItem('avelqira-order-intent')||'null')||previous;}catch{}
    if(previous?.signature===signature&&/^WEB-[a-f0-9-]{36}$/i.test(previous.id||''))return previous.id;
    const id='WEB-'+crypto.randomUUID();memoryIntent={signature,id};try{sessionStorage.setItem('avelqira-order-intent',JSON.stringify(memoryIntent));}catch{}
    return id;
  }
  async function submit(){
    if(busy||!current)return;busy=true;retry.hidden=true;newOrder.hidden=true;link.hidden=true;status.textContent='Registrando seu pedido…';detail.textContent='A venda e a disponibilidade serão confirmadas pela loja.';
    try{
      const response=await fetch(base+'/api/pedidos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(current),signal:AbortSignal.timeout(20000),credentials:'omit'});
      const result=await response.json();
      if(!response.ok||!result.salvo)throw new Error(result.erro||'Não foi possível registrar agora.');
      status.textContent=`Pedido ${result.pedido_id} registrado. Total: ${money(result.total)}.`;
      detail.textContent='Aguardando confirmação da loja. Continue no WhatsApp para combinar disponibilidade, pagamento e entrega. O registro não reserva mercadorias.';
      const lines=result.itens.map(p=>`${p.quantidade}x ${p.nome} — ${money(p.subtotal)}`).join('\n');
      const text=`Olá, equipe AVELQIRA! Gostaria de confirmar o pedido ${result.pedido_id}.\n\n${lines}\n\nTotal estimado: ${money(result.total)}\nPagamento: ${current.forma_pagamento}\n\nAguardo a confirmação de disponibilidade e as orientações para finalizar minha compra.`;
      const phone=String(window.AVELQIRA_CONFIG?.whatsappNumber||'').replace(/\D/g,'');
      link.href=`https://wa.me/${phone}?text=${encodeURIComponent(text)}`;link.hidden=!phone;
      newOrder.hidden=false;
    }catch(error){status.textContent=error.name==='TimeoutError'?'A confirmação demorou. Tente registrar novamente usando este mesmo pedido.':error.message;detail.textContent='O pedido pode já ter sido recebido. O botão de tentar novamente usa o mesmo código para evitar duplicação.';retry.hidden=false;}
    finally{busy=false;}
  }
  retry.onclick=submit;
  window.AVELQIRA_ORDER={checkout(items,paymentMethod,type){if(busy){if(!dialog.open)dialog.showModal();return;}const cleaned=items.map(p=>({codigo:p.codigo,quantidade:p.quantidade}));current={pedido_id:pending(cleaned,paymentMethod,type),itens:cleaned,forma_pagamento:paymentMethod,tipo:type};if(!dialog.open)dialog.showModal();submit();}};
  // Only the public snapshot is read; older than ten minutes becomes "sob consulta" server-side.
  let quantities=new Map();
  function paint(){document.querySelectorAll('[data-open-detail]').forEach(card=>{const label=card.querySelector('.product-availability');if(!label)return;const quantity=quantities.get(card.dataset.openDetail);label.textContent=quantity===undefined||quantity===null?'Disponibilidade sob consulta':quantity===0?'Sem estoque no momento':`${quantity} unidade(s) em estoque`;});}
  const observer=new MutationObserver(()=>{observer.disconnect();paint();observer.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});});
  async function refresh(){try{const response=await fetch(base+'/api/estoque',{signal:AbortSignal.timeout(5000),credentials:'omit'});if(!response.ok)throw new Error();const result=await response.json();quantities=new Map(result.produtos.map(p=>[p.codigo,p.quantidade]));}catch{quantities=new Map();}observer.disconnect();paint();observer.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});}
  refresh();setInterval(refresh,60000);
})();

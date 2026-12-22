(() => {
  'use strict';
  // Enable only after the public API has been deployed and verified.
  const endpoint = window.AVELQIRA_CHAT_CONFIG?.endpoint;
  if (typeof endpoint !== 'string') return;
  let api;
  try { api = new URL(endpoint); } catch { return; }
  if (api.protocol !== 'https:' || api.username || api.password || api.search || api.hash || /^(localhost|127\.|\[::1\])/.test(api.hostname)) return;
  const launcher=document.createElement('button');
  launcher.type='button'; launcher.className='avel-chat-launch'; launcher.textContent='Tirar dúvidas'; launcher.setAttribute('aria-haspopup','dialog');
  const dialog=document.createElement('dialog'); dialog.className='avel-chat'; dialog.setAttribute('aria-labelledby','avel-chat-title');
  dialog.innerHTML=`<header><div><strong id="avel-chat-title">Atendimento AVELQIRA</strong><small>Assistente virtual</small></div><button type="button" data-close aria-label="Fechar atendimento">×</button></header><div class="avel-chat-log" role="log" aria-live="polite" aria-label="Conversa"></div><p class="avel-chat-status" role="status"></p><form><label for="avel-chat-input">Sua mensagem</label><div class="avel-chat-compose"><input id="avel-chat-input" maxlength="1000" placeholder="Pergunte sobre um produto…" autocomplete="off" required><button type="submit">Enviar</button></div></form><a class="avel-chat-human" target="_blank" rel="noopener noreferrer">Falar com a loja pelo WhatsApp ↗</a><p class="avel-chat-note">A IA pode errar. As mensagens são processadas pelo Google Gemini. Confirme seu pedido com a loja e evite enviar dados pessoais.</p>`;
  document.body.append(launcher,dialog);
  const log=dialog.querySelector('[role=log]'),form=dialog.querySelector('form'),input=form.querySelector('input'),send=form.querySelector('button'),status=dialog.querySelector('[role=status]');
  const phone=String(window.AVELQIRA_CONFIG?.whatsappNumber||'').replace(/\D/g,'');
  const human=dialog.querySelector('a');human.href=`https://wa.me/${phone}?text=${encodeURIComponent('Olá, equipe AVELQIRA! 💚 Estava olhando os produtos no site e gostaria de uma ajudinha por aqui.')}`;if(!phone)human.hidden=true;
  let sessionId;try{sessionId=sessionStorage.getItem('avelqira-chat-session');if(!/^[a-f0-9-]{36}$/i.test(sessionId||'')){sessionId=crypto.randomUUID();sessionStorage.setItem('avelqira-chat-session',sessionId);}}catch{sessionId=crypto.randomUUID();}
  function add(text,who){const message=document.createElement('p');message.className=`avel-chat-message ${who}`;const name=document.createElement('strong');name.textContent=who==='client'?'Você':'AVELQIRA';const body=document.createElement('span');body.textContent=text;message.append(name,body);log.append(message);log.scrollTop=log.scrollHeight;}
  add('Olá! Posso ajudar com produtos, preços e disponibilidade. O que você procura?','assistant');
  launcher.addEventListener('click',()=>{dialog.showModal();input.focus();});
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>launcher.focus());
  let busy=false;
  form.addEventListener('submit',async event=>{event.preventDefault();const mensagem=input.value.trim();if(busy||!mensagem)return;busy=true;send.disabled=true;input.disabled=true;add(mensagem,'client');input.value='';status.textContent='Consultando a loja…';
    try{const response=await fetch(api.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mensagem,sessionId}),signal:AbortSignal.timeout(50000),credentials:'omit'});const data=await response.json();if(!response.ok)throw new Error(data.erro||'Não foi possível responder agora.');if(typeof data.resposta!=='string'||!data.resposta.trim())throw new Error('Não foi possível responder agora.');add(data.resposta,'assistant');status.textContent='';}
    catch(error){status.textContent=error.name==='TimeoutError'?'A consulta demorou. Tente novamente ou fale com a loja pelo WhatsApp.':error.message;}
    finally{busy=false;send.disabled=false;input.disabled=false;if(dialog.open)input.focus();}
  });
})();

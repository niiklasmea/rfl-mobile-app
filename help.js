(() => {
  'use strict';
  const overlay=document.getElementById('helpDialog');
  const panel=overlay.querySelector('[role="dialog"]');
  const trigger=document.getElementById('openHelp');
  const closeButton=document.getElementById('closeHelp');
  const app=document.getElementById('app');
  let previousFocus=null,previousInert=false;

  const copy={
    bugTitle:['Hast du einen Fehler / Bug gefunden?','Found a bug?'],
    bugHint:['Was hast du gemacht und was ist passiert? Bitte keine Passwörter oder Codes eintragen.','What did you do and what happened? Leave out passwords and codes.'],
    bugLocal:['Speichere den Bericht und hänge ihn selbst an deine Nachricht in Discord an.','Save your report, then attach it to your Discord message.'],
    bugOpen:['Discord öffnen','Open Discord'],bugSave:['Bericht speichern','Save report']
  };
  for(const [key,[de,en]] of Object.entries(copy)){
    words.de[key]=de;words.en[key]=en;
    panel.querySelector('[data-i="'+key+'"]').textContent=lang==='de'?de:en;
  }
  const bug=panel.querySelector('#bugDescription'),save=panel.querySelector('#saveBug');
  panel.querySelector('#bugDiscord').href=panel.querySelector('#helpDiscordLink').href;
  bug.oninput=()=>save.disabled=!bug.value.trim();
  save.onclick=()=>{
    if(!bug.value.trim())return;
    const link=document.createElement('a');
    link.download='RFL-Bug.txt';
    link.href=URL.createObjectURL(new Blob(['RFL-APP '+document.querySelector('.app-version').textContent+'\n\n'+bug.value.trim()],{type:'text/plain;charset=utf-8'}));
    panel.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  function open(){
    if(!overlay.hidden)return;
    previousFocus=document.activeElement;
    previousInert=app.inert;
    app.inert=true;
    overlay.hidden=false;overlay.setAttribute('aria-hidden','false');
    trigger.setAttribute('aria-expanded','true');
    document.documentElement.classList.add('help-open');
    overlay.querySelectorAll('details').forEach(item=>{item.open=false;});
    panel.scrollTop=0;
    closeButton.focus();
  }
  function close(restoreFocus=true){
    if(overlay.hidden)return;
    overlay.hidden=true;overlay.setAttribute('aria-hidden','true');
    trigger.setAttribute('aria-expanded','false');
    app.inert=previousInert;
    document.documentElement.classList.remove('help-open');
    if(restoreFocus)(previousFocus?.isConnected?previousFocus:trigger).focus();
  }
  trigger.addEventListener('click',open);
  closeButton.addEventListener('click',()=>close());
  overlay.addEventListener('click',event=>{if(event.target===overlay)close();});
  document.addEventListener('keydown',event=>{
    if(overlay.hidden)return;
    if(event.key==='Escape'){event.preventDefault();close();return;}
    if(event.key!=='Tab')return;
    const items=[...panel.querySelectorAll('a[href],button,input,textarea,summary,[tabindex="0"]')]
      .filter(el=>!el.disabled&&el.getClientRects().length>0);
    const first=items[0],last=items[items.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  overlay.querySelectorAll('[data-help-open]').forEach(button=>button.addEventListener('click',()=>{
    close(false);
    document.getElementById(button.dataset.helpOpen)?.click();
  }));
  overlay.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',()=>{
    if(item.open)overlay.querySelectorAll('details').forEach(other=>{if(other!==item)other.open=false;});
  }));
})();

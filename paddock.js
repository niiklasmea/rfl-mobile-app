(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const t = (de,en) => lang === 'de' ? de : en;
  const pad = n => String(n).padStart(2,'0');
  const dialog = $('circuitDialog'), body = $('circuitBody');
  let active = 0;
  const date = i => new Date(2027, ['jan','feb','mar'].indexOf(races[i][3]), Number(races[i][4]));
  const shortDate = i => date(i).toLocaleDateString(t('de-DE','en-GB'), {day:'2-digit', month:'short'});
  const round = i => t('Rennen ','Round ') + pad(i+1);
  const country = i => races[i][lang === 'de' ? 1 : 2];
  const flag = i => '<span class="flag" aria-hidden="true">'+flags[races[i][1]]+'</span>';
  const kilometers = c => (c.meters / 1000).toFixed(3).replace('.',t(',','.'))+' km';
  function map(c) {
    return '<svg class="layout-map" viewBox="'+c.viewBox+'" aria-hidden="true"><polygon points="'+c.points+'"/></svg>';
  }
  function nextRace(){
    const today = new Date();
    today.setHours(0,0,0,0);
    const i = races.findIndex((_,index)=>date(index)>=today);
    const n = i < 0 ? races.length-1 : i;
    const label = i<0 ? t('Saisonfinale','Season finale') : i===0 ? t('Saisonstart','Season opener') : t('Nächstes Rennen','Next race');
    $('nextRace').innerHTML = map(circuits[n])+'<span><small>'+label+' · '+shortDate(n)+'</small><b>'+country(n)+'</b></span>';
    $('nextRace').onclick = () => openCircuit(n);
  }
  window.renderCalendar = () => {
    $('races').innerHTML = circuits.map((c,i) =>
      '<button class="race" type="button" aria-haspopup="dialog" data-track="'+i+'">'+
      '<span class="race-num">'+pad(i+1)+'</span>'+flag(i)+
      '<span class="race-info"><strong>'+country(i)+'</strong><small>'+c.city+' · '+kilometers(c)+'</small></span>'+
      map(c)+'<span class="race-date">'+shortDate(i)+'</span><span class="chev" aria-hidden="true">›</span></button>').join('');
    nextRace();
  };
  $('races').addEventListener('click',event=>{
    const button = event.target.closest('[data-track]');
    if(button) openCircuit(Number(button.dataset.track));
  });
  const external=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+'</a>';
  function openCircuit(index) {
    active=(index+circuits.length)%circuits.length;
    const i=active,c=circuits[i],notes=drivingNotes[i].map(pair=>t(...pair));
    const day=date(i).toLocaleDateString(t('de-DE','en-GB'),{weekday:'short',day:'2-digit',month:'long',year:'numeric'});
    const figures=[
      [t('Länge','Length'),kilometers(c)],[t('Kurven','Turns'),c.turns],
      [t('F1-Runden','F1 laps'),c.laps],[t('Erster F1-GP','F1 debut'),c.debut],
      [t('GP-Distanz','GP distance'),c.distance.replace('.',t(',','.'))+' km'],
      [t('Rekord (2025)','Record (2025)'),c.reference]
    ];
    $('calendarTrailerVideo').pause();
    dialog.querySelector('.circuit-top strong').textContent=round(i)+' / '+circuits.length;
    const labels=[notes[1],t('Überholen','Overtaking'),t('Setup-Tipp','Setup tip')];
    const credits=c.images.map((img,n)=>'<p>'+external(img.link,t('Foto ','Photo ')+(n+1))+' · '+img.author+' · '+
      (img.licenseURL ? external(img.licenseURL,img.license) : img.license)+'</p>').join('');
    body.innerHTML=
      '<div class="track-heading"><small>'+day+'</small><h2 id="circuitTitle">'+flag(i)+country(i)+'</h2><p>'+c.name+' · '+c.city+'</p></div>'+
      '<div class="track-views"><figure><button class="zoom-photo" aria-label="'+t('Foto vergrößern','Enlarge photo')+'" aria-pressed="false"><img src="./'+c.images[0].path+'" alt="'+c.name+'"><span aria-hidden="true">⤢</span></button>'+
      (c.images.length>1 ? '<button class="swap-photo">1 / '+c.images.length+' →</button>':'')+
      '</figure><div class="map-box">'+map(c)+'<small>'+notes[0]+'</small></div></div>'+
      '<dl>'+figures.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'+
      '<p class="track-story">'+notes[2]+'</p><div class="track-notes">'+
      labels.map((label,j)=>'<article><small>0'+(j+1)+'</small><h3>'+label+'</h3><p>'+notes[j+3]+'</p></article>').join('')+'</div>'+
      '<details><summary>'+t('Quellen & Bildnachweise','Sources & credits')+'</summary>'+
      '<p>'+external(c.source,t('Streckendaten','Circuit data'))+' · '+external(c.gp,'Formula 1 (2025)')+' · '+external('https://github.com/bacinger/f1-circuits',t('Streckenkarte','Circuit map'))+' © Tomislav Bacinger, MIT</p>'+
      '<p>'+t('Rundenzahl für die volle F1-Distanz. Archivfotos von Wikimedia Commons, als WebP gespeichert.','Lap count for a full F1 race. Archive photos from Wikimedia Commons, converted to WebP.')+'</p>'+credits+'</details>';
    let photo=0;
    const zoom=body.querySelector('.zoom-photo'), swap=body.querySelector('.swap-photo');
    zoom.onclick=()=>{
      const large=body.querySelector('.track-views').classList.toggle('zoomed');
      zoom.setAttribute('aria-pressed',String(large));
      zoom.setAttribute('aria-label',large?t('Foto verkleinern','Reduce photo'):t('Foto vergrößern','Enlarge photo'));
    };
    if(swap)swap.onclick=()=>{
      photo=(photo+1)%c.images.length;
      zoom.querySelector('img').src='./'+c.images[photo].path;
      swap.textContent=(photo+1)+' / '+c.images.length+' →';
    };
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  $('circuitClose').onclick=()=>dialog.close();
  $('circuitPrev').onclick=()=>openCircuit(active-1);
  $('circuitNext').onclick=()=>openCircuit(active+1);
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
  });
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();openCircuit(active+(e.key==='ArrowRight'?1:-1));
    }
  });
  const trigger=$('designButton'),menu=$('designMenu'),key='rfl-special-design-v1';
  const looks=Array.from(menu.querySelectorAll('button'));
  const snow=document.createElement('div');
  snow.id='winterSnow';
  snow.setAttribute('aria-hidden','true');
  function setWinter(on) {
    document.documentElement.classList.toggle('winter',on);
    looks.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.look==='winter')===on)));
    if(!on){snow.remove();return;}
    if(!snow.childElementCount){
      for(let i=0;i<46;i++){
        const flake=document.createElement('i');
        flake.style.cssText='left:'+Math.random()*100+'%;font-size:'+(7+Math.random()*12)+'px;animation-duration:'+(10+Math.random()*14)+'s;animation-delay:-'+Math.random()*25+'s;opacity:'+(0.19+Math.random()*.42);
        flake.style.setProperty('--flake-y',Math.random()*100+'%');
        flake.textContent=i%2?'·':'❄';
        snow.append(flake);
      }
    }
    document.body.append(snow);
  }
  function toggleMenu(open){
    menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
    if(open)menu.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  trigger.onclick=()=>toggleMenu(menu.hidden);
  for(const item of looks)item.onclick=()=>{
    setWinter(item.dataset.look==='winter');
    try{localStorage.setItem(key,item.dataset.look)}catch{}
    toggleMenu(false);trigger.focus({preventScroll:true});
  };
  for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
    if(!menu.hidden&&!trigger.parentElement.contains(e.target))toggleMenu(false);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!menu.hidden){toggleMenu(false);trigger.focus();}
  });
  function translate(){
    const label=t('Sonder-Design','Special design');
    trigger.title=label;trigger.setAttribute('aria-label',label);
    trigger.querySelector('span').textContent=menu.querySelector('strong').textContent=label;
    looks[1].lastChild.textContent=t('Winter-Edition','Winter Edition');
    $('openHomeTrailer').lastElementChild.textContent=t('Saisontrailer','Season trailer');
    $('circuitClose').setAttribute('aria-label',t('Schließen','Close'));
    $('circuitPrev').setAttribute('aria-label',t('Vorheriges Rennen','Previous race'));
    $('circuitNext').setAttribute('aria-label',t('Nächstes Rennen','Next race'));
    if(dialog.open)openCircuit(active);
  }
  window.addEventListener('rfl:language-changed',translate);
  window.addEventListener('rfl:screen-changed',()=>{if(dialog.open)dialog.close();nextRace()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)nextRace()});
  setWinter(readSetting(key)==='winter');
  translate();renderRaces();
})();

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
  const times = Racing.schedule(races);
  let lastRace;
  function nextRace(){
    const {index:i,locked} = Racing.status(times);
    lastRace=i+":"+locked;
    const n = i < 0 ? races.length-1 : i;
    const label = locked ? t('Rennen läuft','Race in progress') : i<0 ? t('Saisonfinale','Season finale') : i===0 ? t('Saisonstart','Season opener') : t('Nächstes Rennen','Next race');
    $('nextRace').innerHTML = map(circuits[n])+'<span><small>'+label+' · '+shortDate(n)+'</small><b>'+country(n)+'</b></span>';
    $('nextRace').onclick = () => openCircuit(n);
  }
  window.addEventListener("rfl:clock",({detail:d})=>{if(lastRace!==d.index+":"+d.locked)nextRace()});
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
      '<div class="track-heading"><small>'+day+' · 20:00 Berlin</small><h2 id="circuitTitle">'+flag(i)+country(i)+'</h2><p>'+c.name+' · '+c.city+'</p></div>'+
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
  // Paint only a small, transparent area near the edge of the screen.
  // Compute positions from elapsed time so a slow frame can't speed up the burst.
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sky=document.createElement('canvas');
  sky.id='midnightSky';
  sky.setAttribute('aria-hidden','true');
  let frame=0, restTimer=0, start=0, last=0;
  const sparks=Array.from({length:78},(_,i)=>{
    const angle=i*2.39996, speed=0.16+0.29*((i*17)%47)/46;
    return {dx:speed*Math.cos(angle),dy:speed*Math.sin(angle),life:1.13+(i%9)*0.083,
      color:['#fff3d4','#ffcb6e','#ffdc99','#e9bbff','#ffb962'][i%5]};
  });
  function firework(now){
    const elapsed=(now-start)/1000,phase=elapsed%4.5;
    if(now-last>32){
      last=now;
      const ctx=sky.getContext('2d');
      ctx.clearRect(0,0,500,500);
      if(phase<2.35){
        const position=Math.floor(elapsed/4.5)%4;
        sky.dataset.corner=String(position);
        ctx.lineCap='round';
        if(phase<.45){
          const y=235+238*(1-phase/.45)**2;
          ctx.globalAlpha=Math.sin(phase*Math.PI/.45)*.78;
          ctx.strokeStyle='#ffda89';ctx.lineWidth=2;
          ctx.beginPath();ctx.moveTo(250,y);ctx.lineTo(250,y+22);ctx.stroke();
        }
        const t=phase-.38;
        if(t>=0){
          const radius=a=>500*(1-Math.exp(-2.2*a));
          const tail=Math.max(0,t-.11);
          const r=radius(t),r0=radius(tail);
          for(const s of sparks){
            if(t>s.life)continue;
            const fade=Math.min(1,t*8)*Math.pow(1-t/s.life,1.14);
            const x=250+s.dx*r,y=213+s.dy*r+46*t*t;
            ctx.globalAlpha=fade*.85;ctx.strokeStyle=s.color;ctx.lineWidth=1.8;
            ctx.beginPath();ctx.moveTo(250+s.dx*r0,213+s.dy*r0+46*tail*tail);
            ctx.lineTo(x,y);ctx.stroke();
            ctx.globalAlpha=Math.min(1,fade*2);
            ctx.fillStyle=s.color;ctx.fillRect(x-1.6,y-1.6,3.2,3.2);
          }
        }
      }
    }
    if(phase>=2.35){
      frame=0;
      restTimer=setTimeout(()=>{frame=requestAnimationFrame(firework)},(4.5-phase)*1000);
    }else frame=requestAnimationFrame(firework);
  }
  function updateSky(){
    clearTimeout(restTimer);
    if(frame)cancelAnimationFrame(frame);
    frame=0;sky.remove();
    if(!document.documentElement.classList.contains('midnight')||document.hidden||motion.matches)return;
    sky.width=sky.height=500;
    if(!sky.getContext('2d'))return;
    document.body.append(sky);
    start=performance.now();last=0;
    frame=requestAnimationFrame(firework);
  }
  document.addEventListener('visibilitychange',updateSky);
  motion.addEventListener?.('change',updateSky);
  function setDesign(value){
    const choice=looks.some(b=>b.dataset.look===value)?value:'standard';
    document.documentElement.classList.toggle('midnight',choice==='midnight');
    looks.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.look===choice)));
    setWinter(choice==='winter');
    updateSky();
  }
  function toggleMenu(open){
    menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
    if(open)menu.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  trigger.onclick=()=>toggleMenu(menu.hidden);
  for(const item of looks)item.onclick=()=>{
    setDesign(item.dataset.look);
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
    looks[2].lastChild.textContent=t('Silvester-Edition', 'New Year’s Eve');
    $('openHomeTrailer').lastElementChild.textContent=t('Saisontrailer','Season trailer');
    $('circuitClose').setAttribute('aria-label',t('Schließen','Close'));
    $('circuitPrev').setAttribute('aria-label',t('Vorheriges Rennen','Previous race'));
    $('circuitNext').setAttribute('aria-label',t('Nächstes Rennen','Next race'));
    if(dialog.open)openCircuit(active);
  }
  window.addEventListener('rfl:language-changed',translate);
  window.addEventListener('rfl:screen-changed',()=>{if(dialog.open)dialog.close();nextRace()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)nextRace()});
  setDesign(readSetting(key));
  translate();renderRaces();
})();

(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const t=(de,en)=>lang==='de'?de:en;
  const times=Racing.schedule(races),now=()=>Racing.status(times);
  const driver=()=>window.rflDriverName?.()||readSetting(profileNameKey)||'RFL Driver';
  const {clamp}=Track;
  const modes=()=>({
    race:[t('Rennen','Race'),t('Finde deinen Rhythmus. Bremse vor engen Kurven und lenke sanft mit.','Build a rhythm. Brake before tight turns and steer gently through them.')],
    start:[t('Start','Launch'),t('Gib Gas, sobald alle fünf Lichter ausgehen. Frühstart kostet 5 Sekunden.','Accelerate when all five lights go out. A jump start adds 5 seconds.')],
    line:[t('Ideallinie','Racing line'),t('Freies Training. Bei Rot bremsen, bei Grün beschleunigen. Beende die Fahrt im Pausenmenü.','Free practice. Brake on red, accelerate on green. End your session in the pause menu.')],
    strategy:[t('Reifenstrategie','Tyre strategy'),t('Soft ist schnell, Hard hält länger. In der gewählten Runde wechselst du automatisch auf frische Reifen.','Soft is quick, Hard lasts longer. Fresh tyres are fitted on your planned lap.')],
    pit:[t('Boxenstopp','Pit stop'),t('Triff die grüne Zone mit einem Tipp oder der Leertaste. Drei Versuche.','Tap or press Space in the green zone. Three attempts.')],
    wet:[t('Wetter','Weather'),t('Bei Regen sinkt der Grip. Wähle den Wechsel auf Regenreifen selbst, auch mitten in der Runde.','Rain reduces grip. Choose when to switch to wets, even mid-lap.')]
  });
  const country=i=>races[i][lang==='de'?1:2];
  const secs=s=>s==null?'–:––.–––':Math.floor(Math.round(s*1000)/60000)+':'+(Math.round(s*1000)%60000/1000).toFixed(3).padStart(6,'0');
  const config={mode:'race',team:clamp(parseInt(readSetting('rfl-livery'),10)||0,0,10),distance:'50%',tyre:'M',lap:0,field:0,weather:'sun',view:'cockpit',guide:true,abs:true,tc:true,manual:!matchMedia('(pointer:coarse)').matches,sound:true,steeringAid:false};
  try{
    const options=JSON.parse(readSetting('rfl-training-v2','{}'));
    for(const key in config)if(typeof options[key]===typeof config[key])config[key]=options[key];
    if(!Racing.teams[config.team])config.team=0;
    if(!Object.hasOwn(modes(),config.mode))config.mode='race';
    if(!['50%','25%','5','3'].includes(config.distance))config.distance='50%';
    config.field=config.field===22?22:0;
  }catch{}
  const laps=()=>config.distance.endsWith('%')?Math.ceil(circuits[state.index].laps*parseInt(config.distance)/100):Number(config.distance);
  const options=(arr,selected)=>arr.map(([k,label])=>'<option value="'+k+'" '+(String(k)===String(selected)?'selected':'')+'>'+label+'</option>').join('');
  const root=$('garage'),held=new Set();
  let state=now(),g,track,render,frame=0,last=0,expanded=false;
  const visible=()=>$('practice').classList.contains('active');
  function reset(){
    Motors.mute();observer.disconnect();room?.dispose();room=null;render?.dispose?.();
    cancelAnimationFrame(frame);frame=0;held.clear();g=render=track=null;
    document.body.classList.remove('in-race');
    if(expanded||document.fullscreenElement===$('cockpit'))leaveFull();
  }
  let room=null;
  function menu(){
    reset();state=now();
    if(state.index<0||state.locked){
      root.innerHTML='<div class="setup closed"><div class="eyebrow">RFL / '+t('Training','Practice')+'</div><h1>'+
      (state.locked?t('Rennen läuft','Race in progress'):t('Saison beendet','Season complete'))+'</h1>'+
      (state.locked?'<p>'+t('Wieder offen um 21:00 Uhr (Berlin)','Open again at 21:00 Berlin time')+'</p><strong id="lockTime">'+Racing.units(state.left).slice(1).join(':')+'</strong>':'')+'</div>';
      return;
    }
    const c=circuits[state.index];
    const label=(title,id,choices,selected)=>'<label>'+title+'<select id="'+id+'">'+options(choices,selected)+'</select></label>';
    const toggle=(key,name)=>'<label class="assist"><input id="'+key+'" type="checkbox" '+(config[key]?'checked':'')+'><span>'+name+'</span></label>';
    const instructions=[
      [t('Gas und Bremse','Throttle & braking'),t('W / ↑ beschleunigt, S / ↓ bremst. Auf dem Handy kannst du Lenken und Gas gleichzeitig gedrückt halten.','W / ↑ accelerates, S / ↓ brakes. Hold steering and throttle together on touchscreens.')],
      [t('Lenken','Steering'),t('Lenke mit A / D oder ← / →. In den Renneinstellungen kannst du eine Lenkhilfe zuschalten.','Steer with A / D or ← / →. Optional steering assistance is in Race settings.')],
      [t('Getriebe und Zustand','Gears and condition'),t('Leertaste schaltet hoch, Umschalt schaltet runter. Mit M siehst du Schäden und den Verschleiß pro Reifen. T wechselt bei Wetterumschwung auf Regenreifen.','Space shifts up and Shift shifts down. M shows damage and wear for each tyre. T fits wet tyres in changing conditions.')],
      [t('Ideallinie','Racing line'),t('Grün heißt Gas geben, Gelb heißt Gas wegnehmen, Rot heißt bremsen. Ohne ABS können die Räder blockieren. Ohne Traktionskontrolle kann das Heck ausbrechen.','Green means accelerate, yellow means lift, red means brake. Without ABS you can lock up. Without traction control the rear can slide.')],
      [t('Start und Box','Launch & pit'),t('Warte, bis alle fünf Lichter ausgehen. Frühstart kostet 5 s. Bei wechselhaftem Wetter wechselst du mit T oder per Display auf Regenreifen. Beim Boxentraining triffst du dreimal die grüne Zone.','Wait for all five lights to go out. A jump start adds 5 s. In changing conditions, press T or tap to fit wet tyres. In pit practice, hit the green zone three times.')],
      [t('Kamera und Pause','Camera & pause'),t('C wechselt ins Cockpit und zurück. P pausiert. Mit ⛶ öffnest du das Vollbild. In der Pause kannst du die Fahrt beenden oder mit Leertaste fortsetzen.','C switches cameras, P pauses. Use ⛶ for full screen. Pause to end the session or press Space to continue.')],
      [t('Training am Renntag','Race day'),t('Von 20 bis 21 Uhr Berliner Zeit ist die Strecke gesperrt. Danach geht es mit dem nächsten Grand Prix weiter.','Practice closes from 20:00 to 21:00 Berlin time. The next circuit opens afterwards.')]
    ];
    root.innerHTML=`
    <div class="garage-head"><div class="eyebrow">RFL  /  ${t('Training','Practice')}  04</div><div class="pilot"><i></i><strong id="pilotName"></strong></div></div>
    <div class="tabrail">${[t('Start','Start'),t('Renneinstellungen','Race settings'),t('Anleitungen','Instructions')].map((s,i)=>'<button data-tab="'+i+'"><small>0'+(i+1)+'</small>'+s+'</button>').join('')}</div>
    <div class="showroom">
      <div class="car-stage"><canvas id="carStage"></canvas>
        <div class="car-title"><small>GRAND PRIX  /  ${Racing.pad(state.index+1)}</small><h1>${country(state.index)}</h1><p>${c.name}</p></div>
        <svg viewBox="${c.viewBox}" aria-hidden="true"><polygon points="${c.points}"/></svg>
        <div class="team-tag"><i></i><b id="carName"></b><span id="raceLength"></span></div>
      </div>
      <section id="launch">
        ${label(t('Team','Team'),'teamSelect',Racing.teams.map(([team],i)=>[i,team]),config.team)}
        ${label(t('Distanz','Distance'),'lengthSelect',['50%','25%','5','3'].map(d=>[d,d+(d.endsWith('%')?'':t(' Runden',' laps'))]),config.distance)}
        <button id="goDrive" class="drive-btn">${t('Training starten','Start practice')} <span>→</span></button>
      </section>
      <section id="raceOptions" hidden><div class="options">
        ${label(t('Übung','Session'),'modeSelect',Object.entries(modes()).filter(([k])=>k!=='wet').map(([k,[name]])=>[k,name]),config.mode)}
        ${label(t('Teilnehmer','Grid'),'fieldSelect',[[0,t('Alleine','Solo')],[22,t('22 KI-Gegner','22 AI rivals')]],config.field)}
        ${label(t('Wetter','Weather'),'weatherSelect',[['sun',t('Trocken','Dry')],['rain',t('Regen','Rain')],['change',t('Wechselhaft','Changing')]],config.weather)}
        ${label(t('Kamera','Camera'),'viewSelect',[['chase',t('Verfolger','Chase')],['cockpit','Cockpit']],config.view)}
        ${label(t('Startreifen','Starting tyre'),'tyreSelect',[['S','Soft'],['M','Medium'],['H','Hard']],config.tyre)}
        ${label(t('Stopp nach Runde','Stop after lap'),'lapSelect',[],1)}
        </div><div class="assists">${toggle('guide',t('Ideallinie','Racing line'))}${toggle('abs','ABS')}${toggle('tc',t('Traktionskontrolle','Traction control'))}${toggle('manual',t('Manuell schalten','Manual gears'))}${toggle('steeringAid',t('Lenkhilfe','Steering assist'))}${toggle('sound','Sound')}</div>
        <p id="modeTip"></p><button class="season-link garage-back">${t('Zurück zum Start','Back to start')} →</button>
      </section>
      <section id="guideBook" hidden>${instructions.map(([title,text],i)=>'<details '+(!i?'open':'')+'><summary>'+title+'</summary><p>'+text+'</p></details>').join('')}<button class="season-link garage-back">${t('Zurück zum Start','Back to start')} →</button></section>
    </div>`;
    $('pilotName').textContent=driver();
    const st=$('carStage');
    // Keep grandstands and the horizon visible above the car in each photograph.
    const crops=[[0,88],[0,30],[0,79],[0,45],[0,53],[1,24],[0,72],[0,62],[0,100],[0,78]];
    const [image,focus]=crops[state.index]||[0,60];
    const photo=c.images[image]||c.images[0];
    st.parentElement.style.setProperty('--focus','50% '+focus+'%');
    st.parentElement.style.setProperty('--circuit-photo','url("./'+photo.path+'")');
    const credit=document.createElement('a');
    credit.href=photo.link;credit.className='track-credit';credit.target='_blank';credit.rel='noopener noreferrer';
    credit.textContent='© '+photo.author+' · '+photo.license;
    st.parentElement.append(credit);
    room=Paddock3D.create(st,null,state.index,true);
    if(!room){st.classList.add('still');$('viewSelect').disabled=true;$('fieldSelect').disabled=true;config.view='chase';config.field=0}
    const tabs=root.querySelectorAll('[data-tab]');
    const page=i=>{
      tabs.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tab===i));
      ['launch','raceOptions','guideBook'].forEach((id,j)=>$(id).hidden=i!==j);
      root.dataset.page=i;room?.draw(config.team);
    };
    tabs.forEach(b=>b.onclick=()=>page(+b.dataset.tab));
    root.querySelectorAll('.garage-back').forEach(b=>b.onclick=()=>page(0));
    const update=()=>{
      const solo=['pit','start','line'].includes(config.mode),pit=config.mode==='pit';
      root.style.setProperty('--paint',Racing.teams[config.team][1]);
      $('carName').textContent=Racing.teams[config.team][0];
      $('lengthSelect').disabled=solo;
      $('fieldSelect').disabled=solo||!room;
      $('fieldSelect').value=solo?'0':String(config.field);
      $('weatherSelect').disabled=pit;
      $('tyreSelect').parentElement.hidden=$('lapSelect').parentElement.hidden=config.mode!=='strategy';
      config.lap=clamp(config.lap||Math.floor(laps()/2),1,laps()-1);
      $('lapSelect').innerHTML=options(Array.from({length:laps()-1},(_,j)=>[j+1,j+1]),config.lap);
      $('raceLength').textContent=solo?modes()[config.mode][0]:laps()+t(' Runden',' laps')+'   /   '+(config.field?'22 '+t('Gegner','rivals'):t('Solo','Solo'));
      $('modeTip').textContent=modes()[config.weather==='change'&&!pit&&config.mode==='race'?'wet':config.mode][1];
      try{localStorage.setItem('rfl-training-v2',JSON.stringify(config))}catch{}
    };
    for(const [id,key] of Object.entries({teamSelect:'team',lengthSelect:'distance',modeSelect:'mode',fieldSelect:'field',weatherSelect:'weather',viewSelect:'view',tyreSelect:'tyre',lapSelect:'lap',tc:'tc',abs:'abs',guide:'guide',manual:'manual',steeringAid:'steeringAid',sound:'sound'})){
      $(id).onchange=e=>{
        config[key]=e.target.type==='checkbox'?e.target.checked:['team','field','lap'].includes(key)?+e.target.value:e.target.value;
        if(key==='distance')config.lap=0;
        if(key==='team')room?.draw(config.team);
        if(key==='mode'&&config.mode==='line'){$('guide').checked=config.guide=true}
        update();
      };
    }
    $('goDrive').onclick=begin;update();page(0);
    observer.observe(st);
  }
  function leaveFull(){
    expanded=false;
    if(document.fullscreenElement&&document.fullscreenElement===$('cockpit'))document.exitFullscreen?.().catch(()=>{});
    $('cockpit')?.classList.remove('expand');
    document.body.classList.remove('sim-full');
    if($('fullGame'))$('fullGame').textContent='⛶';
  }
  async function full(){
    if(expanded){leaveFull();return}
    const el=$('cockpit');
    expanded=true;el.classList.add('expand');document.body.classList.add('sim-full');$('fullGame').textContent='×';
    try{await el.requestFullscreen?.()}catch{} // CSS fallback on mobile Safari
  }
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&expanded)leaveFull()});
  const updateClock=()=>{
    const n=now();
    if(state.index!==n.index||state.locked!==n.locked){
      state=n;if(visible())menu();return false;
    }
    if($('lockTime'))$('lockTime').textContent=Racing.units(n.left).slice(1).join(':');
    if(!g&&$('pilotName'))$('pilotName').textContent=driver();
    return true;
  };
  window.addEventListener('rfl:clock',updateClock);
  window.addEventListener('rfl:screen-changed',()=>{if(visible())menu();else if(root.childElementCount){reset();root.replaceChildren()}});
  window.addEventListener('rfl:language-changed',()=>{if(visible()&&!g)menu()});
  function begin(){
    if(!updateClock()||state.locked||state.index<0)return;
    cancelAnimationFrame(frame);held.clear();
    room?.dispose();room=null;render?.dispose?.();render=null;
    const i=state.index,c=circuits[i],mode=config.mode;
    track=Track.build(c);
    const key='rfl-pb-v3:'+i+':'+driver()+':'+mode+':'+config.weather+':'+config.field;
    const field=Handling.grid(['pit','line','start'].includes(mode)?0:config.field);
    g={mode,key,field,s:0,x:field.length?-2.45:0,teamIndex:config.team,view:config.view,
      weather:config.weather,guide:config.guide,tc:config.tc,abs:config.abs,lockTime:0,spinTime:0,
      yaw:0,turn:0,frontSpin:0,rearSpin:0,slip:0,wheelAngle:0,pressure:0,throttle:0,v:0,steer:0,brake:false,team:Racing.teams[config.team],lap:1,laps:laps(),lapTime:0,
      elapsed:0,raceTime:0,water:config.weather==='rain'?1:0,wear:0,off:0,peak:0,phase:mode==='pit'?'pit':'lights',
      rubber:config.weather==='rain'?'W':mode==='strategy'?config.tyre:'M',lightsOut:3.2+Math.random()*1.8,best:Number(readSetting(key))||null,
      results:[],attempts:[],delay:0,penalty:0,split:0};
    Object.assign(g,{manual:config.manual,sound:config.sound,steeringAid:config.steeringAid});
    Handling.initialise(g);
    Motors.start(g);
    const drawButton=(id,char,label)=>'<button type="button" id="'+id+'" aria-label="'+label+'" title="'+label+'">'+char+'</button>';
    const wasFull=expanded&&$('cockpit');
    if(!wasFull)root.innerHTML='<div id="cockpit"></div>';
    $('cockpit').innerHTML=`
      <canvas id="road"></canvas>
      <div id="visor" hidden><div class="haloTop"></div><div class="haloPillar"></div><div class="surround"></div></div>
      <div id="wheelView" hidden aria-hidden="true"><div id="wheelRim"><i></i><div class="wheelPanel"><span id="wheelRpm"></span><b></b><small></small><em id="wheelLap"></em><div class="revbar"></div></div></div></div>
      <div id="bestToast" hidden role="status"></div>
      <div id="carHealth" hidden>
        <div class="healthTitle">${t('Fahrzeugstatus','Car status')} <small id="compound"></small></div>
        <div class="healthGrid">
        <svg viewBox="0 0 120 222" aria-hidden="true">
        <g stroke-width="2" stroke-linejoin="round">
        <path data-damage="nose" d="M56 5h8l6 10 43 9v20L70 32l-4 45H54l-4-45L7 44V24l43-9Z"/>
        <path data-damage="left" d="M49 81 27 94v41l16 30h10l-9-45Z"/>
        <path data-damage="right" d="M71 81 93 94v41l-16 30H67l9-45Z"/>
        <path data-damage="rear" d="M51 119h18l-3 61h14v12H44v-12h11Z M23 199H97V215H23Z"/>
        <ellipse cx="60" cy="99" rx="10" ry="17" stroke="#a9bacc" fill="#121720"/>
        ${[0,1,2,3].map(i=>'<rect data-rubber="'+i+'" x="'+(i%2?94:6)+'" y="'+(i<2?48:151)+'" width="20" height="38" rx="5"/>').join('')}
        </g></svg>
        ${[0,1,2,3].map(i=>'<div class="tyreGauge"><span></span></div>').join('')}</div>
        <small id="damageSummary"></small>
      </div>
      <div id="pauseCard" hidden><strong>Pause</strong><button id="resumeDrive">${t('Weiter','Continue')} <kbd>SPACE</kbd></button><button id="finishDrive">${t('Training beenden','End practice')}</button></div>
      <div id="dashPosition" hidden></div>
      <div class="dash"><div><strong id="lapInfo"></strong><span id="watch"></span><span id="record"></span></div>
      <div class="tools">${drawButton('camBtn','◉',t('Kamera wechseln (C)','Switch camera (C)'))}${drawButton('statusBtn','M',t('Fahrzeugstatus (M)','Car status (M)'))}${drawButton('holdGame','Ⅱ','Pause')}${drawButton('fullGame',expanded?'×':'⛶',t('Vollbild','Full screen'))}</div></div>
      <div class="race-banner" id="raceBanner"></div>
      <div class="mini-track"><svg viewBox="${c.viewBox}"><polygon points="${c.points}"/><circle fill="#fff" stroke="#fd3821" stroke-width="3" r="7"/></svg></div>
      <div id="driveReadout"><div class="revbar"></div><b id="gearBox"></b><span id="speed"></span><small id="rpmText"></small></div>
      <div id="shiftPad" hidden>${drawButton('gearMinus','−',t('Runterschalten','Shift down'))}${drawButton('gearPlus','+',t('Hochschalten','Shift up'))}</div>
      <div class="pedals"><div>${drawButton('left','‹',t('Links','Left'))}${drawButton('right','›',t('Rechts','Right'))}</div>
      <div>${drawButton('brake',t('Bremse','Brake'),t('Bremsen','Brake'))}${drawButton('gas',t('Gas','Go'),t('Gas','Go'))}</div></div>
      <button id="wetSwap" hidden></button><button id="pitTap" hidden><span><i></i></span><b></b></button>
      <div id="summary" hidden></div>`;
    document.body.classList.add('in-race');
    const bar=document.querySelector('.bar');
    const inset=getComputedStyle(bar).position==='sticky'?bar.offsetHeight:0;
    root.style.setProperty('--game-top',inset+'px');
    window.scrollTo({top:Math.max(0,window.scrollY+$('cockpit').getBoundingClientRect().top-inset-5),behavior:'instant'});
    render=Paddock3D.create($('road'),track,i);
    if(!render){
      render=Track.renderer($('road'),track,i);
      $('camBtn').hidden=true;
      g.view='chase';g.field=[];
    }
    $('camBtn').onclick=switchCamera;
    $('camBtn').hidden=!!render.fallback||g.mode==='pit';
    render.resize();render.draw(g);hud();observer.disconnect();observer.observe($('road'));
    $('finishDrive').onclick=()=>end(false);$('resumeDrive').onclick=pause;
    $('statusBtn').onclick=health;
    $('gearPlus').onclick=()=>shift(1);$('gearMinus').onclick=()=>shift(-1);
    $('shiftPad').hidden=!g.manual||g.mode==='pit';
    $('fullGame').onclick=full;$('holdGame').onclick=pause;
    $('pitTap').onclick=tap;$('wetSwap').onclick=swap;
    document.querySelectorAll('.pedals button').forEach(el=>{
      el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);press(el.id)};
      el.onpointerup=el.onlostpointercapture=el.onpointercancel=()=>release(el.id);
    });
    $('cockpit').classList.toggle('pit-drill',mode==='pit');
    $('cockpit').classList.toggle('launch-drill',mode==='start');
    last=performance.now();frame=requestAnimationFrame(loop);
  }
  function switchCamera(){
    if(!g||$('camBtn').hidden||g.phase==='end')return;
    g.view=config.view=g.view==='chase'?'cockpit':'chase';
    render.draw(g);if(!g.paused)hud();
    $('visor').hidden=$('wheelView').hidden=g.view!=='cockpit';
  }
  function health(){
    $('carHealth').hidden=!$('carHealth').hidden;
    $('statusBtn').setAttribute('aria-pressed',String(!$('carHealth').hidden));
    if(!$('carHealth').hidden)diagnostics();
  }
  function shift(n){if(g&&!g.paused&&(g.phase==='drive'||g.phase==='lights'&&g.penalty)&&g.manual)Handling.shift(g,n)}
  const keyMap={ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',KeyW:'gas',KeyA:'left',KeyS:'brake',KeyD:'right'};
  function release(id){held.delete(id);$(id)?.classList.remove('on')}
  function press(id){
    if(!g||g.paused||g.phase==='end'||!updateClock())return;
    if(id==='gas'&&g.phase==='lights'&&!g.penalty){
      g.penalty=5;g.reaction=0;g.earlyUntil=g.lightsOut+2;
    }
    held.add(id);$(id)?.classList.add('on');
  }
  window.addEventListener('keydown',e=>{
    if(!$('helpDialog')?.hidden)return;
    if(!g||!visible()||e.ctrlKey||e.altKey||e.metaKey||e.target.matches?.('input,textarea,select')||document.querySelector('dialog[open],.friends-overlay.open,.settings-overlay.open'))return;
    if(e.key==='Escape'&&expanded){leaveFull();return}
    if(e.code==='Space'){
      e.preventDefault();if(e.repeat)return;
      if(g.phase==='end'){menu();return}
      if(g.paused){pause();return}
      if(g.phase==='pit')tap();else shift(1);
      return;
    }
    if(g.phase==='end')return;
    if(!e.repeat&&e.key==='Shift')shift(-1);
    if(!e.repeat&&e.code==='KeyM'&&g.mode!=='pit')health();
    if(!e.repeat&&e.code==='KeyT')swap();
    if(keyMap[e.code]){e.preventDefault();if(!e.repeat)press(keyMap[e.code])}
    if(e.code==='KeyC'&&!e.repeat)switchCamera();
    if(e.code==='KeyP'&&!e.repeat)pause();

  });
  window.addEventListener('keyup',e=>{if(g&&keyMap[e.code])release(keyMap[e.code])});
  function autoPause(){if(g&&!g.paused&&g.phase!=='end')pause()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();else updateClock()});
  window.addEventListener('blur',autoPause);
  for(const id of ['openFriends','openSettings','openNotifications','openHelp','designButton'])$(id).addEventListener('click',autoPause);
  function pause(){
    if(!g||g.phase==='end'||!updateClock())return;
    held.forEach(release);g.paused=!g.paused;
    $('holdGame').textContent=g.paused?'▶':'Ⅱ';
    $('holdGame').ariaLabel=g.paused?t('Fortsetzen','Resume'):'Pause';
    $('pauseCard').hidden=!g.paused;
    if(g.paused){cancelAnimationFrame(frame);Motors.mute();$('raceBanner').textContent=''}
    else{Motors.start(g);last=performance.now();frame=requestAnimationFrame(loop)}
  }
  function tap(){
    if(!g||g.paused||g.phase!=='pit'||g.elapsed<g.delay||!updateClock())return;
    const err=Math.abs(marker()-.5);
    g.attempts.push(2+err*6);g.delay=g.elapsed+.6;
    if(g.attempts.length===3)end(true);
  }
  const marker=()=>.5+.48*Math.sin((g.elapsed-g.delay)*(2.6+g.attempts.length*.6)-1.57);
  function swap(){
    if(!g||g.paused||g.weather!=='change'||g.phase!=='drive'||g.mode==='start'||g.rubber==='W'||!updateClock())return;
    g.swapped=g.water;g.rubber='W';g.wear=0;g.tyres.fill(0);g.stop=2.5;
  }

  function drive(dt){
    Handling.traffic(g,track,dt);
    // A jumped start uses real acceleration and counts from the first input.
    if(g.phase==='lights'&&g.penalty)g.jumpTime=g.raceTime+dt;
    if(g.stop>0){g.stop-=dt;g.raceTime+=dt;g.lapTime+=dt;g.v=0;return}
    if(held.has('gas')&&g.reaction==null)g.reaction=Math.max(0,g.elapsed-g.lightsOut);
    g.raceTime+=dt;g.lapTime+=dt;
    if(g.weather==='change')g.water=clamp((g.s/track.length-.12)*1.8,0,1);
    Handling.move(g,track,held,dt);
    if(g.mode==='start'&&g.s>=100)return end(true);
    if(g.s>=g.lap*track.length){
      g.results.push(g.lapTime+(g.lap===1?g.penalty:0));
      Handling.fastest(g,g.results.at(-1),-1);
      if(!g.best||g.results.at(-1)<g.best){
        g.best=g.results.at(-1);g.improved=true;
        try{localStorage.setItem(g.key,g.best)}catch{}
      }
      if(g.mode!=='line'&&g.lap>=g.laps)return end(true);
      if(g.mode==='strategy'&&g.lap===config.lap){
        g.used=g.wear;g.rubber=g.rubber==='W'?'W':g.rubber==='S'?'H':'S';g.wear=0;g.tyres.fill(0);g.stop=2.5;
      }
      g.split=g.elapsed+3;g.lap++;g.lapTime=0;
    }
  }
  function step(dt){
    g.elapsed+=dt;
    if(g.phase==='lights'&&g.elapsed>=g.lightsOut)g.phase='drive';
    if(g.phase==='drive'||(g.phase==='lights'&&g.penalty))drive(dt);
  }
  const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
  function diagnostics(){
    const color=n=>n>.7?'#ff5448':n>.36?'#ffbd39':'#80eb64';
    const panel=$('carHealth');
    panel.querySelectorAll('[data-damage],[data-rubber]').forEach(p=>{
      const c=color(p.dataset.damage?g.damage[p.dataset.damage]:g.tyres[p.dataset.rubber]);
      p.setAttribute('stroke',c);p.setAttribute('fill',c+'55');
    });
    panel.querySelectorAll('.tyreGauge').forEach((el,i)=>{
      const value=Math.round(g.tyres[i]*100);
      el.style.setProperty('--used',value+'%');el.style.setProperty('--ring',color(g.tyres[i]));
      el.firstElementChild.textContent=value+'%';
    });
    set('compound',({S:'Soft',M:'Medium',H:'Hard',W:'Wet'})[g.rubber]);
    const d=g.damage;
    set('damageSummary',t('Schaden','Damage')+' · '+t('Front ','Front ')+Math.round(100*d.nose)+'% · '+t('Seite ','Side ')+Math.round(100*Math.max(d.left,d.right))+'% · '+t('Heck ','Rear ')+Math.round(100*d.rear)+'%');
  }
  function hud(){
    Motors.update(g);
    const wheel=$('wheelView');
    $('visor').hidden=wheel.hidden=g.view!=='cockpit'||g.mode==='pit';
    if(!wheel.hidden){
      $('wheelRim').style.transform='rotate('+g.wheelAngle*2.85+'rad)';
      wheel.querySelector('b').textContent=g.gear;
      set('wheelRpm',Math.round(g.rpm)+' RPM');set('wheelLap','L'+g.lap+'  ·  '+g.rubber);
      wheel.querySelector('small').textContent=Math.round(g.v*3.6)+' KM/H';
    }
    $('dashPosition').hidden=!g.field.length;
    $('statusBtn').hidden=g.mode==='pit';
    if(g.field.length)set('dashPosition','P'+(1+g.field.filter(a=>a.s>g.s).length)+' / 23');
    const lights=g.phase==='lights',pit=g.phase==='pit',line=g.mode==='line';
    set('lapInfo',pit?t('Boxenstopp','Pit stop')+' '+(g.attempts.length+1)+'/3':g.mode==='start'?'0 – 100 m':t('Runde ','Lap ')+g.lap+(line?'':' / '+g.laps));
    set('watch',pit?'':secs(g.lapTime));
    set('record',pit?'':t('Bestzeit ','Best ')+secs(g.best));
    set('speed',Math.round(g.v*3.6)+' km/h');
    const dot=$('cockpit').querySelector('.mini-track circle'),p=track.sample(g.s);
    dot.setAttribute('cx',p.x*track.pathScale);dot.setAttribute('cy',-p.z*track.pathScale);
    $('driveReadout').hidden=wheel.hidden===false||pit;
    set('gearBox',g.gear+'');set('rpmText',Math.round(g.rpm)+' RPM');
    $('cockpit').style.setProperty('--rev',clamp((g.rpm-5100)/9100,0,1)*100+'%');
    const fast=g.fastest;
    $('bestToast').hidden=!fast||g.elapsed>fast.until;
    if(fast&&!$('bestToast').hidden)set('bestToast','FASTEST LAP  ·  '+(fast.id===-1?driver():Racing.teams[fast.id%11][0]+' #'+(fast.id+1))+'  '+secs(fast.time));
    if(!$('carHealth').hidden)diagnostics();
    $('wetSwap').hidden=!(g.weather==='change'&&g.rubber!=='W'&&!lights&&!pit&&g.mode!=='start');
    set('wetSwap',t('Regenreifen','Fit wets')+' · 2.5 s');
    $('pitTap').hidden=!pit;
    if(pit){
      $('pitTap').querySelector('i').style.left=100*marker()+'%';
      $('pitTap').querySelector('b').textContent=g.elapsed<g.delay?g.attempts.at(-1).toFixed(2)+' s':t('Jetzt stoppen','Stop now');
    }
    const b=$('raceBanner');
    if(lights){
      const count=Math.min(5,Math.floor(g.elapsed/.51)+1);
      const html='<div class="lights">'+Array.from({length:5},(_,i)=>'<i class="'+(i<count?'lit':'')+'"></i>').join('')+'</div>'+
        (g.penalty?t('Frühstart +5 s','Jump start +5 s'):'');
      if(b.innerHTML!==html)b.innerHTML=html;
    }else{
      const info=pit?t('Triff die grüne Zone','Hit the green zone'):
        g.stop>0?'PIT   '+g.stop.toFixed(1)+' s':
        g.earlyUntil>g.elapsed?t('Frühstart +5 s','Jump start +5 s'):g.elapsed<g.lightsOut+1.3?'GO!':
        g.hitDelay>0?t('Kontakt · M für Schäden','Contact · M for damage'):g.split>g.elapsed?secs(g.results.at(-1)):
        g.lock?t('Räder blockieren','Lock-up'):g.slip>.3?t('Schlupf','Wheelspin'):
        Math.abs(g.x)>6.55?t('Zurück auf die Strecke','Rejoin the track'):
        g.v>track.target(g.s)+2?t('Bremsen','Brake'):'';
      set('raceBanner',info);
    }
  }
  function loop(ms){
    if(!g||g.paused||g.phase==='end'||!updateClock())return;
    let dt=clamp((ms-last)/1000,0,.18);last=ms;
    while(dt>0&&g.phase!=='end'){const d=Math.min(dt,1/60);step(d);dt-=d}
    if(g.phase!=='end'){render.draw(g);hud();frame=requestAnimationFrame(loop)}
  }
  const observer=new ResizeObserver(()=>{if(room)room.draw(config.team);if(render&&g){render.resize();render.draw(g)}});

  document.addEventListener('fullscreenchange',()=>{if(render&&g){render.resize();render.draw(g)}});
  window.addEventListener('resize',()=>{
    if(!render||!g)return;
    const bar=document.querySelector('.bar');
    if(!expanded){
      const inset=getComputedStyle(bar).position==='sticky'?bar.offsetHeight:0;
      root.style.setProperty('--game-top',inset+'px');
      const box=$('cockpit').getBoundingClientRect();
      if(box.bottom>innerHeight||box.top<inset)window.scrollTo({top:Math.max(0,scrollY+box.top-inset-5),behavior:'instant'});
    }
    render.resize();render.draw(g);
  });
  function end(done){
    if(!g||g.phase==='end'||!updateClock())return;
    Motors.mute();$('pauseCard').hidden=true;g.phase='end';cancelAnimationFrame(frame);held.forEach(release);
    const complete=done||g.mode==='line'&&g.results.length;
    let score=t('Spitze ','Peak ')+Math.round(g.peak*3.6)+' km/h';
    let plus=g.off<.1&&g.s>10?t('Du bist auf dem Asphalt geblieben.','You stayed on the tarmac.'):t('Gefahrene Distanz ','Distance covered ')+Math.round(g.s)+' m';
    let tip=g.off>.1?t('Bremse früher. Zeit im Gras ','Brake earlier. Time on grass ')+g.off.toFixed(1)+' s':t('Lenke am Kurvenausgang sanft zurück und gib früher Gas.','Unwind the steering smoothly and accelerate earlier on exit.');
    if(g.results.length){
      score=(g.mode==='line'?t('Schnellste Runde ','Fastest lap ')+secs(Math.min(...g.results)):secs(g.raceTime+g.penalty));
      plus=(g.improved?t('Neue Bestzeit ','New personal best '):t('Beste Runde heute ','Session best '))+secs(Math.min(...g.results));
    }
    if(g.mode==='pit'){
      const avg=g.attempts.reduce((a,b)=>a+b,0)/g.attempts.length;
      score=g.attempts.length?'Ø '+avg.toFixed(2)+' s':'–';
      plus=t('Treffer im grünen Bereich ','Green zone hits ')+g.attempts.filter(x=>x<=2.6).length+' / 3';
      tip=t('Achte auf den Rhythmus. Der Balken wird schneller.','Watch the rhythm. The marker speeds up.');
    }else if(g.mode==='start'&&g.reaction!=null&&done){
      score=(g.raceTime+g.penalty).toFixed(3)+' s'+(g.penalty?' (+5 s)':'');
      plus=g.penalty?t('Frühstart. 5 Sekunden Zeitstrafe.','Jump start. 5 second penalty.'):t('Sauberer Start. Reaktion ','Clean launch. Reaction ')+Math.round(g.reaction*1000)+' ms';
      tip=g.penalty?t('Warte, bis alle fünf Lichter aus sind.','Wait until all five lights go out.'):t('Bleib bis zur 100-Meter-Marke gerade.','Stay straight through the 100 m mark.');
    }else if(g.weather==='change'){
      const onTime=g.swapped>=.27&&g.swapped<=.56;
      if(onTime)plus=t('Guter Wechsel bei ','Well timed swap at ')+Math.round(g.swapped*100)+'% ☂';
      tip=onTime?t('Auf nassem Asphalt früher bremsen.','Brake earlier in the wet.'):t('Wechsle bei etwa 40 % Nässe auf Regenreifen.','Switch to wets at around 40% water.');
    }else if(g.mode==='strategy'&&g.used!=null){
      tip=g.used>.85?t('Plane den Stopp eine Runde früher.','Pit one lap earlier.'):g.wear>.85?t('Schone den zweiten Satz mit einem späteren Stopp.','Pit later to preserve the second set.'):t('Teste beim nächsten Mal einen weicheren Satz auf der kürzeren Etappe.','Try a softer compound on the shorter stint.');
      if(g.used<.85&&g.wear<.85)plus=t('Gut geplant. Beide Sätze hatten noch Reserven.','Good planning. Both sets had life left.');
    }
    if(g.field.length)score='P'+(1+g.field.filter(a=>a.s>g.s).length)+' / 23 · '+score;
    if(g.penalty&&g.mode!=='start')score+='  (+5 s)';
    if(g.mode==='line'&&g.results.length)tip=t('Konstanz prüfen. Letzte Runde ','Check your consistency. Last lap ')+secs(g.results.at(-1))+t(' · Abstand zur Bestzeit ',' · Gap to personal best ')+(g.results.at(-1)-g.best).toFixed(3)+' s';
    if(g.lockTime>1)tip=t('Blockierte Räder für ','Locked wheels for ')+g.lockTime.toFixed(1)+t(' s. Löse die Bremse vor dem Einlenken.',' s. Ease off the brakes before turning in.');
    else if(g.spinTime>2)tip=t('Gib am Kurvenausgang dosierter Gas.','Apply throttle progressively on exit.');
    $('summary').hidden=false;
    $('summary').innerHTML='<div><div class="eyebrow">'+(complete?t('Training beendet','Practice complete'):t('Training gestoppt','Practice stopped'))+'</div><h2>'+score+'</h2>'+(g.fastest&&g.fastest.id===-1?'<p class="purple">FASTEST LAP · '+secs(g.fastest.time)+'</p>':'')+'<p>'+plus+'</p><p>'+tip+'</p><button class="drive-btn" id="retry">'+t('Nochmal','Retry')+'</button><button id="toMenu">'+t('Weiter · Leertaste','Continue · Space')+'</button></div>';
    $('retry').onclick=begin;$('toMenu').onclick=menu;$('toMenu').focus({preventScroll:true});
  }
})();

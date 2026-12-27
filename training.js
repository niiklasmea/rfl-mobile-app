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
    line:[t('Ideallinie','Racing line'),t('Freies Training. Bei Rot bremsen, bei Grün beschleunigen. Beende die Fahrt mit der Flagge.','Free practice. Brake on red, accelerate on green. Use the flag to finish.')],
    strategy:[t('Reifenstrategie','Tyre strategy'),t('Soft ist schnell, Hard hält länger. In der gewählten Runde wechselst du automatisch auf frische Reifen.','Soft is quick, Hard lasts longer. Fresh tyres are fitted on your planned lap.')],
    pit:[t('Boxenstopp','Pit stop'),t('Triff die grüne Zone mit einem Tipp oder der Leertaste. Drei Versuche.','Tap or press Space in the green zone. Three attempts.')],
    wet:[t('Wetter','Weather'),t('Bei Regen sinkt der Grip. Wähle den Wechsel auf Regenreifen selbst, auch mitten in der Runde.','Rain reduces grip. Choose when to switch to wets, even mid-lap.')]
  });
  const country=i=>races[i][lang==='de'?1:2];
  const secs=s=>s==null?'–:––.–––':Math.floor(Math.round(s*1000)/60000)+':'+(Math.round(s*1000)%60000/1000).toFixed(3).padStart(6,'0');
  const config={mode:'race',team:clamp(parseInt(readSetting('rfl-livery'),10)||0,0,10),distance:'50%',tyre:'M',lap:0};
  const laps=()=>config.distance.endsWith('%')?Math.ceil(circuits[state.index].laps*parseInt(config.distance)/100):Number(config.distance);
  const options=(arr,selected)=>arr.map(([k,label])=>'<option value="'+k+'" '+(String(k)===String(selected)?'selected':'')+'>'+label+'</option>').join('');
  const root=$('garage'),held=new Set();
  let state=now(),g,track,render,frame=0,last=0,expanded=false;
  const visible=()=>$('practice').classList.contains('active');
  function reset(){
    observer.disconnect();
    cancelAnimationFrame(frame);frame=0;held.clear();g=render=track=null;
    document.body.classList.remove('in-race');
    if(expanded||document.fullscreenElement===$('cockpit'))leaveFull();
  }
  function menu(){
    reset();
    state=now();
    if(state.index<0||state.locked){
      root.innerHTML='<div class="setup closed"><div class="eyebrow">RFL / '+t('Training','Practice')+'</div><h1>'+
      (state.locked?t('Rennen läuft','Race in progress'):t('Saison beendet','Season complete'))+'</h1>'+
      (state.locked?'<p>'+t('Wieder offen um 21:00 Uhr (Berlin)','Open again at 21:00 Berlin time')+'</p><strong id="lockTime">'+Racing.units(state.left).slice(1).join(':')+'</strong>':'')+'</div>';
      return;
    }
    const c=circuits[state.index];
    root.innerHTML=`
    <div class="eyebrow">RFL  /  ${t('Trainingszentrum','Practice centre')}</div>
    <h1>${t('F1-Spiel','F1 Game')}</h1>
    <div class="setup">
      <div class="selection">
        <div class="mode-pills">${Object.entries(modes()).map(([k,[name]])=>'<button data-mode="'+k+'" aria-pressed="'+(k===config.mode)+'">'+name+'</button>').join('')}</div>
        <p id="modeTip">${modes()[config.mode][1]}</p>
        <div class="options">
        <label>Team<select id="teamSelect">${options(Racing.teams.map(([team],i)=>[i,team]),config.team)}</select></label>
        <label id="lengthLabel">${t('Distanz','Distance')}<select id="lengthSelect">${options(['50%','25%','5','3'].map(d=>[d,d+(d.endsWith('%')?'':t(' Runden',' laps'))]),config.distance)}</select></label>
        <label id="tyreLabel">${t('Startreifen','Starting tyre')}<select id="tyreSelect">${options([['S','Soft'],['M','Medium'],['H','Hard']],config.tyre)}</select></label>
        <label id="lapLabel">${t('Stopp nach Runde','Stop after lap')}<select id="lapSelect"></select></label>
        </div>
        <button id="goDrive" class="drive-btn">${t('Training starten','Start practice')}  →</button>
        <small>${t('Lenken, Gas und Bremse','Steer, accelerate and brake')}  ·  WASD / ↑ ↓ ← → / Touch</small>
      </div>
      <div class="briefing">
        <div class="eyebrow">${t('Strecke','Circuit')} ${Racing.pad(state.index+1)} / 10</div>
        <h2>${country(state.index)}</h2><p>${c.name}</p>
        <svg viewBox="${c.viewBox}" aria-hidden="true"><polygon points="${c.points}"/></svg>
        <div class="pilot"><i></i><strong id="pilotName"></strong><span id="raceLength"></span></div>
      </div>
    </div>`;
    $('pilotName').textContent=driver();
    const update=()=>{
      root.style.setProperty('--paint',Racing.teams[config.team][1]);
      $('lengthLabel').hidden=!['race','strategy','wet'].includes(config.mode);
      $('tyreLabel').hidden=$('lapLabel').hidden=config.mode!=='strategy';
      config.lap=clamp(config.lap||Math.floor(laps()/2),1,laps()-1);
      $('lapSelect').innerHTML=options(Array.from({length:laps()-1},(_,j)=>[j+1,j+1]),config.lap);
      $('raceLength').textContent=$('lengthLabel').hidden?modes()[config.mode][0]:laps()+t(' Runden',' laps');
    };
    root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
      config.mode=b.dataset.mode;
      root.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el===b));
      $('modeTip').textContent=modes()[config.mode][1];update();
    });
    $('teamSelect').onchange=e=>{config.team=+e.target.value;try{localStorage.setItem('rfl-livery',config.team)}catch{}update()};
    $('lengthSelect').onchange=e=>{config.distance=e.target.value;config.lap=0;update()};
    $('tyreSelect').onchange=e=>{config.tyre=e.target.value};
    $('lapSelect').onchange=e=>{config.lap=+e.target.value};
    $('goDrive').onclick=begin;update();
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
    if($('pilotName'))$('pilotName').textContent=driver();
    return true;
  };
  window.addEventListener('rfl:clock',updateClock);
  window.addEventListener('rfl:screen-changed',()=>{if(visible())menu();else if(g){reset();root.replaceChildren()}});
  window.addEventListener('rfl:language-changed',()=>{if(visible()&&!g)menu()});
  function begin(){
    if(!updateClock()||state.locked||state.index<0)return;
    cancelAnimationFrame(frame);held.clear();
    const i=state.index,c=circuits[i],mode=config.mode;
    track=Track.build(c);
    const key='rfl-pb-v1:'+i+':'+driver()+':'+mode;
    g={mode,key,s:0,x:0,v:0,steer:0,brake:false,team:Racing.teams[config.team],lap:1,laps:laps(),lapTime:0,
      elapsed:0,raceTime:0,water:0,wear:0,off:0,peak:0,phase:mode==='pit'?'pit':'lights',
      rubber:mode==='strategy'?config.tyre:'M',lightsOut:3.2+Math.random()*1.8,best:Number(readSetting(key))||null,
      results:[],attempts:[],delay:0,penalty:0,split:0};
    const drawButton=(id,char,label)=>'<button type="button" id="'+id+'" aria-label="'+label+'" title="'+label+'">'+char+'</button>';
    const wasFull=expanded&&$('cockpit');
    if(!wasFull)root.innerHTML='<div id="cockpit"></div>';
    $('cockpit').innerHTML=`
      <canvas id="road"></canvas>
      <div class="dash"><div><strong id="lapInfo"></strong><span id="watch"></span><span id="record"></span></div>
      <div class="tools">${drawButton('flagEnd','⚑',t('Training beenden','Finish practice'))}${drawButton('holdGame','Ⅱ','Pause')}${drawButton('fullGame',expanded?'×':'⛶',t('Vollbild','Full screen'))}</div></div>
      <div class="race-banner" id="raceBanner"></div>
      <div class="mini-track"><svg viewBox="${c.viewBox}"><polygon points="${c.points}"/><circle fill="#fff" stroke="#fd3821" stroke-width="3" r="7"/></svg></div>
      <div id="tyreInfo"></div><div id="speed"></div>
      <div class="pedals"><div>${drawButton('left','‹',t('Links','Left'))}${drawButton('right','›',t('Rechts','Right'))}</div>
      <div>${drawButton('brake',t('Bremsen','Brake'),t('Bremsen','Brake'))}${drawButton('gas',t('Gas','Go'),t('Gas','Go'))}</div></div>
      <button id="wetSwap" hidden></button><button id="pitTap" hidden><span><i></i></span><b></b></button>
      <div id="summary" hidden></div>`;
    document.body.classList.add('in-race');
    $('cockpit').scrollIntoView({block:'center',behavior:'instant'});
    render=Track.renderer($('road'),track,i);
    render.resize();render.draw(g);hud();observer.disconnect();observer.observe($('road'));
    $('flagEnd').onclick=()=>end(false);$('fullGame').onclick=full;$('holdGame').onclick=pause;
    $('pitTap').onclick=tap;$('wetSwap').onclick=swap;
    document.querySelectorAll('.pedals button').forEach(el=>{
      el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);press(el.id)};
      el.onpointerup=el.onlostpointercapture=el.onpointercancel=()=>release(el.id);
    });
    $('cockpit').classList.toggle('pit-drill',mode==='pit');
    $('cockpit').classList.toggle('launch-drill',mode==='start');
    last=performance.now();frame=requestAnimationFrame(loop);
  }
  const keyMap={ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',KeyW:'gas',KeyA:'left',KeyS:'brake',KeyD:'right'};
  function release(id){held.delete(id);$(id)?.classList.remove('on')}
  function press(id){
    if(!g||g.paused||g.phase==='end'||!updateClock())return;
    if(id==='gas'&&g.phase==='lights'&&!g.penalty)g.penalty=5;
    held.add(id);$(id)?.classList.add('on');
  }
  window.addEventListener('keydown',e=>{
    if(!g||!visible()||e.ctrlKey||e.altKey||e.metaKey||e.target.matches?.('input,textarea,select')||document.querySelector('dialog[open],.friends-overlay.open,.settings-overlay.open'))return;
    if(e.key==='Escape'&&expanded){leaveFull();return}
    if(g.phase==='end')return;
    if(keyMap[e.code]){e.preventDefault();if(!e.repeat)press(keyMap[e.code])}
    if(e.code==='KeyP'&&!e.repeat)pause();
    if(e.code==='Space'&&!e.repeat&&!g.paused&&(g.phase==='pit'||g.mode==='wet')){
      e.preventDefault();g.phase==='pit'?tap():swap();
    }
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
    if(g.paused){cancelAnimationFrame(frame);$('raceBanner').textContent='Pause'}
    else{last=performance.now();frame=requestAnimationFrame(loop)}
  }
  function tap(){
    if(!g||g.paused||g.phase!=='pit'||g.elapsed<g.delay||!updateClock())return;
    const err=Math.abs(marker()-.5);
    g.attempts.push(2+err*6);g.delay=g.elapsed+.6;
    if(g.attempts.length===3)end(true);
  }
  const marker=()=>.5+.48*Math.sin((g.elapsed-g.delay)*(2.6+g.attempts.length*.6)-1.57);
  function swap(){
    if(!g||g.paused||g.mode!=='wet'||g.phase!=='drive'||g.rubber==='W'||!updateClock())return;
    g.swapped=g.water;g.rubber='W';g.wear=0;g.stop=2.5;
  }

  function drive(dt){
    if(g.stop>0){g.stop-=dt;g.raceTime+=dt;g.lapTime+=dt;g.v=0;return}
    const gas=held.has('gas'),brake=held.has('brake');
    if(gas&&g.reaction==null)g.reaction=Math.max(0,g.elapsed-g.lightsOut);
    g.raceTime+=dt;g.lapTime+=dt;g.brake=brake;
    if(g.mode==='wet')g.water=clamp((g.s/track.length-.12)*1.8,0,1);
    const wet=g.rubber==='W';
    const grip=(wet?.78+.13*g.water:1-.49*g.water)*(1-g.wear*.36);
    const top=({S:93,M:89,H:85,W:78})[g.rubber]*grip;
    const input=g.mode==='start'?0:Number(held.has('right'))-Number(held.has('left'));
    g.steer+=(input-g.steer)*Math.min(1,dt*10);
    const grass=Math.abs(g.x)>6.35;
    if(grass)g.off+=dt;
    const accel=brake?-31*grip:gas?15*grip*(1-.65*g.v/top):-5;
    g.v=clamp(g.v+(accel-(grass?g.v*.95:0)-Math.max(0,g.v-top)*2)*dt,0,97);
    g.peak=Math.max(g.peak,g.v);
    const distance=g.v*dt,here=track.sample(g.s);
    // Tangent-following steering assist. Excess entry speed pushes the car wide.
    const excess=Math.max(0,g.v/(here.limit*grip)-.72);
    const drift=g.mode==='start'?0:clamp(here.bend*excess*10,-.33,.33);
    g.x+=distance*(g.steer*.265*grip-drift-.013*g.x);
    if(Math.abs(g.x)>8.35){g.x=Math.sign(g.x)*8.35;g.v*=Math.pow(.92,dt*60)}
    g.s+=distance;
    if(g.mode==='strategy')g.wear=Math.min(1,g.wear+distance/track.length*({S:2.55,M:1.55,H:.94})[g.rubber]/g.laps);
    if(g.mode==='start'&&g.s>=100)return end(true);
    if(g.s>=g.lap*track.length){
      g.results.push(g.lapTime+(g.lap===1?g.penalty:0));
      if(!g.best||g.results.at(-1)<g.best){
        g.best=g.results.at(-1);g.improved=true;
        try{localStorage.setItem(g.key,g.best)}catch{}
      }
      if(g.mode!=='line'&&g.lap>=g.laps)return end(true);
      if(g.mode==='strategy'&&g.lap===config.lap){
        g.used=g.wear;g.rubber=g.rubber==='S'?'H':'S';g.wear=0;g.stop=2.5;
      }
      g.split=g.elapsed+3;g.lap++;g.lapTime=0;
    }
  }
  function step(dt){
    g.elapsed+=dt;
    if(g.phase==='lights'&&g.elapsed>=g.lightsOut)g.phase='drive';
    if(g.phase==='drive')drive(dt);
  }
  const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
  function hud(){
    const lights=g.phase==='lights',pit=g.phase==='pit',line=g.mode==='line';
    set('lapInfo',pit?t('Boxenstopp','Pit stop')+' '+(g.attempts.length+1)+'/3':g.mode==='start'?'0 – 100 m':t('Runde ','Lap ')+g.lap+(line?'':' / '+g.laps));
    set('watch',pit?'':secs(g.lapTime));
    set('record',pit?'':t('Bestzeit ','Best ')+secs(g.best));
    set('speed',Math.round(g.v*3.6)+' km/h');
    const dot=$('cockpit').querySelector('.mini-track circle'),p=track.sample(g.s);
    dot.setAttribute('cx',p.x*track.pathScale);dot.setAttribute('cy',-p.z*track.pathScale);
    set('tyreInfo',g.rubber+' · '+Math.round((1-g.wear)*100)+'%'+(g.mode==='wet'?'   ☂ '+Math.round(g.water*100)+'%':g.mode==='strategy'?(g.used==null?'   PIT '+config.lap:'   PIT ✓'):''));
    $('wetSwap').hidden=!(g.mode==='wet'&&g.rubber!=='W'&&!lights);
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
        g.elapsed<g.lightsOut+1.3?'GO!':g.split>g.elapsed?secs(g.results.at(-1)):
        Math.abs(g.x)>6.35?t('Zurück auf die Strecke','Rejoin the track'):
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
  const observer=new ResizeObserver(()=>{if(render&&g){render.resize();render.draw(g)}});
  observer.observe(root);
  document.addEventListener('fullscreenchange',()=>{if(render&&g){render.resize();render.draw(g)}});
  window.addEventListener('resize',()=>{if(render&&g){render.resize();render.draw(g)}});
  function end(done){
    if(!g||g.phase==='end'||!updateClock())return;
    g.phase='end';cancelAnimationFrame(frame);held.forEach(release);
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
    }else if(g.mode==='start'&&g.reaction!=null){
      score=(g.raceTime+g.penalty).toFixed(3)+' s'+(g.penalty?' (+5 s)':'');
      plus=g.penalty?t('Frühstart. 5 Sekunden Zeitstrafe.','Jump start. 5 second penalty.'):t('Sauberer Start. Reaktion ','Clean launch. Reaction ')+Math.round(g.reaction*1000)+' ms';
      tip=g.penalty?t('Warte, bis alle fünf Lichter aus sind.','Wait until all five lights go out.'):t('Bleib bis zur 100-Meter-Marke gerade.','Stay straight through the 100 m mark.');
    }else if(g.mode==='wet'){
      const onTime=g.swapped>=.27&&g.swapped<=.56;
      if(onTime)plus=t('Guter Wechsel bei ','Well timed swap at ')+Math.round(g.swapped*100)+'% ☂';
      tip=onTime?t('Auf nassem Asphalt früher bremsen.','Brake earlier in the wet.'):t('Wechsle bei etwa 40 % Nässe auf Regenreifen.','Switch to wets at around 40% water.');
    }else if(g.mode==='strategy'&&g.used!=null){
      tip=g.used>.85?t('Plane den Stopp eine Runde früher.','Pit one lap earlier.'):g.wear>.85?t('Schone den zweiten Satz mit einem späteren Stopp.','Pit later to preserve the second set.'):t('Teste beim nächsten Mal einen weicheren Satz auf der kürzeren Etappe.','Try a softer compound on the shorter stint.');
      if(g.used<.85&&g.wear<.85)plus=t('Gut geplant. Beide Sätze hatten noch Reserven.','Good planning. Both sets had life left.');
    }
    if(g.penalty&&g.mode!=='start')score+='  (+5 s)';
    if(g.mode==='line'&&g.results.length)tip=t('Konstanz prüfen. Letzte Runde ','Check your consistency. Last lap ')+secs(g.results.at(-1))+t(' · Abstand zur Bestzeit ',' · Gap to personal best ')+(g.results.at(-1)-g.best).toFixed(3)+' s';
    $('summary').hidden=false;
    $('summary').innerHTML='<div><div class="eyebrow">'+(complete?t('Training beendet','Practice complete'):t('Training gestoppt','Practice stopped'))+'</div><h2>'+score+'</h2><p>'+plus+'</p><p>'+tip+'</p><button class="drive-btn" id="retry">'+t('Nochmal','Retry')+'</button><button id="toMenu">'+t('Zur Garage','Garage')+'</button></div>';
    $('retry').onclick=begin;$('toMenu').onclick=menu;$('toMenu').focus({preventScroll:true});
  }
})();
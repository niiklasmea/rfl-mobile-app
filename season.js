(() => {
  const $=id=>document.getElementById(id);
  const t=(de,en)=>lang==='de'?de:en;
  const copy={
    driverGrid:['Fahrer-Grid','Driver-Grid'],simTitle:['F1-Spiel','F1 Game'],
    gridYear:['Saison 4   /   2027   ·   11 Teams','Season 4   /   2027   ·   11 teams'],
    driverLink:['Zum Fahrer-Grid  ↗','Meet the grid  ↗'],
    trailerLine:['Von Bahrain bis Abu Dhabi. Zehn Samstage, elf Teams und der Kampf um den Titel.','From Bahrain to Abu Dhabi. Ten Saturdays, eleven teams and a title on the line.'],
    founderKicker:['Niklas   /   Gründer der RFL','Niklas   /   RFL founder'],
    founderP1:['Ich bin Niklas, 15, und saß bei den ersten Rennen selbst im Cockpit. Damals gab es noch keinen Stream und keinen Kommentar. Nur uns, den Discord und die nächste Startaufstellung.','I’m Niklas, 15. I raced in the early days, before we had live streams or commentary. It was just us, our Discord and the next grid.'],
    founderP2:['Heute organisiere ich die Liga, in der ich selbst gerne fahre. Eine, in der du Rad an Rad kämpfen kannst und dich auch nach der Zielflagge auf die anderen freust.','Today I run the kind of league I enjoy racing in. A place to fight wheel to wheel and still look forward to catching up after the flag.'],
    leagueStoryP1:['Racing for the Limit ist unsere Community-Liga in F1 26. In Saison 4 fahren wir zehn Grands Prix, immer samstags um 20 Uhr. Zwischen Bahrain und Abu Dhabi zählt für uns auch, wie wir miteinander fahren.','Racing for the Limit is our F1 26 community league. Season 4 brings ten Grands Prix on Saturdays at 20:00 Berlin time. From Bahrain to Abu Dhabi, how we race each other matters as much as the result.'],
    ruleCleanTitle:['Platz im Zweikampf','Room to race'],
    ruleCleanText:['Bremse kontrolliert. Seid ihr nebeneinander, lass dem anderen Auto auch am Kurvenausgang eine Wagenbreite Platz.','Brake under control. When side by side, leave a car’s width all the way through the exit.'],
    ruleContactTitle:['Fair verteidigen','Defend fairly'],
    ruleContactText:['Wähle deine Linie vor dem Bremsen. Bringst du jemanden durch Kontakt um eine Position, gib sie an einer sicheren Stelle zurück.','Pick your line before braking. If contact costs someone a place, give it back when it is safe.'],
    ruleRespectTitle:['Respekt im Funk und im Chat','Respect on comms'],
    ruleRespectText:['Bleib nach einem Zwischenfall ruhig. Kläre die Szene nach dem Rennen mit der Rennleitung, am besten mit einem Clip.','Stay calm after contact. Discuss the incident with race control after the race, ideally with a clip.'],
    ruleReliableTitle:['Verlässlich am Start','Be ready on time'],
    ruleReliableText:['Prüfe vor dem Start deine Verbindung. Sag frühzeitig ab, damit ein Ersatzfahrer deinen Platz übernehmen kann.','Check your connection before the start. Give early notice if you cannot race so a reserve can take your seat.'],
    ruleFlagsTitle:['Sicher zurück auf die Strecke','Rejoin safely'],
    ruleFlagsText:['Beachte Flaggen und Rennleitung. Warte nach einem Dreher auf eine Lücke und bleib beim Zurückfahren neben der Ideallinie.','Follow flags and race control. After a spin, wait for a gap and stay off the racing line as you rejoin.']
  };
  for(const [key,pair] of Object.entries(copy)){
    words.de[key]=pair[0];words.en[key]=pair[1];
    document.querySelectorAll('[data-i="'+key+'"]').forEach(el=>el.textContent=t(...pair));
  }
  $('lineup').innerHTML=Racing.teams.map(([team,color,,...drivers],i)=>
    '<article style="--team:'+color+'"><header><i></i><h2>'+team+'</h2><small>'+Racing.pad(i+1)+'</small></header>'+
    drivers.map(([name,x,y,size])=>'<div class="seat"><div class="headshot" aria-hidden="true"><img src="./assets/grid-2027.png" loading="lazy" decoding="async" alt="" style="width:'+400000/size+'%;left:'+(50-x*100/size)+'%;top:'+(-y*100/size)+'%"></div><strong>'+name+'</strong></div>').join('')+'</article>').join('');
  $('routeStrip').innerHTML=races.map((r,i)=>'<button data-round="'+i+'">'+flags[r[1]]+'</button>').join('');
  $('routeStrip').onclick=e=>{
    const b=e.target.closest('button');
    if(b)$('races').children[b.dataset.round].click();
  };
  const dates=Racing.schedule(races);
  let view='';
  function tick(){
    const d=Racing.status(dates),{index:i,locked,left}=d;
    const key=[lang,i,locked].join('.');
    if(view!==key){
      view=key;
      [...$('routeStrip').children].forEach((b,j)=>b.title=b.ariaLabel=races[j][lang==='de'?1:2]);
      [...$('races').children].forEach((b,j)=>b.classList.toggle('upcoming',j===i));
      const date=i<0?'':new Date(dates[i]).toLocaleDateString(t('de-DE','en-GB'),{weekday:'short',day:'numeric',month:'long',timeZone:'Europe/Berlin'});
      $('raceClock').innerHTML=i<0?'<h2>'+t('Saison 4 abgeschlossen','Season 4 complete')+'</h2>':
        '<div><div class="eyebrow">'+(locked?t('Rennen läuft · Training ab 21 Uhr','On track · practice from 21:00'):t('Nächstes Rennen','Next race'))+
        '</div><h2>'+races[i][lang==='de'?1:2]+'</h2><p>'+date+' · 20:00 Berlin</p></div><div class="digits" role="timer">'+
        t(['Tage','Std','Min','Sek'],['Days','Hrs','Min','Sec']).map(label=>'<div><b></b><small>'+label+'</small></div>').join('')+'</div>';
    }
    const parts=Racing.units(left);
    $('raceClock').querySelectorAll('b').forEach((b,j)=>{if(b.textContent!==parts[j])b.textContent=parts[j]});
    window.dispatchEvent(new CustomEvent('rfl:clock',{detail:d}));
  }
  function focusNav(){
    const nav=document.querySelector('.bar .nav'),b=nav.querySelector('.active');
    if(b&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=b.offsetLeft-(nav.clientWidth-b.clientWidth)/2;
  }
  window.addEventListener('rfl:screen-changed',focusNav);
  window.addEventListener('rfl:language-changed',()=>{view='';tick();focusNav()});
  document.addEventListener('visibilitychange',tick);
  tick();setInterval(tick,1000);
})();
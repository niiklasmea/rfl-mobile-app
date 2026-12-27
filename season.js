(() => {
  const $=id=>document.getElementById(id);
  const t=(de,en)=>lang==='de'?de:en;
  const copy={
    clubAccount:['Konto & Privatsphäre','Account & privacy'],
    friendsAddHint:['',''],friendsAddTitle:['Neue Freunde','Find friends'],
    navHome:['Start','Home'],navAbout:['Liga','League'],navCalendar:['Rennkalender','Calendar'],navApply:['Bewerbung','Apply'],
    leagueStoryP2:['Am Samstagabend zählt jede Entscheidung. Gehst du in der ersten Runde auf Angriff oder hältst du dich aus dem Gedränge heraus? Bleibst du eine Runde länger draußen, wenn der Fahrer vor dir an die Box fährt? Über zehn Rennen entscheidet oft die Konstanz. Ein sauber herausgefahrener Punkt kann am Saisonende genauso wichtig sein wie ein Sieg.','Saturday nights are about decisions. Do you attack on lap one or stay clear of traffic? When the car ahead pits, do you stay out another lap? Across ten races, consistency matters. A hard-earned point can count as much as a win at the end of the season.'],
    leagueStoryP3:['Die Woche vor dem Rennen','Race week'],
    leagueStoryP4:['Im Rennkalender findest du das Streckenlayout, Fotos und Tipps für die nächste Runde. Im F1-Spiel kannst du dich mit der Kurvenfolge vertraut machen, einen Start üben oder die Reifenwahl ausprobieren. Im Discord besprechen wir die Rennen und halten dich über kurzfristige Änderungen auf dem Laufenden.','Open the calendar for track maps, photos and tips. Get a feel for the sequence of corners, practise launches or test tyre choices in the F1 game. Our Discord is where we discuss races and share last-minute changes.'],
    leagueStoryP5:['Dein Platz im Team','Your place on the team'],
    leagueStoryP6:['Auf dem Grid stehen elf Teams mit je zwei Plätzen. Tauscht vor dem Rennen Bremspunkte und Setups aus und sprecht eure Strategie ab. Auf der Strecke seid ihr auch mal direkte Gegner. Gebt euch den Platz, den ihr selbst beim Überholen braucht.','Eleven teams share the grid, with two seats each. Swap braking points and setups and talk strategy before the start. Sometimes your closest rival is your teammate. Give each other the room you would want when overtaking.'],
    leagueStoryP7:['Nach der Zielflagge','After the flag'],
    leagueStoryP8:['Zur Liga gehören auch die Gespräche danach. Wir schauen uns spannende Duelle noch einmal an und klären strittige Szenen mit der Rennleitung. Du möchtest selbst dabei sein? Schau ins Fahrer-Grid und stell dich über die Bewerbung vor.','The conversation after the race is part of the league too. We revisit close battles and take disputed moments to race control. Want to join us? Check the driver grid and introduce yourself through the application page.'],
    founderP3:['Den Discord-Server der RFL habe ich selbst aufgebaut. Ich wollte einen Ort, an dem wir uns vor dem Start verabreden und nach dem Rennen noch über genau die eine Kurve reden können, die alles verändert hat.','I built the RFL Discord server myself. I wanted a place to meet before lights out and talk afterwards about that one corner that changed everything.'],
    founderP4:['Aus der Zeit als Fahrer weiß ich, wie viel Vorbereitung in einem Samstag steckt. Deshalb sind mir klare Absprachen genauso wichtig wie enge Duelle. Wer zum ersten Mal mitfährt, soll sich vom ersten Abend an als Teil der Liga fühlen.','My time behind the wheel taught me how much work goes into a Saturday. Clear communication matters to me as much as close racing. I want a first-time driver to feel part of the league from the very first night.'],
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
  const story=document.querySelector('.league-story');
  const founder=document.querySelector('.founder-copy');
  function paragraph(parent,key,tag='p'){
    const el=document.createElement(tag);el.dataset.i=key;parent.append(el);
  }
  founder.querySelector('[data-i=founderP2]').remove();
  for(const i of [3,4,2])paragraph(founder,'founderP'+i);
  paragraph(story,'leagueStoryP2');
  const columns=document.createElement('div');columns.className='league-columns';story.append(columns);
  for(const i of [3,5,7]){
    const cell=document.createElement('section');columns.append(cell);
    paragraph(cell,'leagueStoryP'+i,'h3');paragraph(cell,'leagueStoryP'+(i+1));
  }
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
  function hint(){
    const el=$('friendCodeInput');
    el.placeholder=t('Name oder Code','Name or code');
    el.ariaLabel=t('Freund hinzufügen per Benutzername oder Code','Add friend by username or code');
  }
  window.addEventListener('rfl:language-changed',hint);hint();
  function focusNav(){
    const nav=document.querySelector('.bar .nav'),b=nav.querySelector('.active');
    if(b&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=b.offsetLeft-(nav.clientWidth-b.clientWidth)/2;
  }
  window.addEventListener('rfl:screen-changed',focusNav);
  window.addEventListener('rfl:language-changed',()=>{view='';tick();focusNav()});
  document.addEventListener('visibilitychange',tick);
  tick();setInterval(tick,1000);
})();
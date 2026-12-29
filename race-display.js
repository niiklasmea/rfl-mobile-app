'use strict';
const RaceDisplay=(()=>{
  // Measure gaps at the trailing car's distance. No division by vehicle speed at low speeds.
  function timing(player){
    const cars=[player,...player.field],history=cars.map(()=>[]),order=cars.map((_,i)=>i);
    let stamp=-1;
    function tick(){
      const now=player.raceTime;
      if(now-stamp<.1)return;
      stamp=now;
      for(let i=0;i<cars.length;i++){
        const log=history[i];
        if(!log.length||cars[i].s>log.at(-1).s)log.push({s:cars[i].s,t:now});
        if(log.length>650)log.shift();
      }
    }
    const rank=()=>order.sort((a,b)=>cars[b].s-cars[a].s||a-b);
    function gap(i){
      if(!i)return '—';
      const ahead=cars[i].s>=player.s;
      const log=history[ahead?i:0],where=ahead?player.s:cars[i].s;
      if(!log.length||log[0].s>where)return '—';
      let l=0,r=log.length-1;
      while(r-l>1){
        const m=(l+r)>>1;
        if(log[m].s<where)l=m;else r=m;
      }
      const a=log[l],b=log[r];
      const time=a.t+(b.t-a.t)*Math.min(1,(where-a.s)/(b.s-a.s||1));
      return (ahead?'−':'+')+Math.max(0,player.raceTime-time).toFixed(3);
    }
    function rewind(){
      for(const log of history)while(log.length&&log.at(-1).t>player.raceTime)log.pop();
      stamp=-1;tick();
    }
    return {tick,rewind,rank,gap,position:()=>rank().indexOf(0)+1};
  }
  function mount(el,g,driver){
    const find=key=>el.querySelector('#'+key);
    const set=(element,text)=>{if(element.textContent!==text)element.textContent=text};
    const panel=find('driveReadout'),rim=el.querySelector('.wheelPanel');
    panel.innerHTML=`
      <div class="shiftLights" aria-hidden="true">${'<i></i>'.repeat(15)}</div>
      <div class="metric"><label>RPM</label><strong id="rpmText"></strong></div>
      <div class="dial"><strong id="gearBox"></strong></div>
      <div class="metric"><label>KM/H</label><strong id="speed"></strong></div>`;
    panel.hidden=g.mode==='pit';
    const gear=find('gearBox'),rpm=find('rpmText'),speed=find('speed'),lamps=panel.querySelectorAll('i');
    const order=find('raceOrder'),board=timing(g),spray=find('spray');
    const grid=!!g.field.length;
    el.classList.toggle('grid-race',grid);
    order.hidden=!g.field.length;
    order.innerHTML='<div><b></b><i></i><strong></strong><em></em><small></small><span class="timePenalty" hidden></span></div>'.repeat(Math.min(g.field.length+1,5));
    const entrants=[{id:-1,teamIndex:g.teamIndex,name:driver},...g.field.map(a=>({
      id:a.id,teamIndex:a.teamIndex,name:Racing.teams[a.teamIndex][3+Math.floor(a.id/11)][0]
    }))];
    let lastRank=-1,previousPenalty=-1,previousLeds=-1,nextSpray=0,previousSide=0;
    function leaderboard(){
      if(previousPenalty===g.penalty&&g.elapsed-lastRank<.12)return;
      previousPenalty=g.penalty;
      order.hidden=!grid&&!g.penalty;
      el.classList.toggle('has-penalty',g.penalty>0);
      if(order.hidden)return;
      lastRank=g.elapsed;
      const ids=board.rank(),start=Math.max(0,Math.min(ids.length-5,ids.indexOf(0)-2));
      for(let i=0;i<order.childElementCount;i++){
        const row=order.children[i],index=ids[start+i],a=entrants[index];
        const [place,team,name,tyre,delta,penalty]=row.children;
        if(row.dataset.id!==String(index)){
          row.dataset.id=index;row.classList.toggle('mine',!index);
          team.style.background=Racing.teams[a.teamIndex][1];name.textContent=a.name;
        }
        row.classList.toggle('quick',a.id===g.fastest?.id);
        set(place,String(start+i+1));
        const compound=index?(g.water>.45?'W':'M'):g.rubber;
        set(tyre,compound);tyre.dataset.tyre=compound;
        set(delta,board.gap(index));
        const seconds=index?g.field[index-1].penalty:g.penalty;
        penalty.hidden=!seconds;
        set(penalty,seconds?'+'+seconds+' s':'');
      }
    }
    function flecks(){
      if(!g.loose||g.v<3){previousSide=0;return}
      if(g.elapsed<nextSpray||spray.childElementCount>56)return;
      const side=(g.loose&5)?((g.loose&10)?(Math.random()<.5?1:-1):-1):1;
      const first=!previousSide;
      previousSide=side;nextSpray=g.elapsed+(first?.11:.23);
      for(let i=0;i<(first?23:7);i++){
        const dot=document.createElement('i'),st=dot.style;
        const size=(1.6+Math.random()**2*12)*Math.min(1,g.v/16);
        const x=side*(9+Math.random()*39),y=13+Math.random()*62;
        st.left=50+x+'%';st.top=y+'%';st.width=size+'px';
        st.background=g.water>.3?'#573923':'#ae895e';
        spray.append(dot);
        const from='translate('+(side*25-x)+'vw,'+(72-y)+'vh) scale(.16)';
        const hit='rotate('+Math.floor(Math.random()*180)+'deg)';
        const life=dot.animate([{transform:from,opacity:.2},{offset:.17,transform:hit,opacity:.8},
          {offset:.48,transform:hit,opacity:.58},{transform:'translateY(12px) '+hit,opacity:0}],
          {duration:780+Math.random()*1520,easing:'ease-out'});
        life.onfinish=()=>dot.remove();
      }
    }
    function update(g,cockpit){
      if(g.mode==='pit')return;
      if(cockpit&&panel.parentNode!==rim)rim.append(panel);
      if(!cockpit&&panel.parentNode!==el)el.insertBefore(panel,find('shiftPad'));
      set(gear,g.totalled?'–':g.missed>0?'N':String(g.gear));set(speed,String(Math.round(g.v*3.6)));set(rpm,String(Math.round(g.rpm)));
      const n=Math.max(0,Math.min(1,(g.rpm-3800)/10400));
      panel.style.setProperty('--sweep',Math.round(n*260)+'deg');
      const count=Math.floor(n*15);
      if(count!==previousLeds){
        lamps.forEach((lamp,i)=>lamp.classList.toggle('active',i<count));previousLeds=count;
      }
      leaderboard();if(!g.totalled)flecks();
    }
    function rewind(){
      board.rewind();
      lastRank=previousPenalty=-1;
      nextSpray=previousSide=0;
      spray.replaceChildren();
    }
    return {tick:board.tick,position:board.position,update,rewind};
  }
  return {mount,timing};
})();
if(typeof module!=='undefined')module.exports=RaceDisplay;

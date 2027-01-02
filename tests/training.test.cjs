const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {schedule,status,teams,units}=require('../racing.js');
const {build}=require('../track.js');
const page=fs.readFileSync(require.resolve('../index.html'),'utf8');
const rows=JSON.parse(page.match(/const races=(\[\[.*?\]\]);/)[1]);
const circuits=require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../assets/circuits/data.js'),'utf8')+';circuits');
test('Berlin race lock includes 20:00 but excludes 21:00 on every Saturday',()=>{
  const times=schedule(rows);
  assert.equal(times[0],Date.parse('2027-01-02T19:00Z'));
  assert.equal(times.length,10);
  times.forEach((start,i)=>{
    assert.equal(new Date(start).getUTCDay(),6);
    assert.deepEqual(status(times,start-1),{index:i,locked:false,left:1});
    assert.deepEqual(status(times,start),{index:i,locked:true,left:3600});
    assert.deepEqual(status(times,start+3599999),{index:i,locked:true,left:1});
    assert.equal(status(times,start+3600000).index,i===9?-1:i+1);
    assert.equal(status(times,start+3600000).locked,false);
  });
  assert.equal(units(3600).slice(1).join(':'),'01:00:00');
  assert.equal(schedule([['','','','jul','10']])[0],Date.parse('2027-07-10T18:00Z'));
});
test('all ten circuits form closed tracks and have finite speed targets',()=>{
  assert.equal(rows.length,circuits.length);
  for(const c of circuits){
    const map=build(c);
    assert.deepEqual(map.sample(0),map.sample(c.meters));
    for(let i=0;i<map.length;i+=7){
      const p=map.sample(i);
      assert.ok(Object.values(p).every(Number.isFinite));
      assert.ok(map.target(i)>=18&&map.target(i)<=89);
    }
  }
});
test('grid has 22 seats and same teams as practice selection',()=>{
  assert.equal(teams.length,11);
  const names=teams.flatMap(t=>t.slice(3).map(d=>d[0]));
  assert.equal(names.length,22);
  assert.equal(new Set(names.filter(n=>n!=='TBC')).size,21);
  const seats=team=>teams.find(t=>t[0]===team).slice(3).map(([name,x])=>[name,x]);
  assert.deepEqual(seats('Ferrari'),[['Benny Apfelmus',2480],['Marco Reimi',3082]]);
  assert.deepEqual(seats('Red Bull Racing'),[['Nox Fischer',717],['Beno Witch',1318]]);
  assert.deepEqual(seats('Audi'),[['Linus Ninja',2823],['Marc Schnell',3421]]);
  assert.deepEqual(seats('Cadillac'),[['Larry Harz',1718],['TBC',1068]]);
  assert.deepEqual(seats('Aston Martin'),[['TJ Rossi',471],['Andreas Blake','alonso']]);
  assert.ok(fs.existsSync(require.resolve('../assets/fernando-alonso.png')));
  assert.equal(seats('Haas')[1][0],'Leon Tringler');
  assert.equal(seats('Alpine')[1][0],'GumbusGoat');
  assert.equal(seats('Racing Bulls')[0][0],'Night Frozen');
  assert.equal(names.filter(n=>n==='TBC').length,1);
});


const handling=require('../handling.js');
const car=(extra={})=>({mode:'race',laps:3,s:0,x:0,v:0,turn:0,steer:0,slip:0,throttle:0,pressure:0,
 water:0,wear:0,tc:true,abs:true,frontSpin:0,rearSpin:0,peak:0,yaw:0,off:0,elapsed:0,raceTime:0,
 field:[],rubber:'M',lockTime:0,spinTime:0,...extra});
test('traction, brake lock and independent wheel rotation',()=>{
 const t=build(circuits[0]),drive=(g,button,n)=>{for(let i=0;i<n;i++)handling.move(g,t,new Set([button]),1/60)};
 const tc=car(),raw=car({tc:false});
 drive(tc,'gas',20);drive(raw,'gas',20);
 assert.ok(raw.rearSpin>raw.frontSpin&&raw.spinTime>0);
 assert.ok(tc.rearSpin>tc.frontSpin&&tc.slip>0&&tc.slip<raw.slip*.35);
 assert.ok(tc.spinTime===0&&tc.tcActive);
 const abs=car({v:30}),lock=car({v:30,abs:false});
 drive(abs,'brake',36);drive(lock,'brake',36);
 assert.ok(!abs.lock&&lock.lock&&lock.frontSpin<lock.rearSpin);
 assert.ok(lock.s>abs.s&&abs.frontSpin<abs.rearSpin&&abs.frontSpin>abs.rearSpin*.75);
});
test('ABS lets the fronts lock briefly under hard braking and releases them again',()=>{
  const track=build(circuits[0]),brake=new Set(['brake']),coast=new Set();
  const run=extra=>{
    const g=car({v:30,...extra});
    let locked=false,recovered=false;
    for(let i=0;i<36;i++){
      const spin=g.frontSpin;
      handling.move(g,track,brake,1/60);
      if(g.lock){assert.equal(g.frontSpin,spin);locked=true}
      else if(locked&&g.frontSpin>spin)recovered=true;
    }
    assert.ok(locked&&recovered&&g.skids.length>0);
    handling.move(g,track,coast,1/60);
    assert.ok(!g.lock&&g.absCycle===0);
    return g.lockTime;
  };
  const dry=run({}),wet=run({water:1});
  assert.ok(dry>0&&dry<=.05&&wet>dry&&wet<.09);
  const tap=car({v:30});
  for(let i=0;i<3;i++)handling.move(tap,track,brake,1/60);
  assert.equal(tap.lockTime,0);
});
test('the 22-car AI grid races the player and advances across a whole lap',()=>{
 const g=car({field:handling.grid(22),x:-2.45,steeringAid:true}),t=build(circuits[0]);
 assert.equal(g.field.filter(a=>a.s>0).length,11);
 assert.equal(handling.grid(0).length,0);
 // Full throttle through a hairpin can now cause terminal damage.
 const gas=new Set(['gas']),brake=new Set(['brake']);
 for(let i=0;i<24000&&g.s<t.length&&!g.totalled;i++){
   g.elapsed=g.raceTime=i/60;
   const target=t.target(g.s+.26*g.v,g.water,g.wear,g.abs);
   handling.traffic(g,t,1/60);handling.move(g,t,g.v>target?brake:gas,1/60);
 }
 assert.ok(g.s>=t.length&&!g.totalled);
 assert.ok(g.field.every(a=>a.s>1000&&Number.isFinite(a.v)&&Number.isFinite(a.x)));
});
test('1.5.6 and 1.5.7 have no entry in bell, push or Discord',()=>{
 const {splitNews}=require('../scripts/group-news.cjs');
 const groups=require('../release-groups.json');
 const previous=[{releaseVersion:'1.5.5',publishedAt:'2026-12-27T18:11:14Z'}];
 assert.deepEqual(splitNews([{releaseVersion:'1.5.7'},{releaseVersion:'1.5.6'},...previous],groups),splitNews(previous,groups));
});

test('coasting with no steering preserves the world heading through a bend',()=>{
 const t=build(circuits[0]);
 let s=0;
 for(let i=0;i<t.length;i+=5)if(Math.abs(t.sample(i).bend)>Math.abs(t.sample(s).bend))s=i;
 const g=car({s,v:18}),start=t.sample(s);
 for(let i=0;i<24;i++)handling.move(g,t,new Set(),1/60);
 const p=t.sample(g.s);
 const change=Math.atan2(p.dx*start.dz-p.dz*start.dx,p.dx*start.dx+p.dz*start.dz);
 assert.ok(Math.abs(g.yaw)>.01);
 assert.ok(Math.abs(g.yaw+change)<1e-6);
});
test('manual shifts, limits, independent tyre wear, impact damage and fastest lap',()=>{
 const g=car({manual:true}),t=build(circuits[0]);
 for(let i=0;i<240;i++)handling.move(g,t,new Set(['gas']),1/60);
 assert.equal(g.gear,1);
 assert.ok(g.v>26&&g.v<28);
 handling.shift(g,1);handling.shift(g,1);
 assert.equal(g.gear,2);
 for(let i=0;i<42;i++)handling.move(g,t,new Set(['gas','right']),1/60);
 assert.ok(g.v>28&&new Set(g.tyres).size===4);
 handling.shift(g,-1);assert.equal(g.gear,2);
 g.v=20;handling.shift(g,-1);assert.equal(g.gear,1);
 handling.impact(g,'left',16);assert.ok(g.damage.left>0&&g.damage.right===0);
 handling.fastest(g,99,-1);handling.fastest(g,101,7);
 assert.equal(g.fastest.id,-1);
 handling.fastest(g,97,5);assert.equal(g.fastest.id,5);
});
test('a jump start moves off the line before lights out but cannot pass through another car',()=>{
 const t=build(circuits[0]),g=car({phase:'lights',field:handling.grid(22),x:-2.45,penalty:5});
 for(let i=0;i<120;i++){
   handling.traffic(g,t,1/60);handling.move(g,t,new Set(['gas']),1/60);
 }
 // The nearest car in our column is 16 metres up the grid.
 assert.ok(Math.abs(g.s-(16-5.35))<.05);
 assert.ok(g.damage.nose>0);
 assert.ok(g.field.every(a=>a.v===0));
});
test('each garage backdrop is packaged for offline use',()=>{
 const sw=fs.readFileSync(require.resolve('../service-worker.js'),'utf8');
 for(const c of circuits){
   assert.ok(c.images.length);
   for(const p of c.images){
     assert.ok(sw.includes('./'+p.path));
     assert.ok(fs.existsSync(require.resolve('../'+p.path)));
   }
 }
});

test('Bahrain guide follows the apexes and anticipates wet braking',()=>{
 const t=build(circuits[0]);
 assert.ok(t.sample(455).line<-4 && t.sample(568).line>4 && t.sample(674).line<-4);
 assert.ok(t.sample(2583).line<-4 && t.target(2583)<22);
 assert.ok(t.target(500,1)<t.target(500) && t.target(500)<t.target(420));
 for(const c of circuits){
   const map=build(c);
   map.path.forEach((p,i)=>{
     assert.ok(Math.abs(p.line)<5);
     assert.ok(Math.abs(p.line-map.at(i+1).line)<1.6);
   });
 }
});
test('tyres pick up dirt on contact, shed it on asphalt and keep moving beside the barrier',()=>{
 const t=build(circuits[0]),gas=new Set(['gas']);
 const g=car({s:110,x:7.25,v:20});
 for(let i=0;i<35;i++)handling.move(g,t,gas,1/60);
 assert.deepEqual(g.dirt.map(x=>x>0),[false,true,false,true]);
 g.x=0;g.yaw=0;
 for(let i=0;i<320;i++)handling.move(g,t,gas,1/60);
 assert.deepEqual(g.dirt,[0,0,0,0]);
 const edge=car({x:10.25,s:110});
 for(let i=0;i<240;i++)handling.move(edge,t,gas,1/60);
 assert.ok(edge.v*3.6>45 && edge.v*3.6<100);
 assert.ok(edge.dirt.every(d=>d>.9));
});
test('new wing damage resets the two-second status timer and a severe crash stops the car',()=>{
 const g=car({elapsed:3,v:45});handling.initialise(g);
 handling.impact(g,'nose',9);
 assert.ok(g.damage.nose>0&&!g.totalled);assert.equal(g.damageUntil,5);
 g.elapsed=4;g.hitDelay=0;handling.impact(g,'rear',5);
 assert.equal(g.damageUntil,6);assert.ok(g.damage.rear>0);
 g.elapsed=4.2;handling.impact(g,'nose',40);
 assert.ok(g.totalled);assert.equal(g.v,0);assert.equal(g.damageUntil,6.2);
 handling.move(g,build(circuits[0]),new Set(['gas']),1/60);assert.equal(g.v,0);
});
test('manual early downshift interrupts torque then recovers',()=>{
 const t=build(circuits[0]),g=car({manual:true,v:33,s:140});
 handling.initialise(g);g.gear=2;handling.shift(g,-1);
 assert.ok(g.missed>0&&g.gear===2);
 for(let i=0;i<12;i++)handling.move(g,t,new Set(['gas']),1/60);
 assert.ok(g.v<33);
 for(let i=0;i<48;i++)handling.move(g,t,new Set(['gas']),1/60);
 assert.ok(!g.missed&&g.v>33);
});
test('race tower measures time at the same distance and follows overtakes',()=>{
 const g=car({field:[{s:10},{s:-10}]});
 const board=require('../race-display.js').timing(g);
 for(let i=0;i<=30;i++){
   g.raceTime=i/10;g.s=i;g.field[0].s=10+i;g.field[1].s=-10+i;board.tick();
 }
 assert.equal(board.position(),2);
 assert.equal(board.gap(1),'−1.000');assert.equal(board.gap(2),'+1.000');
 g.s=42;assert.equal(board.position(),1);
});
test('all liveries, timing logo and audio are packaged, including the offline build',()=>{
 const {specs}=require('../liveries.js');
 const sw=fs.readFileSync(require.resolve('../service-worker.js'),'utf8');
 assert.equal(new Set(specs.map(s=>s.file)).size,teams.length);
 for(const asset of [...specs.map(s=>'assets/cars/'+s.file+'.png'),'assets/engine-v8.js','assets/rfl-timing.png','liveries.js','steering-wheel.js','race-display.js']){
   assert.ok(fs.existsSync(require.resolve('../'+asset)));assert.ok(sw.includes('./'+asset));
 }
 const game=fs.readFileSync(require.resolve('../training.js'),'utf8');
 assert.doesNotMatch(game,/config\.sound|toggle\('sound'|Training gestoppt|Kontakt · M|tyreSelect|lapSelect/);
});

test('continuous steering input turns proportionally, keyboard takes priority, release recentres',()=>{
  const circuit=build(circuits[0]),steer=(car,key)=>{
    for(let i=0;i<17;i++)handling.move(car,circuit,new Set(key?[key]:[]),1/60);
    return car.wheelAngle;
  };
  const drag=car({v:22,wheelInput:.34}),full=car({v:22,wheelInput:1});
  assert.ok(steer(drag)>0);
  assert.ok(Math.abs(drag.wheelAngle/steer(full)-.34)<.005);
  assert.ok(steer(drag,'left')<0);
  drag.wheelInput=0;
  assert.ok(Math.abs(steer(drag))<.01);
});

test('Bahrain has 15 signed apexes, a closed 5,412 m lap and a guide inside the kerbs',()=>{
  const t=build(circuits[0]);
  const length=t.path.reduce((d,p,i)=>d+Math.hypot(p.x-t.at(i+1).x,p.z-t.at(i+1).z),0);
  assert.ok(Math.abs(length-5412)<.5);
  const gates=[574,-674,792,1370,-1642,1734,-1876,2128,-2483,-2588,-3290,3652,3960,4762,4844];
  for(const s of gates){
    const p=t.sample(Math.abs(s));
    assert.ok(p.bend*Math.sign(s)>.006 && p.line*Math.sign(s)>3.4,'direction at '+s);
  }
  assert.ok(Math.abs(t.sample(4810).bend)<.002);
  assert.ok(t.path.every((p,i)=>Math.abs(p.line)<4.8&&Math.abs(p.line-t.at(i+1).line)<1));
  assert.equal(t.elevation(0),t.elevation(t.length));
  assert.ok(t.elevation(1400)>t.elevation(560)&&t.elevation(2600)<t.elevation(1400));
});
test('only driver input controls braking, even when the guide and steering assist are enabled',()=>{
  const t=build(circuits[0]);
  const playerTrack={...t,target(){throw Error('AI target speed queried for player')}};
  for(const steeringAid of [false,true]){
    const cars=[true,false].map(guide=>car({s:500,v:68,guide,steeringAid}));
    for(const g of cars){
      handling.initialise(g);g.gear=6;
      for(let j=0;j<33;j++)handling.move(g,playerTrack,new Set(['gas']),1/60);
      assert.ok(g.v>=68&&!g.brake&&g.pressure===0&&!g.absActive);
    }
    for(const k of ['s','x','v','yaw','wheelAngle'])assert.equal(cars[0][k],cars[1][k]);
  }
});
test('power oversteer leaves paired prints, lift and opposite lock settle the car',()=>{
  const t=build(circuits[0]),gas=new Set(['gas']);
  const assisted=car({s:55,v:21,wheelInput:.55}),raw={...assisted,tc:false};
  for(const g of [assisted,raw]){
    for(let i=0;i<30;i++)handling.move(g,t,gas,1/60);
  }
  assert.ok(assisted.slip<.04&&raw.slip>assisted.slip&&raw.turn>assisted.turn&&raw.scrub>.6);
  assert.ok(raw.skids.length>=2&&raw.skids[0].x<raw.skids[1].x);
  assert.equal(assisted.skids.length,0);
  raw.wheelInput=-.35;
  for(let i=0;i<30;i++)handling.move(raw,t,new Set(),1/60);
  assert.ok(raw.turn<0&&Math.abs(raw.sideSlip)<.04&&raw.slip<.04&&!raw.hits);
});
test('debris settles once and expires by distance, independently for each impact',()=>{
  const t=build(circuits[0]),g=car({s:t.length-7,elapsed:20,v:0});
  handling.initialise(g);handling.impact(g,'nose',12);
  const first=g.debris[0],n=g.debris.length;
  assert.ok(n>=2);
  assert.deepEqual(handling.debrisPose(first,24),handling.debrisPose(first,200));
  const advance=distance=>{g.s+=distance;g.elapsed+=10;handling.move(g,t,new Set(),1/60)};
  advance(15);assert.equal(g.debris.length,n);
  g.hitDelay=0;handling.impact(g,'rear',16);
  const later=g.debris.length-n;assert.ok(later>0);
  advance(t.length-16);assert.equal(g.debris.length,n+later);
  advance(1);assert.equal(g.debris.length,later);
  advance(15);assert.equal(g.debris.length,0);
});
test('sustained braking takes longer with locked fronts and on wet slicks',()=>{
  const t=build(circuits[0]);
  const brakingRun=extra=>{
    const g=car({v:70,s:60,...extra});
    handling.initialise(g);g.gear=6;
    for(let i=0;i<450&&g.v>12;i++){g.elapsed+=1/60;handling.move(g,t,new Set(['brake']),1/60)}
    assert.ok(g.v<=12);
    return g;
  };
  const clean=brakingRun({}),locked=brakingRun({abs:false});
  assert.ok(locked.s>clean.s&&locked.skids.length>0&&locked.lockTime>0);
  const wet=brakingRun({water:1,rubber:'W'});
  assert.ok(brakingRun({water:1}).s>wet.s&&wet.s>clean.s);
  assert.ok(brakingRun({rubber:'H'}).s>brakingRun({rubber:'S'}).s);
});
test('AI gives a stationary driver room and completes the opening lap at race pace',()=>{
  const t=build(circuits[0]);
  for(const x of [-2.45,0,2.45]){
    const g=car({field:handling.grid(22),x});
    for(let i=0;i<110*60;i++){
      g.raceTime=g.elapsed=i/60;
      handling.traffic(g,t,1/60);
    }
    assert.ok(!g.hits&&!g.totalled);
    assert.ok(g.field.every(a=>a.s>=t.length));
  }
});

test('a folded wheel ends the run immediately, even after a recent light touch',()=>{
  for(let i=0;i<4;i++){
    const g=car({v:41});
    handling.initialise(g);
    const side=i%2?'right':'left';
    handling.impact(g,side,3);
    assert.ok(!g.totalled&&g.bentWheel===-1&&g.hitDelay>0);
    handling.impact(g,side,12,i>=2);
    assert.ok(g.totalled&&g.v===0);
    assert.equal(g.bentWheel,i);
  }
  const g=car({x:10.22,v:55,yaw:.29});
  handling.move(g,build(circuits[0]),new Set(),1/60);
  assert.ok(g.totalled&&g.bentWheel===1);
});

test('three-second rewind restores the pack, race state and track at different display rates',()=>{
  for(const fps of [20,60,144]){
    const g=car({field:handling.grid(22),phase:'drive',view:'chase',lap:1,results:[],penalty:5});
    handling.initialise(g);
    const rival=g.field[5],buffer=handling.rewindBuffer(g);
    for(let i=0;i<240;i++){
      buffer.record();
      g.elapsed=g.raceTime=(i+1)/handling.tickRate;
      g.s+=2;rival.s+=3;g.v=50;
      g.dirt[1]=i;g.tyres[2]=i/300;g.skids.push({s:g.s});
      if(i===90){
        g.results.push(90);g.lap=2;g.best=90;g.swapped=.7;rival.lapStart=1.5;
        g.view='cockpit';g.rubber='W';g.water=.7;
        handling.fastest(g,90,-1);handling.impact(g,'nose',9);
      }
    }
    handling.impact(g,'right',13,true);
    buffer.begin();
    assert.equal(buffer.play(.4),false);
    assert.equal(g.bentWheel,3);
    let backwards=0,previous=g.elapsed;
    for(let i=0;i<fps*2&&g.totalled;i++){
      buffer.play(1/fps);
      if(g.elapsed<previous)backwards++;
      previous=g.elapsed;
    }
    assert.ok(backwards>=10);
    assert.equal(buffer.seconds(),3);assert.equal(g.raceTime,1);
    assert.ok(!g.totalled&&g.v===50&&g.bentWheel===-1&&g.s===120);
    assert.equal(g.field[5],rival);assert.equal(rival.s,48+180);
    assert.ok(!('lapStart' in rival)&&!('swapped' in g)&&!('best' in g));
    assert.deepEqual(g.results,[]);assert.equal(g.lap,1);assert.equal(g.fastest,null);
    assert.equal(g.skids.length,60);assert.equal(g.debris.length,0);
    assert.equal(g.damage.nose,0);assert.equal(g.damage.right,0);
    assert.equal(g.rubber,'M');assert.equal(g.water,0);
    assert.equal(g.tyres[2],59/300);assert.equal(g.dirt[1],59);
    assert.equal(g.view,'cockpit');assert.equal(g.penalty,5);
    // A second accident must never bring back the discarded future.
    buffer.record();g.s+=1;g.elapsed+=1/60;handling.impact(g,'nose',41);
    buffer.begin();assert.ok(buffer.play(2));assert.equal(g.s,0);
    assert.equal(g.bentWheel,-1);assert.ok(!g.totalled);
  }
});

test('timing tower discards crossings from the abandoned future',()=>{
  const g=car({field:[{s:0}]});
  const board=require('../race-display.js').timing(g);
  for(let i=0;i<=4;i++){g.raceTime=i;g.s=i*10;g.field[0].s=i*20;board.tick()}
  g.raceTime=1;g.s=10;g.field[0].s=20;board.rewind();
  g.raceTime=2;g.s=24;g.field[0].s=25;board.tick();
  assert.equal(board.gap(1),'−0.200');
});

test('the guide paints orange before red and reacts to speed and grip without changing the car',()=>{
  const t=build(circuits[0]),g=car({s:360,v:75}),initial=structuredClone(g);
  const zones=t.guideZones(g),first=zones[0];
  assert.ok(first.end===574&&first.start>440&&first.start<485);
  assert.equal(t.guideColor(zones,390),0);
  assert.equal(t.guideColor(zones,first.start-12),1);
  assert.equal(t.guideColor(zones,first.start+12),2);
  assert.equal(t.guideColor(zones,580),0);
  for(const extra of [{wear:.8},{water:1,rubber:'W'},{abs:false}]){
    assert.ok(t.guideZones({...g,...extra})[0].start<first.start);
  }
  assert.ok(t.guideZones({...g,v:39})[0].start>first.start);
  assert.deepEqual(g,initial);
  for(const c of circuits){
    const map=build(c);
    for(let s=0;s<map.length;s+=74){
      for(const z of map.guideZones({...g,s})){
        assert.ok(z.warning<z.start&&z.start<z.end&&z.end>=s);
      }
    }
  }
});

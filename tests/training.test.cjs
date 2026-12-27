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
  assert.equal(new Set(names).size,22);
  assert.ok(names.includes('Marco Reimi'));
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
 assert.equal(tc.rearSpin,tc.frontSpin);
 const abs=car({v:30}),lock=car({v:30,abs:false});
 drive(abs,'brake',36);drive(lock,'brake',36);
 assert.ok(!abs.lock&&lock.lock&&lock.frontSpin<lock.rearSpin);
 assert.ok(lock.s>abs.s);
});
test('the 22-car AI grid races the player and advances across a whole lap',()=>{
 const g=car({field:handling.grid(22),x:-2.45}),t=build(circuits[0]);
 assert.equal(g.field.filter(a=>a.s>0).length,11);
 assert.equal(handling.grid(0).length,0);
 const gas=new Set(['gas']);
 for(let i=0;i<10000&&g.s<t.length;i++){
   g.elapsed=g.raceTime=i/60;
   handling.traffic(g,t,1/60);handling.move(g,t,gas,1/60);
 }
 assert.ok(g.s>=t.length&&g.off>0);
 assert.ok(g.field.every(a=>a.s>1000&&Number.isFinite(a.v)&&Number.isFinite(a.x)));
});
test('1.5.6 has no entry in bell, push or Discord',()=>{
 const {splitNews}=require('../scripts/group-news.cjs');
 const groups=require('../release-groups.json');
 const previous=[{releaseVersion:'1.5.5',publishedAt:'2026-12-27T18:11:14Z'}];
 assert.deepEqual(splitNews([{releaseVersion:'1.5.6'},...previous],groups),splitNews(previous,groups));
});

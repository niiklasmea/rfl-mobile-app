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

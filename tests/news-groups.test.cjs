const {test}=require('node:test');
const assert=require('node:assert/strict');
const {groupNews,splitNews}=require('../scripts/group-news.cjs');
const groups=require('../release-groups.json');
const item=(version,day=13)=>({id:'commit-'+version,publishedAt:`2026-11-${day}T16:00:00+01:00`,title:{de:'RFL-APP '+version},body:{de:'Old note'},action:'home',releaseVersion:version});

test('today’s fixes become one 1.4.0 notice while older and future releases remain separate',()=>{
  const releases=['1.4.3','1.4.2','1.4.1','1.4.0','1.3.15'].map(v=>item(v));
  const result=groupNews([item('2.0.0',14),...releases,item('1.3.14',12)],groups);
  assert.deepEqual(result.map(n=>n.title.de),['RFL-APP 2.0.0','RFL-APP 1.4.0','RFL-APP 1.3.14']);
  assert.equal(result[1].publishedAt,releases[0].publishedAt);
  assert.match(result[1].body.de,/Tastatur/);assert.match(result[1].body.de,/Mitteilungen/);
  assert(result.every(n=>!('releaseVersion' in n)));
});

test('regenerating a grouped release keeps its push deduplication identity stable',()=>{
  const first=groupNews([item('1.4.3'),item('1.4.0')],groups);
  const again=groupNews([item('1.4.3'),item('1.4.2'),item('1.4.0')],groups);
  assert.equal(first[0].id,again[0].id);assert.equal(again.length,1);
  assert(first[0].id.length<=100);assert(first[0].body.de.length<=350);
});

test('1.5.3 is shown in the bell only, future broadcasts still work',()=>{
  const publicVersion=item('1.5.2');
  const quiet=item('1.5.3',14);
  const {bell,broadcast}=splitNews([item('1.5.5',15),quiet,quiet,publicVersion],groups);
  assert.equal(bell.filter(n=>n.id==='rfl-1.5.3-garage' && n.appOnly).length,1);
  assert.deepEqual(broadcast.map(n=>n.title.de),['RFL-APP 1.5.5','RFL-APP 1.5.2']);
  assert.ok(bell[1].body.de.includes('F1-Schlitten') && bell[1].body.en.includes('F1 sleigh'));
});

test('silent 1.5.4 leaves both the bell and the push/Discord feed untouched',()=>{
  const history=[item('1.5.3'),item('1.5.2')];
  const silent=item('1.5.4',14);
  assert.deepEqual(splitNews([silent,silent,...history],groups),splitNews(history,groups));
  assert.deepEqual(splitNews([item('1.5.5',15),silent,...history],groups),splitNews([item('1.5.5',15),...history],groups));
});

test('1.5.8 does not change bell, mobile push or Discord news',()=>{
  const previous=[item('1.5.7'),item('1.5.6'),item('1.5.5')];
  assert.deepEqual(splitNews([item('1.5.8'),...previous],groups),splitNews(previous,groups));
});

test('the training builds belong to 1.5.5 without re-announcing the release',()=>{
  const base=[item('1.5.5'),item('1.5.3')];
  const fixes=['1.6.1','1.6.0','1.5.9','1.5.8','1.5.7','1.5.6'].map((v,i)=>item(v,18-i));
  const training=groups.find(g=>g.id==='rfl-1.5.5-training');
  assert(fixes.every(f=>training.versions.includes(f.releaseVersion)));
  assert.deepEqual(splitNews([...fixes,...base],groups),splitNews(base,groups));
  assert.deepEqual(splitNews(fixes,groups),{bell:[],broadcast:[]});
});

test('rebuilding 1.5.5 preserves the original notification date and identity',()=>{
  const original=item('1.5.5');
  original.publishedAt='2026-12-27T19:11:14+01:00';
  const rebuild={...original,id:'new-build',publishedAt:'2026-12-29T19:00:00+01:00'};
  const previous=splitNews([original,item('1.5.3')],groups);
  assert.deepEqual(splitNews([rebuild,item('1.5.3')],groups),previous);
  assert.deepEqual(splitNews([rebuild,original,item('1.5.3')],groups),previous);
});

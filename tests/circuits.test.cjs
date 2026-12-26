const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const {prepareHtml,prepareWorker}=require('../scripts/prepare-web.cjs');
const html=read('index.html');
const {circuits,drivingNotes}=vm.runInNewContext(read('assets/circuits/data.js')+'\n'+read('assets/circuits/guide.js')+'\n({circuits,drivingNotes})');
test('the ten race guides have maps, credited images and bilingual driving tips',()=>{
  assert.equal(circuits.length,10);
  assert.deepEqual(Array.from(circuits,c=>c.city),['Sakhir','Shanghai','Suzuka','Miami Gardens','Zandvoort','Montréal','Stavelot','Jeddah','Lusail','Yas Island']);
  circuits.forEach((c,i)=>{
    assert.ok(c.meters>4000 && c.turns>=14 && c.laps>=44);
    assert.ok(c.points.split(' ').length>60 && !c.points.includes('NaN'));
    assert.ok(c.images.length);
    for(const pic of c.images){
      assert.ok(pic.author && pic.license && pic.link.startsWith('https://commons.wikimedia.org/'));
      assert.equal(read(pic.path).slice(0,4),'RIFF');
    }
    assert.equal(drivingNotes[i].length,6);
    for (const pair of drivingNotes[i]) assert.ok(pair.length===2 && pair.every(s=>s.trim().length>0));
  });
});
test('web release caches the guides, map scripts, font and photos and Windows ships them too',()=>{
  const {assets}=prepareHtml(html,'ci');
  const worker=prepareWorker(read('service-worker.js'),assets,'ci');
  const files=JSON.parse(worker.match(/const APP_FILES = (\[[\s\S]*?\]);/)[1]);
  const filter=require('../package.json').build.extraResources[0].filter;
  assert.ok(filter.includes('assets/**/*'));
  for(const name of ['paddock.js','paddock.css','assets/circuits/data.js','assets/circuits/guide.js']){
    assert.ok(files.includes('./'+name+'?build=ci'));
    if(!name.startsWith('assets/'))assert.ok(filter.includes(name));
  }
  for(const name of ['assets/rfl-grid-153.webp','assets/midnight-153.webp','assets/sleigh-153.webp','assets/circuits/display.ttf',...circuits.flatMap(c=>c.images.map(pic=>pic.path))]){
    assert.ok(files.includes('./'+name));
  }
  for(const name of files)assert.ok(fs.existsSync(path.resolve(__dirname,'..',name.split('?')[0])),name);
});

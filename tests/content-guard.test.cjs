const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const handlers=new Map();
vm.runInNewContext(read('content-guard.js'),{document:{
  addEventListener(type,fn,capture){assert.equal(capture,true);handlers.set(type,fn)}
}});
function blocked(type,field=false,props={}){
  let canceled=false;
  handlers.get(type)?.({target:{matches:()=>field},preventDefault(){canceled=true;},...props});
  return canceled;
}
test('copy and cut never write to the clipboard, typing and paste stay available',()=>{
  for(const field of [false,true]){
    for(const type of ['copy','cut','dragstart'])assert.ok(blocked(type,field));
    for(const type of ['selectstart','contextmenu'])assert.equal(blocked(type,field),!field);
    for(const type of ['paste','input','change','click','pointerdown'])assert.equal(blocked(type,field),false);
    for(const key of ['C','x','Insert'])for(const modifier of ['ctrlKey','metaKey']){
      assert.ok(blocked('keydown',field,{key,[modifier]:true}));
    }
    assert.equal(blocked('keydown',field,{key:'a',ctrlKey:true}),!field);
    assert.ok(blocked('keydown',field,{key:'Delete',shiftKey:true}));
    for(const key of ['v','z'])assert.ok(!blocked('keydown',field,{key,ctrlKey:true}));
    assert.ok(!blocked('keydown',field,{key:'c',ctrlKey:true,altKey:true}));
    assert.ok(!blocked('keydown',field,{key:'Insert',shiftKey:true}));
  }
});
test('copy actions are absent, recovery confirmation, personal export and video playback remain',()=>{
  const html=read('index.html');
  assert.doesNotMatch(html+read('friends.js'),/copyFriendCode|accountCopy|navigator\.clipboard|execCommand\(["']copy|Code kopieren|Copy code/i);
  assert.match(html,/id="accountDone"/);assert.match(html,/id="saveApplication"/);
  assert.equal((html.match(/<video [^>]+controls controlslist="nodownload"/g)||[]).length,2);
  assert.match(html,/src="\.\/content-guard.js"/);
  assert.ok(require('../package.json').build.extraResources[0].filter.includes('content-guard.js'));
  assert.ok(read('service-worker.js').includes('./content-guard.js'));
});
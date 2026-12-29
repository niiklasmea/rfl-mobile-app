const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.resolve(__dirname,'..','index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('rfl-special-design-v1'))[1];

test('the design menu offers only Standard and New Year',()=>{
  assert.deepEqual([...html.matchAll(/data-look="([^"]+)"/g)].map(m=>m[1]),['standard','midnight']);
});

test('winter becomes New Year before paint, preserving existing preferences',()=>{
  for(const initial of ['winter','midnight','standard',null]){
    const writes=[],added=[];
    const localStorage={
      getItem:key=>key==='rfl-special-design-v1'?initial:null,
      setItem:(key,value)=>writes.push([key,value])
    };
    const document={documentElement:{classList:{add:value=>added.push(value)}}};
    vm.runInNewContext(script,{localStorage,document});
    assert.deepEqual(added,['winter','midnight'].includes(initial)?['midnight']:[]);
    assert.deepEqual(writes,initial==='winter'?[['rfl-special-design-v1','midnight']]:[]);
    if(initial==='winter'){
      added.length=0;
      localStorage.setItem=()=>{throw new Error('Storage full')};
      vm.runInNewContext(script,{localStorage,document});
      assert.deepEqual(added,['midnight']);
    }
  }
});

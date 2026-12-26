const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../backend/rfl-discord/index.ts'),'utf8').replace(/^import[^\n]+/,'');
const news=require('../release-groups.json').find(group=>!group.silent && !group.appOnly);
const testToken=['a'.repeat(24),'b'.repeat(6),'c'.repeat(32)].join('.');
function setup({target='111111111111111111',response=200,queued=true}={}){
  const job={queued_at:new Date().toISOString(),news_id:news.id,attempts:1};
  const calls=[],updates=[],channel='111111111111111111',guild='222222222222222222';
  let handler;
  const db={from(name){return {
    select(){return this},eq(){return this},update(data){updates.push(data);return this},
    single(){return {data:name==='rfl_push_config'?{worker_token:'scheduler'}:{channel_id:channel,guild_id:guild}}}
  }},rpc(){return {data:queued?[job]:[]}}};
  const fetch=async (url,options)=>{
    if(url.includes('release-notes.json')) {
      assert(!options.headers);
      return Response.json({schemaVersion:1,items:[{...news,publishedAt:job.queued_at}]});
    }
    assert.equal(options.headers.Authorization,'Bot '+testToken);
    if(!options.body)return Response.json({id:target,guild_id:guild,type:0});
    assert.equal(url,'https://discord.com/api/v10/channels/'+channel+'/messages');
    calls.push(JSON.parse(options.body));
    return Response.json({id:'333333333333333333',channel_id:channel},{status:response});
  };
  vm.runInNewContext(src,{Deno:{serve:fn=>handler=fn,env:{get:k=>k==='RFL-APP'?testToken:undefined}},
    createClient:()=>db,fetch,crypto:require('node:crypto').webcrypto,Response,TextEncoder,AbortSignal});
  return {calls,updates,run:(token='scheduler',check='')=>handler(new Request('https://example.test',{method:'POST',
    headers:{'x-rfl-worker':token,'x-rfl-check':check}}))};
}
test('Discord uses English bell text, one everyone mention and large headings, with a stable delivery ID',async()=>{
  const a=setup(),b=setup();
  assert.equal((await a.run()).status,204);
  await b.run();
  assert.equal(a.calls.length,1);
  assert.equal(a.calls[0].content,['# @everyone','# 🏁 **RFL-APP  ·  VERSION '+news.versions[0]+'** 🏁',...news.body.en.split('\n').map(line=>'# '+line)].join('\n'));
  assert.equal(a.calls[0].allowed_mentions.parse.join(','),'everyone');
  assert.equal(a.calls[0].nonce,b.calls[0].nonce);
  assert.equal(a.calls[0].enforce_nonce,true);
  assert.equal(a.updates[0].state,'sent');
});
test('channel checks, empty queue, wrong target and unauthorized calls cannot post',async()=>{
  for(const [options,token,check,status] of [[{},'scheduler','channel',204],[{queued:false},'scheduler','',204],
      [{target:'444444444444444444'},'scheduler','',422],[{},'other','',401]]){
    const a=setup(options);
    assert.equal((await a.run(token,check)).status,status);
    assert.equal(a.calls.length,0);
  }
});
test('Discord rate limits are retried, permanent permission errors are recorded',async()=>{
  for(const [response,state] of [[429,'retry'],[403,'failed_403']]){
    const a=setup({response});await a.run();
    assert.equal(a.updates[0].state,state);
  }
});

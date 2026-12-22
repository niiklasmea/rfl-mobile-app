import {createClient} from 'npm:@supabase/supabase-js@2.108.1';
const db=createClient(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false}});
const reply=status=>new Response(null,{status});
const stamp=()=>new Date().toISOString();
const validHost=url=>/^wss:\/\/gateway(?:-[a-z0-9-]+)?\.discord\.gg\/?$/.test(url||'');
const update=async(job,data)=>{
  const {error}=await db.from('rfl_bot_presence').update(data).eq('lease',job.lease);
  if(error) throw Error('state');
};
// The short-lived workers hand over the same Discord session, never its bot token.
async function connect(job,token){
  let seq=job.seq,sid=job.sid,gateway=job.gateway;
  const resume=!!sid&&validHost(gateway)&&seq!=null;
  if(!resume){
    const res=await fetch('https://discord.com/api/v10/gateway/bot',{
      headers:{Authorization:'Bot '+token},redirect:'error',signal:AbortSignal.timeout(6000)});
    if(!res.ok)throw Error('gateway');
    const info=await res.json();
    if(!validHost(info.url)||info.session_start_limit?.remaining<100){
      await update(job,{state:'stopped'});return;
    }
    gateway=info.url;
    await update(job,{last_start:stamp(),starts:job.starts+1});
  }
  await new Promise(resolve=>{
    const ws=new WebSocket(gateway.replace(/\/$/,'')+'/?v=10&encoding=json');
    let waiting=false,finished=false,beat,first,ready=false;
    const send=(op,d)=>{if(ws.readyState===1)ws.send(JSON.stringify({op,d}));};
    const save=data=>update(job,data).catch(()=>{});
    const stop=async(state,reset=false)=>{
      if(finished)return;
      finished=true;clearTimeout(first);clearInterval(beat);clearTimeout(deadline);clearTimeout(timeout);
      try{ws.close(4000,'Reconnect');}catch{}
      await save({state,sid:reset?null:sid,seq:reset?null:seq,gateway:reset?null:gateway,until_at:stamp()});
      resolve();
    };
    const deadline=setTimeout(()=>stop('handover'),115000);
    const timeout=setTimeout(()=>stop('timeout'),17000);
    const heartbeat=()=>{
      if(waiting){void stop('lost');return;}
      waiting=true;send(1,seq);
    };
    ws.onmessage=event=>{
      if(finished)return;
      const {op,d,t,s}=JSON.parse(event.data);
      if(s!=null)seq=s;
      if(op===10){
        const interval=d.heartbeat_interval;
        first=setTimeout(()=>{heartbeat();beat=setInterval(heartbeat,interval);},interval*Math.random());
        if(resume)send(6,{token,session_id:sid,seq});
        else send(2,{token,intents:0,properties:{os:'linux',browser:'RFL-APP',device:'RFL-APP'},
          presence:{status:'online',since:null,activities:[],afk:false}});
      }else if(op===0&&(t==='READY'||t==='RESUMED')){
        clearTimeout(timeout);ready=true;
        if(t==='READY'){sid=d.session_id;gateway=d.resume_gateway_url;}
        void save({state:'online',last_seen:stamp(),seq,sid,gateway,resumes:job.resumes+Number(t==='RESUMED')});
      }else if(op===11){
        waiting=false;if(ready)void save({seq,last_seen:stamp()});
      }else if(op===1)send(1,seq);
      else if(op===7)void stop('reconnect');
      else if(op===9)void stop('invalid',!d);
    };
    ws.onclose=e=>{
      const fatal=[4004,4010,4011,4012,4013,4014].includes(e.code);
      void stop(fatal?'stopped':'closed_'+e.code,[4007,4009,1000,1001].includes(e.code));
    };
    ws.onerror=()=>void stop('connection_error');
  });
}
Deno.serve(async req=>{
  if(req.method!=='POST'||!req.headers.get('x-rfl-worker'))return reply(401);
  const {data}=await db.from('rfl_push_config').select('worker_token').eq('id',1).single();
  if(req.headers.get('x-rfl-worker')!==data?.worker_token)return reply(401);
  const token=(Deno.env.get('RFL_DISCORD_BOT_TOKEN')||Deno.env.get('RFL-APP'))?.trim().replace(/^Bot\s+/i,'');
  if(!token)return reply(424);
  const {data:jobs,error}=await db.rpc('rfl_presence_claim');
  if(error)return reply(503);
  const job=jobs?.[0];
  if(!job)return reply(204);
  EdgeRuntime.waitUntil(connect(job,token).catch(()=>update(job,{state:'gateway_error',until_at:stamp()}).catch(()=>{})));
  return reply(202);
});

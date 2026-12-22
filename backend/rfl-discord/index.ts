import { createClient } from 'npm:@supabase/supabase-js@2.108.1';

const env = name => Deno.env.get(name);
const db = createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false}});
const check = ({data,error})=>{ if(error) throw error; return data; };
const feed='https://niiklasmea.github.io/rfl-mobile-app/release-notes.json';
const response=(status)=>new Response(null,{status});
const snowflake=value=>typeof value==='string' && /^\d{17,20}$/.test(value);
const patch=async (job,values)=>check(await db.from('rfl_discord_outbox').update(values)
  .eq('news_id',job.news_id).eq('attempts',job.attempts));
async function buildPost(job){
  const res=await fetch(feed+'?discord='+encodeURIComponent(job.news_id),{redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!res.ok) throw Error('feed');
  const data=await res.json();
  if(data.schemaVersion!==1||!Array.isArray(data.items)) throw Error('feed');
  const item=data.items.find(entry=>entry.id===job.news_id);
  if(!item) throw Error('not available yet');
  const title=item.title?.en,body=item.body?.en;
  if(typeof title!=='string'||typeof body!=='string'||!title.trim()||!body.trim()||
     !Number.isFinite(Date.parse(item.publishedAt))||Date.parse(item.publishedAt)<Date.parse(job.queued_at)-172800000)
    return null;
  const version=title.match(/\b\d+\.\d+\.\d+\b/)?.[0];
  const heading=version?'🏁 **RFL-APP  ·  VERSION '+version+'** 🏁':title;
  const lines=body.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const content=['# @everyone',...[heading,...lines].map(line=>'# '+line.replace(/@(everyone|here)/gi,'@\u200b$1'))].join('\n');
  if(content.length>2000) return null;
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(job.news_id));
  const nonce=Array.from(new Uint8Array(hash).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('');
  return {content,allowed_mentions:{parse:['everyone']},nonce,enforce_nonce:true};
}
Deno.serve(async req=>{
  if(req.method!=='POST'||!req.headers.get('x-rfl-worker')) return response(401);
  try{
    const config=check(await db.from('rfl_push_config').select('worker_token').eq('id',1).single());
    if(req.headers.get('x-rfl-worker')!==config.worker_token) return response(401);
    const token=(env('RFL_DISCORD_BOT_TOKEN') || env('RFL-APP'))?.trim().replace(/^Bot\s+/i,'');
    if(token && !/^[\w-]{15,40}\.[\w-]{4,12}\.[\w-]{20,100}$/.test(token)) return response(400);
    const {channel_id:channel,guild_id:guild}=check(await db.from('rfl_discord_target').select('channel_id,guild_id').eq('singleton',true).single());
    if(!token||!snowflake(channel)||!snowflake(guild)) return response(424);
    const api='https://discord.com/api/v10/channels/'+channel;
    const headers={Authorization:'Bot '+token,'Content-Type':'application/json'};
    {
      const res=await fetch(api,{headers,redirect:'error',signal:AbortSignal.timeout(8000)});
      if(!res.ok) return response(res.status);
      const target=await res.json();
      if(target.id!==channel||target.guild_id!==guild||![0,5].includes(target.type)) return response(422);
      if(req.headers.get('x-rfl-check')==='channel') return response(204);
    }
    const updateId=req.headers.get('x-rfl-edit');
    if(updateId){
      const job=check(await db.from('rfl_discord_outbox').select('news_id,message_id,queued_at')
        .eq('news_id',updateId).eq('state','sent').single());
      if(!snowflake(job?.message_id))return response(404);
      const post=await buildPost(job);
      if(!post)return response(422);
      const res=await fetch(api+'/messages/'+job.message_id,{method:'PATCH',headers,redirect:'error',
        signal:AbortSignal.timeout(10000),body:JSON.stringify({content:post.content,allowed_mentions:post.allowed_mentions})});
      if(!res.ok){
        const err=await res.json().catch(()=>({}));
        return new Response(JSON.stringify({discord_error:Number(err.code)||0}),{status:res.status});
      }
      const edited=await res.json();
      return response(edited.id===job.message_id&&edited.channel_id===channel&&edited.content===post.content?204:502);
    }
    const [job]=check(await db.rpc('rfl_discord_claim'));
    if(!job) return response(204);
    let post;
    try{post=await buildPost(job);}catch{
      await patch(job,{state:'retry'});
      return response(503);
    }
    if(!post){await patch(job,{state:'invalid'});return response(422);}
    let res;
    try{
      res=await fetch(api+'/messages',{method:'POST',headers,body:JSON.stringify(post),
        redirect:'error',signal:AbortSignal.timeout(10000)});
    }catch{
      // Delivery is ambiguous. Avoid resending after Discord's short nonce window.
      await patch(job,{state:'check_delivery'});
      return response(502);
    }
    if(!res.ok){
      const seconds=Math.min(3600,Math.max(120,Number(res.headers.get('retry-after'))||0));
      const state=res.status===429||res.status>=500?'retry':'failed_'+res.status;
      await patch(job,{state,next_attempt:new Date(Date.now()+seconds*1000).toISOString()});
      return response(502);
    }
    const result=await res.json().catch(()=>({}));
    if(!snowflake(result.id)||result.channel_id!==channel){
      await patch(job,{state:'check_delivery'});return response(502);
    }
    await patch(job,{state:'sent',message_id:result.id,mentioned_everyone:result.mention_everyone===true});
    return response(204);
  }catch{return response(503);}
});

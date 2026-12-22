import { createClient } from 'npm:@supabase/supabase-js@2.108.1';

// Each request gets isolated clients. Passwords are checked by Supabase Auth only.
const url = Deno.env.get('SUPABASE_URL');
const options = {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const hex = bytes => Array.from(bytes, b=>b.toString(16).padStart(2,'0')).join('');
const digest = async value => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
const checked = result => { if(result.error) throw result.error; return result.data; };

Deno.serve(async req => {
  const origin = req.headers.get('origin');
  const headers = {
    'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',
    'Access-Control-Allow-Origin':origin==='null'?'null':'https://niiklasmea.github.io',
    'Access-Control-Allow-Methods':'POST, OPTIONS',
    'Access-Control-Allow-Headers':'content-type, apikey, authorization, x-client-info'
  };
  const send = (payload,status=200)=>new Response(JSON.stringify(payload),{status,headers});
  const fail = (error,status=400)=>send({error},status);
  if(origin && !['null','https://niiklasmea.github.io'].includes(origin)) return fail('origin',403);
  if(req.method==='OPTIONS') return send({});
  if(req.method!=='POST') return fail('method',405);
  if(!req.headers.get('content-type')?.startsWith('application/json') || Number(req.headers.get('content-length'))>4096) return fail('invalid');
  try {
    const body = await req.json().catch(()=>null);
    const action = body?.action;
    if(!['signup','signin','recover','rotate','status'].includes(action)) return fail('invalid');
    const db = createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),options);
    const rpc = async (name,args)=>checked(await db.rpc('rfl_account_'+name,args));
    const rate = (p_bucket,p_max,p_seconds)=>rpc('limit',{p_bucket,p_max,p_seconds});
    const limited = ()=>fail('wait',429);
    const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const network = await digest(ip);
    if(!await rate('all:'+network,60,300)) return limited();
    const privateAction = action==='rotate'||action==='status';
    let uid;
    if(privateAction){
      const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
      if(!token) return fail('session',401);
      const current=await db.auth.getUser(token);
      if(current.error||!current.data.user) return fail('session',401);
      uid=current.data.user.id;
      if(action==='status') return send({hasCode:await rpc('has_code',{p_uid:uid})});
    }
    const username=typeof body.username==='string'?body.username.trim().toLowerCase():'';
    if(!privateAction&&!/^[a-z0-9_]{3,20}$/.test(username)) return fail('username');
    const password=body.password;
    if(typeof password!=='string'||!password.length||password.length>256) return fail('password');
    if(['signup','recover'].includes(action)&&(password.length<8||new TextEncoder().encode(password).length>72)) return fail('password');
    if(action==='signup' && (!await rate('new:'+network,6,3600)||!await rate('total:new',80,3600))) return limited();
    if(action!=='signup' && !await rate(action+':'+await digest(uid||username),10,300)) return limited();
    const lookup=async()=>checked(await db.from('rfl_profiles').select('user_id').eq('username',username).maybeSingle())?.user_id;
    const issue=async id=>{
      const raw=hex(crypto.getRandomValues(new Uint8Array(16)));
      await rpc('code',{p_uid:id,p_digest:await digest(raw)});
      return raw.toUpperCase().match(/.{4}/g).join('-');
    };
    if(action==='signup'){
      if(await lookup()) return fail('taken',409);
      // A random non-routable internal identifier, independent of the public, editable name.
      const email=crypto.randomUUID()+'@accounts.rfl.invalid';
      const display=typeof body.displayName==='string'?body.displayName.trim().slice(0,24):'';
      const created=await db.auth.admin.createUser({email,password,email_confirm:true,
        user_metadata:{username,display_name:display||username}});
      if(created.error){
        if(await lookup()) return fail('taken',409);
        if(created.error.code==='weak_password') return fail('password');
        throw created.error;
      }
      uid=created.data.user.id;
    } else if(!privateAction) uid=await lookup();
    if(action==='recover'){
      const raw=typeof body.code==='string'?body.code.replace(/[-\s]/g,'').toLowerCase():'';
      if(!uid||!/^[a-f0-9]{32}$/.test(raw)) return fail('code');
      const p_digest=await digest(raw);
      if(!await rpc('consume',{p_uid:uid,p_digest})) return fail('code');
      const updated=await db.auth.admin.updateUserById(uid,{password});
      if(updated.error){
        // Restore only if no newer code has been issued during the request.
        await rpc('restore',{p_uid:uid,p_digest});
        return fail(updated.error.code==='weak_password'||updated.error.code==='same_password'?'password':'unavailable',422);
      }
      return send({code:await issue(uid)});
    }
    if(!uid) return fail('credentials',401);
    const account=checked(await db.auth.admin.getUserById(uid)).user;
    if(!account?.email||!account.email_confirmed_at) return fail('credentials',401);
    const login=createClient(url,Deno.env.get('SUPABASE_ANON_KEY'),options);
    const result=await login.auth.signInWithPassword({email:account.email,password});
    if(result.error){
      if(result.error.status===429) return limited();
      if(action==='signup') return fail('created',503);
      if(result.error.status>=500) throw result.error;
      return fail('credentials',401);
    }
    const {user,session}=result.data;
    if(user?.id!==uid||!session) return fail('credentials',401);
    if(action==='rotate'){
      await login.auth.signOut({scope:'local'});
      return send({code:await issue(uid)});
    }
    const code=await rpc('has_code',{p_uid:uid}) ? null : await issue(uid);
    return send({session:{access_token:session.access_token,refresh_token:session.refresh_token},code});
  }catch{
    return fail('unavailable',503);
  }
});

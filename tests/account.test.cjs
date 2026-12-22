const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../backend/rfl-account/index.ts'),'utf8').replace(/^import[^\n]+/,'');
function fixture(){
  let handler,user=null,stored=null;
  const calls=[];
  const ok=data=>({data,error:null});
  const db={
    from(){return {select(){return this},eq(k,name){this.name=name;return this},
      maybeSingle(){return ok(this.name===user?.user_metadata.username?{user_id:'u'}:null)}}},
    rpc(name,args){
      calls.push(name);
      switch(name.slice('rfl_account_'.length)){
        case 'limit':return ok(true);
        case 'code':stored=args.p_digest;return ok(null);
        case 'has_code':return ok(!!stored);
        case 'consume':if(args.p_digest!==stored)return ok(false);stored=null;return ok(true);
        case 'restore':stored??=args.p_digest;return ok(null);
        default:throw Error('unexpected RPC');
      }
    },
    auth:{
      admin:{createUser(fields){user={...fields,id:'u',email_confirmed_at:fields.email_confirm};return ok({user})},
        getUserById(){return ok({user})},updateUserById(id,change){Object.assign(user,change);return ok({user})}},
      getUser(token){return ok({user:token==='session'?user:null})},
      signInWithPassword({email,password}){
        if(password!==user.password||email!==user.email)return {error:{status:400}};
        return ok({user,session:{access_token:'session',refresh_token:'refresh'}});
      },signOut:async()=>{}
    }
  };
  vm.runInNewContext(src,{Deno:{serve:fn=>handler=fn,env:{get:()=>''}},createClient:()=>db,
    crypto:require('node:crypto').webcrypto,Response,TextEncoder});
  return {calls,run:async(action,args={},token='')=>{
    const res=await handler(new Request('https://example.test',{method:'POST',
      headers:{'content-type':'application/json',authorization:'Bearer '+token,origin:'null'},
      body:JSON.stringify({action,username:'Test_Name',password:'test-password',...args})}));
    return res.json();
  }};
}
test('registration requires no mailbox and duplicate or incorrect credentials return no session',async()=>{
  const {run}=fixture();
  const created=await run('signup');
  assert.match(created.code,/^[A-F0-9]{4}(-[A-F0-9]{4}){7}$/);
  assert(created.session);assert(!JSON.stringify(created).includes('@'));
  assert.equal((await run('signup')).error,'taken');
  assert.equal((await run('signin',{password:'not correct'})).error,'credentials');
  const login=await run('signin',{username:'test_name'});assert(login.session);assert(!login.code);
});
test('code renewal checks both session and password, reset invalidates previous codes',async()=>{
  const {run}=fixture();
  const first=await run('signup');
  assert.equal((await run('rotate')).error,'session');
  assert.equal((await run('rotate',{password:'not correct'},'session')).error,'credentials');
  const next=await run('rotate',{},'session');
  assert(next.code&&first.code!==next.code);
  assert.equal((await run('recover',{code:first.code})).error,'code');
  const change={code:next.code,password:'new-password'};
  const reset=await run('recover',change);
  assert(reset.code&&next.code!==reset.code);
  assert.equal((await run('recover',change)).error,'code');
  assert.equal((await run('signin')).error,'credentials');
  assert((await run('signin',{password:change.password})).session);
});

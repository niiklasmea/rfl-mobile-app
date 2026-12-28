'use strict';
// Crossfade V8 loops from the supplied recording; synthesise gearbox, road and tyre noise.
const Motors=(()=>{
  let ctx,bus,filter,rumble,air,skid,whine,exhaust,road,voices,prevShift,prevHit,squeal,grit,prevLoad;
  const specs=[
    [1.01,2.1,1.3,1.55],[.965,2.75,.91,1.35],[1.025,2.36,1.12,1.3],
    [1.05,1.91,1.54,1.67],[.98,2.04,.93,1.52],[.955,2.44,1.21,1.48],
    [.97,2.67,.88,1.24],[1.02,2.31,1.35,1.38],[1.04,2.11,1.38,1.51],
    [.99,2.52,1.35,1.32],[.935,2.51,.85,1.17]
  ];
  function gain(out,v=0){
    const g=ctx.createGain();g.gain.value=v;g.connect(out);return g;
  }
  function tone(out,shape){
    const osc=ctx.createOscillator(),amp=gain(out);
    if(typeof shape==='string')osc.type=shape;else osc.setPeriodicWave(shape);
    osc.connect(amp);osc.start();return {osc,amp};
  }
  function noise(type,f,q){
    const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),amp=gain(bus);
    src.buffer=road;src.loop=true;bp.type=type;bp.frequency.value=f;bp.Q.value=q;
    src.connect(bp);bp.connect(amp);src.start();return {amp,bp};
  }
  function init(){
    if(ctx)return;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    ctx=new AC();
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;
    limiter.connect(ctx.destination);
    bus=gain(limiter);
    filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=1.1;filter.connect(bus);
    voices=['idle','drive','power','coast'].map(name=>{
      const bytes=Uint8Array.from(atob(V8Samples[name]),c=>c.charCodeAt(0));
      const pcm=new Int16Array(bytes.buffer),buffer=ctx.createBuffer(1,pcm.length,44100);
      buffer.copyToChannel(Float32Array.from(pcm,x=>x/32768),0);
      const src=ctx.createBufferSource(),amp=gain(filter);
      src.loop=true;src.buffer=buffer;src.connect(amp);src.start();
      return {src,amp};
    });
    road=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const a=road.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
    air=noise('lowpass',700,.4);skid=noise('bandpass',1150,5);
    squeal=tone(bus,'sine');grit=noise('highpass',2600,.54);
    whine=tone(bus,'sine');rumble=noise('lowpass',180,1.6);exhaust=noise('bandpass',580,2.8);
  }
  function set(a,x,t=.034){a.setTargetAtTime(x,ctx.currentTime,t)}
  function burst(f,v,len){
    const n=ctx.createBufferSource(),b=ctx.createBiquadFilter(),a=gain(bus,v);
    n.buffer=road;b.type='lowpass';b.frequency.value=f;n.connect(b);b.connect(a);
    a.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+len);n.start();n.stop(ctx.currentTime+len);
  }
  function start(g){
    init();if(!ctx)return;
    ctx.resume().catch(()=>{});prevShift=g.shiftCount;prevHit=g.hits;prevLoad=g.throttle;
    update(g);set(bus.gain,.44,.06);
  }
  function mute(){if(ctx)set(bus.gain,0,.013)}
  function update(g){
    if(!ctx||g.paused||g.phase==='end')return;
    if(g.totalled){
      if(g.hits!==prevHit){burst(1720,1,.46);prevHit=g.hits;set(bus.gain,0,.26)}
      return;
    }
    const [pitch,body,intake,hiss]=specs[g.teamIndex];
    const load=g.throttle,spd=g.v/93,inside=g.view==='cockpit';
    const rev=Math.max(0,Math.min(1,(g.rpm-3800)/10700));
    const hz=g.rpm/60*pitch,cut=g.missed>0?.16:g.shiftTime>0?.32:1;
    const awake=Math.min(1,rev*6+load*.85);
    const power=Math.max(0,Math.min(1,(rev-.5)*2.5));
    const idle=(1-awake)*(g.mode==='pit'?.56:.78);
    const rpmRate=pitch*(.45+.625*rev)*(1+.003*Math.sin(g.elapsed*23));
    const pull=awake*load*cut;
    const gains=[idle,pull*Math.sqrt(1-power),pull*Math.sqrt(power),awake*(1-load)*(.72+.18*rev)];
    const rates=[pitch*(1+rev*1.6),rpmRate,rpmRate*.985,pitch*(.69+.67*rev)];
    voices.forEach(({src,amp},i)=>{
      set(src.playbackRate,rates[i],g.shiftTime>0?.009:.026);set(amp.gain,gains[i],.024);
    });
    set(filter.frequency,Math.min(13000,(2650+rev*4650+load*2100)*intake*(inside?.77:1)));
    set(air.amp.gain,(.12+.1*g.water)*spd**2);
    set(whine.osc.frequency,400+spd*1320+g.gear*21,.042);set(whine.amp.gain,.015*hiss*spd*(inside?1.32:1));
    set(exhaust.bp.frequency,hz*body);set(exhaust.amp.gain,.022+.06*load);
    // Slip at either axle excites rubber hiss and a drifting, narrow squeal.
    const scrub=g.scrub*(g.loose?.24:1)*(1-g.water*.55);
    const chirp=810+218*spd+146*scrub+46*Math.sin(g.elapsed*23)+17*Math.sin(g.elapsed*72);
    set(skid.bp.frequency,chirp*1.28,.018);set(skid.amp.gain,scrub*.49,.032);
    set(squeal.osc.frequency,chirp,.017);
    set(squeal.amp.gain,.058*scrub**1.5*(.86+.14*Math.sin(g.elapsed*41)),.036);
    set(grit.amp.gain,g.loose?.16*spd*(1+.4*Math.sin(g.s*2)):0);
    set(rumble.amp.gain,spd*(g.loose?.78:g.kerb?.62+.32*Math.sin(g.s*3.14):.12));
    if(prevLoad>.54&&load<=.54&&rev>.43)burst(425+rev*250,.17,.14);
    prevLoad=load;
    if(g.shiftCount!==prevShift){burst(g.missed>0?2250:920,g.missed>0?.68:.33,g.missed>0?.27:.074);burst(246,.46,.115);prevShift=g.shiftCount}
    if(g.hits!==prevHit){burst(1380,.92,.35);prevHit=g.hits}
  }
  function pit(){
    if(!ctx)return;
    burst(2800,.74,.24);burst(560,.65,.14);
  }
  return {start,mute,update,pit};
})();

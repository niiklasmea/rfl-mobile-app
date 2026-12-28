'use strict';
// Crossfade V8 loops from the supplied recording; synthesise gearbox, road and tyre noise.
const Motors=(()=>{
  let ctx,bus,filter,rumble,air,skid,whine,exhaust,road,voices,prevShift,prevHit;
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
    air=noise('lowpass',700,.4);skid=noise('bandpass',1420,8);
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
    ctx.resume().catch(()=>{});prevShift=g.shiftCount;prevHit=g.hits;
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
    const load=g.throttle,spd=g.v/93;
    const rev=Math.max(0,Math.min(1,(g.rpm-3800)/10700));
    const hz=g.rpm/60*pitch,cut=g.missed>0?.16:g.shiftTime>0?.32:1;
    const awake=Math.min(1,rev*6+load*.85);
    const power=Math.max(0,Math.min(1,(rev-.5)*2.5));
    const idle=(1-awake)*(g.mode==='pit'?.56:.78);
    const rpmRate=pitch*(.45+.625*rev)*(1+.003*Math.sin(g.elapsed*23));
    const gains=[idle,awake*load*(1-power)*cut,awake*load*power*cut,awake*(1-load)*.88];
    const rates=[pitch*(1+rev*1.6),rpmRate,rpmRate*.985,pitch*(.69+.67*rev)];
    voices.forEach(({src,amp},i)=>{
      set(src.playbackRate,rates[i],.023);set(amp.gain,gains[i],.024);
    });
    set(filter.frequency,Math.min(13000,(2650+rev*4650+load*2100)*intake*(g.view==='cockpit'?.82:1)));
    set(air.amp.gain,.18*spd**2+.06*g.water);
    set(whine.osc.frequency,510+spd*1500,.045);set(whine.amp.gain,.025*hiss*spd);
    set(exhaust.bp.frequency,hz*body);set(exhaust.amp.gain,.022+.06*load);
    set(skid.bp.frequency,1150+340*g.slip+135*Math.sin(g.elapsed*23));
    set(skid.amp.gain,g.lock?.64:.52*g.slip+.13*Math.min(1,Math.abs(g.sideSlip)*9));
    const edge=Math.abs(g.x);
    set(rumble.amp.gain,spd*(edge>7?.92:edge>6.35?.65+.28*Math.sin(g.s*2):.14));
    if(g.shiftCount!==prevShift){burst(g.missed>0?2600:690,g.missed>0?.86:.48,g.missed>0?.31:.11);prevShift=g.shiftCount}
    if(g.hits!==prevHit){burst(1380,.92,.35);prevHit=g.hits}
  }
  function pit(){
    if(!ctx)return;
    burst(2800,.74,.24);burst(560,.65,.14);
  }
  return {start,mute,update,pit};
})();

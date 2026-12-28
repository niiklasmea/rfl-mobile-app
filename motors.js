'use strict';
// A six-cylinder firing pulse, intake resonances, gearbox whine and road noise.
// All effects are synthesised from live telemetry, without recordings.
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
    const harmonics=new Float32Array([0,.36,.19,1,.25,.13,.61,.09,.13,.29,.12,.08,.23,.04,.05,.1]);
    const wave=ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics);
    voices=[tone(filter,wave),tone(filter,wave),tone(filter,'triangle'),tone(filter,'sine')];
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
    if(!g.sound||g.mode==='pit')return;
    init();if(!ctx)return;
    ctx.resume().catch(()=>{});prevShift=g.shiftCount;prevHit=g.hits;
    set(bus.gain,.38,.06);
  }
  function mute(){if(ctx)set(bus.gain,0,.013)}
  function update(g){
    if(!ctx||!g.sound||g.paused||g.phase==='end'||g.mode==='pit')return;
    const [pitch,body,intake,hiss]=specs[g.teamIndex];
    const load=g.throttle,spd=g.v/93;
    const hz=g.rpm/60*pitch*(1+.0025*Math.sin(71*g.elapsed)+.0018*Math.sin(107*g.elapsed));
    const level=(.24+.32*load)*(g.shiftTime>0?.46:1);
    const freq=[hz,hz*1.009,hz*.5,hz*6.02];
    const gains=[level,level*.48,body*.078,.025*load*intake];
    voices.forEach(({osc,amp},i)=>{set(osc.frequency,freq[i],.018);set(amp.gain,gains[i],.024)});
    set(filter.frequency,Math.min(6200,(hz*12+load*1450)*intake*(g.view==='cockpit'?.8:1)));
    set(air.amp.gain,.34*spd**2+.09*g.water);
    set(whine.osc.frequency,510+spd*1500,.045);set(whine.amp.gain,.025*hiss*spd);
    set(exhaust.bp.frequency,hz*body);set(exhaust.amp.gain,.06+.2*load);
    set(skid.bp.frequency,1150+340*g.slip+135*Math.sin(g.elapsed*23));
    set(skid.amp.gain,g.lock?.64:.52*g.slip+.13*Math.min(1,Math.abs(g.sideSlip)*9));
    const edge=Math.abs(g.x);
    set(rumble.amp.gain,spd*(edge>7?.92:edge>6.35?.65+.28*Math.sin(g.s*2):.14));
    if(g.shiftCount!==prevShift){burst(690,.64,.13);prevShift=g.shiftCount}
    if(g.hits!==prevHit){burst(1380,.92,.35);prevHit=g.hits}
  }
  return {start,mute,update};
})();
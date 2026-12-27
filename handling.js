'use strict';
// Track-relative motion in metres, seconds and radians. Assistance supplies the
// nominal steering angle, but the tyres can only deliver the available grip.
const Handling=(()=>{
  const {min,max,abs,sign,sin,cos,sqrt}=Math;
  const clamp=(n,a,b)=>max(a,min(b,n)),approach=(x,y,k)=>x+(y-x)*min(1,k);
  function grid(n){
    return Array.from({length:n},(_,i)=>({
      id:i,s:(11-i)*8+(i>=11?-8:0),x:i%2?2.45:-2.45,v:0,spin:0,
      skill:.83+((i*37+7)%17)/100,teamIndex:i%11,delay:.19+(i%6)*.07
    }));
  }
  function traffic(g,track,dt){
    const cars=g.field;
    if(!cars.length)return;
    const L=track.length;
    const gap=(a,b)=>{const d=(a-b)%L;return d>L/2?d-L:d< -L/2?d+L:d};
    const all=[g,...cars];
    for(const a of cars){
      if(g.raceTime<a.delay||a.s>=g.laps*L)continue;
      let vmax=track.target(a.s)*a.skill*(1-.18*g.water);
      let lane=clamp(track.sample(a.s+14).bend*108,-3.3,3.3);
      if(g.raceTime<5)lane=a.x;
      let nearest=35;
      for(const b of all){
        if(b===a)continue;
        const d=gap(b.s,a.s);
        if(d>0&&d<nearest&&abs(b.x-a.x)<2.6){
          nearest=d;
          if(d<26)lane=b.x>0?b.x-3.1:b.x+3.1;
          if(d<12)vmax=min(vmax,max(0,b.v+(d-7)*3));
        }
      }
      for(const b of all){
        if(b===a||abs(gap(a.s,b.s))>6.2)continue;
        if(abs(b.x-a.x)<2.35)lane=a.x+(a.x<=b.x?-3:3);
      }
      a.x+=clamp(lane-a.x,-3*dt,3*dt)*min(1,a.v/6);
      a.x=clamp(a.x,-5.35,5.35);
      a.v=clamp(a.v+clamp(vmax-a.v,-32*dt,dt*14*a.skill*(1-.62*a.v/93)),0,94);
      a.s+=a.v*dt;a.spin+=a.v*dt/.36;
      const d=gap(a.s,g.s);
      if(abs(d)<5.35&&abs(g.x-a.x)<2.04){
        if(d>3.75&&g.v>a.v){g.v=a.v*.92;g.s-=5.35-d}
        else if(d< -3.75&&a.v>g.v){a.v=g.v*.93;a.s-=5.35+d}
        else{
          const push=sign(g.x-a.x||1)*(2.06-abs(g.x-a.x))*.53;
          g.x+=push;a.x-=push;g.v*=1-dt*.42;
        }
      }
    }
  }
  function move(g,track,keys,dt){
    const gas=keys.has('gas'),brake=keys.has('brake');
    const steer=g.mode==='start'?0:Number(keys.has('right'))-Number(keys.has('left'));
    const p=track.sample(g.s),grass=abs(g.x)>6.7;
    const grip=(g.rubber==='W'?.78+.18*g.water:1-.51*g.water)*(1-g.wear*.36)*(grass?.5:1);
    const top=({S:93,M:89,H:85,W:78})[g.rubber]*(1-.24*g.wear)*(1-.11*g.water);
    g.brake=brake;
    g.steer=approach(g.steer,steer,dt*(steer?6:9));
    g.throttle=approach(g.throttle,gas&&!brake?1:0,dt*10);
    g.pressure=approach(g.pressure,brake?1:0,dt*12);
    const speed=g.v;
    const demand=g.throttle*(17-speed*.104);
    const traction=grip*(11+speed*.19)*(1-.18*abs(g.steer));
    g.slip=g.tc?0:clamp((demand-traction)/9,0,1);
    const load=grip*(19+speed*.42);
    const braking=g.pressure*42;
    g.lock=!g.abs&&speed>3&&braking>load*1.04;
    const slowing=min(braking,load)*(g.lock?.65:1);
    const acc=min(demand,traction)*(1-.36*g.slip)-slowing-1.6-.0008*speed**2-(grass?speed*.55:0);
    g.v=clamp(speed+dt*(acc-max(0,speed-top)*2),0,99);
    const travel=g.v*dt;
    g.frontSpin+=g.lock?0:travel/.36;
    g.rearSpin+=travel/.36+g.slip*dt*56;
    if(grass)g.off+=dt;
    if(g.lock)g.lockTime+=dt;
    if(g.slip>.18)g.spinTime+=dt;
    const bend=g.mode==='start'?0:p.bend;
    const steerRate=g.steer*min(1.7,g.v*.11);
    const assisted=bend*g.v*.96-clamp(g.x*.042,-.21,.21)-g.yaw*1.8;
    const capacity=(18+.006*speed*speed)*grip*(g.lock?.08:1)*(1-g.slip*.35);
    const maxRate=capacity/max(5,g.v);
    const target=clamp(assisted+steerRate,-maxRate,maxRate);
    const slide=g.slip*(g.steer*.85+.17*sin(g.elapsed*8));
    g.turn=approach(g.turn,target+slide,dt*11);
    g.yaw=clamp(g.yaw+(g.turn-bend*g.v)*dt,-.83,.83);
    if(speed<7)g.yaw*=max(0,1-2.6*dt);
    g.wheelAngle=clamp(g.steer*(.39-.0028*g.v)+bend*3.6,-.52,.52);
    g.x+=travel*sin(g.yaw);
    if(abs(g.x)>10.4){
      g.x=sign(g.x)*10.4;
      g.v*=.65;g.yaw=-sign(g.x)*.18;g.turn=0;
    }
    const distance=travel*cos(g.yaw)/clamp(1-bend*g.x,.82,1.18);
    g.s+=distance;
    g.peak=max(g.peak,g.v);
    return distance;
  }
  return {grid,move,traffic};
})();
if(typeof module!=='undefined')module.exports=Handling;

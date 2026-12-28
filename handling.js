'use strict';
// Track-relative position. The driver steers in world space by default.
const Handling=(()=>{
  const {min,max,abs,sign,sin,cos,sqrt}=Math;
  const clamp=(n,a,b)=>max(a,min(b,n)),approach=(x,y,k)=>x+(y-x)*min(1,k);
  function grid(n){
    return Array.from({length:n},(_,i)=>({
      id:i,s:(11-i)*8+(i>=11?-8:0),x:(i+(i>=11?1:0))%2?-2.45:2.45,v:0,spin:0,
      skill:.83+((i*37+7)%17)/100,teamIndex:i%11,delay:.19+(i%6)*.07
    }));
  }
  function traffic(g,track,dt){
    if(!g.tyres)initialise(g);
    const cars=g.field;
    if(!cars.length)return;
    const L=track.length;
    const gap=(a,b)=>{const d=(a-b)%L;return d>L/2?d-L:d< -L/2?d+L:d};
    const all=[g,...cars];
    for(const a of cars){
      if(a.s>=g.laps*L)continue;
      if(g.phase==='lights'||g.raceTime-(g.jumpTime||0)<a.delay){
        const d=gap(a.s,g.s);
        if(d>0&&d<=5.35&&abs(g.x-a.x)<2.04){
          impact(g,'nose',g.v);g.s-=5.35-d;g.v=0;
        }
        continue;
      }
      let vmax=track.target(a.s,g.water)*a.skill;
      let lane=track.sample(a.s+12).line;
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
      const lap=Math.floor(a.s/L);
      a.s+=a.v*dt;a.spin+=a.v*dt/.36;
      if(Math.floor(a.s/L)>lap){
        const time=g.raceTime-(a.lapStart||g.jumpTime||0);a.lapStart=g.raceTime;
        if(lap>=0)fastest(g,time,a.id);
      }
      const d=gap(a.s,g.s);
      if(abs(d)<5.35&&abs(g.x-a.x)<2.04){
        impact(g,d>3.75?'nose':d< -3.75?'rear':g.x>a.x?'left':'right',abs(a.v-g.v)+abs(g.v*sin(g.yaw))*.55);
        if(g.totalled)return;
        if(d>3.75&&g.v>a.v){g.v=a.v*.92;g.s-=5.35-d}
        else if(d< -3.75&&a.v>g.v){a.v=g.v*.93;a.s-=5.35+d}
        else{
          const push=sign(g.x-a.x||1)*(2.06-abs(g.x-a.x))*.53;
          g.x+=push;a.x-=push;g.v*=1-dt*.42;
        }
      }
    }
  }
  const ratios=[0,27,37,48,59,69,79,88,98];
  function shift(g,delta){
    const target=clamp(g.gear+delta,1,8);
    if(target===g.gear||g.shiftTime>0)return;
    if(g.v>ratios[target]*1.055){
      // A missed downshift opens the clutch briefly. Do not select an impossible ratio.
      if(g.manual){g.missed=.36;g.shiftCount++;g.missUntil=g.elapsed+1.15;g.rpm=15000}
      return;
    }
    g.missed=0;
    g.gear=target;g.shiftTime=.091;g.shiftCount++;
  }
  function fastest(g,time,id){
    if(time>0&&(!g.fastest||time<g.fastest.time)){
      g.fastest={time,id,until:g.elapsed+4.4};
    }
  }
  function impact(g,part,velocity){
    if(velocity<2||g.totalled||(g.hitDelay>0&&velocity<36))return;
    const before=g.damage[part];
    g.damage[part]=min(1,before+.012*velocity+.00048*velocity**2);
    const total=Object.values(g.damage).reduce((a,b)=>a+b,0);
    if(velocity>=36||total>=1.8||((part==='left'||part==='right')&&g.damage[part]>=1)){
      g.totalled=true;g.v=0;g.throttle=0;
    }
    if(before===g.damage[part]&&!g.totalled)return;
    g.damageUntil=g.elapsed+2;
    g.hitDelay=.55;g.hits++;
  }
  function initialise(g){
    Object.assign(g,{tyres:[0,0,0,0],dirt:[0,0,0,0],loose:0,gear:1,rpm:3900,shiftTime:0,shiftCount:0,hitDelay:0,hits:0,missed:0,missUntil:0,damageUntil:0,totalled:false,wall:0,
      damage:{nose:0,rear:0,left:0,right:0},sideSlip:0,fastest:null});
  }
  function move(g,track,keys,dt){
    if(!g.tyres)initialise(g);
    if(g.totalled){g.v=0;return 0}
    const gas=keys.has('gas'),brake=keys.has('brake');
    const steer=Number(keys.has('right'))-Number(keys.has('left'))||g.wheelInput||0;
    const p=track.sample(g.s),grass=abs(g.x)>track.looseEdge(g.s,g.x),speed=g.v;
    g.missed=max(0,g.missed-dt);
    g.hitDelay=max(0,g.hitDelay-dt);
    g.shiftTime=max(0,g.shiftTime-dt);
    if(!g.manual){
      if(speed>ratios[g.gear]*.94)shift(g,1);
      else if(g.gear>1&&speed<ratios[g.gear-1]*.75)shift(g,-1);
    }
    const rev=speed/ratios[g.gear];
    const wetGrip=g.rubber==='W'?.75+.19*g.water:1-.51*g.water;
    const soil=(g.dirt[0]+g.dirt[1]+g.dirt[2]+g.dirt[3])*.25;
    const grip=wetGrip*(1-g.wear*.36)*(grass?.64:1)*(1-soil*.08);
    const top=({S:95,M:93,H:89,W:78})[g.rubber]*(1-.24*g.wear)*(1-.11*g.water)*(1-.12*(g.damage.left+g.damage.right));
    g.brake=brake;
    g.steer=approach(g.steer,steer,dt*(steer?6.9:10.7));
    g.throttle=approach(g.throttle,gas&&!brake?1:0,dt*9);
    g.pressure=approach(g.pressure,brake?1:0,dt*12);
    const torque=clamp((rev+.26)*1.57,.48,1);
    const drive=g.missed>0||g.shiftTime>0||rev>=1.005?0:1;
    const demand=g.throttle*drive*(18.2-speed*.097)*(g.gear===1?1:torque);
    const traction=grip*(11+speed*.19)*(1-.32*abs(g.steer))*(1-.38*g.damage.rear);
    const excess=clamp((demand-traction)/max(4,traction),0,1);
    g.tcActive=g.tc&&excess>.025;
    g.slip=approach(g.slip,g.tc?0:excess,dt*19);
    const revTarget=g.missed>0?14700:14700*rev+5100*g.slip;
    g.rpm=approach(g.rpm,clamp(revTarget,3800+g.throttle*1300,15000),dt*16);
    const load=grip*(19+speed*.42);
    const braking=g.pressure*42;
    const limit=load*(1-.27*abs(g.steer));
    g.absActive=g.abs&&speed>3&&braking>limit;
    g.lock=!g.abs&&speed>3&&braking>limit*1.04;
    const slowing=min(braking,limit)*(g.lock?.61:g.absActive?.94+.034*sin(g.elapsed*80):1);
    const force=min(demand,traction)*(g.tcActive?1-.055*excess:1-.39*g.slip);
    const acc=force-slowing-1.6-.0008*speed**2-(grass?speed*.135+.0035*speed**2:0);
    g.v=clamp(speed+dt*(acc-max(0,speed-top)*2),0,99);
    const travel=g.v*dt;
    g.frontSpin+=g.lock?0:travel/.36;
    g.rearSpin+=travel/.36+g.slip*dt*56;
    if(grass)g.off+=dt;
    if(g.lock)g.lockTime+=dt;
    if(g.slip>.18)g.spinTime+=dt;
    // Brake and throttle compete with steering for available tyre force.
    const steerRate=g.steer*min(1.42,g.v*.106,36/max(12,speed));
    const aid=g.steeringAid?p.bend*g.v+clamp((track.sample(g.s+g.v*.42).line-g.x)*.084,-.36,.36)-g.yaw*2.7:0;
    const capacity=(23+.006*speed*speed)*grip*(g.lock?.07:1)*(1-g.slip*.33)*(1-.44*g.damage.nose);
    const maxRate=capacity*sqrt(max(.15,1-(slowing/load)**2*(g.abs?.66:.87)))/max(5,g.v);
    const target=clamp(aid+steerRate,-maxRate,maxRate);
    const kick=g.slip*(g.steer*.86+.15*sin(g.elapsed*8));
    g.turn=approach(g.turn,target+kick,dt*(g.lock?3:12));
    g.sideSlip=approach(g.sideSlip,clamp(g.turn*speed*.002+kick*.29,-.32,.32),dt*(6-3*g.slip));
    const direction=g.yaw+g.turn*dt-g.sideSlip;
    g.wheelAngle=clamp(g.steer*(.38/(1+speed*.053))+(g.steeringAid?p.bend*2:0),-.52,.52);
    g.x+=travel*sin(direction);
    const distance=travel*max(0,cos(direction))/clamp(1-p.bend*g.x,.62,1.42);
    g.s+=distance;
    const q=track.sample(g.s);
    const rotation=Math.atan2(q.dx*p.dz-q.dz*p.dx,q.dx*p.dx+q.dz*p.dz);
    g.yaw=clamp(g.yaw+g.turn*dt-rotation,-1.47,1.47);
    if(abs(g.x)>10.28){
      const side=sign(g.x);
      if(g.wall!==side){
        const normal=g.v*abs(sin(g.yaw));
        impact(g,abs(g.yaw)>.63?'nose':side>0?'right':'left',normal);
        g.v*=clamp(.97-abs(sin(g.yaw))*.51,.42,.97);
      }
      g.wall=side;g.x=side*10.26;g.yaw=-side*.105;g.turn=0;
    }else if(abs(g.x)<9.7)g.wall=0;
    const life=({S:1.55,M:1.1,H:.76,W:.94})[g.rubber];
    const base=travel/(track.length*max(3,g.laps||10))*life*.68;
    g.loose=0;
    for(let i=0;i<4;i++){
      const side=i%2?-1:1;
      // Separate contact patches, ordered front left, front right, rear left, rear right.
      const axle=i<2?1.69:-1.68;
      const x=g.x-side*(i<2?.831:.803)*cos(g.yaw)+axle*sin(g.yaw);
      const loose=abs(x)>track.looseEdge(g.s+axle*cos(g.yaw),x);
      if(loose)g.loose|=1<<i;
      g.dirt[i]=clamp(g.dirt[i]+travel*(loose?.092:-.0075-.006*g.water),0,1);
      const loadFactor=1+side*clamp(g.turn*speed/48,-.52,.52);
      const stress=i<2?g.pressure*.33+Number(g.lock)*4:g.throttle*.18+g.slip*3.2;
      g.tyres[i]=min(1,g.tyres[i]+base*loadFactor*(1+stress+(grass?.32:0)));
    }
    g.wear=g.tyres.reduce((a,b)=>a+b,0)/4;
    g.peak=max(g.peak,g.v);
    return distance;
  }
  return {grid,move,traffic,initialise,shift,fastest,impact};
})();
if(typeof module!=='undefined')module.exports=Handling;

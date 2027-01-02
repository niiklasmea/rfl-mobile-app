'use strict';
// Track-relative position. The driver steers in world space by default.
const Handling=(()=>{
  const {min,max,abs,sign,sin,cos,sqrt}=Math;
  const clamp=(n,a,b)=>max(a,min(b,n)),approach=(x,y,k)=>x+(y-x)*min(1,k);
  function grid(n){
    return Array.from({length:n},(_,i)=>({
      id:i,s:(11-i)*8+(i>=11?-8:0),x:(i+(i>=11?1:0))%2?-2.45:2.45,v:0,spin:0,
      skill:.962+((i*37+7)%17)*.0046,teamIndex:i%11,delay:.145+(i%6)*.038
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
          impact(g,'nose',g.v);if(g.totalled)return;
          g.s-=5.35-d;g.v=0;
        }
        continue;
      }
      const curve=track.sample(a.s+3);
      let vmax=track.target(a.s+max(0,12-abs(a.x))*min(1,a.v/56),g.water)*a.skill;
      let lane=g.raceTime<3.6?a.x:curve.line;
      // Leave space for a stranded car before reaching it. Keep the inside
      // lane open until the rear axle has cleared the obstruction.
      const ahead=gap(g.s,a.s);
      const avoid=g.v<3&&g.raceTime>1.1&&ahead> -10&&ahead<min(125,35+a.v*1.35);
      const offset=abs(g.x)<2.33?sign(a.x-g.x||1):-sign(g.x);
      if(avoid)lane=offset*max(2.95,offset*g.x+2.86);
      let left=-5.35,right=5.35,leader=null,gapToLeader=60;
      for(const b of all){
        if(b===a||b.s>=g.laps*L)continue;
        const d=gap(b.s,a.s);
        if(d>0&&d<gapToLeader&&abs(b.x-a.x)<(b===g&&avoid?2.16:2.55)){
          gapToLeader=d;leader=b;
        }
        // Keep a full car width for a driver alongside, including on corner exit.
        if(abs(d)<9.5+max(0,a.v-b.v)*.25&&(abs(d)<5.35||abs(b.x-a.x)>2.04)){
          if(b.x>a.x)right=min(right,b.x-2.48);
          else left=max(left,b.x+2.48);
        }
      }
      if(leader){
        const d=gapToLeader,dv=a.v-leader.v;
        if(d<48&&d>9&&abs(curve.bend)<.002)vmax+=min(2.4,(48-d)*.09);
        if(!avoid&&d<min(40,16+max(0,dv)*.8)&&g.raceTime>2&&dv>1.3){
          const side=leader.x>0?-1:1;
          lane=leader.x+side*2.88;
          if(lane<left||lane>right)lane=leader.x-side*2.88;
        }
        if(d<12+a.v*.17+max(0,dv)**2/68)vmax=min(vmax,max(0,leader.v+(d-6.1-.044*a.v)*1.75));
      }
      const rate=clamp((lane-a.x)*7,-6.8,6.8)*min(1,(a.v+(avoid?4:0))/10);
      const oldX=a.x;
      a.x=clamp(a.x+dt*rate,min(left,a.x),max(right,a.x));
      a.yaw=approach(a.yaw||0,Math.atan2(a.x-oldX,max(.15,a.v*dt)),dt*9);
      a.v=clamp(a.v+clamp(vmax-a.v,-44*dt,dt*15.3*a.skill*(1-.63*a.v/93)),0,94);
      if(leader&&abs(leader.x-a.x)<2.45&&gapToLeader<=6.5+dt*a.v){
        a.v=min(a.v,max(0,leader.v+(gapToLeader-6.7)*3));
      }
      const lap=Math.floor(a.s/L);
      a.s+=a.v*dt;a.spin+=a.v*dt/.36;
      if(Math.floor(a.s/L)>lap){
        const time=g.raceTime-(a.lapStart||g.jumpTime||0);a.lapStart=g.raceTime;
        if(lap>=0)fastest(g,time,a.id);
      }
      const d=gap(a.s,g.s);
      if(abs(d)<5.35&&abs(g.x-a.x)<2.04){
        // Resolve overtakes by closing velocity, not by the difference in
        // speed of two cars already moving apart.
        if(d< -3.75){
          if(a.v>g.v+4)impact(g,'rear',a.v-g.v);
          if(g.totalled)return;
          a.s-=5.35+d;a.v=min(a.v,g.v);continue;
        }
        if(d>3.75&&g.v<=a.v)continue;
        const contact=sign(g.x-a.x)*(a.v*sin(a.yaw)-g.v*sin(g.yaw));
        impact(g,d>3.75?'nose':g.x>a.x?'left':'right',d>3.75?g.v-a.v:contact,d<0);
        if(g.totalled)return;
        if(d>3.75&&g.v>a.v){g.v=a.v*.92;g.s-=5.35-d}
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
  // Debris and rubber live for one full circuit from their own point of origin.
  function scatter(g,part,amount){
    const side=part==='left'?-1:part==='right'?1:sign(g.x||1);
    const start=g.s+(part==='nose'?2.4:part==='rear'?-2:0);
    const n=2+Math.floor(amount*6);
    for(let i=0;i<n;i++){
      const seed=i*67+g.hits*41;
      g.debris.push({
        born:g.s,time:g.elapsed,s:start,x:g.x+side*.78,part,
        dx:1.75*sin(seed)-g.x*.14,ds:(.7+.3*cos(seed))*min(8,g.v*.28),
        rise:.28+.56*abs(sin(seed*8)),angle:seed*.68,
        size:i===0?.34+amount*.36:.075+.175*abs(cos(seed))
      });
    }
  }
  function debrisPose(f,now){
    const t=clamp((now-f.time)/1.22,0,1),u=t*(2-t);
    const bounce=abs(sin(t*Math.PI*3))*f.rise*(1-t);
    return {s:f.s+f.ds*u,x:clamp(f.x+f.dx*u,-10.7,10.7),
      height:.043+.42*(1-u)+bounce,angle:f.angle+u*5,tilt:9.42*(u-1)};
  }
  function traces(g,L){
    while(g.debris.length&&g.s-g.debris[0].born>=L)g.debris.shift();
    while(g.skids.length&&g.s-g.skids[0].born>=L)g.skids.shift();
    const hard=g.scrub>.18&&g.v>3;
    for(let i=0;i<4;i++){
      const front=i<2;
      if(!hard||((g.loose>>i)&1)||(front?!g.lock:g.lock&&g.slip<.12)){
        g.contacts[i]=null;continue;
      }
      const axle=front?1.69:-1.68,side=(i%2?1:-1)*.81;
      const x=g.x+side*cos(g.yaw)+axle*sin(g.yaw),s=g.s+axle*cos(g.yaw)-side*sin(g.yaw);
      const last=g.contacts[i];
      if(last){
        const dist=Math.hypot(s-last.s,x-last.x);
        if(dist<(front?.24:.62))continue;
        if(dist<3.2){
          g.skids.push({born:g.s,s:last.s,x:last.x,toS:s,toX:x,width:(front?.2:.29)*(.64+.36*g.scrub)});
          if(g.skids.length>960)g.skids.shift();
        }
      }
      g.contacts[i]={s,x};
    }
  }
  function impact(g,part,velocity,rearAxle=false){
    // A scrape can damage the sidepod without collapsing the suspension.
    const side=part==='left'||part==='right';
    const broken=side&&velocity>=10;
    if(velocity<2||g.totalled||(!broken&&g.hitDelay>0&&velocity<36))return;
    const before=g.damage[part];
    g.damage[part]=min(1,before+.012*velocity+.00048*velocity**2);
    if(g.damage[part]>before)scatter(g,part,g.damage[part]-before);
    const total=Object.values(g.damage).reduce((a,b)=>a+b,0);
    if(broken||(side&&g.damage[part]>=1))g.bentWheel=(rearAxle?2:0)+(part==='right'?1:0);
    if(velocity>=36||total>=1.8||g.bentWheel>=0){
      g.totalled=true;g.v=0;g.throttle=0;
    }
    if(before===g.damage[part]&&!g.totalled)return;
    g.damageUntil=g.elapsed+2;
    g.hitDelay=.55;g.hits++;
  }
  function initialise(g){
    Object.assign(g,{tyres:[0,0,0,0],dirt:[0,0,0,0],loose:0,gear:1,rpm:3900,shiftTime:0,shiftCount:0,hitDelay:0,hits:0,missed:0,missUntil:0,damageUntil:0,totalled:false,bentWheel:-1,wall:0,
      damage:{nose:0,rear:0,left:0,right:0},sideSlip:0,acceleration:0,scrub:0,debris:[],skids:[],contacts:[null,null,null,null],fastest:null});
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
    const rev=speed/ratios[g.gear],v2=speed*speed;
    g.brake=brake;
    g.steer=approach(g.steer,steer,dt*(steer?7.8:11.5));
    g.throttle=approach(g.throttle,gas&&!brake?1:0,dt*(gas&&!brake?9:19));
    g.pressure=approach(g.pressure,brake?1:0,dt*(brake?15:24));

    // Axle loads, expressed as force / vehicle mass (m/s²). Braking shifts
    // load to the front, acceleration to the rear. Aero load grows with v².
    const wet=g.rubber==='W'?.75+.19*g.water:1-.51*g.water;
    const compound=({S:1.04,M:1,H:.97,W:1})[g.rubber];
    const surface=i=>(((g.loose>>i)&1) ? .59 : 1)*(1-g.dirt[i]*.15)*(1-g.tyres[i]*.36);
    const axleGrip=i=>wet*compound*(surface(i)+surface(i+1))*.5;
    const transfer=clamp(g.acceleration*.007,-.17,.094);
    const front=(20.8*(.46-transfer)+.00315*v2*(1-.78*g.damage.nose))*axleGrip(0)*(1-.18*g.damage.nose);
    const rear=(20.8*(.54+transfer)+.00354*v2*(1-.84*g.damage.rear))*axleGrip(2)*(1-.13*g.damage.rear);
    const torque=clamp((rev+.26)*1.57,.48,1);
    const drive=g.missed>0||g.shiftTime>0||rev>=1.005?0:1;
    const demand=g.throttle*drive*min(18.5,930/max(1,speed))*(g.gear===1?1:torque);
    const braking=g.pressure*44,bias=g.abs?clamp(front/(front+rear)+.032,.56,.67):.565;
    const lateral=abs(g.turn*speed);
    const reserve=sqrt(max(.09,.94-(.56*lateral/max(1,rear))**2));
    const traction=rear*reserve;
    const excess=clamp((demand-traction)/max(6,traction)*min(1,36/max(1,speed)),0,1);
    // Cut torque early and leave more lateral grip on corner exits.
    g.tcActive=g.tc&&excess>.025;
    const spin=g.tc?min(excess,.008+excess*(.022+.009*min(1,lateral/15))):excess;
    g.slip=approach(g.slip,spin,dt*(spin>g.slip?22:g.tc?18:9));
    const revTarget=g.missed>0?14700:14700*rev+6000*g.slip;
    g.rpm=approach(g.rpm,clamp(revTarget,3800+g.throttle*1300,15000),dt*16);
    const limit=min(front/bias,rear/(1-bias),(17+.0044*v2)*compound*(1-.18*g.water-.20*g.wear));
    // Excess brake demand can briefly stall the fronts before ABS releases
    // pressure. Restart the cycle on a new brake application, not on camera frames.
    const overload=braking/limit-1;
    g.absActive=g.abs&&speed>3&&overload>.015;
    const hard=g.absActive&&brake&&g.pressure>.94&&overload>1.22;
    const pulse=hard?(g.absCycle||0):0;
    const lockTicks=overload>1.85?3:2;
    g.absCycle=hard?(pulse+dt*tickRate)%47:0;
    g.lock=g.abs?hard&&pulse<lockTicks:speed>3&&overload>.03;
    const absSlip=g.absActive&&!g.lock?clamp(overload*.055,0,.06):0;
    const slowing=min(braking,limit)*(g.lock?.64:g.absActive?.93-absSlip*.2+.026*sin(g.elapsed*80):1);
    const force=min(demand,traction)*(g.tcActive?.89-.13*min(1,lateral/15):1-.29*g.slip);
    const drag=.52+.00113*v2+(grass?speed*.125+.0033*v2:0)+.036*speed*(g.damage.left+g.damage.right);
    const engineBrake=drive*(1-g.throttle)*(1-g.pressure)*min(3,rev*2.7,speed*.3);
    const tyreDrag=min(speed*.22,lateral*abs(sin(g.sideSlip))*.66);
    const acc=force-slowing-engineBrake-drag-tyreDrag-9.81*track.slope(g.s);
    g.acceleration=approach(g.acceleration,acc,dt*12);
    g.v=clamp(speed+dt*acc,0,99);
    const travel=g.v*dt;
    g.frontSpin+=g.lock?0:travel*(1-absSlip)/.36;
    g.rearSpin+=travel/.36+g.slip*dt*56;
    if(grass)g.off+=dt;
    if(g.lock)g.lockTime+=dt;
    if(g.slip>.18)g.spinTime+=dt;

    // Steering assist looks at the road centre only. The optional painted
    // guide has no input into the steering, throttle or braking model.
    let assist=0;
    if(g.steeringAid){
      const look=6+speed*.39,q=track.sample(g.s+look);
      const dx=q.x-p.x-p.dz*g.x,dz=q.z-p.z+p.dx*g.x;
      const angle=Math.atan2(dx*p.dz-dz*p.dx,dz*p.dz+dx*p.dx)-g.yaw+g.sideSlip;
      assist=2*3.37*sin(angle)/max(4,Math.hypot(dx,dz))+.05*angle;
    }
    const input=g.steer*(.46/(1+.029*speed+.0007*v2));
    g.wheelAngle=clamp(input+assist,-.52,.52);

    // Bicycle model. Compute front and rear slip angles separately, then
    // spend each axle's remaining friction on cornering and yaw moment.
    const circle=u=>sqrt(max(.025,1-u*u));
    const frontCap=front*(g.lock?.065:circle(bias*slowing/front)*(1-absSlip*.36));
    const rearCap=rear*circle((force-(1-bias)*slowing-engineBrake)/rear*.91)*(1-.56*g.slip);
    const tyre=a=>Math.tanh(a*18)*(1-.09*clamp((abs(a)-.12)*2,0,1));
    const blend=clamp((speed-6)/7,0,1),kinematic=g.v*Math.tan(g.wheelAngle)/3.37;
    let skid=0,rotationStep=0;
    const steps=Math.ceil(dt*240),h=dt/max(1,steps);
    for(let i=0;i<steps;i++){
      const v=max(8,g.v);
      const af=g.wheelAngle+g.sideSlip-1.82*g.turn/v;
      const ar=g.sideSlip+1.55*g.turn/v;
      const fy=frontCap*tyre(af),ry=rearCap*tyre(ar*1.24);
      const yawAcc=(1.82*fy-1.55*ry)/2.12-g.turn*(1.15+.04*v+g.pressure*1.6+max(0,abs(g.sideSlip)-.12)*6);
      g.turn=clamp(g.turn+h*(blend*yawAcc+(1-blend)*20*(kinematic-g.turn)),-2.5,2.5);
      const slipRate=g.turn-(fy+ry)/v;
      g.sideSlip=clamp(g.sideSlip+h*(blend*slipRate-(1-blend)*20*(g.sideSlip+1.55*kinematic/v)),-.98,.98);
      rotationStep+=g.turn*h;
      skid=max(skid,abs(ar),abs(af)*.74);
    }
    g.scrub=clamp(max(g.lock?1:0,g.slip*1.5,(skid-.082)*7)*min(1,speed/6),0,1);
    const direction=g.yaw+rotationStep-g.sideSlip;
    g.x+=travel*sin(direction);
    const distance=travel*max(0,cos(direction))/clamp(1-p.bend*g.x,.62,1.42);
    g.s+=distance;
    const q=track.sample(g.s);
    const rotation=Math.atan2(q.dx*p.dz-q.dz*p.dx,q.dx*p.dx+q.dz*p.dz);
    g.yaw=clamp(g.yaw+rotationStep-rotation,-1.47,1.47);
    if(abs(g.x)>10.28){
      const side=sign(g.x);
      if(g.wall!==side){
        const normal=g.v*abs(sin(direction));
        const sideFirst=side*g.yaw;
        const part=sideFirst>.63?'nose':sideFirst<-.18||abs(g.sideSlip)>.32?'rear':side>0?'right':'left';
        impact(g,part,normal,sideFirst<0);
        g.v*=clamp(.97-abs(sin(g.yaw))*.51,.42,.97);
      }
      g.wall=side;g.x=side*10.26;g.yaw=-side*.105;g.turn=0;g.sideSlip=0;
    }else if(abs(g.x)<9.7)g.wall=0;
    const life=({S:1.55,M:1.1,H:.76,W:.94})[g.rubber];
    const base=travel/(track.length*max(3,g.laps||10))*life*.68;
    g.loose=0;g.kerb=false;
    for(let i=0;i<4;i++){
      const side=i%2?-1:1;
      // Separate contact patches, ordered front left, front right, rear left, rear right.
      const axle=i<2?1.69:-1.68;
      const x=g.x-side*(i<2?.831:.803)*cos(g.yaw)+axle*sin(g.yaw);
      const loose=abs(x)>track.looseEdge(g.s+axle*cos(g.yaw),x);
      if(loose)g.loose|=1<<i;
      else if(abs(x)>6.56&&abs(x)<7.6)g.kerb=true;
      g.dirt[i]=clamp(g.dirt[i]+travel*(loose?.092:-.0075-.006*g.water),0,1);
      const loadFactor=1+side*clamp(g.turn*speed/48,-.52,.52);
      const stress=i<2?g.pressure*.33+Number(g.lock)*4:g.throttle*.18+g.slip*3.2;
      g.tyres[i]=min(1,g.tyres[i]+base*loadFactor*(1+stress+(grass?.32:0)));
    }
    g.wear=g.tyres.reduce((a,b)=>a+b,0)/4;
    traces(g,track.length);
    g.peak=max(g.peak,g.v);
    return distance;
  }
  // Record before each physics tick. One sample per tick keeps the time
  // window independent of the screen refresh rate and excludes the crash.
  const tickRate=60;
  function rewindBuffer(g){
    // Retain a second window for another impact just after recovery.
    const frames=[],windowTicks=3*tickRate,capacity=2*windowTicks;
    let timer=0,length=0,crashTime=0,earliest=0;
    function record(){
      // Skid, contact, debris and fastest-lap entries are immutable.
      frames.push({...g,field:g.field.map(a=>({...a})),damage:{...g.damage},
        tyres:g.tyres.slice(),dirt:g.dirt.slice(),contacts:g.contacts.slice(),
        debris:g.debris.slice(),skids:g.skids.slice(),results:g.results.slice()});
      if(frames.length>capacity)frames.shift();
    }
    function begin(){
      timer=0;length=min(frames.length,windowTicks);crashTime=g.elapsed;
      earliest=frames.length-length;
    }
    function restore(target,from){
      for(const key in target)if(!Object.hasOwn(from,key))delete target[key];
      Object.assign(target,from);
    }
    function play(dt){
      timer+=dt;
      // Briefly show the impact, then scrub backwards at up to 4x speed.
      if(timer<=.58)return false;
      const progress=min(1,(timer-.58)/max(.2,length/(tickRate*4)));
      const remaining=Math.floor(length*(1-progress));
      const index=earliest+remaining;
      if(index<frames.length){
        const snap=frames[index];
        frames.length=index;
        // The steering wheel and timing tower retain these object references.
        const {field,view,statusPinned,paused}=g;
        field.forEach((car,i)=>restore(car,snap.field[i]));
        restore(g,snap);
        Object.assign(g,{field,view,statusPinned,paused,wheelInput:0,totalled:remaining>0});
      }
      return remaining===0;
    }
    return {record,begin,play,seconds:()=>crashTime-g.elapsed};
  }
  return {grid,move,traffic,initialise,shift,fastest,impact,debrisPose,rewindBuffer,tickRate};
})();
if(typeof module!=='undefined')module.exports=Handling;

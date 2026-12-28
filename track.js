'use strict';
// A closed centreline sampled in metres, with a circular smoothing kernel for tight bends.
const Track = (() => {
  const {min,max,sin,cos,PI}=Math;
  const clamp=(n,a,b)=>max(a,min(b,n));
  function build(c){
    const points=c.points.trim().split(/\s+/).map(p=>p.split(',').map(Number));
    points.push(points[0]);
    const arc=[0],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    for(let i=1;i<points.length;i++)arc.push(arc[i-1]+dist(points[i-1],points[i]));
    const count=Math.ceil(c.meters/4),scale=c.meters/arc.at(-1),step=c.meters/count;
    let j=1;
    const raw=Array.from({length:count},(_,i)=>{
      const u=i*step/scale;
      while(arc[j]<=u)j++;
      return points[j].map((v,k)=>(v+(points[j-1][k]-v)*(arc[j]-u)/(arc[j]-arc[j-1]))*scale);
    });
    const path=raw.map((_,i)=>{
      let x=0,z=0;
      for(let k=-6;k<=6;k++){
        const [u,v]=raw[(count+i+k)%count],w=(7-Math.abs(k))/49;
        x+=u*w;z-=v*w;
      }
      return {x,z};
    });
    const at=i=>path[(i%count+count)%count];
    path.forEach((p,i)=>{
      const a=at(i-2),b=at(i+2),angle=Math.atan2(b.x-a.x,b.z-a.z);
      p.dx=sin(angle);p.dz=cos(angle);
    });
    path.forEach((p,i)=>{
      const a=at(i-3),b=at(i+3);
      p.bend=Math.atan2(b.dx*a.dz-b.dz*a.dx,b.dx*a.dx+b.dz*a.dz)/(6*step);
    });
    // In Bahrain, use the turn-ins, apexes and exits visible in the supplied lap.
    // Metres along our centreline, lateral offset (+ right), optional apex speed in km/h.
    const bahrain=c.name==='Bahrain International Circuit';
    const markers=[
      [0,-3.9],[455,-4.75],[497,-4.25],[568,4.35,85],[608,1.6],[674,-4.45,140],
      [784,4.2,215],[970,-3],[1275,-4.65],[1372,4.45,115],[1485,-4.4],
      [1560,-3.6],[1662,-3.9],[1732,4.2,157],[1856,-4.35,181],[1930,.8],
      [2039,-4.7],[2115,4.45,93],[2205,-4.35],[2410,4.15],[2495,-2.8,161],
      [2538,1.6],[2583,-4.5,72],[2662,4.65],[3160,4.7],[3234,4.6],
      [3306,-4.55,145],[3400,3.8],[3490,-3.8,224],[3600,-4.3],
      [3712,4.2,205],[3865,-4.5],[3910,-4.1],[3979,4.45,127],[4105,-4.45],
      [4640,-4.65],[4700,-4.1],[4770,4.4,116],[4850,-4.5],[4970,-4.55],[c.meters,-3.9]
    ];
    // Other circuits use a smoothed inside line with room on the outside for turn-in.
    const offsets=path.map((p,j)=>clamp(250*p.bend-175*at(j+19).bend-135*at(j-17).bend,-4.8,4.8));
    let marker=0;
    for(let i=0;i<count;i++){
      const p=at(i),s=i*step;
      if(bahrain){
        while(s>markers[marker+1][0])marker++;
        const [x,a]=markers[marker],[y,b]=markers[marker+1],u=(s-x)/(y-x);
        p.line=a+(b-a)*u*u*(3-2*u);
      }else{
        p.line=0;
        for(let k=-8;k<=8;k++)p.line+=offsets[(i+k+count)%count]*(9-Math.abs(k))/81;
      }
      p.limit=clamp(Math.sqrt(23/Math.max(.001,Math.abs(p.bend)-.006)),18,93);
    }
    if(bahrain)for(const [m,,speed] of markers)if(speed){
      for(let j=-4;j<=4;j++)at(Math.round(m/step)+j).limit=speed/3.6+Math.abs(j)*.25;
    }
    // Sweep backwards from each apex and account for the car's braking distance.
    for(let j=2*count-1;j>=0;j--){
      const p=at(j),v=at(j+1).limit;
      p.limit=min(p.limit,Math.sqrt(v*v+2*step*min(36,16+.35*v)));
    }
    function sample(s){
      const f=s/step,i=Math.floor(f),p=at(i),q=at(i+1),t=f-i;
      const lerp=k=>p[k]+(q[k]-p[k])*t;
      return {x:lerp('x'),z:lerp('z'),dx:lerp('dx'),dz:lerp('dz'),bend:lerp('bend'),limit:lerp('limit'),line:lerp('line')};
    }
    function target(s,water=0,wear=0,abs=true){
      const offset=s/step,j=Math.floor(offset),a=at(j).limit,b=at(j+1).limit;
      const grip=Math.sqrt((1-.43*water)*(1-.36*wear))*(abs?1:.94);
      return clamp((a+(b-a)*(offset-j))*grip,18,89);
    }
    // The painted kerb and its green apron are hard surfaces.
    const curb=(j,d)=>d*at(j).bend>.002||d*at(j+8).bend<-.004||d*at(j-9).bend<-.004;
    const looseEdge=(s,x)=>curb(Math.floor(s/step),Math.sign(x))?8.6:6.8;
    return {curb,looseEdge,path,pathScale:1/scale,sample,target,at,step,count,length:c.meters};
  }

  function renderer(canvas,track,index){
    const ctx=canvas.getContext('2d',{alpha:false});
    const {at,sample,step,count}=track;
    const desert=[0,7,8,9].includes(index),palms=desert||index===3;
    let W,H,F,horizon,base,sky,wetSky,scale;
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return false;
      scale=min(devicePixelRatio||1,1.7,Math.sqrt(1280000/w/h));
      W=canvas.width=Math.floor(w*scale);H=canvas.height=Math.floor(h*scale);
      F=min(H*1.15,W*.92);horizon=H*.37;
      base=F*1.67/min(H*.49,W*.49);
      function gradient(a,b){
        const g=ctx.createLinearGradient(0,0,0,horizon);
        g.addColorStop(0,a);g.addColorStop(1,b);return g;
      }
      sky=index===0?gradient('#081227','#424d61'):gradient('#3996db','#ffe6bc');wetSky=index===0?gradient('#0c1424','#323a51'):gradient('#465a77','#bfc9d3');
      return true;
    }
    function poly(color,...points){
      ctx.beginPath();for(const p of points)ctx.lineTo(...p);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    function box(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
    function circle(color,x,y,r){
      ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fillStyle=color;ctx.fill();
    }
    function title(x,y,w,h){
      box('#121c2c',x,y,w,h);
      box('#f23b33',x,y+h*.89,w,h*.11);
      ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='italic 900 '+h*.79+'px Arial';
      ctx.fillText('RFL',x+w*.5,y+h*.78,w*.9);
    }
    function backdrop(p,wet,time){
      box(wet?wetSky:sky,0,0,W,H);
      if(!wet&&index!==0){
        circle('#fff7e133',W*(.55+.89*sin(time*.002+.25-Math.atan2(p.dx,p.dz))),H*.17,H*.085);
        circle('#fff8d8',W*(.55+.89*sin(time*.002+.25-Math.atan2(p.dx,p.dz))),H*.17,H*.052);
      }
      const offset=Math.atan2(p.dx,p.dz);
      for(let l=0;l<3;l++){
        const w=F*.13;
        const shift=offset*(40+l*15)/(PI*2),n=Math.floor(shift);
        function peak(i){
          return [W/2+(i-shift)*w,horizon-F*(.019+(.5+.5*sin(i*2*PI*(13+l)/(40+l*15)))*(.088-.026*l))];
        }
        for(let i=n-Math.ceil(W/w);i<=n+W/w;i++){
          const a=peak(i),b=peak(i+1);
          poly((wet?['#92a2b3','#798e9e','#5b737e']:desert?['#d6a692','#b88577','#9b6b5b']:['#9bafbf','#758f9b','#426b62'])[l],a,b,[b[0]+1,horizon+2],[a[0],horizon+2]);
        }
      }
      box(wet?'#3f6652':'#6aa349',0,horizon,W,H);
    }
    function tree(x,y,u,id){
      const h=u*(4+(id%5)*.51);
      box('#704632',x-u*.18,y,u*.36,-h);
      if(palms){
        for(let j=-2;j<=2;j++){
          const a=j*.86;
          poly(j%2?'#29653d':'#498541',[x,y-h],[x+sin(a)*2*u,y-h-cos(a)*u],[x+sin(a)*3.1*u,y-h-cos(a)*u+.8*u],[x+sin(a)*1.6*u,y-h+.2*u]);
        }
      }else for(let j=0;j<3;j++){
        const r=(.32-.045*j)*h,b=y-(.14+j*.21)*h;
        poly(['#1c583e','#28704a','#358356'][j],[x-r,b],[x,b-h*.5],[x+r,b]);
        poly('#164e405c',[x-r,b],[x,b-h*.5],[x,b]);
      }
    }
    function world(g){
      const p=sample(g.s),angle=Math.atan2(p.dx,p.dz)+g.yaw*.8;
      const dx=sin(angle),dz=cos(angle),cx=p.x+p.dz*g.x-dx*(base+1.6),cz=p.z-p.dx*g.x-dz*(base+1.6);
      backdrop(p,g.water>.16,g.elapsed);
      const project=(a,x,y=0)=>{
        const u=a.x+a.dz*x-cx,v=a.z-a.dx*x-cz,k=F/max(.24,u*dx+v*dz);
        return [W/2+(u*dz-v*dx)*k,horizon+(1.67-y)*k,k];
      };
      const start=Math.floor(g.s/step)-1;
      let end=start;
      for(;end<start+64;end++){
        const a=at(end);
        if(a.dx*p.dx+a.dz*p.dz<.22&&end>start+3)break;
      }
      const rain=g.water>.16;
      for(let i=end;i>=start;i--){
        const a=at(i),b=at(i+1),id=(i+count)%count,odd=id%2;
        const pa=(x,y)=>project(a,x,y),pb=(x,y)=>project(b,x,y);
        const band=(l,r,c,h=0)=>poly(c,pa(l,h).slice(0,2),pa(r,h).slice(0,2),pb(r,h).slice(0,2),pb(l,h).slice(0,2));
        const surface=rain?['#566272','#586574']:['#3c434e','#3d444f'];
        
        band(-17,17,rain?['#426949','#466e4e'][id%4>>1]:['#68a541','#74b343'][id%4>>1]);
        band(-7.3,7.3,surface[odd]);
        // Patch subpixel seams where adjacent road quads meet.
        const edgeA=pa(-6.48),edgeB=pa(6.48);
        ctx.strokeStyle=surface[odd];ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(edgeA[0],edgeA[1]);ctx.lineTo(edgeB[0],edgeB[1]);ctx.stroke();
        for(const side of [-1,1]){
          const stripe=(l,r,c)=>band(side*l,side*r,c);
          stripe(6.65,7.55,odd?'#f8f6e5':'#e33932');
          stripe(6.43,6.65,'#fff');
          stripe(7.55,8.35,'#198979');
          stripe(2.1,2.52,rain?'#8192a373':'#131e301c');
          if(id<12&&!odd){
            poly('#efeee8',...[pa(side*2),pa(side*4.6),project(sample(i*step+.14),side*4.6),project(sample(i*step+.14),side*2)].map(v=>v.slice(0,2)));
            stripe(4.55,4.67,'#efeee8');
          }
          if(index!==0&&id%2===0&&i>start+1&&i<start+28){
            for(let j=0;j<4;j++){
              const [bx,by,bk]=pa(side*(8.55+.33*j+.12*sin(id+j)));
              poly(j%2?'#427832':'#a2c658',[bx,by],[bx+bk*.035,by-bk*(.07+.07*(j%3))],[bx+.07*bk,by]);
            }
          }
          if(index===0&&id%12===0){
            const [x,y,k]=pa(side*12);box('#606a75',x,y,k*.17,-k*12);box('#fff',x-k,y-k*12,k*2,k*.95);
          }else if(index!==0&&id%4===0){
            const [x,y,k]=pa(side*15);
            tree(x,y,k,id);
          }
          const wall=(low,top,color)=>poly(color,...[pa(side*10,low),pa(side*10,top),pb(side*10,top),pb(side*10,low)].map(pt=>pt.slice(0,2)));
          if(id<18&&side===-1){
            const [x,y,u]=pa(side*12);
            box('#304156',x-u*6,y-u*5,u*6,u*5);
            for(let j=0;j<4;j++)box(j%2?'#f06a50':'#a6bacf',x-u*6,y-u*(1.9+j*.9),u*6,u*.35);
            box('#d7e2e8',x-u*6,y-u*5.7,u*6.4,u*.38);
          }
          wall(0,.92,id%6<3?'#dce4e4':'#c73532');
          wall(.92,1.04,'#9babb0');
          const [x,y,k]=pa(side*9.85);
          if(id%70===0&&k>2)title(x-1.6*k,y-2.25*k,3.2*k,1.42*k);
          if(id%3===0)box('#e4f0e9',x,y-1.25*k,.11*k,-1.7*k);
        }
        if(id===1){
          for(let n=-13;n<13;n++)for(let j=0;j<2;j++){
            const f=sample(step+j*.5),q=sample(step+j*.5+.5);
            poly((j+n)%2?'#f2f2eb':'#20202a',...[project(f,n*.5),project(f,(n+1)*.5),project(q,(n+1)*.5),project(q,n*.5)].map(v=>v.slice(0,2)));
          }
        }
        if(id===7){
          const [x,y,u]=pa(0);
          for(const d of [-1,1])box('#1e2939',x+d*8.6*u,y,.31*u,-6.8*u);
          title(x-9*u,y-7.5*u,18*u,2.7*u);
        }
        if(g.guide){
          const x=a.line,y=b.line,delta=g.v-track.target(i*step,g.water,g.wear,g.abs);
          poly(delta>1?'#ff5743':delta>-5?'#ffce36':'#74ffc8',pa(x-.4,0),pa(x+.4,0),pb(y+.4,0),pb(y-.4,0));
        }
      }
    }
    // Rear suspension, slicks and aero are projected in the car's local coordinate frame.
    function car(g){
      const yaw=g.yaw*.2;
      function v(x,y,z){
        const k=F/(base+z*cos(yaw)-x*sin(yaw));
        return [W*.5+(x*cos(yaw)+z*sin(yaw))*k,horizon+(1.67-y)*k];
      }
      const dark='#121720',mid='#313744',paint=g.team[1],accent=g.team[2];
      function face(c,...pts){poly(c,...pts.map(q=>v(...q)))}
      function panel(c,x1,x2,y,z,depth){
        face(c,[x1,y,z],[x2,y,z],[x2,y,z+depth],[x1,y,z+depth]);
      }
      function wheel(x,z,r){
        const w=.207;
        for(let j=0;j<10;j++){
          const point=(a,b)=>[x+a*w,r+r*cos(b*.29),z-r*sin(b*.29)];
          face(['#555d68','#404653','#343a44','#282e37','#222631','#1c1e26','#191c24','#131721','#10131a','#0d0e15'][j],point(-1,j),point(1,j),point(1,j+1),point(-1,j+1));
        }
        const coat=g.dirt[(z>1?0:2)+(x>0?1:0)];
        if(coat>0)for(let j=0;j<20;j++){
          const a=(j*2.39+g.s/.36)%Math.PI;
          const [sx,sy]=v(x+w*.8*cos(j*71),r+r*cos(a),z-r*sin(a));
          circle('rgba(166,127,83,'+coat*.78+')',sx,sy,.046*F/(base+z));
        }
        const pulse=.5+.5*sin(g.s*16);
        const [tx,ty]=v(x,r*1.6,z-r*.79);
        const tireScale=F/(base+z);
        box('rgba(180,205,225,'+(.03+pulse*.055)+')',tx-w*tireScale,ty,2*w*tireScale,.04*tireScale);
        for(const d of [-1,1]){
          const ox=x+d*w*.73;
          face(g.rubber==='W'?'#3eaeff':'#080a1055',[ox,.68*r,z-r],[ox+.012,.68*r,z-r],[ox+.012,1.84*r,z-r*.55],[ox,1.84*r,z-r*.55]);
        }
      }
      panel('#0006',-1.06,1.06,.02,-.24,4.55);
      panel('#0003',-1.14,1.14,.015,-.34,4.7);
      panel(dark,-1.08,1.08,.24,3.48,.57);
      panel(accent,-1.08,1.08,.265,3.55,.085);
      for(const d of [-1,1]){
        wheel(.82*d,3.04,.345);
        panel(mid,0,.85*d,.39,2.96,.21);
        panel(paint,0,.77*d,.51,.6,1.82);
        face(accent,[.23*d,.3,.28],[.77*d,.51,.6],[.77*d,.51,2.42],[.4*d,.73,1.95]);
      }
      const [x,y]=v(0,.87,2);
      circle('#141922',x,y,.26*F/(base+2));circle('#ffe293',x,y,.19*F/(base+2));
      for(const d of [-1,1]){
        face(paint,[0,.7,.14],[.5*d,.58,.7],[.37*d,.85,1.8],[.13*d,1.12,1.58],[0,1.12,1.58]);
        face('#ffffff55',[0,.75,.2],[.09*d,.73,.4],[.12*d,1.13,1.58],[0,1.13,1.58]);
        panel(mid,.22*d,.93*d,.3,.31,.12);
        wheel(.84*d,.44,.38);
        panel(dark,.11*d,.56*d,.17,-.05,.65);
        face(mid,[.18*d,.16,.15],[.29*d,.16,.15],[.28*d,.89,0],[.21*d,.89,0]);
        face(paint,[.61*d,.65,-.04],[.61*d,1.02,-.04],[.61*d,1.02,.52],[.61*d,.72,.57]);
      }
      face(dark,[-.62,.65,0],[.62,.65,0],[.62,1,0],[-.62,1,0]);
      panel(paint,-.62,.62,1,0,.45);
      face(accent,[-.62,.65,0],[.62,.65,0],[.62,.69,0],[-.62,.69,0]);
      const [tx,ty]=v(0,.735,-.02);
      ctx.font='italic 900 '+(.275*F/base)+'px Arial';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('RFL',tx,ty);
      for(let j=-4;j<=4;j++){
        const a=j*.116;
        face('#0a1018',[a,.08,-.09],[a+.03,.08,-.09],[a+.03,.23,-.09],[a,.23,-.09]);
      }
      for(const d of [-1,1]){
        face(accent,[.066*d,.69,1.15],[.19*d,.69,1.15],[.06*d,1.11,1.59],[.04*d,1.13,1.6]);
        for(const z of [.33,.47])panel('#101018',.37*d,.85*d,.4,z,.065);
      }
      const [lx,ly]=v(0,.31,0);
      for(let j=0;j<3;j++){
        const [ax,ay]=v(-.58,.94-j*.08,.01);
        const width=.19*F/base;
        box(j===0?paint:accent,ax,ay,width*(1-j*.2),.028*F/base);
        box(j===0?paint:accent,W-ax-width*(1-j*.2),ay,width*(1-j*.2),.028*F/base);
      }
      circle('#090d15',lx,ly,.109*F/base);circle(g.brake||g.water>.2?'#ff4038':'#ab1e23',lx,ly,.068*F/base);
    }
    function draw(g){
      if(!W&&!resize())return;
      world(g);car(g);
      if(g.water>0){
        ctx.strokeStyle='rgba(220,242,255,'+g.water*.63+')';ctx.lineWidth=1.4*scale;ctx.beginPath();
        for(let i=0;i<140;i++){
          const x=W*((i*.618+g.elapsed*.13)%1),y=H*((i*.221+g.elapsed*(1.3+i%3*.4))%1);
          ctx.moveTo(x,y);ctx.lineTo(x-3*scale,y+H*.025);
        }
        ctx.stroke();
      }
    }
    return {draw,resize,fallback:true};
  }
  return {build,renderer,clamp};
})();
if(typeof module!=='undefined')module.exports=Track;

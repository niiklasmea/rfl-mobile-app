'use strict';
// A closed centreline sampled in metres, with a circular smoothing kernel for tight bends.
const Track = (() => {
  const {min,max,sin,cos,PI}=Math;
  const clamp=(n,a,b)=>max(a,min(b,n));
  // Sakhir GP: closed cubic spans in the same coordinate system as the league map.
  // Handle directions control turn-in and exit separately, especially for 9/10 and 14/15.
  // Turn order checked against the FIA Bahrain GP circuit map, 2025, and the curvature
  // profile against TUMFTM/racetrack-database (tracks/Sakhir.csv). No external data at runtime.
  function sakhir(){
    const nodes=[
      [16.3,147.5,2.1], [20.7,14.4,1.9], [21.55,11.1,43],[24.1,10.05,91],
      [27.5,11.7,134], [38.5,22.7,134],[42.2,24.3,95],[46.9,23.3,72],
      [61.6,18.3,72], [68.7,17.1,90], [75.4,18,101],
      [198.1,41.65,101],[203.7,43.6,133],[205.5,48.6,179],[203,55.8,218],
      [195.1,62.9,234],[180.1,74.1,232],[166.4,87.6,224],[160.3,96.85,204],
      [156.21,105.86,211],[152.1,110.34,242],[143.4,112.16,277],
      [130.78,110.46,276],[122.2,111.96,247],[114.5,118.5,218],
      [87.6,152.6,218],[83.05,155.95,255],[78.7,154.6,323],
      [77.42,149.5,362],[78.2,141.4,369.3],[87.94,81.4,369.3],
      [86.55,68.12,338],[81.45,61.37,311],[74.35,55.29,310],
      [70.64,55.21,242],[68.89,58.4,188],[65.4,84.6,186],[63.9,111,182.5],
      [59.13,216.9,182.5],[59.6,221.34,151],[63.2,224.4,110],
      [72.5,226.16,88],[85.8,223.25,65],[97.65,215.28,42],
      [104.6,203.5,23],[108.4,193.95,21],[114.2,185.48,44],
      [123.04,177.62,64],[138.1,174.43,91],[151.15,178.32,116.5],
      [172.48,188.93,116.5],[180.1,195.47,141],[184.1,204.05,187],
      [179.1,211.76,230],[169.78,217.85,240.7],[26.4,298.25,240.7],
      [20.46,299.9,283],[16.36,296.5,335.5],[11.52,285.57,336],
      [10.1,277.7,360],[10.49,269.4,2.6]
    ];
    const points=[];
    nodes.forEach(([x,y,a],i)=>{
      const [u,v,b]=nodes[(i+1)%nodes.length],d=Math.hypot(u-x,v-y);
      const h=d/(3*Math.cos((((a-b+540)%360)-180)*PI/720)**2);
      const ax=x+h*sin(a*PI/180),ay=y-h*cos(a*PI/180),bx=u-h*sin(b*PI/180),by=v+h*cos(b*PI/180);
      const n=Math.ceil(d*3);
      for(let j=0;j<n;j++){
        const t=j/n,r=1-t;
        points.push([r**3*x+3*r*r*t*ax+3*r*t*t*bx+t**3*u,r**3*y+3*r*r*t*ay+3*r*t*t*by+t**3*v]);
      }
    });
    return points;
  }
  function build(c){
    const bahrain=c.id==='bh-2002'||c.name==='Bahrain International Circuit';
    const points=bahrain?sakhir():c.points.trim().split(/\s+/).map(p=>p.split(',').map(Number));
    const count=Math.ceil(c.meters/(bahrain?2:4)),step=c.meters/count;
    function space(vertices){
      const arc=[0],closed=vertices.concat([vertices[0]]);
      for(let i=1;i<closed.length;i++)arc.push(arc[i-1]+Math.hypot(closed[i][0]-closed[i-1][0],closed[i][1]-closed[i-1][1]));
      let j=1;
      const path=Array.from({length:count},(_,i)=>{
        const u=i/count*arc.at(-1);
        while(arc[j]<=u)j++;
        return closed[j].map((v,k)=>v+(closed[j-1][k]-v)*(arc[j]-u)/(arc[j]-arc[j-1]));
      });
      return {path,length:arc.at(-1)};
    }
    const raw=space(points).path,span=bahrain?6:7;
    const smooth=raw.map((_,i)=>{
      let x=0,z=0;
      for(let k=1-span;k<span;k++){
        const [u,v]=raw[(count+i+k)%count],w=(span-Math.abs(k))/(span*span);
        x+=u*w;z-=v*w;
      }
      return [x,z];
    });
    const uniform=space(smooth),scale=c.meters/uniform.length;
    const path=uniform.path.map(([x,z])=>({x:x*scale,z:z*scale}));
    const at=i=>path[(i%count+count)%count];
    path.forEach((p,i)=>{
      const a=at(i-2),b=at(i+2),angle=Math.atan2(b.x-a.x,b.z-a.z);
      p.dx=sin(angle);p.dz=cos(angle);
    });
    path.forEach((p,i)=>{
      const a=at(i-3),b=at(i+3);
      p.bend=Math.atan2(b.dx*a.dz-b.dz*a.dx,b.dx*a.dx+b.dz*a.dz)/(6*step);
    });
    // Each gate describes distance from the grid, lateral position (+ right),
    // and an optional AI apex speed. The ribbon itself never sets a driver's speed.
    const markers=[
      [0,-3.85],[425,-4.55],[506,-4.65],[548,-1.7],[571,4.62,82],[595,.2],
      [625,-.6],[643,-1.8],[673,-4.4,147],[712,.2],[787,4.46,223],
      [956,-1.9],[1180,-4.45],[1291,-4.7],[1365,4.5,115],[1398,2.4],
      [1461,-4.5],[1560,-3.75],[1635,-4.3,214],[1732,4.56,161],[1870,-4.55,181],
      [1925,1.3],[2015,-4.55],[2050,-4.36],[2126,4.6,93],[2185,-4.5],
      [2300,1.25],[2400,4.55],[2483,-3.86,163],[2542,2.82],[2583,-4.59,74],
      [2644,4.56],[2876,3.98],[3196,4.5],[3247,4.6],[3292,-4.52,133],
      [3378,3.13],[3500,-3.7],[3550,-4.5],[3652,4.31,220],[3728,3.43],
      [3850,-4.55],[3914,-3.44],[3961,4.58,132],[4087,-4.45],
      [4510,-4.15],[4699,-4.61],[4769,4.56,117],[4816,-2.36],[4846,4.1,180],
      [4950,-4.5],[c.meters,-3.85]
    ];
    const offsets=bahrain?null:path.map((p,j)=>clamp(250*p.bend-175*at(j+19).bend-135*at(j-17).bend,-4.8,4.8));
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
      p.limit=bahrain?93:clamp(Math.sqrt(23/Math.max(.001,Math.abs(p.bend)-.006)),18,93);
    }
    if(bahrain){
      // Minimise changes of heading per metre across the entire closed line.
      // Compare world-space chords, since the inside wheels cover a shorter arc.
      const offset=path.map(p=>p.line),slope=new Float64Array(count);
      const chords=path.map(()=>({x:0,z:0,len:0}));
      for(let pass=0;pass<140;pass++){
        slope.fill(0);
        for(let i=0;i<count;i++){
          const a=path[i],b=at(i+1),q=chords[i];
          const dx=b.x+b.dz*b.line-a.x-a.dz*a.line,dz=b.z-b.dx*b.line-a.z+a.dx*a.line;
          q.len=Math.sqrt(dx*dx+dz*dz);
          q.x=dx/q.len;q.z=dz/q.len;
        }
        for(let i=0;i<count;i++){
          const j=(i+count-1)%count,k=(i+1)%count,a=chords[j],b=chords[i];
          const turn=(a.z*b.x-b.z*a.x)*2/(a.len+b.len);
          const f=turn/a.len,g=turn/b.len;
          slope[j]+=f*(a.z*path[j].dz+a.x*path[j].dx);
          slope[k]+=g*(b.z*path[k].dz+b.x*path[k].dx);
          slope[i]-=f*(a.z*path[i].dz+a.x*path[i].dx)+g*(b.z*path[i].dz+b.x*path[i].dx);
        }
        for(let i=0;i<count;i++){
          const p=path[i],d=min(step,chords[i].len,chords[(i+count-1)%count].len);
          p.line=clamp(p.line-.1*d**3*slope[i]+.0007*(offset[i]-p.line),-4.72,4.72);
        }
      }
      for(const [m,,speed] of markers)if(speed){
        for(let j=-7;j<=7;j++)at(Math.round(m/step)+j).limit=speed/3.6+Math.abs(j)*.16;
      }
    }
    // Cap the speed at tighter parts of compound bends, then propagate it in both directions.
    if(bahrain){
      for(const p of path)p.limit=min(p.limit,Math.sqrt(21/max(.001,Math.abs(p.bend)-.0058)));
    }
    // Sweep backwards from each apex and account for the car's braking distance.
    for(let j=2*count-1;j>=0;j--){
      const p=at(j),v=at(j+1).limit;
      p.limit=min(p.limit,Math.sqrt(v*v+2*step*min(40,18+.34*v)));
    }
    for(let i=0;i<2*count;i++){
      const prev=at(i-1),p=at(i);
      p.limit=min(p.limit,Math.sqrt(prev.limit**2+2*step*14));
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
    // Visual advisory only. Build apexes once and use the same metre-based
    // braking zones in both renderers, including either side of the finish line.
    const corners=[];
    path.forEach((p,j)=>{
      if(p.limit<at(j-1).limit&&p.limit<=at(j+1).limit&&p.limit<87){
        corners.push({s:j*step,v:p.limit});
      }
    });
    function guideZones(g){
      const zones=[];
      const wet=g.rubber==='W'?1-.24*g.water:1-.48*g.water;
      const grip=wet*(1-.36*g.wear)*({S:1.04,H:.97,W:g.water<.35?.80:1}[g.rubber]||1);
      const base=16*grip*(g.abs?1:.69),aero=.00113+.004*grip*(g.abs?1:.69);
      let previous=0,exit=g.v;
      const current=((g.s%c.meters)+c.meters)%c.meters;
      const first=corners.findIndex(p=>p.s>=current);
      for(let j=0;j<corners.length;j++){
        const corner=corners[(j+max(first,0))%corners.length];
        const ahead=corner.s-current+(corner.s<current?c.meters:0);
        if(ahead>540)continue;
        const v=corner.v*Math.sqrt(grip);
        // Predict acceleration on the approach, never demand a speed change.
        const gain=g.brake&&!previous?0:Math.max(1,12-.13*exit);
        const speed=Math.max(exit,Math.min(89,Math.sqrt(exit*exit+2*gain*(ahead-previous))));
        previous=ahead;exit=Math.min(speed,v);
        if(speed<v+2.5)continue;
        const distance=Math.log((base+aero*speed*speed)/(base+aero*v*v))/(2*aero)+speed*.16;
        const end=g.s+ahead,start=end-distance;
        zones.push({warning:start-clamp(speed*.46,9,38),start,end});
      }
      return zones;
    }
    function guideColor(zones,s){
      let color=0;
      for(const zone of zones){
        if(s<zone.warning||s>zone.end)continue;
        if(s>=zone.start)return 2;
        color=1;
      }
      return color;
    }
    // The painted kerb and its green apron are hard surfaces.
    const curb=(j,d)=>d*at(j).bend>.002||d*at(j+Math.round(32/step)).bend<-.004||d*at(j-Math.round(36/step)).bend<-.004;
    const looseEdge=(s,x)=>curb(Math.floor(s/step),Math.sign(x))?8.6:6.8;
    // Approximate height profile shared by chassis attitude, road mesh and gravity.
    const rises=[[0,0],[510,-1.1],[1420,10.6],[1870,7.2],[2180,4.7],[2610,.5],
      [3140,.8],[3670,10.4],[3950,8.3],[4740,2.1],[c.meters,0]];
    function elevation(s){
      const u=((s%c.meters)+c.meters)%c.meters/c.meters;
      if(bahrain){
        const m=u*c.meters;
        let j=1;while(m>rises[j][0])j++;
        const [start,a]=rises[j-1],[end,b]=rises[j],f=(m-start)/(end-start);
        return a+(b-a)*f*f*(3-2*f);
      }
      const a=u*2*PI;
      switch(c.id){
        case 'be-1925':return 17*sin(a-.71)+6*cos(a*3)-12*Math.exp(-((u-.086)**2)/.00078);
        case 'jp-1962':return 4.7*sin(a)+2.4*sin(a*3);
        case 'nl-1948':return 2.2*sin(a*3);
        default:return 0;
      }
    }
    const slope=s=>(elevation(s+2)-elevation(s-2))/4;
    const outline=path.filter((_,j)=>j%3===0).map(p=>(p.x/scale).toFixed(2)+','+(-p.z/scale).toFixed(2)).join(' ');
    return {curb,slope,elevation,outline,looseEdge,path,pathScale:1/scale,sample,target,guideZones,guideColor,at,step,count,length:c.meters};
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
      for(;end<start+Math.ceil(256/step);end++){
        const a=at(end);
        if(a.dx*p.dx+a.dz*p.dz<.22&&end>start+3)break;
      }
      const rain=g.water>.16,zones=g.guide?track.guideZones(g):[];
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
          if(index===0&&id%Math.round(48/step)===0){
            const [x,y,k]=pa(side*12);box('#606a75',x,y,k*.17,-k*12);box('#fff',x-k,y-k*12,k*2,k*.95);
          }else if(index!==0&&id%4===0){
            const [x,y,k]=pa(side*15);
            tree(x,y,k,id);
          }
          const wall=(low,top,color)=>poly(color,...[pa(side*10,low),pa(side*10,top),pb(side*10,top),pb(side*10,low)].map(pt=>pt.slice(0,2)));
          if(id*step<72&&side===-1){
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
          const x=a.line,y=b.line,zone=track.guideColor(zones,i*step);
          poly(['#46ffe288','#ff9200ad','#fa1425c4'][zone],pa(x-.37,0),pa(x+.37,0),pb(y+.37,0),pb(y-.37,0));
          poly(['#a0ffeb','#ffb332','#ff4249'][zone],pa(x-.34,0),pb(y,0),pa(x+.34,0),project(sample(i*step+step*.67),.33*x+.67*y));
        }
      }
      for(const mark of g.skids){
        const ahead=(mark.s-g.s+count*step)%(count*step);
        if(ahead>(end-start)*step&&ahead<count*step-4)continue;
        const a=sample(mark.s),b=sample(mark.toS),w=mark.width/2;
        poly('#15151caa',project(a,mark.x-w),project(a,mark.x+w),project(b,mark.toX+w),project(b,mark.toX-w));
      }
      for(const f of g.debris){
        const q=Handling.debrisPose(f,g.elapsed),ahead=(q.s-g.s+count*step)%(count*step);
        if(ahead>(end-start)*step&&ahead<count*step-4)continue;
        const [x,y,k]=project(sample(q.s),q.x,q.height),r=k*f.size;
        poly('#12151b',[x-r/2,y],[x,y-r*.36],[x+r/2,y]);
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
        const w=.207,slot=(z>1?0:2)+(x>0?1:0);
        const bent=g.bentWheel===slot;
        if(bent){
          const [sx,sy]=v(x,r,z);
          ctx.save();ctx.translate(sx,sy);ctx.rotate(Math.sign(x)*.39);ctx.translate(-sx,-sy);
        }
        for(let j=0;j<10;j++){
          const point=(a,b)=>[x+a*w,r+r*cos(b*.29),z-r*sin(b*.29)];
          face(['#555d68','#404653','#343a44','#282e37','#222631','#1c1e26','#191c24','#131721','#10131a','#0d0e15'][j],point(-1,j),point(1,j),point(1,j+1),point(-1,j+1));
        }
        const coat=g.dirt[slot];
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
        if(bent)ctx.restore();
      }
      panel('#0006',-1.06,1.06,.02,-.24,4.55);
      panel('#0003',-1.14,1.14,.015,-.34,4.7);
      panel(dark,-1.08,1.08,.24,3.48,.57);
      if(g.damage.nose<.4)panel(accent,-1.08,1.08,.265,3.55,.085);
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
        if(g.damage.rear<.6)face(paint,[.61*d,.65,-.04],[.61*d,1.02,-.04],[.61*d,1.02,.52],[.61*d,.72,.57]);
      }
      if(g.damage.rear<.85){
        face(dark,[-.62,.65,0],[.62,.65,0],[.62,1,0],[-.62,1,0]);
        panel(paint,-.62,.62,1,0,.45);
        face(accent,[-.62,.65,0],[.62,.65,0],[.62,.69,0],[-.62,.69,0]);
        const [tx,ty]=v(0,.735,-.02);
        ctx.font='italic 900 '+(.275*F/base)+'px Arial';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('RFL',tx,ty);
      }
      for(let j=-4;j<=4;j++){
        const a=j*.116;
        face('#0a1018',[a,.08,-.09],[a+.03,.08,-.09],[a+.03,.23,-.09],[a,.23,-.09]);
      }
      for(const d of [-1,1]){
        face(accent,[.066*d,.69,1.15],[.19*d,.69,1.15],[.06*d,1.11,1.59],[.04*d,1.13,1.6]);
        for(const z of [.33,.47])panel('#101018',.37*d,.85*d,.4,z,.065);
      }
      const [lx,ly]=v(0,.31,0);
      for(let j=0;j<3&&g.damage.rear<.85;j++){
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
        const pace=min(1,g.v/86);
        ctx.strokeStyle='rgba(220,242,255,'+g.water*.44+')';ctx.lineWidth=1.1*scale;ctx.beginPath();
        for(let i=0;i<140;i++){
          const x=W*((i*.618+g.elapsed*.13)%1),y=H*((i*.221+g.elapsed*(1.3+i%3*.4))%1);
          ctx.moveTo(x,y);ctx.lineTo(x-3*scale+(x-W*.5)*pace*.066,y+H*.022+(y-horizon)*pace*.055);
        }
        ctx.stroke();
        // Lightweight lens droplets on devices without WebGL.
        for(let i=0;i<60*g.water;i++){
          const u=(g.elapsed*.42+i*.718)%1;
          const dx=(i*.5728%1)-.5,dy=(i*.3377%1)-.5;
          if(dx*dx+dy*dy<.052)continue;
          const x=W*(.5+dx*(1+pace*u*u*.42)),y=H*(.5+dy*(1+pace*u*u*.42)+(1-pace)*u*u*.16);
          const r=(1+i%4)*scale;
          ctx.globalAlpha=Math.sin(u*PI)*g.water;
          circle('#020a2033',x,y,r);circle('#ffffff9a',x-r*.26,y-r*.36,r*.29);
        }
        ctx.globalAlpha=1;
      }
    }
    return {draw,resize,fallback:true};
  }
  return {build,renderer,clamp};
})();
if(typeof module!=='undefined')module.exports=Track;

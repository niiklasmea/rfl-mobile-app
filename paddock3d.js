'use strict';
const Paddock3D=(()=>{
  const {PI,sin,cos,min,max,abs}=Math,TAU=PI*2;
  const T=window.THREE;
  function create(canvas,track,index,showroom=false){
    if(!T||!canvas.getContext('webgl2',{alpha:false,antialias:true}))return null;
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.055,1700);
    const add=(parent,o,x=0,y=0,z=0)=>{parent.add(o);o.position.set(x,y,z);return o};
    const group=(parent,...xyz)=>add(parent,new T.Group(),...xyz);
    const resources=new Set();
    function keep(x){resources.add(x);return x}
    const mat=(color,opts={})=>keep(new T.MeshStandardMaterial({color,roughness:.48,metalness:.22,...opts}));
    const flat=(color,opts={})=>keep(new T.MeshBasicMaterial({color,...opts}));
    const rubber=mat(0x17181c,{roughness:.79}),carbon=mat(0x151820),black=mat(0x090b0f),steel=mat(0x7f8994),glass=mat(0x19354a),white=mat(0xe4e9ed);
    const cube=keep(new T.BoxGeometry()),cylinder=keep(new T.CylinderGeometry(1,1,1,32));
    const mesh=(o,geo,m,x,y,z)=>add(o,new T.Mesh(keep(geo),m),x,y,z);
    function box(o,m,x,y,z,w,h,d){
      const b=mesh(o,cube,m,x,y,z);b.scale.set(w,h,d);return b;
    }
    function cyl(o,m,x,y,z,r,h,side=false){
      const b=mesh(o,cylinder,m,x,y,z);b.scale.set(r,h,r);if(side)b.rotation.z=PI/2;return b;
    }
    const vec=(x,y,z)=>new T.Vector3(x,y,z);
    function rod(o,m,a,b,r){
      const v=vec(...a),d=vec(...b).sub(v),c=cyl(o,m,...v.addScaledVector(d,.5).toArray(),r,d.length());
      c.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize());return c;
    }
    function tube(o,m,points,r){
      return mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),22,r,8,false),m,0,0,0);
    }
    function texture(w,h,paint,repeat=false){
      const el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'),w,h);
      const tex=keep(new T.CanvasTexture(el));tex.colorSpace=T.SRGBColorSpace;
      if(repeat){tex.wrapT=tex.wrapS=T.RepeatWrapping;tex.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy())}
      return tex;
    }
    const shadow=flat(0xffffff,{transparent:true,depthWrite:false,map:texture(128,128,c=>{
      const g=c.createRadialGradient(64,64,16,64,64,64);g.addColorStop(0,'#000e');g.addColorStop(.68,'#0008');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128);
    })});
    const logo=flat(0xffffff,{transparent:true,map:texture(512,110,c=>{
      c.font='italic 1000 112px Arial';c.fillStyle='white';c.textAlign='center';c.fillText('RFL',256,96);
    })});
    function plane(o,m,x,y,z,w,h,rx=0,ry=0){
      const b=mesh(o,new T.PlaneGeometry(w,h),m,x,y,z);b.rotation.set(rx,ry,0);return b;
    }
    const paintSets=Racing.teams.map(([name,color,accent],i)=>[
      mat(i===3?'#181c22':color,{metalness:.38,roughness:.27}),mat(i===3?color:accent,{metalness:.23,roughness:.25})
    ]);
    // Sections are [longitudinal position, half-width, lower edge, upper edge, lateral centre].
    function shell(o,m,sections){
      const vertices=[],faces=[],N=16;
      sections.forEach(([z,r,y,h,x=0],j)=>{
        for(let i=0;i<N;i++){
          const a=i*TAU/N,k=j*N+i,n=j*N+(i+1)%N;
          const sq=v=>Math.sign(v)*Math.pow(abs(v),.72);
          vertices.push(x+r*sq(cos(a)),(y+h)/2+(h-y)/2*sq(sin(a)),z);
          if(j)faces.push(k-N,n-N,k,k,n-N,n);
        }
      });
      const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geom.setIndex(faces);geom.computeVertexNormals();
      return mesh(o,geom,m,0,0,0);
    }
    const wheelRim=keep(new T.TorusGeometry(.23,.015,8,36));
    function createCar(id,detail){
      const o=group(scene),[paint,trim]=paintSets[id],wheels=[],turns=[],livery=[];
      const painted=obj=>{livery.push([obj,obj.material===paint?0:1]);return obj};
      plane(o,shadow,0,.026,0,3.8,8.3,-PI/2);
      box(o,carbon,0,.133,.16,1.63,.085,3.23);
      if(detail){
        painted(shell(o,paint,[[-2.85,.012,.2,.26],[-2.66,.14,.19,.32],[-1.42,.235,.38,.54],[-.65,.32,.27,.68],[.1,.38,.17,.76],[.58,.385,.14,.88],[1.32,.23,.17,.67],[1.92,.025,.25,.49]]));
        painted(shell(o,paint,[[.13,.027,.69,.78],[.38,.14,.61,1.045],[.55,.18,.55,1.055],[1.14,.135,.48,.89],[1.86,.034,.43,.69],[1.94,.008,.42,.49]]));
        box(o,black,0,.956,.374,.196,.12,.034);
        painted(box(o,trim,0,.33,-2.36,.06,.021,.64)).rotation.x=-.19;
        cyl(o,black,0,.735,-.075,.264,.05).scale.z=.39;
        const helmet=mesh(o,new T.SphereGeometry(.157,20,14),trim,0,.813,-.044);
        painted(helmet);cyl(o,glass,0,.847,-.047,.155,.066);
        tube(o,carbon,[[-.325,.78,.26],[-.33,.93,-.25],[0,.932,-.53],[.33,.93,-.25],[.325,.78,.26]],.027);
        rod(o,carbon,[0,.64,-.53],[0,.934,-.53],.023);
      }else{
        painted(shell(o,paint,[[-2.8,.07,.17,.27],[-.60,.31,.14,.67],[.42,.39,.17,.91],[1.73,.14,.13,.57]]));
        painted(box(o,trim,0,.82,.52,.22,.33,.53));
        box(o,carbon,0,.184,-2.62,1.91,.127,.48);
        for(const d of [-1,1]){
          painted(shell(o,paint,[[-.6,.18,.24,.46,d*.485],[-.23,.3,.16,.68,d*.53],[1.3,.16,.15,.38,d*.35]]));
          for(const z of [-1.69,1.68])box(o,carbon,d*.54,.367,z,.82,.065,.11);
        }
      }
      for(const d of [-1,1]){
        if(detail){
          painted(shell(o,paint,[[-.68,.04,.42,.53,d*.52],[-.52,.244,.25,.62,d*.56],[-.24,.279,.19,.65,d*.59],[.34,.265,.16,.56,d*.57],[1.07,.173,.18,.41,d*.412],[1.48,.021,.22,.33,d*.34]]));
          painted(tube(o,trim,[[d*.77,.56,-.49],[d*.848,.54,-.22],[d*.82,.46,.38],[d*.65,.34,.82],[d*.405,.31,1.3]],.026));
          painted(tube(o,trim,[[d*.13,.312,-2.64],[d*.236,.515,-1.47],[d*.298,.623,-.89],[d*.31,.667,-.57]],.012));
          box(o,black,d*.567,.46,-.537,.399,.126,.055);
          rod(o,carbon,[d*.33,.64,-.45],[d*.64,.77,-.49],.019);
          painted(box(o,paint,d*.634,.782,-.49,.195,.093,.083));
          box(o,glass,d*.634,.785,-.446,.17,.07,.009);
          for(let j=0;j<4;j++)box(o,carbon,d*.49,.14+j*.077,2.035,.035,.038,.46);
          for(let j=0;j<4;j++){
            const flap=box(o,j===2?trim:carbon,d*.535,.132+j*.05,-2.72+j*.102,.883,.033,.178);
            flap.rotation.x=-.23;flap.rotation.z=d*.064;if(j===2)painted(flap);
          }
          box(o,carbon,d*.962,.23,-2.557,.038,.296,.61);
          for(const z of [-1.69,1.68]){
            for(const dy of [.26,.47]){
              for(const dz of [-.35,.35])rod(o,carbon,[d*.15,dy,z+dz],[d*.824,.356,z],.019);
            }
          }
        }
        if(detail){
          const decal=plane(o,logo,d*.864,.43,.01,.98,.191,0,d*PI/2);decal.rotation.z=-d*.12;
          box(o,carbon,d*.81,.162,.26,.061,.14,1.94);
          for(let k=0;k<6;k++)box(o,carbon,d*(.673-k*.015),.535-k*.015,.49+k*.063,.195,.024,.035).rotation.z=-d*.38;
        }
        painted(box(o,paint,d*.605,.786,2.048,.043,.402,.58)).rotation.x=-.055;
        box(o,carbon,d*.171,.531,2,.04,.62,.096);
        for(const z of [-1.69,1.68]){
          const front=z<0,x=d*(front?.831:.803),w=front?.313:.392;
          const holder=group(o,x,.364,z),wheel=group(holder);
          if(front)turns.push(holder);wheels.push({wheel,front});
          cyl(wheel,rubber,0,0,0,.36,w,true);
          if(detail){
            for(const side of [-1,1]){
              const edge=mesh(wheel,new T.TorusGeometry(.316,.046,10,40),rubber,side*(w*.5-.027),0,0);
              edge.rotation.y=PI/2;
              const rim=mesh(wheel,wheelRim,steel,side*(w*.5+.014),0,0);rim.rotation.y=PI/2;
              cyl(wheel,black,side*(w*.5+.007),0,0,.225,.019,true);
              const ring=mesh(wheel,new T.TorusGeometry(.288,.008,6,40),white,side*(w*.5+.021),0,0);
              ring.rotation.y=PI/2;ring.name='compound';
              for(let i=0;i<6;i++)box(wheel,steel,side*(w*.5+.02),0,0,.008,.028,.394).rotation.x=i*PI/6;
              cyl(wheel,carbon,side*(w*.5+.026),0,0,.116,.012,true);
              cyl(wheel,trim,side*(w*.5+.034),0,0,.041,.016,true);
              for(let j=0;j<3;j++){
                const a=j*TAU/3;
                const m=box(wheel,white,side*(w*.5+.022),sin(a)*.308,cos(a)*.308,.006,.098,.017);m.rotation.x=-a;
              }
            }
          }
        }
      }
      box(o,carbon,0,.79,2.073,1.198,.214,.37).rotation.x=-.16;
      painted(box(o,trim,0,.94,2.13,1.22,.058,.381)).rotation.x=-.09;
      box(o,black,0,.229,2.005,1.332,.184,.415);
      const led=box(o,flat(0xff1712),0,.317,2.241,.106,.157,.046);
      if(detail){
        plane(o,logo,0,.807,2.293,.94,.198);
        plane(o,logo,0,.803,1.845,.98,.194,0,PI);
        for(let j=-5;j<=5;j++)box(o,carbon,j*.117,.158,2.22,.024,.185,.21);
        cyl(o,steel,0,.508,1.99,.081,.4).rotation.x=PI/2;
        cyl(o,black,0,.508,2.193,.067,.017).rotation.x=PI/2;
      }
      const rings=[];o.traverse(x=>{if(x.name==='compound')rings.push(x)});
      return {o,led,turns,wheels,rings,team:i=>livery.forEach(([obj,n])=>obj.material=paintSets[i][n])};
    }
    const sun=add(scene,new T.DirectionalLight(0xffebce,2.5),-45,68,35);
    const ambient=add(scene,new T.HemisphereLight(0xd4e8ff,0xb8a290,1.86));
    const car=createCar(0,true);
    const compound={S:flat(0xff2727),M:flat(0xffd020),H:white,W:flat(0x309cff)};
    let width=0,height=0,aspect,low=false;
    function resize(){
      width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
      aspect=width/height;
      renderer.setPixelRatio(min(devicePixelRatio||1,1.75,Math.sqrt((low?450000:1360000)/width/height)));
      renderer.setSize(width,height,false);
      camera.aspect=aspect;camera.fov=showroom?28:aspect<1?79:55;camera.updateProjectionMatrix();
    }
    function dispose(){
      resources.forEach(o=>o.dispose());resources.clear();renderer.dispose();renderer.forceContextLoss();
    }
    if(showroom){
      scene.background=new T.Color(0x11151c);
      const floor=plane(scene,mat(0x10131c,{metalness:.1,roughness:.72}),0,0,0,90,90,-PI/2);
      const softbox=add(scene,new T.PointLight(0xc0eaff,85,12),2,3.2,-2.6);
      add(scene,new T.DirectionalLight(0x96befd,2),-5,3,-7);
      const backdrop=mesh(scene,new T.CylinderGeometry(14,14,24,64,1,true),mat(0x181e2a,{side:T.BackSide}),0,8,0);
      for(const j of [0,1,2])box(scene,flat(0x9caabe),-5,.016,j*.42+2.7,30,.009,.044);
      return {resize,dispose,draw(i){
        resize();if(!width||!height)return;
        car.team(i);car.rings.forEach(r=>r.material=compound.H);softbox.color.set(Racing.teams[i][1]);
        car.turns.forEach(o=>o.rotation.y=-.12);
        camera.position.set(-6,2.38,-5.35).multiplyScalar(max(1,1.76/aspect));
        camera.lookAt(0,.47,-.15);renderer.render(scene,camera);
      }};
    }
    const {at,count,step,sample}=track,desert=[0,7,8,9].includes(index);
    const colors=['#d7ad84','#799258','#638753','#74994a','#96a55c','#699148','#557d45','#dabb91','#d4b992','#d3ac88'];
    scene.fog=new T.FogExp2(0xfde5cb,.0019);
    const sky=mesh(scene,new T.SphereGeometry(1300,42,18),keep(new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,uniforms:{direction:{value:vec(0,0,1)},wet:{value:0}},
      vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 v;uniform vec3 direction;uniform float wet;
      void main(){
        vec3 d=normalize(v);
        float h=pow(max(0.,d.y),.52),day=smoothstep(.02,.35,direction.y);
        vec3 horizon=mix(vec3(1.,.61,.39),vec3(.91,.935,.96),day);
        vec3 high=mix(vec3(.24,.31,.52),vec3(.14,.46,.83),day);
        vec3 col=mix(horizon,high,h);
        float r=distance(d,direction);
        col+=vec3(1.,.76,.36)*(.52*exp(-r*7.)+.92*(1.-smoothstep(.025,.028,r)));
        gl_FragColor=vec4(mix(col,mix(vec3(.71,.75,.8),vec3(.22,.31,.42),h),wet),1.);
      }`
    })),0,0,0);
    function noise(base,spread,grain){
      return texture(256,256,(c,w,h)=>{
        let seed=501;
        const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
        c.fillStyle=base;c.fillRect(0,0,w,h);
        for(let i=0;i<grain;i++){
          c.fillStyle=rand()>.5?'rgba(0,0,0,'+spread+')':'rgba(255,255,255,'+spread+')';
          c.fillRect(rand()*w,rand()*h,1+rand()*1.7,1+rand()*2);
        }
      },true);
    }
    const asphalt=mat(0xffffff,{map:noise('#45474d',.148,38000),roughness:.92,metalness:0});
    const ground=mat(0xffffff,{map:noise(colors[index],.18,20000),roughness:.95,metalness:0});
    ground.map.repeat.set(340,340);
    plane(scene,ground,0,-.17,0,5500,5500,-PI/2);
    const elevation=(s)=>{
      const u=((s%track.length)+track.length)%track.length/track.length;
      if(index===6)return 17*sin(u*TAU-.71)+6*cos(u*TAU*3)-12*Math.exp(-((u-.086)**2)/.00078);
      if(index===2)return 4.7*sin(u*TAU)+2.4*sin(u*TAU*3);
      if(index===4)return 2.2*sin(u*TAU*3);
      return 0;
    };
    if([2,4,6].includes(index))scene.children.at(-1).position.y=-42;
    const pos=(p,x,h=0)=>[p.x+p.dz*x,h,-p.z+p.dx*x];
    const stripe=(l,r,h,m,filter=()=>true,h2=h)=>{
      const v=[],uv=[],ids=[];
      for(let j=0;j<=count;j++){
        const p=at(j),y=elevation(j*step);
        v.push(...pos(p,l,h+y),...pos(p,r,h2+y));
        uv.push(0,j*step/6,1,j*step/9);
        if(j<count&&filter(j)){const k=j*2;ids.push(k,k+1,k+2,k+2,k+1,k+3)}
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(ids);geo.computeVertexNormals();m.side=T.DoubleSide;
      mesh(scene,geo,m,0,0,0);
    };
    stripe(-6.8,6.8,0,asphalt);
    const kerb=mat(0xcc242a),mark=mat(0xf8f8e9),concrete=mat(0xa6a7ab),turf=mat(0x278b81);
    const shoulder=mat(desert?0x93786b:0x507330);
    const rubberLine=flat(0x080809,{transparent:true,opacity:.115,depthWrite:false});
    for(const d of [-1,1]){
      const curb=j=>d*at(j).bend>.002||d*at(j+8).bend<-.004||d*at(j-9).bend<-.004;
      stripe(d*6.38,d*6.56,.017,mark);
      stripe(d*6.56,d*7.6,.022,mark,curb,.074);
      stripe(d*6.56,d*7.6,.031,kerb,j=>curb(j)&&j%2===0,.086);
      stripe(d*6.56,d*8.6,.002,turf,curb);
      stripe(d*6.67,d*12,-.036,shoulder);
      stripe(d*12,d*40,-.049,mat(colors[index]),undefined,-1);
      stripe(d*2,d*2.52,.012,rubberLine,j=>abs(at(j+9).bend)>.004);
      for(let k=0;k<2;k++){
        stripe(d*11.4,d*11.4,-.08,k?concrete:kerb,j=>((j>>2)&1)===k,1.05);
      }
    }
    function place(o,s,x,h=0,angle=0){
      const p=sample(s);
      o.position.set(...pos(p,x,h+elevation(s)));o.rotation.y=-Math.atan2(p.dx,p.dz)-angle;
      return o;
    }
    const instances=[];
    function block(m,s,x,y,w,h,d,tilt=0){
      const o=new T.Object3D();place(o,s,x,y);o.rotation.z=tilt;o.scale.set(w,h,d);o.updateMatrix();instances.push([m,o.matrix]);
    }
    const pitSide=1;
    const edge=mat(0x47535d),screen=mat(0x27404f);
    const endPit=min(index===0?62:126,track.path.findIndex(p=>abs(p.bend)>.008)*step-27);
    for(let i=-100;i<endPit;i+=9){
      block(concrete,i,pitSide*19,3.8,12,7.6,9.12);
      block(screen,i,pitSide*12.89,5.75,.3,2,8.5);
      block(edge,i,pitSide*12.93,2,.37,3.4,7.05);
      block(white,i,pitSide*18,7.84,14,.45,9.14);
      block(carbon,i,-19,4,14,.6,9.15,-.48);
      for(let k=0;k<6;k++)block(k%2?edge:kerb,i,-14-k*1.76,1.69+k*.91,1.75,.87,8.98);
      block(white,i,-20,11.44,17,.4,9.08,-.085);
      block(steel,i,-24.3,5.8,.4,11.6,.4);
      for(let j=0;j<20;j++){
        const k=j%5;
        block([white,carbon,steel,edge,kerb][Math.abs(i*3+j*13)%5],i+(j%4-1.5)*1.8,-14-k*1.76,2.4+k*.91,.42,.6,.55);
      }
    }
    if(index===0){
      const tower=place(group(scene),185,32);
      cyl(tower,concrete,0,17,0,7.4,34);
      const light=flat(0xffcf84);
      for(let j=0;j<8;j++){
        cyl(tower,glass,0,5+j*4,0,9+j*.27,3.52);
        cyl(tower,white,0,6.86+j*4,0,10.05+j*.27,.42);
        cyl(tower,light,0,6.48+j*4,0,10.03+j*.27,.22);
      }
      for(let j=0;j<14;j++)mesh(tower,new T.ConeGeometry(2.75,4,6),white,10*cos(j*TAU/14),37,10*sin(j*TAU/14));
      cyl(tower,steel,0,41,0,.13,15);box(tower,kerb,2.4,47,0,5,2.5,.1);
    }
    for(let k=0;k<23;k++){
      const s=(11-k)*8,x=k%2?-2.45:2.45;
      block(mark,s+2.99,x,.02,2.73,.02,.14);
      for(const d of [-1,1])block(mark,s+2.46,x+d*1.33,.02,.086,.02,1.15);
    }
    for(let i=-13;i<13;i++)for(let j=0;j<2;j++)block((i+j)%2?mark:black,8+j*.5,i*.5+.25,.03,.5,.024,.5);
    for(const d of [-1,1])block(edge,32,d*10,3.7,.45,7.4,.42);
    block(carbon,32,0,7.5,20.55,2.28,.6);block(kerb,32,0,6.4,20.55,.14,.63);
    place(plane(scene,logo,0,0,0,10,2.12),31.665,0,7.5);
    const lamps=flat(0xffefa8);
    for(let j=0;j<count;j+=12){
      const s=j*step;
      for(const d of [-1,1]){
        if(abs(at(j).bend)>.024)continue;
        if(desert||j%36===0){
          block(steel,s,d*11.9,6.8,.138,13.6,.138);
          block(edge,s,d*11.9,13.84,2.48,1.25,.25);
          for(let k=0;k<2;k++)block(lamps,s-.15,d*11.9,13.64+k*.52,2.32,.34,.045);
        }
      }
    }
    // Braking boards are placed once per approach, relative to the measured bend.
    const boards=[];
    let previous=-200;
    for(let i=0;i<count;i++){
      const bend=at(i).bend;
      if(Math.abs(bend)<.012||i*step-previous<245)continue;
      previous=i*step;
      for(const meters of [150,100,50]){
        const s=i*step-meters,d=bend>0?-1:1;
        if(Math.abs(sample(s).bend)>.004)continue;
        if(!boards[meters])boards[meters]=flat(0xffffff,{map:texture(128,80,c=>{
          c.fillStyle='#eee';c.fillRect(0,0,128,80);c.fillStyle='#10141d';c.font='bold 59px Arial';c.textAlign='center';c.fillText(String(meters),64,60);
        })});
        place(plane(scene,boards[meters],0,0,0,2.1,1.3),s,d*9.9,1.9);
        block(steel,s,d*9.9,.68,.08,1.36,.08);
      }
    }
    const batches=new Map();
    for(const item of instances){
      if(!batches.has(item[0]))batches.set(item[0],[]);
      batches.get(item[0]).push(item);
    }
    for(const [m,matrices] of batches){
      const set=add(scene,new T.InstancedMesh(cube,m,matrices.length));keep(set);
      matrices.forEach(([,matrix],i)=>set.setMatrixAt(i,matrix));
    }
    if(!desert){
      const trees=add(scene,new T.InstancedMesh(keep(new T.ConeGeometry(1,1,7)),mat(0x28633a),420));keep(trees);
      for(let j=0;j<420;j++){
        const s=(j/420)*track.length,x=(j%2?-1:1)*(22+13*sin(j*14.19)**2);
        const o=place(new T.Object3D(),s,x,2.6);
        o.scale.set(2,7+2*sin(j),2);o.updateMatrix();trees.setMatrixAt(j,o.matrix);
      }
    }
    const line=add(scene,new T.InstancedMesh(cube,flat(0xffffff),55));keep(line);line.frustumCulled=false;
    const tmp=new T.Object3D(),teal=new T.Color(0x04ffba),red=new T.Color(0xff3619),yellow=new T.Color(0xffd024);
    function guide(g){
      line.visible=g.guide;if(!g.guide)return;
      for(let j=0;j<55;j++){
        const s=(Math.floor(g.s/3)+j)*3,p=sample(s);
        const x=Track.clamp(105*p.bend-104*sample(s+42).bend,-3.84,3.84);
        place(tmp,s,x,.085);tmp.scale.set(.47,.042,2.05);tmp.updateMatrix();
        line.setMatrixAt(j,tmp.matrix);
        const diff=g.v-track.target(s)*(1-.24*g.water);
        line.setColorAt(j,diff>2?red:diff>-5?yellow:teal);
      }
      line.instanceMatrix.needsUpdate=line.instanceColor.needsUpdate=true;
    }
    const opponents=[];
    function opponent(id){
      const car=createCar(id,false);
      // Batch each distant rival into a single draw without changing the local car geometry.
      car.o.updateMatrixWorld(true);
      const positions=[],normals=[],colors=[];
      car.o.traverse(obj=>{
        if(!obj.geometry||obj.material===shadow)return;
        const geo=obj.geometry,p=geo.attributes.position,n=geo.attributes.normal;
        const normal=new T.Matrix3().getNormalMatrix(obj.matrixWorld),v=vec();
        for(let j=0;j<(geo.index?.count||p.count);j++){
          const i=geo.index?geo.index.getX(j):j;
          v.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld);positions.push(v.x,v.y,v.z);
          v.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();normals.push(v.x,v.y,v.z);
          colors.push(...obj.material.color.toArray());
        }
      });
      scene.remove(car.o);
      const geo=new T.BufferGeometry();
      for(const [name,data] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
      return geo;
    }
    const rivalMat=mat(0xffffff,{vertexColors:true}),models=[];
    const drops=new Float32Array(400*3);
    const rainGeo=keep(new T.BufferGeometry());rainGeo.setAttribute('position',new T.BufferAttribute(drops,3));
    const rain=add(scene,new T.LineSegments(rainGeo,keep(new T.LineBasicMaterial({color:0xc2e1ff,transparent:true,opacity:.62}))));
    rain.frustumCulled=false;
    const damp=new T.Color(0x9ca8b6),clear=new T.Color(0xffe6cc);
    function weather(g){
      const dir=sky.material.uniforms.direction.value;
      const a=.39+g.elapsed*.002;
      dir.set(sin(a),.2+.08*sin(g.elapsed*.006),-cos(a)).normalize();
      sky.material.uniforms.wet.value=g.water;
      sun.position.copy(dir).multiplyScalar(90);sun.intensity=2.65*(1-.83*g.water);
      scene.fog.color.copy(clear).lerp(damp,g.water);
      scene.fog.density=.00185+g.water*.0022;
      asphalt.roughness=.91-.7*g.water;
      rain.visible=g.water>.08;
      if(rain.visible){
        for(let i=0;i<200;i++){
          const f=i*6;
          drops[f]=camera.position.x+sin(i*3.4)*7;
          drops[f+1]=(i*.137-g.elapsed*15%9+9)%9+camera.position.y-4;
          drops[f+2]=camera.position.z+cos(i*13.72)*7;
          drops[f+3]=drops[f]+.042;drops[f+4]=drops[f+1]-.42;drops[f+5]=drops[f+2];
        }
        rain.material.opacity=g.water*.7;rainGeo.attributes.position.needsUpdate=true;
      }
    }
    let frames=0,stamp=0;
    function draw(g){
      if(!width&&!height)resize();
      if(!width||!height)return;
      if(++frames===1)stamp=performance.now();
      if(frames===36&&!low&&performance.now()-stamp>1480){low=true;resize()}
      const angle=Math.atan2(sample(g.s).dx,sample(g.s).dz);
      const gradient=(elevation(g.s+2)-elevation(g.s-2))/4;
      const cockpit=g.view==='cockpit';
      place(car.o,g.s,g.x,.045,g.yaw);
      car.o.rotation.order='YXZ';car.o.rotation.x=Math.atan(gradient);car.o.rotation.z=-g.turn*.013;
      car.team(g.teamIndex);car.turns.forEach(o=>o.rotation.y=-g.wheelAngle);
      car.wheels.forEach(({wheel,front})=>wheel.rotation.x=-(front?g.frontSpin:g.rearSpin));
      car.rings.forEach(r=>r.material=compound[g.rubber]);
      car.led.material.color.set(g.brake||g.water>.15?0xff2016:0x660d0a);
      const dir=angle+g.yaw*(cockpit?.95:.63);
      const ahead=vec(sin(dir),gradient,-cos(dir));
      const cam=cockpit?.44:-max(6.15,3.8/aspect);
      camera.position.copy(car.o.position).addScaledVector(ahead,cam);
      camera.position.y+=cockpit?1.04:2.55+max(0,1-aspect)*1.3;
      const target=camera.position.clone().addScaledVector(ahead,12);
      target.y-=cockpit?1.54:2.95;
      camera.lookAt(target);sky.position.copy(camera.position);
      guide(g);weather(g);
      for(const a of g.field){
        if(!opponents[a.id]){
          const geo=models[a.teamIndex]??=opponent(a.teamIndex);
          opponents[a.id]=mesh(scene,geo,rivalMat,0,0,0);
          plane(opponents[a.id],shadow,0,-.015,0,3.8,8.3,-PI/2);
        }
        const obj=opponents[a.id];
        const diff=((a.s-g.s)%track.length+track.length*1.5)%track.length-track.length*.5;
        obj.visible=diff>cam-2&&diff<255&&a.s<g.laps*track.length;
        if(obj.visible){
          place(obj,a.s,a.x,.063);obj.rotation.order='YXZ';
          obj.rotation.x=Math.atan((elevation(a.s+2)-elevation(a.s-2))/4);
        }
      }
      renderer.render(scene,camera);
    }
    return {resize,draw,dispose};
  }
  return {create};
})();
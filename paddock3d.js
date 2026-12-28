'use strict';
const Paddock3D=(()=>{
  const {PI,sin,cos,min,max,abs}=Math,TAU=PI*2;
  const T=window.THREE;
  function create(canvas,track,index,showroom=false){
    if(!T||!canvas.getContext('webgl2',{alpha:showroom,antialias:true}))return null;
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:showroom,powerPreference:'high-performance'});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.055,1700);
    const add=(parent,o,x=0,y=0,z=0)=>{parent.add(o);o.position.set(x,y,z);return o};
    const group=(parent,...xyz)=>add(parent,new T.Group(),...xyz);
    const resources=new Set();
    function keep(x){resources.add(x);return x}
    const mat=(color,opts={})=>keep(new T.MeshStandardMaterial({color,roughness:.48,metalness:.22,...opts}));
    const flat=(color,opts={})=>keep(new T.MeshBasicMaterial({color,...opts}));
    const rubber=mat(0x151619,{roughness:.79}),carbon=mat(0x0d1117,{roughness:.43,metalness:.15,envMapIntensity:.28}),black=mat(0x090b0f),steel=mat(0x7f8994),glass=mat(0x19354a),white=mat(0xe4e9ed);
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
    // Glossy surfaces reflect a procedurally lit pit canopy.
    const environment=texture(512,256,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,0,h);
      [[0,'#677c97'],[.36,'#dfecfc'],[.47,'#ffffff'],[.52,'#465060'],[.8,'#202027'],[1,'#111319']].forEach(([x,col])=>grad.addColorStop(x,col));
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let j=0;j<20;j++){c.fillStyle=j%3?'#242935':'#fbfcff';c.fillRect(j*26,106,17,32)}
      c.fillStyle='white';c.fillRect(0,61,w,13);
    });
    environment.mapping=T.EquirectangularReflectionMapping;
    scene.environment=environment;
    const paintSets=Liveries.specs.map(({body,trim})=>[
      mat(body,{metalness:.37,roughness:.23,envMapIntensity:1.04}),mat(trim,{metalness:.23,roughness:.25,side:T.DoubleSide})
    ]);
    const kits=[];
    const kit=i=>kits[i]??=Liveries.create(i,texture,mat);
    // Duplicate the top and bottom seam to give both sides readable markings.
    function shell(o,m,sections,part){
      const vertices=[],faces=[],uv=[],N=part?18:8;
      const start=sections[0][0],length=sections.at(-1)[0]-start;
      for(const d of [-1,1]){
        sections.forEach(([z,r,y,h,x=0],j)=>{
          for(let i=0;i<=N;i++){
            const angle=PI*(i/N-.5),k=vertices.length/3,prev=k-N-1;
            const sq=v=>Math.sign(v)*Math.pow(abs(v),.72);
            const sx=d*sq(cos(angle)),sy=sq(sin(angle)),u=(z-start)/length;
            vertices.push(x+r*sx,(y+h)/2+(h-y)/2*sy,z);
            if(part==='nose')uv.push(.5-.5*sx,u);
            else uv.push(d<0?u:1-u,.5+.5*sy);
            if(j&&i){
              if(d>0)faces.push(prev-1,prev,k-1,k-1,prev,k);
              else faces.push(prev-1,k-1,prev,k-1,k,prev);
            }
          }
        });
      }
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geom.setIndex(faces);geom.computeVertexNormals();
      const obj=mesh(o,geom,m,0,0,0);obj.userData.part=part;return obj;
    }
    const radials=Liveries.specs.map(({rear,trim})=>flat(0xffffff,{transparent:true,map:texture(512,128,(c,w,h)=>{
      c.fillStyle=trim;c.fillRect(10,110,w-20,5);
      c.fillStyle='white';c.textAlign='center';c.font='italic 900 78px Arial';c.fillText(rear,w/2,91,w-22);
    })}));
    const sidewall=flat(0xffffff,{transparent:true,map:texture(512,512,c=>{
      c.translate(256,256);
      c.font='900 italic 31px Arial';c.textAlign='center';c.fillStyle='#eee';
      for(const word of ['PIRELLI','P ZERO']){
        c.rotate(PI);c.save();c.rotate(-(word.length-1)*.056);
        for(const letter of word){c.fillText(letter,0,-203);c.rotate(.112)}
        c.restore();
      }
    })});
    const graphite=mat(0x262b34,{metalness:.81,roughness:.25});
    const wheelRim=keep(new T.TorusGeometry(.23,.009,8,36));
    const dirtMap=!showroom&&texture(512,128,(c,w,h)=>{
      for(let j=0;j<2800;j++){
        c.fillStyle=['#a28354c4','#d4b68cbd','#645032d4','#84693b99'][j%4];
        const r=Math.random()**3*6+.5;
        c.fillRect(Math.random()*w,Math.random()*h,r*2,r);
      }
    });
    // Rounded slick shoulders and subtle circumferential abrasion. The tread rotates with the hub.
    const tread=texture(512,128,(c,w,h)=>{
      let seed=365;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
      const grad=c.createLinearGradient(0,0,0,h);
      [[0,'#0c0c10'],[.11,'#17171b'],[.21,'#2d2b2c'],[.43,'#242325'],[.76,'#2c2a2a'],[.89,'#181619'],[1,'#0d0e10']].forEach(([t,col])=>grad.addColorStop(t,col));
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let j=0;j<3200;j++){
        c.fillStyle=j%4?'#0404073a':'#d0cfc819';
        c.fillRect(rand()*w,rand()*h,rand()*14,.6+rand());
      }
      for(let y=21;y<109;y+=6){
        c.fillStyle=y%5?'#13121353':'#b4b1a720';c.fillRect(0,y,w,.9);
      }
    },true);
    const slick=mat(0xffffff,{map:tread,roughness:.65,metalness:.035,envMapIntensity:.22});
    const tyres=[.313,.392].map(w=>keep(new T.LatheGeometry([
      [.194,-.50],[.276,-.54],[.322,-.52],[.348,-.47],[.356,-.42],[.36,-.35],
      [.361,0],[.36,.35],[.356,.42],[.348,.47],[.322,.52],[.276,.54],[.194,.50]
    ].map(([x,y])=>new T.Vector2(x,y*w)),52)));
    const rivalTyres=[.313,.392].map(w=>keep(new T.LatheGeometry([
      [.01,-.48],[.29,-.5],[.344,-.47],[.36,-.36],[.36,.36],[.344,.47],[.29,.5],[.01,.48]
    ].map(([x,y])=>new T.Vector2(x,y*w)),24)));
    const weave=texture(64,64,c=>{
      c.fillStyle='#101216';c.fillRect(0,0,64,64);
      for(let x=0;x<8;x++)for(let y=0;y<8;y++){
        c.fillStyle=(x+y)%2?'#171a1f':'#080a0c';c.fillRect(x*8,y*8,7,8);
      }
    },true);
    weave.repeat.set(8,3);weave.rotation=.52;
    const aeroSkin=mat(0xffffff,{map:weave,metalness:.37,roughness:.32,side:T.DoubleSide});
    // A swept, cambered multielement wing spans each side of the nose.
    function frontWing(o,d,k,trim){
      const v=[],uv=[],faces=[];
      for(let j=0;j<=16;j++){
        const fraction=j/16,taper=sin(PI*fraction);
        for(let i=0;i<5;i++){
          const u=i/4,q=v.length/3;
          const x=d*(fraction-.5);
          const z=(u-.5)*(.17+.023*taper)+.075*(1-fraction)**2+.037*taper;
          const y=.031*taper-.018*cos(PI*fraction*2)+.022*sin(PI*u)+.014*(.5-u);
          v.push(x,y,z);uv.push(fraction,u);
          if(i&&j)faces.push(q-6,q-5,q,q-6,q,q-1);
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(faces);geo.computeVertexNormals();
      const f=mesh(o,geo,k===2?trim:aeroSkin,d*.535,.129+k*.048,-2.745+k*.112);
      f.scale.x=.883;f.rotation.z=d*.064;
      return f;
    }
    const halfMirror=keep(new T.SphereGeometry(1,16,10));
    const chrome=mat(0x929dab,{metalness:.91,roughness:.17});
    const smokeGlass=mat(0x142334,{metalness:.58,roughness:.098,envMapIntensity:1.55});
    const ledMesh=flat(0xc41c0e,{map:texture(96,128,(c,w,h)=>{
      c.fillStyle='#220309';c.fillRect(0,0,w,h);
      for(let y=14;y<h;y+=20)for(let x=17;x<w;x+=20){
        c.fillStyle='#fff9e9';c.beginPath();c.arc(x,y,7.8,0,TAU);c.fill();
      }
    })});
    const brakeGlow=keep(new T.SpriteMaterial({map:texture(96,96,c=>{
      const g=c.createRadialGradient(48,48,1,48,48,47);
      g.addColorStop(0,'#ffb588ff');g.addColorStop(.24,'#ff3018a0');g.addColorStop(1,'#ff191200');
      c.fillStyle=g;c.fillRect(0,0,96,96);
    }),depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
    function wingPlate(o,d){
      const shape=new T.Shape();
      shape.moveTo(-.32,0);shape.lineTo(.266,0);shape.lineTo(.266,.244);
      shape.bezierCurveTo(.12,.25,-.04,.216,-.14,.134);shape.lineTo(-.32,.043);shape.closePath();
      const part=mesh(o,new T.ExtrudeGeometry(shape,{depth:.014,bevelSegments:2,bevelSize:.007,bevelThickness:.004}),carbon,d*.948,.091,-2.548);
      part.rotation.y=-PI/2;return part;
    }
    const haloRadius=.059,pillarRadius=.053;
    function createCar(id,detail){
      const o=group(scene),[paint,trim]=paintSets[id],wheels=[],turns=[],livery=[],badges=[],aero=[],noseParts=[];
      const wraps=[],cockpitParts=[],damageParts=[];
      const removable=(obj,part,limit)=>{
        if(detail)damageParts.push({obj,part,limit});
        return obj;
      };
      const wrap=(obj,part)=>{wraps.push([obj,part]);return obj};
      const painted=obj=>{
        if(obj.userData.part)return wrap(obj,obj.userData.part);
        livery.push([obj,obj.material===paint?0:1]);return obj;
      };
      if(detail){
        for(const z of [-1.69,1.68])for(const x of [-.823,.823])plane(o,shadow,x,.012,z,.8,1.18,-PI/2);
      }
      plane(o,shadow,0,.026,0,3.8,8.3,-PI/2);
      box(o,carbon,0,.133,.366,1.58,.056,2.77);
      if(detail){
        for(const d of [-1,1]){
          for(let fin=0;fin<3;fin++){
            const floor=box(o,graphite,d*(.63+fin*.09),.18,-.734,.018,.132,.52);
            floor.rotation.y=d*(.42-fin*.085);
          }
          tube(o,carbon,[[0,.133,-1.69],[d*.30,.129,-1.3],[d*.6,.129,-1.015],[d*.78,.129,-.74]],.024);
        }
      }
      if(detail){
        painted(shell(o,paint,[[-2.85,.012,.2,.26],[-2.79,.084,.19,.3],[-2.66,.14,.19,.32],[-2.22,.16,.28,.395],[-1.42,.235,.38,.54],[-.96,.28,.344,.625],[-.65,.32,.27,.68],[.1,.38,.17,.76],[.58,.385,.14,.88],[1.32,.23,.17,.67],[1.92,.025,.25,.49]],'nose'));
        aero.push(painted(shell(o,paint,[[.13,.027,.69,.78],[.38,.14,.61,1.055],[.55,.18,.55,1.066],[1.14,.135,.48,.951],[1.86,.034,.43,.765],[1.94,.008,.42,.49]],'fin')));
        cyl(o,black,0,.95,.37,.09,.16).rotation.x=PI/2;
        mesh(o,new T.TorusGeometry(.081,.012,8,24),carbon,0,.952,.29);
        rod(o,carbon,[0,1.024,.475],[0,1.116,.485],.024);
        box(o,carbon,0,1.116,.49,.332,.038,.06);
        for(const d of [-1,1])painted(box(o,trim,.153*d,1.116,.49,.025,.04,.064));
        for(const y of [.775,.895])cyl(o,white,0,y,-.045,.141,.013);
        for(const z of [-1.34,-1.15])rod(o,graphite,[0,.55,z],[0,.65,z-.016],.006);
        cyl(o,black,0,.735,-.075,.264,.05).scale.z=.39;
        const helmet=mesh(o,new T.SphereGeometry(.157,20,14),trim,0,.813,-.044);
        painted(helmet);
        const halo=tube(o,carbon,[[-.325,.78,.26],[-.33,.93,-.25],[0,.932,-.53],[.33,.93,-.25],[.325,.78,.26]],haloRadius);
        const pillar=rod(o,carbon,[0,.64,-.53],[0,.934,-.53],pillarRadius);
        cockpitParts.push(halo,pillar);
        const visor=mesh(o,halfMirror,smokeGlass,0,.844,-.088);visor.scale.set(.159,.066,.148);
        for(const y of [.804,.885]){
          const band=mesh(o,new T.TorusGeometry(.137,.008,6,36),chrome,0,y,-.066);
          band.rotation.x=PI/2;
        }
        for(const d of [-1,1]){
          painted(tube(o,paint,[[d*.046,.96,-.065],[d*.091,.935,-.108],[d*.125,.91,-.115]],.014));
          painted(tube(o,paint,[[d*.041,.955,.023],[d*.073,.94,.045],[d*.106,.905,.054]],.01));
          tube(o,chrome,[[d*.011,1.043,.39],[d*.082,1.011,.347],[d*.09,.951,.318],[d*.064,.886,.33]],.006);
        }
      }else{
        painted(shell(o,paint,[[-2.8,.07,.17,.27],[-.60,.31,.14,.67],[.42,.39,.17,.91],[1.73,.14,.13,.57]]));
        shell(o,mat([0,2,9].includes(id)?0x11151c:id===1?0xffffff:Liveries.specs[id].body),[[.13,.027,.69,.78],[.38,.14,.61,1.045],[.55,.18,.55,1.055],[1.84,.041,.44,.49]]);
        mesh(o,new T.SphereGeometry(.154,10,7),trim,0,.807,-.064);
        box(o,glass,0,.84,-.17,.23,.058,.103);
        box(o,black,0,.946,.375,.182,.113,.044);
        box(o,carbon,0,1.085,.49,.332,.048,.065);
        rod(o,carbon,[0,.64,-.53],[0,.934,-.53],pillarRadius);
        for(const d of [-1,1]){
          rod(o,carbon,[0,.934,-.53],[d*.328,.924,-.24],haloRadius);
          rod(o,carbon,[d*.328,.924,-.24],[d*.301,.767,.28],haloRadius);
          rod(o,carbon,[d*.33,.64,-.45],[d*.64,.77,-.49],.019);
          painted(box(o,paint,d*.634,.782,-.49,.195,.093,.083));
          painted(box(o,trim,d*.55,.21,-2.62,.82,.04,.16));
          box(o,carbon,d*.962,.2,-2.557,.038,.21,.56);
          painted(box(o,trim,d*.814,.452,-.209,.011,.033,.58)).rotation.x=.1;
        }
        cyl(o,steel,0,.508,1.99,.081,.4).rotation.x=PI/2;
        cyl(o,black,0,.508,2.193,.067,.017).rotation.x=PI/2;
        for(let j=-4;j<=4;j++)box(o,carbon,j*.135,.157,2.22,.024,.185,.21);
        box(o,carbon,0,.184,-2.62,1.91,.127,.48);
        for(const d of [-1,1]){
          painted(shell(o,paint,[[-.6,.18,.24,.46,d*.485],[-.23,.3,.16,.68,d*.53],[1.3,.16,.15,.38,d*.35]]));
          for(const z of [-1.69,1.68])box(o,carbon,d*.54,.367,z,.82,.065,.11);
        }
      }
      for(const d of [-1,1]){
        if(detail){
          // Deep intake, undercut and three curved carbon vanes.
          for(let k=0;k<3;k++){
            const rib=tube(o,k===1?trim:carbon,[[d*.76,.19+k*.031,-.64],[d*.875,.15+k*.053,-.32],[d*.867,.155+k*.056,.44],[d*.794,.146+k*.052,1.32]],.012);
            if(k===1)painted(rib);
            removable(rib,d>0?'right':'left',.18+.16*k);
          }
          for(let k=0;k<3;k++){
            const fin=box(o,carbon,d*.848,.23,.94+k*.133,.018,.17,.126);fin.rotation.x=-.48;
            removable(fin,d>0?'right':'left',.1+.1*k);
          }
          tube(o,steel,[[d*.195,.664,-.8],[d*.265,.684,-.69],[d*.348,.7,-.28],[d*.345,.78,.23]],.012);
          const upper=painted(tube(o,trim,[[d*.335,.75,.23],[d*.253,.826,.46],[d*.183,.85,.85],[d*.115,.79,1.15]],.018));
          tube(o,carbon,[[d*.102,.96,.4],[d*.154,.935,.51],[d*.144,.91,.89],[d*.052,.84,1.38]],.024);
          for(let j=0;j<3;j++)box(o,graphite,d*.552,.43+j*.032,-.671,.307,.007,.015);
          for(let j=0;j<3;j++)removable(box(o,carbon,d*.893,.18+.063*j,-2.62+j*.087,.018,.075,.36),'nose',d>0?.48:.23).rotation.z=d*.29;
          const scoop=box(o,carbon,d*.68,.56,1.2,.09,.14,.12);scoop.rotation.z=-d*.24;
          painted(shell(o,paint,[[-.68,.04,.42,.53,d*.52],[-.58,.22,.33,.62,d*.56],[-.42,.268,.24,.64,d*.565],[-.24,.279,.19,.65,d*.59],[.18,.276,.16,.611,d*.58],[.45,.256,.17,.565,d*.56],[.74,.215,.18,.52,d*.505],[1.07,.173,.18,.41,d*.412],[1.48,.021,.22,.33,d*.34]],'pod'));
          for(let k=0;k<6;k++)box(o,graphite,d*.528,.617-k*.005,-.19+k*.061,.159,.008,.024).rotation.z=-d*.19;
          painted(tube(o,trim,[[d*.13,.312,-2.64],[d*.236,.515,-1.47],[d*.298,.623,-.89],[d*.31,.667,-.57]],.012));
          box(o,black,d*.554,.466,-.634,.375,.104,.057);
          painted(tube(o,paint,[[d*.353,.497,-.647],[d*.526,.543,-.68],[d*.755,.516,-.604]],.021));
          rod(o,carbon,[d*.33,.64,-.45],[d*.64,.77,-.49],.019);
          const side=d>0?'right':'left',mirrorStart=o.children.length;
          const mirror=painted(mesh(o,halfMirror,paint,d*.634,.785,-.49));
          mirror.scale.set(.123,.049,.062);
          box(o,graphite,d*.634,.785,-.45,.196,.075,.025);
          box(o,smokeGlass,d*.634,.785,-.435,.183,.062,.007);
          rod(o,carbon,[d*.608,.756,-.5],[d*.696,.56,-.56],.008);
          for(const obj of o.children.slice(mirrorStart-1))removable(obj,side,.31);
          for(let j=0;j<4;j++)box(o,carbon,d*.49,.14+j*.077,2.035,.035,.038,.46);
          for(let j=0;j<4;j++){
            const flap=frontWing(o,d,j,trim);
            noseParts.push(flap);if(j===2)painted(flap);
          }
          const edgeLimit=d>0?.48:.23;
          removable(wingPlate(o,d),'nose',edgeLimit);
          removable(wrap(plane(o,carbon,d*.969,.192,-2.492,.354,.105,0,d*PI/2),'wing'),'nose',edgeLimit);
          removable(painted(tube(o,trim,[[d*.953,.137,-2.86],[d*.953,.266,-2.633],[d*.953,.342,-2.29]],.008)),'nose',edgeLimit);
          for(const z of [-1.69,1.68]){
            for(const dy of [.26,.47]){
              for(const dz of [-.35,.35])rod(o,carbon,[d*.15,dy,z+dz],[d*.824,.356,z],.019);
            }
          }
        }
        if(detail){
          box(o,carbon,d*.81,.162,.26,.061,.14,1.94);
          for(let k=0;k<6;k++)box(o,carbon,d*(.673-k*.015),.535-k*.015,.49+k*.063,.195,.024,.035).rotation.z=-d*.38;
        }
        removable(box(o,carbon,d*.605,.786,2.048,.043,.402,.58),'rear',d>0?.24:.58).rotation.x=-.055;
        box(o,carbon,d*.171,.531,2,.04,.62,.096);
        for(const z of [-1.69,1.68]){
          const front=z<0,x=d*(front?.831:.803),w=front?.313:.392;
          const holder=group(o,x,.364,z),wheel=group(holder);
          if(front)turns.push(holder);
          const data={wheel,front,slot:(front?0:2)+(d>0?1:0)};wheels.push(data);
          if(detail&&!showroom){
            const soil=mat(0xffffff,{map:dirtMap,transparent:true,depthWrite:false,roughness:1,metalness:0});
            data.coat=mesh(wheel,new T.CylinderGeometry(.363,.363,w,40,1,true),soil);
            data.coat.rotation.z=PI/2;
          }
          if(detail)mesh(wheel,tyres[front?0:1],slick,0,0,0).rotation.z=PI/2;
          else mesh(wheel,rivalTyres[front?0:1],rubber,0,0,0).rotation.z=PI/2;
          if(detail){
            for(const side of [-1,1]){
              plane(wheel,sidewall,side*(w*.5+.029),0,0,.681,.681,0,side*PI/2);
              const disc=mesh(wheel,new T.TorusGeometry(.183,.016,8,36),steel,side*(w*.5+.013),0,0);
              disc.rotation.y=PI/2;
              const rim=mesh(wheel,wheelRim,graphite,side*(w*.5+.014),0,0);rim.rotation.y=PI/2;
              cyl(wheel,black,side*(w*.5+.007),0,0,.225,.019,true);
              const ring=mesh(wheel,new T.TorusGeometry(.302,.004,6,40),white,side*(w*.5+.021),0,0);
              ring.rotation.y=PI/2;ring.name='compound';
              for(let i=0;i<8;i++)box(wheel,graphite,side*(w*.5+.02),0,0,.009,.023,.421).rotation.x=i*PI/8;
              cyl(wheel,graphite,side*(w*.5+.026),0,0,.094,.014,true);
              cyl(wheel,chrome,side*(w*.5+.034),0,0,.056,.005,true);
              painted(cyl(wheel,trim,side*(w*.5+.034),0,0,.041,.016,true));
              cyl(wheel,black,side*(w*.5+.045),0,0,.024,.009,true);
            }
          }
        }
      }
      const tail=group(o,0,.79,2.073);
      const wing=box(tail,carbon,0,0,0,1.198,.214,.37);wing.rotation.x=-.16;
      const topFlap=box(tail,graphite,0,.15,.057,1.22,.038,.363);topFlap.rotation.x=-.09;
      box(o,black,0,.229,2.005,1.332,.184,.415);
      const led=box(o,detail?ledMesh:flat(0xef2420),0,.317,2.241,.106,.157,.046);
      if(detail){
        const lamp=add(led,new T.Sprite(brakeGlow),0,0,.82);
        lamp.scale.set(6,4,1);lamp.visible=!showroom;
        for(const d of [-1,1]){
          const light=removable(box(o,ledMesh,d*.605,.747,2.345,.025,.165,.016),'rear',d>0?.24:.58);
          const flare=add(light,new T.Sprite(brakeGlow),0,0,.55);
          flare.scale.set(10,2,1);flare.visible=!showroom;
          rod(o,graphite,[d*.43,.235,2.13],[d*.277,.69,2.049],.019);
          rod(o,chrome,[d*.499,.232,2.13],[d*.249,.536,2.089],.007);
          for(let j=0;j<2;j++)box(o,aeroSkin,d*.307,.382+j*.053,2.088,.421,.015,.17).rotation.x=-.26;
          for(let j=0;j<3;j++)box(o,graphite,d*.66,.198+j*.041,2.16,.145,.016,.19).rotation.y=d*.23;
        }
        mesh(o,new T.TorusGeometry(.075,.006,8,36),chrome,0,.508,2.199);
        mesh(o,new T.TorusGeometry(.055,.007,8,32),graphite,0,.508,2.203);
      }
      if(detail){
        badges.push(plane(tail,radials[id],0,.017,.22,.943,.192));
        for(const d of [-1,1]){
          const start=o.children.length;
          wrap(plane(o,carbon,d*.632,.78,2.056,.54,.202,0,d*PI/2),'plate');
          for(let j=0;j<4;j++)box(o,steel,d*.625,.69+j*.042,1.93,.014,.009,.124).rotation.x=.31;
          for(const obj of o.children.slice(start))removable(obj,'rear',d>0?.24:.58);
          rod(o,steel,[d*.53,.269,2.11],[d*.177,.66,2.048],.012);
        }
        const aerial=rod(o,carbon,[0,.582,-1.23],[0,.746,-1.23],.007);
        painted(box(tail,trim,0,-.094,.216,1.166,.021,.015));
        badges.push(plane(tail,radials[id],0,.013,-.228,.98,.194,0,PI));
        for(let j=-5;j<=5;j++)box(o,carbon,j*.117,.158,2.22,.024,.185,.21);
        cyl(o,steel,0,.508,1.99,.081,.4).rotation.x=PI/2;
        cyl(o,black,0,.508,2.193,.067,.017).rotation.x=PI/2;
      }
      const rings=[];o.traverse(x=>{if(x.name==='compound')rings.push(x)});
      let previous=-1;
      return {o,led,cockpitParts,turns,wheels,rings,tail,noseParts,damageParts,topFlap,team:i=>{
        if(previous===i)return;
        previous=i;
        const [cowl,rake,span]=[
          [.92,.18,.98],[1.08,.12,.96],[.91,.24,.99],[.85,.13,.94],[1,.17,1],[1.06,.21,.97],
          [.96,.11,.93],[1.08,.22,1],[.89,.16,.96],[1.01,.1,.97],[.96,.2,.99]
        ][i];
        aero.forEach(obj=>obj.scale.x=cowl);
        topFlap.rotation.x=-rake;
        noseParts.forEach(obj=>{obj.scale.x=.883*span;obj.rotation.x=-rake-.07});
        livery.forEach(([obj,n])=>obj.material=paintSets[i][n]);
        badges.forEach(b=>b.material=radials[i]);
        if(detail)wraps.forEach(([obj,key])=>obj.material=kit(i)[key]);
      }};
    }
    const sun=add(scene,new T.DirectionalLight(0xffebce,2.5),-45,68,35);
    const ambient=add(scene,new T.HemisphereLight(0xd4e8ff,0xb8a290,1.86));
    const car=createCar(0,true);
    const compound={S:flat(0xff2727),M:flat(0xffd020),H:white,W:flat(0x309cff)};
    let width=0,height=0,aspect,low=false;
    function resize(){
      width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
      aspect=width/height;
      renderer.setPixelRatio(min(max(showroom?1.65:1,devicePixelRatio||1),2,Math.sqrt((low?610000:showroom?2100000:1800000)/width/height)));
      renderer.setSize(width,height,false);
      camera.aspect=aspect;camera.fov=showroom?28:aspect<1?79:55;camera.updateProjectionMatrix();
    }
    function dispose(){
      resources.forEach(o=>o.dispose());resources.clear();renderer.dispose();renderer.forceContextLoss();
    }
    if(showroom){
      renderer.setClearColor(0,0);
      // A soft-edged apron anchors the tyres without hiding the circuit photo.
      const grit=noise('#282931',.049,26000);grit.repeat.set(10,10);
      const fade=texture(256,256,(c,w,h)=>{
        const grad=c.createRadialGradient(128,128,26,128,128,125);
        grad.addColorStop(0,'white');grad.addColorStop(.64,'#999');grad.addColorStop(1,'black');
        c.fillStyle=grad;c.fillRect(0,0,w,h);
      });
      const apron=mat(0x909097,{transparent:true,depthWrite:false,alphaMap:fade,map:grit,roughness:.63,metalness:.1});
      plane(scene,apron,0,0,0,14,14,-PI/2).renderOrder=-2;
      const softbox=add(scene,new T.PointLight(0xc0eaff,32,12),2,3.2,-2.6);
      add(scene,new T.PointLight(0xffe6d3,24,7),-2.6,2.7,1.8);
      sun.intensity=1.42;ambient.intensity=.82;
      add(scene,new T.DirectionalLight(0xdce9ff,1.45),-5,3,-7);
      return {resize,dispose,draw(i){
        resize();if(!width||!height)return;
        car.team(i);car.rings.forEach(r=>r.material=compound.H);softbox.color.set(Racing.teams[i][1]);
        car.turns.forEach(o=>o.rotation.y=-.12);
        camera.position.set(-6.41,1.93,-4.9).multiplyScalar(max(1,1.76/aspect));
        camera.lookAt(0,.80,-.31);renderer.render(scene,camera);
      }};
    }
    const {at,count,step,sample}=track,desert=[0,7,8,9].includes(index);
    const colors=['#d7ad84','#799258','#638753','#74994a','#96a55c','#699148','#557d45','#dabb91','#d4b992','#d3ac88'];
    const night=index===0,lampSteps=Math.round(48/step);
    scene.fog=new T.FogExp2(night?0x42536c:0xfde5cb,.0019);
    // A tileable value-noise atlas shared by the high cloud layers.
    const cloudMap=texture(128,128,(c,w,h)=>{
      const pixels=c.createImageData(w,h);let n=194;
      for(let j=0;j<pixels.data.length;j+=4){
        n=n*16807%2147483647;
        pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=n%256;
        pixels.data[j+3]=255;
      }
      c.putImageData(pixels,0,0);
    },true);
    cloudMap.colorSpace=T.NoColorSpace;
    const sky=mesh(scene,new T.SphereGeometry(1300,42,18),keep(new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,uniforms:{direction:{value:vec(0,0,1)},wet:{value:0},clouds:{value:cloudMap}},
      vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 v;uniform vec3 direction;uniform float wet;uniform sampler2D clouds;
      void main(){
        vec3 d=normalize(v);
        float h=clamp(d.y,0.,1.);
        vec2 st=d.xz/(h+.1)*.056;
        float mist=texture2D(clouds,st).r*.52+texture2D(clouds,2.1*st).r*.25+
                   texture2D(clouds,4.3*st).r*.14+texture2D(clouds,9.1*st).r*.09;
        float veil=smoothstep(.42,.78,mist)*smoothstep(.0,.11,h);
        float sun=max(0.,dot(d,direction));
        vec3 sky=mix(vec3(.99,.88,.77),vec3(.11,.38,.72),1.-exp(-h*4.4));
        sky=mix(sky,vec3(.97,.98,1.),veil*.72);
        sky+=vec3(1.,.85,.56)*(.55*pow(sun,18.)+.83*pow(sun,256.)+1.-smoothstep(.019,.024,distance(d,direction)));
        sky=mix(sky,mix(vec3(.70,.77,.84),vec3(.20,.26,.38),sqrt(h))-mist*.105,wet);
        ${night?`
          float warm=.23+.77*pow(max(0.,dot(d.xz,normalize(direction.xz))),4.);
          sky=mix(vec3(.48,.49,.67),vec3(.032,.068,.179),1.-exp(-h*7.));
          sky+=vec3(.69,.245,.076)*exp(-h*12.)*warm+vec3(.28,.067,.041)*exp(-h*7.);
          sky+=mix(vec3(.33,.19,.16),vec3(.085,.117,.17),smoothstep(.0,.32,h))*veil - .067*mist;
          sky=mix(sky,vec3(.31,.36,.46)-h*.27-mist*.09,wet*.72);
          vec2 stars=fract(d.xz/(h+.25)*176.);
          float seed=texture2D(clouds,floor(d.xz/(h+.25)*176.)/128.+.00390625).r;
          sky+=smoothstep(.984,1.,seed)*(1.-smoothstep(.0,.18,length(stars-.5)))*.56*(1.-wet)*smoothstep(.05,.4,h);
        `:''}
        gl_FragColor=vec4(sky,1.);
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
    // Microscopic aggregate and seams, with a second, slower layer for the racing groove.
    const surface=texture(768,768,(c,w,h)=>{
      let seed=9106;
      const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
      const pixels=c.createImageData(w,h);
      for(let j=0;j<pixels.data.length;j+=4){
        const shade=58+rand()*39+rand()*11+(rand()>.965?32:0);
        pixels.data.set([shade-3,shade,shade+5,255],j);
      }
      c.putImageData(pixels,0,0);
      for(let i=0;i<570;i++){
        c.fillStyle=rand()>.45?'#0c10160c':'#d1cdca0b';
        c.fillRect(rand()*w,rand()*h,rand()*6+.6,rand()*101);
      }
      for(let i=0;i<6;i++){
        const x=rand()*w,y=rand()*h;
        c.strokeStyle='#1011154a';c.lineWidth=.85;
        c.beginPath();c.moveTo(x,y);
        for(let k=1;k<11;k++)c.lineTo(x+k*(i%2?7:-3)+rand()*5,y+k*7+rand()*8);
        c.stroke();
      }
    },true);
    surface.repeat.set(2,1);surface.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());
    const asphalt=mat(0xffffff,{map:surface,roughness:.84,metalness:0});
    const wetness={value:0};
    asphalt.onBeforeCompile=shader=>{
      shader.uniforms.puddle=wetness;
      shader.vertexShader='varying vec3 roadUV; attribute float groove;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nroadUV=vec3(uv,groove);');
      shader.fragmentShader='varying vec3 roadUV;uniform float puddle;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          float across=(roadUV.x-.5)*13.6;
          float rubber=abs(across-roadUV.z);
          float pooled=sin(roadUV.y*1.63+sin(across*2.7))*.3+texture2D(map,roadUV.xy*.38).r*3.;
          float moisture=puddle*smoothstep(-.4,.62,pooled);
          diffuseColor.rgb*=1.-.24*(1.-smoothstep(.3,1.85,rubber))-.23*(1.-smoothstep(.06,.31,abs(rubber-.85)));
          diffuseColor.rgb*=.88+.12*smoothstep(.012,.026,abs(fract(roadUV.x*3.+.01)-.5));
          diffuseColor.rgb*=1.-.25*moisture;
        `)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.1*puddle-.18*moisture,.17,.9);
        `)
        .replace('#include <opaque_fragment>',`
          ${night?`
            float cycle=roadUV.y*${(TAU*6/(lampSteps*step)).toFixed(8)};
            float pool=pow(.5+.5*cos(cycle),3.);
            float refl=pow(.5+.5*cos(cycle-2.2+pooled*.52),5.);
            float lane=pow(abs(roadUV.x-.5)*2.,2.);
            outgoingLight*=.78+pool*(.42+lane*.33);
            outgoingLight+=vec3(.72,.84,1.)*refl*(.061+moisture*.46)*(.09+lane)*(.75+pooled);
          `:''}
          #include <opaque_fragment>`);
    };
    const ground=mat(0xffffff,{map:noise(colors[index],.18,20000),roughness:.95,metalness:0});
    ground.map.repeat.set(340,340);
    const verge=mat(0xffffff,{map:ground.map.clone(),roughness:.96,metalness:0});
    keep(verge.map);verge.map.repeat.set(3,.68);
    const terrain=plane(scene,ground,0,-.17,0,5500,5500,-PI/2);
    const {elevation}=track;
    // Keep the terrain under every depression, including Bahrain's first sector.
    const bottom=Math.min(...track.path.map((_,j)=>elevation(j*step)))-1.5;
    terrain.position.y=bottom;
    const pos=(p,x,h=0)=>[p.x+p.dz*x,h,-p.z+p.dx*x];
    const stripe=(l,r,h,m,filter=()=>true,h2=h)=>{
      const v=[],uv=[],ids=[],groove=[];
      for(let j=0;j<=count;j++){
        const p=at(j),y=elevation(j*step);
        v.push(...pos(p,l,h+y),...pos(p,r,h2+y));
        const along=j*step/6;
        uv.push(0,along,1,along);
        if(m===asphalt)groove.push(p.line,p.line);
        if(j<count&&filter(j)){const k=j*2;ids.push(k,k+1,k+2,k+2,k+1,k+3)}
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(groove.length)geo.setAttribute('groove',new T.Float32BufferAttribute(groove,1));
      geo.setIndex(ids);geo.computeVertexNormals();m.side=T.DoubleSide;
      mesh(scene,geo,m,0,0,0);
    };
    stripe(-6.8,6.8,0,asphalt);
    if(night){
      const cream=mat(0xffffff,{map:noise('#b79c84',.078,20000)}),blue=mat(0x13366f),yellowPaint=mat(0xecac47);
      for(const d of [-1,1]){
        stripe(d*6.79,d*11.4,-.014,cream);
        stripe(d*7.68,d*11.4,.001,blue,j=>(j*step>2380&&j*step<2860)||(j*step>3220&&j*step<3500));
        stripe(d*8.15,d*8.43,.009,yellowPaint,j=>j*step>2380&&j*step<2860);
        stripe(d*8.3,d*11.4,.005,mat(0xaa2a29),j=>j*step>4260&&j*step<4785&&j%9<3);
      }
      stripe(-6.78,-11.3,.011,mat(0xffffff,{map:noise('#284b25',.115,14000)}),j=>j*step<445||j*step>5260);
      for(const offset of [-.84,.84]){
        const v=[],idx=[];
        for(let j=0;j<=count;j++){
          const p=at(j),y=elevation(j*step),w=.132*Track.clamp((62-p.limit)/24,0,1);
          v.push(...pos(p,p.line+offset-w,.021+y),...pos(p,p.line+offset+w,.021+y));
          if(j<count&&p.limit<62){const k=j*2;idx.push(k,k+1,k+2,k+2,k+1,k+3)}
        }
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);
        mesh(scene,g,flat(0x0b0c11,{transparent:true,opacity:.105,depthWrite:false,side:T.DoubleSide}),0,0,0);
      }
    }
    const paintNoise=noise('#f7f5f0',.18,18900);
    paintNoise.repeat.set(2,2);
    const kerb=mat(0xd52127,{map:paintNoise}),mark=mat(0xfffcf4,{map:paintNoise});
    const concrete=mat(0xafafae,{map:paintNoise}),turf=mat(0x278b81,{map:paintNoise});
    const shoulder=mat(0xffffff,{map:noise(desert?'#93786b':'#4c712c',.187,40000),roughness:.98,metalness:0});
    const rubberLine=flat(0x080809,{transparent:true,opacity:.115,depthWrite:false});
    for(const d of [-1,1]){
      const curb=j=>track.curb(j,d);
      stripe(d*6.38,d*6.56,.017,mark);
      stripe(d*6.56,d*7.6,.022,mark,curb,.074);
      stripe(d*6.56,d*7.6,.031,kerb,j=>curb(j)&&j%2===0,.086);
      stripe(d*6.56,d*8.6,.002,turf,curb);
      stripe(d*6.67,d*12,-.036,shoulder);
      stripe(d*12,d*40,-.049,verge,undefined,-1);
      stripe(d*40,d*40,-1,verge,undefined,bottom-1);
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
    // Warm pit lighting behind the cold track lights. One set of instanced façades.
    const windows=mat(0xffffff,{map:texture(512,128,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,50,h);
      grad.addColorStop(0,'#1c2a43');grad.addColorStop(.52,'#677781');grad.addColorStop(1,'#192330');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let j=0;j<12;j++){
        const x=43*j;
        c.fillStyle=j%4===0?'#bec9d54a':'#0a142155';c.fillRect(x,0,41,h);
        c.fillStyle='#18202a';c.fillRect(x,0,3,h);
        c.fillStyle=night?'#fff3d4':'#c3d2e8';c.fillRect(x+4,18,33,6);
        for(let k=0;k<4;k++){
          c.fillStyle='#1f2c39ae';c.fillRect(x+4+k*9,67+11*sin(j*6+k*2.35),8,55);
        }
      }
      c.fillStyle='#111a27';c.fillRect(0,94,w,4);c.fillRect(0,114,w,14);
    }),roughness:.18,metalness:.18});
    const garageDoors=mat(0xffffff,{map:texture(512,256,(c,w,h)=>{
      c.fillStyle='#111927';c.fillRect(0,0,w,h);
      for(let i=0;i<3;i++){
        const x=i*171;
        const grad=c.createLinearGradient(0,0,0,h);
        grad.addColorStop(0,'#fcedbb');grad.addColorStop(.16,'#a8b4bc');grad.addColorStop(1,'#111a27');
        c.fillStyle=grad;c.fillRect(x+4,15,155,h-10);
        c.fillStyle='#fff9ed';c.fillRect(x+6,25,149,8);
        c.fillStyle='#283140';c.fillRect(x+10,81,142,8);
        c.fillStyle=['#a52840','#243950','#165e7b'][i];c.fillRect(x+8,130,148,101);
        c.fillStyle='#0a111b';c.fillRect(x+18,100,26,118);c.fillRect(x+62,95,67,48);
        c.fillStyle='#ABC0CD';c.fillRect(x+66,101,56,33);
      }
    })});
    const fans=mat(0xffffff,{map:texture(512,128,(c,w,h)=>{
      let seed=505;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
      c.fillStyle='#253448';c.fillRect(0,0,w,h);
      for(let j=0;j<3;j++)for(let k=0;k<24;k++){
        const x=k*22-4+rand()*7,y=j*44+rand()*10;
        c.fillStyle=['#faf4e9','#ba3236','#192a40','#44485c','#f26926','#acb9d1','#141a24'][Math.floor(rand()*7)];
        c.beginPath();c.roundRect(x,y+15,18,30,7);c.fill();
        c.fillStyle=rand()<.44?'#b78467':'#e4b396';c.beginPath();c.arc(x+10,y+11,7,0,TAU);c.fill();
        c.fillStyle=rand()>.5?'#231d24':'#930f22';c.fillRect(x+2,y,16,8);
      }
    }),roughness:1});
    const eave=flat(night?0xfff0cc:0xbec9d9),cold=flat(night?0xecf6ff:0x9ca9b9);
    const pitSide=1;
    const edge=mat(0x47535d),screen=mat(0x27404f);
    const endPit=min(night?238:126,track.path.findIndex(p=>abs(p.bend)>.008)*step-27);
    for(let i=night?-183:-100;i<endPit;i+=9){
      block(concrete,i,pitSide*19,3.8,12,7.6,9.12);
      block(windows,i,pitSide*12.89,5.75,.3,2,8.5);
      block(garageDoors,i,pitSide*12.93,2,.37,3.4,7.05);
      block(white,i,pitSide*18,7.84,14,.45,9.14);
      block(carbon,i,-19,4,14,.6,9.15,-.48);
      for(let k=0;k<6;k++)block(k%2?edge:kerb,i,-14-k*1.76,1.69+k*.91,1.75,.87,8.98);
      block(white,i,-20,11.44,17,.4,9.08,-.085);
      block(steel,i,-24.3,5.8,.4,11.6,.4);
      for(let k=0;k<6;k++)block(fans,i,-14-k*1.76,2.50+k*.91,1.56,1.02,8.94);
      block(screen,i,12.72,4.23,.38,.54,9.12);
      block(eave,i,12.48,3.91,.37,.09,8.82);
      block(cold,i,12.64,6.94,.18,.08,8.64);
      block(edge,i,-11.78,10.88,.18,.68,9.17);
      block(cold,i,-11.62,10.56,.20,.095,9);
      block(steel,i,-12.1,3.15,.12,3,.12);
      block(steel,i,-12.1,4.61,.12,.08,9.12);
      block(steel,i,-12.1,4,.12,.07,9.12);
      block(steel,i,-12.1,10.33,.1,2.5,.1,-.82);
    }
    if(index===0){
      const fabric=mat(0xe4e8f0),lit=flat(0xffebcc);
      for(let s=-170;s<=220;s+=18){
        block(lit,s,-12.1,10.87,.14,.12,17.95);
        block(lit,s,12.3,7.44,.14,.12,17.95);
        block(fabric,s,-20,12.1,16,.21,9.2,.06);
        for(const z of [-4,4])block(fabric,s+z,17.6,8.94,10.6,.38,8,.18);
        block(steel,s,13.2,9.25,.12,4,.12,.19);
      }
      for(const s of [665,2740,3160,4700]){
        const side=s===2740?1:-1;
        for(let j=-54;j<60;j+=9){
          block(fabric,s+j,side*27,9,16,.32,9);
          block(lit,s+j,side*19,8.9,.12,.17,9);
          for(let k=0;k<6;k++)block(fans,s+j,side*(21+k*1.6),1.37+k,1.8,1.4,9);
        }
      }
      for(const m of [574,2128,2588,4762]){
        const x=m===2588?-6.65:6.65;
        block(kerb,m,x,.43,.23,.88,.23);block(mark,m,x,.62,.249,.15,.249);
      }
      const tower=place(group(scene),185,32);
      cyl(tower,concrete,0,17,0,7.4,34);
      const light=flat(0xffcf84);
      for(let j=0;j<8;j++){
        cyl(tower,windows,0,5+j*4,0,9+j*.27,3.52);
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
    const lamps=flat(night?0xf9fcff:0xffefa8);
    const glowSpots=[];
    for(let j=0;j<count;j+=lampSteps){
      const s=j*step;
      for(const d of [-1,1]){
        if(abs(at(j).bend)>.024)continue;
        if(desert||j%36===0){
          block(steel,s,d*11.9,6.8,.138,13.6,.138);
          block(edge,s,d*11.9,13.84,2.48,1.25,.25);
          block(steel,s,d*11.9,12.66,1.26,.092,.16);
          for(const k of [-1,1])block(steel,s,d*11.9+k*.38,12.87,.07,1.44,.09,k*-.68);
          for(let k=0;k<2;k++)block(lamps,s-.15,d*11.9,13.64+k*.52,2.32,.34,.045);
          if(night)glowSpots.push(...pos(sample(s-.35),d*11.9,13.95+elevation(s)));
        }
      }
    }
    // Floodlights share one vertex buffer and one additive sprite texture.
    if(night){
      const glow=texture(128,128,c=>{
        const grad=c.createRadialGradient(64,64,0,64,64,64);
        for(const [r,a] of [[0,1],[.05,.95],[.10,.46],[.26,.16],[.52,.052],[1,0]])grad.addColorStop(r,'rgba(200,225,255,'+a+')');
        c.fillStyle=grad;c.fillRect(0,0,128,128);
        const flare=c.createLinearGradient(0,0,128,0);
        flare.addColorStop(0,'#91bbff00');flare.addColorStop(.5,'#e1f3ffd9');flare.addColorStop(1,'#91bbff00');
        c.fillStyle=flare;c.fillRect(0,63,128,2);
      });
      const spots=keep(new T.BufferGeometry());
      spots.setAttribute('position',new T.Float32BufferAttribute(glowSpots,3));
      const lights=add(scene,new T.Points(spots,keep(new T.PointsMaterial({map:glow,size:23,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))));
      lights.renderOrder=3;
      sun.color.set(0xffe6d5);ambient.color.set(0xc1dbff);ambient.groundColor.set(0x696b82);ambient.intensity=1.36;
      add(scene,new T.DirectionalLight(0xb4dcff,1.56),-15,32,14);
    }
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
    const meshFence=flat(0xffffff,{transparent:true,side:T.DoubleSide,depthWrite:false,opacity:.65,map:texture(128,128,(c)=>{
      c.strokeStyle='#253142';c.lineWidth=1.6;
      for(let i=-128;i<=256;i+=16){
        c.beginPath();c.moveTo(i,0);c.lineTo(i+128,128);c.moveTo(i,0);c.lineTo(i-128,128);c.stroke();
      }
    },true)});
    meshFence.map.repeat.set(2.1,3.36);
    for(const d of [-1,1]){
      stripe(11.45*d,11.45*d,1.04,meshFence,j=>j*step<260||j*step>track.length-100||index===7||index===3,4.14);
      for(let j=0;j<count;j+=2){
        if(j*step>=260&&j*step<=track.length-100&&index!==7&&index!==3)continue;
        block(edge,j*step,11.45*d,2.58,.075,3.15,.075);
      }
      stripe(6.76*d,7.44*d,.093,mark,j=>j<32&&j%3===0);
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
    // Crossed foliage cards, batched by species. Keep every trunk clear of nearby switchbacks.
    if(!desert){
      let seed=14513;
      const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
      const cell=(x,z)=>Math.floor(x/12)+','+Math.floor(z/12);
      const asphaltCells=new Set(track.path.map(p=>cell(p.x,p.z)));
      const clear=(x,z)=>{
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          if(asphaltCells.has(cell(x+12*i,z+12*j)))return false;
        }
        return true;
      };
      for(const pine of [false,true]){
        const foliage=texture(256,384,(c,w,h)=>{
          c.strokeStyle='#40352b';c.lineWidth=11;
          c.beginPath();c.moveTo(128,h);c.lineTo(128,70);c.stroke();
          if(!pine)for(let k=0;k<8;k++){
            c.lineWidth=5;c.beginPath();c.moveTo(128,312-rand()*91);c.lineTo(54+rand()*152,164-rand()*50);c.stroke();
          }
          function bough(x,y,r){
            const palette=pine?['#102d29','#1e4132','#31533b','#536c47','#78995d']:['#162d23','#28462b','#466434','#628447','#93ad59'];
            for(let k=0;k<148;k++){
              const a=rand()*TAU,d=r*Math.sqrt(rand()),dx=cos(a)*d,dy=sin(a)*d;
              const light=.42-.32*dy/r+.2*dx/r+rand()*.32;
              c.fillStyle=palette[min(4,max(0,Math.floor(light*4.3)))];
              c.beginPath();c.ellipse(x+dx,y+dy*(pine?.52:1),r*(.042+rand()*.17),r*(.06+rand()*.13),rand()*PI,0,TAU);c.fill();
            }
          }
          if(pine){
            for(let k=28;k>=0;k--){
              const radius=7+k*1.35;
              for(const d of [-1,1])bough(128+d*(rand()*.85+.3)*radius,14+k*10,radius);
            }
          }else{
            for(let k=24;k>=0;k--){
              const u=k/24;
              bough(128+sin(k*2.39)*(26+rand()*32)*Math.sin(u*2.8),52+u*191,34+rand()*22);
            }
          }
        });
        const leaves=flat(0xffffff,{map:foliage,alphaTest:.43,side:T.DoubleSide});
        const trees=add(scene,new T.InstancedMesh(keep(new T.PlaneGeometry()),leaves,2000));keep(trees);
        const dummy=new T.Object3D(),tint=new T.Color();
        let k=0;
        for(let i=0;i<1000;i++){
          const s=track.length*rand(),x=(rand()>.5?1:-1)*(20+rand()*18),p=sample(s);
          if(s<155||s>track.length-188||!clear(p.x+p.dz*x,p.z-p.dx*x))continue;
          if((index===6?rand()>.19:rand()>.68)!==pine)continue;
          const h=5+rand()*10+(index===6?4:0);
          place(dummy,s,x,h/2-1.6);
          dummy.scale.set(h*(pine?.48:.73),h,1);
          tint.setHSL(.19+rand()*.1,.08+rand()*.16,.67+rand()*.29);
          dummy.rotation.y=rand()*TAU;
          for(let side=0;side<2;side++){
            dummy.rotation.y+=PI/2;dummy.updateMatrix();
            trees.setMatrixAt(k,dummy.matrix);trees.setColorAt(k++,tint);
          }
        }
        trees.count=k;
      }
    }
    if(night){
      // Sparse, backlit palms along the outer straights. Place in clusters, clearing both lanes.
      const palm=texture(256,320,(c,w,h)=>{
        c.lineCap='round';
        for(let i=0;i<38;i++){
          const y=h-i*6,x=118+10*Math.sin(i*.042);
          c.strokeStyle=i%3?'#44302b':'#604339';c.lineWidth=12-i*.105;
          c.beginPath();c.moveTo(x,y);c.lineTo(x+.34,y-5.3);c.stroke();
        }
        for(let n=0;n<18;n++){
          const side=n%2?1:-1,length=43+62*abs(sin(n*77)),rise=24+55*abs(cos(n*92));
          const fall=20+60*abs(sin(n*12));
          c.strokeStyle=['#202325','#34362d','#2d3333','#504634'][n%4];
          c.lineWidth=2;
          for(let j=0;j<52;j++){
            const t=j/52,x=128+side*length*t,y=96-1.95*rise*t+(rise+fall)*t*t;
            const size=(6+11*sin(t*PI))*(1-t*t);
            c.beginPath();c.moveTo(x,y);
            c.lineTo(x+side*size*.61,y+size*(j%3?.94:1.55));c.stroke();
          }
        }
      });
      const stand=keep(add(scene,new T.InstancedMesh(keep(new T.PlaneGeometry()),flat(0xffffff,{map:palm,alphaTest:.39,side:T.DoubleSide}),240)));
      const tree=new T.Object3D();let n=0;
      for(const [s,d] of [[298,1],[440,-1],[920,1],[1124,-1],[1282,-1],[2302,-1],[2930,1],[3054,-1],[3815,1],[4210,-1],[4572,1],[5060,-1]]){
        for(let j=0;j<8;j++){
          const m=s+j*10+sin(j*26)*7,x=d*(25+abs(cos(j*427))*21),p=sample(m);
          if(track.path.some(q=>(q.x-p.x-p.dz*x)**2+(q.z-p.z+p.dx*x)**2<18**2))continue;
          const h=12+4.4*cos(j*57+s);
          place(tree,m,x,h/2-2);
          tree.scale.set(.8*h,h,1);
          for(let side=0;side<2;side++){
            tree.rotation.y+=PI/2;tree.updateMatrix();stand.setMatrixAt(n++,tree.matrix);
          }
        }
      }
      stand.count=n;
    }
    // The hills stay at a fixed compass bearing. Fade gently where they meet the ground.
    const hills=[];
    for(const layer of [0,1]){
      const v=[],uv=[],faces=[];
      for(let j=0;j<=384;j++){
        const a=j*TAU/384,r=960-layer*110;
        const height=(.72+.21*sin(a*7)+.19*cos(a*13+index)+.14*sin(a*27+layer*7)+.04*sin(101*a))*
          (index===6?145:index===2?94:night?41:55)*(1-.24*layer);
        for(const y of [-160,height]){
          v.push(r*sin(a),y,-r*cos(a));uv.push(j/384,y/150);
        }
        if(j){const k=j*2;faces.push(k-2,k-1,k,k,k-1,k+1)}
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(faces);
      const profile=texture(512,128,(c,w,h)=>{
        const grad=c.createLinearGradient(0,h,0,0);
        const a=night?['#6b5770','#36394e']:desert?['#d0a779','#a98165']:['#76907d','#39575b'];
        grad.addColorStop(0,a[layer]);grad.addColorStop(.82,night?'#192847':'#75888b');
        c.fillStyle=grad;c.fillRect(0,0,w,h);
        if(night)for(let i=0;i<490;i++){
          c.fillStyle=i%4?'#ffcd88':'#fff4ca';
          c.fillRect((i*37.45)%w,117+(i%11)*.87,.6,1);
        }
      },true);
      profile.repeat.x=8;profile.wrapT=T.ClampToEdgeWrapping;
      const ridge=mesh(scene,geo,flat(0xffffff,{map:profile,side:T.DoubleSide,fog:false,transparent:true,opacity:.83,depthWrite:false}),0,0,0);
      ridge.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.a*=smoothstep(-.05,.14,vMapUv.y);');
      };
      ridge.renderOrder=-5;
      hills.push(ridge);
    }
    // Draw the racing line as a continuous, road-conforming ribbon.
    const segments=104;
    const ribbon=keep(new T.BufferGeometry()),verts=new Float32Array((segments+1)*6);
    const indices=[],coords=[];
    for(let j=0;j<=segments;j++){
      coords.push(0,j,1,j);const k=j*2;
      if(j<segments)indices.push(k,k+1,k+2,k+2,k+1,k+3);
    }
    ribbon.setAttribute('position',new T.BufferAttribute(verts,3));
    ribbon.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
    ribbon.setIndex(indices);
    const mask=texture(64,128,c=>{
      c.fillStyle='#ffffff39';c.fillRect(0,0,64,128);
      c.fillStyle='#ffffffaf';c.fillRect(0,0,3,128);c.fillRect(61,0,3,128);
      c.lineJoin='round';c.lineWidth=9;c.strokeStyle='#fffe';
      c.beginPath();c.moveTo(6,89);c.lineTo(32,43);c.lineTo(58,89);c.stroke();
    },true);
    const line=mesh(scene,ribbon,flat(0x55ffe0,{map:mask,transparent:true,opacity:.86,depthWrite:false,side:T.DoubleSide}),0,0,0);
    line.frustumCulled=false;
    function guide(g){
      line.visible=g.guide;if(!g.guide)return;
      for(let j=0;j<=segments;j++){
        const s=(Math.floor(g.s/step)+j-3)*step,p=sample(s),x=p.line;
        for(let l=0;l<2;l++){
          const idx=6*j+l*3;
          verts.set(pos(p,x+(l?.38:-.38),.052+elevation(s)),idx);
        }
      }
      ribbon.attributes.position.needsUpdate=true;
    }
    // Spin the wheel faces on nearby rivals only. Far cars use the batched slicks.
    const raceWheel=flat(0xffffff,{map:texture(128,128,c=>{
      c.translate(64,64);c.fillStyle='#101216';c.fillRect(-64,-64,128,128);
      for(let j=0;j<12;j++){c.rotate(PI/6);c.fillStyle='#565e68';c.fillRect(-3,19,6,23)}
      for(const [r,color,l] of [[43,'#949dab',2],[53,'#ffb62e',3],[12,'#383d47',7]]){
        c.lineWidth=l;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
      }
      c.fillStyle='#fff';c.fillRect(-10,-61,20,4);c.fillRect(-10,57,20,4);
    })});
    const disc=keep(new T.CircleGeometry(.349,30));
    const opponents=[];
    function opponent(id){
      const car=createCar(id,false);car.team(id);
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
    const rivalMat=mat(0xffffff,{vertexColors:true,metalness:.28,roughness:.36,envMapIntensity:.91}),models=[];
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
      if(night){
        const pool=.5+.5*cos(g.s/(step*lampSteps)*TAU);
        sun.intensity=(1.34+pool*1.12)*(1-.32*g.water);
        sun.position.set(sin(g.s*.021)*26,46,cos(g.s*.026)*24);
        scene.fog.color.set(0x7d829f).lerp(damp,g.water);
      }
      else scene.fog.color.copy(clear).lerp(damp,g.water);
      scene.fog.density=(night?.0029:.00185)+g.water*.0022;
      wetness.value=g.water;
      asphalt.roughness=.87-.52*g.water;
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
    // One point cloud of spray for the grid, using small staggered wakes per rear tyre.
    const wakes=keep(new T.BufferGeometry());
    const sprayPoints=new Float32Array(23*24*3);
    wakes.setAttribute('position',new T.BufferAttribute(sprayPoints,3));
    const haze=texture(64,64,c=>{
      const g=c.createRadialGradient(32,32,1,32,32,32);
      g.addColorStop(0,'#e5f1ff88');g.addColorStop(.41,'#c7d7e748');g.addColorStop(1,'#a5bacd00');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    });
    const wake=add(scene,new T.Points(wakes,keep(new T.PointsMaterial({map:haze,size:2.6,transparent:true,depthWrite:false}))));
    wake.frustumCulled=false;
    function plumes(g,cockpit){
      wake.visible=g.water>.18;
      if(!wake.visible)return;
      wake.material.opacity=g.water*.35;let n=0;
      function emit(a,o,id){
        if(!o.visible||a.v<7||o.position.distanceToSquared(camera.position)>82**2)return;
        const theta=-o.rotation.y,dx=cos(theta),dz=sin(theta),speed=min(a.v/60,1);
        for(let j=0;j<24;j++){
          const u=(g.elapsed*3.1+(j*13%24)/24+id*.239)%1;
          const side=(j%2?1:-1)*(.78+u*sin(j*734+id)*.8);
          const length=2+u*(2+speed*5);
          sprayPoints[n++]=o.position.x+dx*side-dz*length;
          sprayPoints[n++]=o.position.y+.1+u*speed*(.9+.43*cos(j*458));
          sprayPoints[n++]=o.position.z+dz*side+dx*length;
        }
      }
      if(!cockpit)emit(g,car.o,22);
      for(const a of g.field)emit(a,opponents[a.id],a.id);
      wakes.setDrawRange(0,n);wakes.attributes.position.needsUpdate=true;
    }
    // Fractured parts tumble to rest. Two batches cover all carbon chips and tyre prints.
    const shard=keep(new T.DodecahedronGeometry(.55));
    const fragments=keep(add(scene,new T.InstancedMesh(shard,mat(0xffffff,{roughness:.32,flatShading:true}),96)));
    const tracks=keep(add(scene,new T.InstancedMesh(cube,flat(0x0b0c11,{transparent:true,opacity:.58,depthWrite:false}),960)));
    fragments.frustumCulled=tracks.frustumCulled=false;
    const piece=new T.Object3D(),markA=vec(),markB=vec(),markColor=new T.Color();
    const local=(s,ref)=>((s-ref)%track.length+track.length*1.5)%track.length-track.length*.5;
    function contactEffects(g){
      let n=0;
      for(const f of g.debris){
        const q=Handling.debrisPose(f,g.elapsed),d=local(q.s,g.s);
        if(d>145||d< -16||n>=96)continue;
        place(piece,q.s,q.x,q.height,q.angle);
        piece.rotation.x=q.tilt;piece.rotation.z=q.tilt*.5;
        piece.scale.set(f.size,.052,f.size*.54);
        piece.updateMatrix();fragments.setMatrixAt(n,piece.matrix);
        fragments.setColorAt(n++,markColor.set(f.size<.17?0x15161e:f.size<.28?g.team[2]:g.team[1]));
      }
      fragments.count=n;
      if(n)fragments.instanceMatrix.needsUpdate=fragments.instanceColor.needsUpdate=true;
      n=0;
      for(const a of g.skids){
        const d=local(a.s,g.s);
        if(d>133||d< -13)continue;
        markA.set(...pos(sample(a.s),a.x,.028+elevation(a.s)));
        markB.set(...pos(sample(a.toS),a.toX,.028+elevation(a.toS)));
        piece.position.lerpVectors(markA,markB,.5);
        piece.lookAt(markB);
        piece.scale.set(a.width,.004,markA.distanceTo(markB)+.024);
        piece.updateMatrix();tracks.setMatrixAt(n++,piece.matrix);
      }
      tracks.count=n;
      if(n)tracks.instanceMatrix.needsUpdate=true;
    }
    let frames=0,stamp=0;
    function draw(g){
      if(!width&&!height)resize();
      if(!width||!height)return;
      if(++frames===1)stamp=performance.now();
      if(frames===36&&!low&&performance.now()-stamp>1480){low=true;resize()}
      const angle=Math.atan2(sample(g.s).dx,sample(g.s).dz);
      const gradient=track.slope(g.s);
      const cockpit=g.view==='cockpit';
      place(car.o,g.s,g.x,.045,g.yaw);
      car.o.rotation.order='YXZ';car.o.rotation.x=Math.atan(gradient)+g.acceleration*.00055;
      car.o.rotation.z=-g.turn*.013;
      for(const {obj,part,limit} of car.damageParts)obj.visible=g.damage[part]<limit;
      car.topFlap.visible=g.damage.rear<.44;
      car.tail.rotation.x=-g.damage.rear*.44;car.tail.rotation.z=g.damage.rear*.23;car.tail.visible=g.damage.rear<.82;
      car.noseParts.forEach((f,j)=>{
        f.rotation.z=Math.sign(f.position.x)*(.064-g.damage.nose*.25);
        const damage=g.damage.nose*(j<4?1:.72);
        f.visible=damage<[.79,.61,.36,.15][j%4];
        f.rotation.y=(j<4?1:-1)*damage*.24;
      });
      car.team(g.teamIndex);car.turns.forEach(o=>o.rotation.y=-g.wheelAngle);
      car.wheels.forEach(({wheel,front,coat,slot})=>{
        const side=slot%2?1:-1;
        wheel.parent.rotation.z=side*(.018+g.damage[side>0?'right':'left']*.42);
        wheel.rotation.x=-(front?g.frontSpin:g.rearSpin);
        coat.visible=g.dirt[slot]>.003;
        coat.material.opacity=g.dirt[slot];
        coat.material.color.setScalar(1-.48*g.water);
      });
      car.rings.forEach(r=>r.material=compound[g.rubber]);
      car.cockpitParts.forEach(obj=>obj.visible=!cockpit);
      const flash=g.brake||g.water>.15&&g.elapsed%.42<.22;
      car.led.material.color.set(flash?0xff5d3c:0xc41c0e);
      brakeGlow.opacity=flash?.95:.14;
      const dir=angle+g.yaw*(cockpit?.99:.86);
      const ahead=vec(sin(dir),gradient,-cos(dir));
      const cam=cockpit?.22:-max(6.65,3.9/aspect);
      const bump=(g.hitDelay*.08+g.scrub*.009+g.v*.000042)*sin(g.elapsed*80)
        +(g.kerb?.014*sin(g.s*3.14):g.loose?.009*sin(g.s*4.8):0);
      camera.position.copy(car.o.position).addScaledVector(ahead,cam);
      camera.position.y+=bump+(cockpit?.984:2.42+max(0,1-aspect)*1.3);
      camera.position.x+=cos(dir)*g.sideSlip*.28;camera.position.z+=sin(dir)*g.sideSlip*.28;
      const target=camera.position.clone().addScaledVector(ahead,12);
      target.y-=cockpit?1.78+g.pressure*.13:2.58;
      // Let the driver see into the corner without changing the car heading.
      const glance=Track.clamp(g.turn*.81-g.sideSlip*1.25,-1.34,1.34);
      target.x+=cos(dir)*glance;target.z+=sin(dir)*glance;
      camera.lookAt(target);camera.rotateZ(-g.turn*.013+g.sideSlip*.036);sky.position.copy(camera.position);
      for(const [i,ridge] of hills.entries()){
        ridge.position.copy(camera.position);
        ridge.material.opacity=(i?.87:.5)*(1-.76*g.water);
      }
      guide(g);weather(g);contactEffects(g);
      for(const a of g.field){
        if(!opponents[a.id]){
          const geo=models[a.teamIndex]??=opponent(a.teamIndex);
          opponents[a.id]=mesh(scene,geo,rivalMat,0,0,0);
          const rearLight=add(opponents[a.id],new T.Sprite(brakeGlow),0,.317,2.32);
          rearLight.scale.set(.55,.45,1);
          opponents[a.id].userData.light=rearLight;
          plane(opponents[a.id],radials[a.teamIndex],0,.807,2.294,1.01,.22);
          plane(opponents[a.id],shadow,0,-.015,0,3.8,8.3,-PI/2);
          const faces=opponents[a.id].userData.faces=group(opponents[a.id]);
          for(const d of [-1,1])for(const z of [-1.69,1.68]){
            const face=mesh(faces,disc,raceWheel,d*(z<0?.992:1.003),.364,z);
            face.rotation.order='YXZ';face.rotation.y=d*PI/2;
          }
        }
        const obj=opponents[a.id];
        const diff=((a.s-g.s)%track.length+track.length*1.5)%track.length-track.length*.5;
        obj.visible=diff>cam-2&&diff<255&&a.s<g.laps*track.length;
        if(obj.visible){
          obj.userData.light.visible=g.water>.2&&((g.elapsed+.12*a.id)%.44<.23);
          const faces=obj.userData.faces;
          faces.visible=diff<24;
          if(faces.visible)for(const wheel of faces.children)wheel.rotation.z=Math.sign(wheel.position.x)*a.spin;
          place(obj,a.s,a.x,.047,a.yaw||0);obj.rotation.order='YXZ';
          obj.rotation.x=Math.atan(track.slope(a.s));
        }
      }
      plumes(g,cockpit);
      renderer.render(scene,camera);
    }
    return {resize,draw,dispose};
  }
  return {create};
})();

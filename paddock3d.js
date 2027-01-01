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
    // Compact road contact with a soft tyre-to-tarmac penumbra.
    const shadow=flat(0xffffff,{transparent:true,depthWrite:false,map:texture(128,256,(c,w,h)=>{
      const pixels=c.createImageData(w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const sx=abs(x/w-.5)*3.8,sz=abs(y/h-.5)*8.3;
        const under=Math.hypot(max(0,sx-.59),max(0,sz-1.96));
        const tyre=Math.hypot(sx-.81,(sz-1.68)*.7);
        const alpha=.77*Math.exp(-3.1*under*under)+.64*Math.exp(-12*tyre*tyre);
        pixels.data[4*(y*w+x)+3]=min(246,255*alpha);
      }
      c.putImageData(pixels,0,0);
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
      // Long strip lights in the garage and soft sky openings along the pit wall.
      for(let i=0;i<8;i++){
        c.fillStyle=i%2?'#57627a':'#202b39';c.fillRect(i*64,65,58,27);
        c.fillStyle='#fdffff';c.fillRect(i*64+2,61,55,9);
        c.fillRect(i*64+3,75,54,3);
        c.fillStyle='#bccde4';c.fillRect(i*64+3,141,52,5);
      }
      if(showroom){
        c.fillStyle='#1f2531';c.fillRect(0,0,w,55);
        for(let i=0;i<4;i++){
          c.fillStyle=i%2?'#fcece0':'#e7faff';
          c.fillRect(128*i+16,29,100,21);
          c.fillStyle='#ffffff';c.fillRect(i*128+8,93,115,8);
        }
      }
      if(!showroom&&index===0){
        c.fillStyle='#090f23';c.fillRect(0,0,w,85);
        c.fillStyle='#152037';c.fillRect(0,85,w,44);
        for(let x=3;x<w;x+=32){
          c.fillStyle='#d2eaff';c.fillRect(x,57,18,4);c.fillRect(x,64,18,4);
          c.fillStyle='#ffcb9c';c.fillRect(x-2,108,27,3);
          c.fillStyle='#6287ac';c.fillRect(x,115,22,6);
        }
      }
    });
    environment.mapping=T.EquirectangularReflectionMapping;
    scene.environment=environment;
    const lacquer=(color,opts)=>keep(new T.MeshPhysicalMaterial({
      color,...opts,clearcoat:.82,clearcoatRoughness:.125,envMapIntensity:showroom?1.18:1.04
    }));
    const paintSets=Liveries.specs.map(({body,trim})=>[
      lacquer(body,{metalness:.42,roughness:.27}),lacquer(trim,{metalness:.28,roughness:.25,side:T.DoubleSide})
    ]);
    const kits=[];
    const kit=i=>kits[i]??=Liveries.create(i,texture,lacquer);
    // Monotone cubic sections keep the pressure surfaces smooth at the narrow ends.
    function fairing(rows){
      const samples=[rows[0]];
      for(let j=1;j<rows.length;j++){
        const a=rows[j-1],b=rows[j],dz=b[0]-a[0];
        const steps=min(6,Math.ceil(dz/.09)+1);
        for(let i=1;i<steps;i++){
          const t=i/steps,u=1-t;
          samples.push(a.map((x,k)=>{
            const d=(b[k]-x)/dz;
            function slope(n){
              if(n<=0||n>=rows.length)return d;
              const p=rows[n-1],q=rows[n],s=(q[k]-p[k])/(q[0]-p[0]);
              return s*d>0?2*s*d/(s+d):0;
            }
            return x+(b[k]-x)*t*t*(3-2*t)+dz*t*u*(u*slope(j-1)-t*slope(j+1));
          }));
        }
        samples.push(b);
      }
      return samples;
    }

    // Duplicate the top and bottom seam to give both sides readable markings.
    function shell(o,m,sections,part){
      if(part)sections=fairing(sections);
      const vertices=[],faces=[],uv=[],N=part?24:8;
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
      if(part){
        const normals=geom.attributes.normal,half=normals.count/2,v=vec(),q=vec();
        for(let j=0;j<half;j+=N+1)for(const k of [j,j+N]){
          v.fromBufferAttribute(normals,k).add(q.fromBufferAttribute(normals,k+half)).normalize();
          normals.setXYZ(k,v.x,v.y,v.z);normals.setXYZ(k+half,v.x,v.y,v.z);
        }
      }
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
    const slick=mat(0xffffff,{map:tread,bumpMap:tread,bumpScale:.0018,roughness:.65,metalness:.035,envMapIntensity:.22});
    const treadWet=texture(512,128,(c,w,h)=>{
      c.drawImage(tread.image,0,0);
      for(const d of [-1,1])for(let x=-42;x<w+36;x+=32){
        for(const [color,y,thickness] of [['#53545b',1.8,5],['#06070a',0,4]]){
          c.strokeStyle=color;c.lineWidth=thickness;
          c.beginPath();c.moveTo(x,64+d*6+y);
          c.bezierCurveTo(x+18,64+d*16+y,x+13,64+d*28+y,x+34,64+d*40+y);
          c.stroke();
        }
      }
      for(const y of [34,53,75,94]){
        c.fillStyle='#484a50';c.fillRect(0,y-1,w,6);
        c.fillStyle='#060709';c.fillRect(0,y,w,4);
      }
    },true);
    const tyres=[.313,.392].map(w=>keep(new T.LatheGeometry([
      [.194,-.50],[.276,-.54],[.322,-.52],[.348,-.47],[.356,-.42],[.36,-.35],
      [.361,0],[.36,.35],[.356,.42],[.348,.47],[.322,.52],[.276,.54],[.194,.50]
    ].map(([x,y])=>new T.Vector2(x,y*w)),52)));
    const rivalTyres=[.313,.392].map(w=>keep(new T.LatheGeometry([
      [.01,-.48],[.29,-.5],[.344,-.47],[.36,-.36],[.36,.36],[.344,.47],[.29,.5],[.01,.48]
    ].map(([x,y])=>new T.Vector2(x,y*w)),20)));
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
    // The player's brake pedal must not change the intensity of the grid's rain lights.
    const rivalGlow=keep(brakeGlow.clone());
    const rivalLed=flat(0xc41c0e);
    function wingPlate(o,d){
      const shape=new T.Shape();
      shape.moveTo(-.32,0);shape.lineTo(.266,0);shape.lineTo(.266,.244);
      shape.bezierCurveTo(.12,.25,-.04,.216,-.14,.134);shape.lineTo(-.32,.043);shape.closePath();
      const part=mesh(o,new T.ExtrudeGeometry(shape,{depth:.014,bevelSegments:2,bevelSize:.007,bevelThickness:.004}),carbon,d*.948,.091,-2.548);
      part.rotation.y=-PI/2;return part;
    }
    const haloRadius=.059,pillarRadius=.053;
    // Slots, rotor cooling holes and a brushed annulus behind the rotating spokes.
    const rotor=mat(0xb9c2c9,{metalness:.65,roughness:.36,map:texture(256,256,c=>{
      c.translate(128,128);c.fillStyle='#252830';c.fillRect(-128,-128,256,256);
      for(let r=64;r<128;r++){
        const v=124+Math.round(28*cos(r*1.72)+13*cos(r*.51));
        c.strokeStyle='rgb('+v+','+v+','+(v+5)+')';c.lineWidth=1.6;
        c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
      }
      for(let i=0;i<32;i++){
        c.rotate(TAU/32);c.fillStyle='#121519';
        for(let j=0;j<3;j++){c.beginPath();c.arc(78+j*17,j*4,3.8,0,TAU);c.fill()}
      }
    })});
    const discFace=keep(new T.CircleGeometry(.176,44));
    const titanium=mat(0x928272,{metalness:.84,roughness:.31});
    const fastener=keep(new T.CylinderGeometry(.006,.006,.007,6));
    function flap(parent,m,x,y,z,width,chord,camber){
      const profile=new T.Shape();
      profile.moveTo(0,0);
      profile.bezierCurveTo(chord*.09,camber*.57,chord*.44,camber*.06,chord,camber);
      profile.bezierCurveTo(chord*.55,-camber*.3,chord*.04,-camber*.62,0,0);
      const geometry=new T.ExtrudeGeometry(profile,{depth:width,curveSegments:10,bevelThickness:.003,bevelSize:.003,bevelSegments:2});
      const blade=mesh(parent,geometry,m,x+width/2,y,z);
      blade.rotation.y=-PI/2;
      return blade;
    }
    // Merge rigid solid parts in their parent's local space. Steering, damage and
    // team-specific panels must keep their independent transforms and materials.
    function batchRigid(parent,moving){
      const groups=new Map();
      for(const obj of parent.children){
        if(!obj.isMesh||obj.children.length||moving.has(obj)||obj.material.transparent)continue;
        if(!groups.has(obj.material))groups.set(obj.material,[]);
        groups.get(obj.material).push(obj);
      }
      const v=vec(),normal=new T.Matrix3();
      for(const [material,parts] of groups){
        if(parts.length<2)continue;
        const positions=[],normals=[],uv=[],indices=[];
        for(const obj of parts){
          obj.updateMatrix();normal.getNormalMatrix(obj.matrix);
          const geo=obj.geometry,attr=geo.attributes,offset=positions.length/3;
          for(let i=0;i<attr.position.count;i++){
            v.fromBufferAttribute(attr.position,i).applyMatrix4(obj.matrix);
            positions.push(v.x,v.y,v.z);
            v.fromBufferAttribute(attr.normal,i).applyMatrix3(normal).normalize();
            normals.push(v.x,v.y,v.z);
            uv.push(attr.uv.getX(i),attr.uv.getY(i));
          }
          if(geo.index)for(const i of geo.index.array)indices.push(offset+i);
          else for(let i=0;i<attr.position.count;i++)indices.push(offset+i);
          parent.remove(obj);
        }
        const merged=new T.BufferGeometry();
        merged.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        merged.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
        merged.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        merged.setIndex(indices);mesh(parent,merged,material,0,0,0);
      }
    }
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
      plane(o,shadow,0,showroom?.026:-.013,0,3.8,8.3,-PI/2);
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
        for(let j=0;j<3;j++)box(o,carbon,0,.118+j*.053,-2.74+j*.121,1.91,.028,.245).rotation.x=-.12;
        box(o,trim,0,.714,2.275,1.171,.018,.036);
        box(o,graphite,0,.895,2.048,.079,.062,.28).rotation.x=.14;
        for(const d of [-1,1]){
          box(o,steel,d*.401,.378,2.067,.602,.015,.04).rotation.z=d*.43;
          box(o,graphite,d*.331,.488,2.088,.552,.026,.07).rotation.z=-d*.84;
          box(o,carbon,d*.319,.435,2.135,.418,.026,.21).rotation.x=-.19;
          box(o,trim,d*.53,.193,.862,.22,.022,1.08).rotation.y=-d*.33;
        }
        for(const d of [-1,1]){
          painted(shell(o,paint,[[-.6,.18,.24,.46,d*.485],[-.23,.3,.16,.68,d*.53],[1.3,.16,.15,.38,d*.35]]));
          // Open wishbones, extractor strakes, and cut under the sidepods.
          for(const z of [-1.69,1.68])for(const offset of [-1,1]){
            const arm=box(o,carbon,d*.448,.356+offset*.082,z,.77,.027,.059);
            arm.rotation.z=-d*offset*.24;
          }
          box(o,carbon,d*.58,.585,-.53,.39,.118,.074).rotation.z=d*.098;
          box(o,graphite,d*.69,.191,.43,.236,.065,1.92);
          for(let j=0;j<3;j++)box(o,carbon,d*(.63+j*.061),.18,-.642,.017,.19,.38).rotation.y=-d*.24;
          for(let j=0;j<2;j++)box(o,steel,d*.31,.33+j*.065,2.035,.446,.013,.134).rotation.x=-.25;
          box(o,trim,d*.604,.891,2.1,.048,.024,.46);
          box(o,rivalLed,d*.60,.784,2.346,.032,.172,.03);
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
              mesh(wheel,discFace,rotor,side*(w*.5+.0175),0,0).rotation.y=side*PI/2;
              for(let k=0;k<8;k++){
                const a=k*PI/4;
                mesh(wheel,fastener,steel,side*(w*.5+.034),.072*cos(a),.072*sin(a)).rotation.z=PI/2;
              }
              const disc=mesh(wheel,new T.TorusGeometry(.183,.016,8,36),steel,side*(w*.5+.013),0,0);
              disc.rotation.y=PI/2;
              const rim=mesh(wheel,wheelRim,graphite,side*(w*.5+.014),0,0);rim.rotation.y=PI/2;
              cyl(wheel,black,side*(w*.5+.007),0,0,.225,.019,true);
              const ring=mesh(wheel,new T.TorusGeometry(.302,.004,6,40),white,side*(w*.5+.021),0,0);
              ring.rotation.y=PI/2;ring.name='compound';
              for(let i=0;i<8;i++)box(wheel,graphite,side*(w*.5+.02),0,0,.008,.016,.421).rotation.x=i*PI/8;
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
      const topFlap=detail?flap(tail,aeroSkin,0,.124,-.151,1.18,.368,.053):box(tail,graphite,0,.15,.057,1.22,.038,.363);
      topFlap.rotation.x=-.09;
      box(o,black,0,.229,2.005,1.332,.184,.415);
      const led=box(o,detail?ledMesh:flat(0xef2420),0,.317,2.241,.106,.157,.046);
      if(detail){
        // Rear actuator, beam wing and heat-stained titanium lip.
        box(tail,graphite,0,.129,-.069,.066,.059,.289).rotation.x=.20;
        rod(tail,chrome,[0,.08,-.18],[0,.195,.114],.009);
        for(const d of [-1,1]){
          rod(tail,carbon,[d*.044,.09,-.13],[d*.044,.176,.105],.008);
          box(tail,chrome,d*.566,.111,.142,.018,.062,.032);
          for(let k=0;k<3;k++)mesh(tail,fastener,chrome,d*.558,.035-k*.035,.195).rotation.x=PI/2;
          const beam=flap(o,aeroSkin,d*.349,.422,2.067,.45,.194,.051);
          removable(beam,'rear',d>0?.4:.52);
          rod(o,chrome,[d*.11,.44,1.99],[d*.707,.328,1.815],.011);
          rod(o,graphite,[d*.17,.52,1.89],[d*.696,.209,1.722],.019);
          tube(o,graphite,[[d*.154,.345,2.194],[d*.31,.31,2.201],[d*.48,.278,2.262],[d*.585,.265,2.29]],.01);
          for(let i=0;i<4;i++){
            const rib=box(o,graphite,d*(.122+i*.135),.152,2.309,.008,.181,.076);
            rib.rotation.x=.29;rib.rotation.y=d*.12;
          }
        }
        mesh(o,new T.TorusGeometry(.065,.004,8,40),titanium,0,.508,2.212);
        for(let i=0;i<12;i++)
          mesh(o,fastener,steel,.073*cos(i*PI/6),.508+.073*sin(i*PI/6),2.204).rotation.x=PI/2;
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
      if(detail){
        const moving=new Set([led,topFlap,...cockpitParts,...noseParts,...rings,...badges,...aero,
          ...livery.map(([obj])=>obj),...wraps.map(([obj])=>obj),...damageParts.map(p=>p.obj)]);
        for(const {wheel} of wheels)batchRigid(wheel,moving);
        batchRigid(o,moving);batchRigid(tail,moving);
        o.traverse(obj=>{
          if(!obj.isMesh||obj.material.transparent)return;
          obj.castShadow=true;obj.receiveShadow=true;
        });
      }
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
    // Restrict the shadow frustum to the car and the next part of the track.
    // The soft tyre footprints remain as contact occlusion on slower devices.
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    scene.add(sun.target);
    sun.castShadow=true;
    const span=showroom?4.3:20;
    const mobile=matchMedia('(pointer:coarse)').matches;
    const shadowSize=showroom?1024:mobile?768:1536;
    sun.shadow.mapSize.set(shadowSize,shadowSize);
    Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.5,far:140});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=showroom?-.000015:-.00009;
    sun.shadow.normalBias=showroom?.004:.022;
    keep(sun.shadow);
    const car=createCar(0,true);
    const compound={S:flat(0xff2727),M:flat(0xffd020),H:white,W:flat(0x309cff)};
    let width=0,height=0,aspect,low=false,reduced=mobile;
    function resize(){
      width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
      aspect=width/height;
      renderer.setPixelRatio(min(max(showroom?1.65:1,devicePixelRatio||1),2,Math.sqrt((low?610000:showroom?2100000:reduced?1030000:1800000)/width/height)));
      renderer.setSize(width,height,false);
      camera.aspect=aspect;camera.fov=showroom?28:aspect<1?79:55;camera.updateProjectionMatrix();
    }
    function dispose(){
      resources.forEach(o=>o.dispose());resources.clear();renderer.dispose();renderer.forceContextLoss();
    }
    if(showroom){
      renderer.setClearColor(0,0);
      renderer.shadowMap.autoUpdate=false;
      // A soft-edged apron anchors the tyres without hiding the circuit photo.
      const grit=noise('#282931',.049,26000);grit.repeat.set(10,10);
      const fade=texture(256,256,(c,w,h)=>{
        const grad=c.createRadialGradient(128,128,26,128,128,125);
        grad.addColorStop(0,'white');grad.addColorStop(.64,'#999');grad.addColorStop(1,'black');
        c.fillStyle=grad;c.fillRect(0,0,w,h);
      });
      const apron=mat(0x909097,{transparent:true,depthWrite:false,alphaMap:fade,map:grit,roughness:.63,metalness:.1});
      const floor=plane(scene,apron,0,0,0,14,14,-PI/2);
      floor.receiveShadow=true;floor.renderOrder=-2;
      // Only rerender the pit mirror when the garage itself redraws.
      const mirror=new T.PerspectiveCamera(),pixel=new T.Vector2();
      const pit=keep(new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace}));
      apron.onBeforeCompile=shader=>{
        shader.uniforms.pit={value:pit.texture};
        shader.uniforms.pixel={value:pixel};
        shader.fragmentShader='uniform sampler2D pit;uniform vec2 pixel;\n'+shader.fragmentShader
          .replace('#include <opaque_fragment>',`
            vec2 coords=gl_FragCoord.xy*pixel;
            coords.y=1.-coords.y;
            vec2 blur=vec2(1.7,4.2)*pixel;
            vec4 reflection=texture2D(pit,coords)*.32;
            reflection+=.17*(texture2D(pit,coords+blur)+texture2D(pit,coords-blur)
                        +texture2D(pit,coords+vec2(blur.x,-blur.y))+texture2D(pit,coords-vec2(blur.x,-blur.y)));
            outgoingLight=mix(outgoingLight,reflection.rgb,.42*reflection.a*diffuseColor.a);
            #include <opaque_fragment>`);
      };
      function drawPit(){
        pit.setSize(Math.ceil(canvas.width*.5),Math.ceil(canvas.height*.5));
        pixel.set(1/canvas.width,1/canvas.height);
        mirror.copy(camera);mirror.position.y*=-1;mirror.lookAt(0,-.8,-.31);
        floor.visible=false;
        renderer.shadowMap.needsUpdate=true;
        renderer.setRenderTarget(pit);renderer.render(scene,mirror);
        renderer.setRenderTarget(null);
        floor.visible=true;
      }
      const softbox=add(scene,new T.PointLight(0xc0eaff,32,12),2,3.2,-2.6);
      add(scene,new T.PointLight(0xffe6d3,24,7),-2.6,2.7,1.8);
      sun.intensity=1.42;ambient.intensity=.82;
      add(scene,new T.DirectionalLight(0xdce9ff,1.45),-5,3,-7);
      return {resize,dispose,draw(i){
        resize();if(!width||!height)return;
        car.team(i);car.rings.forEach(r=>r.material=compound.H);softbox.color.set(Racing.teams[i][1]);
        car.turns.forEach(o=>o.rotation.y=-.12);
        camera.position.set(-6.41,1.93,-4.9).multiplyScalar(max(1,1.76/aspect));
        camera.lookAt(0,.80,-.31);drawPit();renderer.render(scene,camera);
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
      side:T.BackSide,depthWrite:false,uniforms:{useLinearSky:{value:false},direction:{value:vec(0,0,1)},wet:{value:0},clouds:{value:cloudMap}},
      vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 v;uniform bool useLinearSky;uniform vec3 direction;uniform float wet;uniform sampler2D clouds;
      void main(){
        vec3 d=normalize(v);
        float h=clamp(d.y,0.,1.);
        vec2 st=d.xz/(h+.12)*.043;
        st+=.014*texture2D(clouds,st*.63).rg;
        float mist=texture2D(clouds,st).r*.52+texture2D(clouds,2.1*st).r*.25+
                   texture2D(clouds,4.3*st).r*.14+texture2D(clouds,9.1*st).r*.09;
        float veil=smoothstep(.39,.8,mist)*smoothstep(.0,.14,h);
        float mantle=texture2D(clouds,st*.35).r;
        veil*=smoothstep(.12,.76,mantle);
        float sun=max(0.,dot(d,direction));
        vec3 sky=mix(vec3(1.,.89,.77),vec3(.055,.31,.61),1.-exp(-h*4.4));
        sky=mix(sky,mix(vec3(.74,.8,.88),vec3(1.,.99,.96),mist),veil*.83);
        sky+=vec3(.06,.046,.023)*pow(sun,6.)*(1.-veil);
        sky+=vec3(1.,.85,.56)*(.55*pow(sun,18.)+.83*pow(sun,256.)+1.-smoothstep(.019,.024,distance(d,direction)));
        sky=mix(sky,mix(vec3(.78,.82,.86),vec3(.16,.22,.33),sqrt(h))-mist*.17-.08*mantle,wet);
        ${night?`
          float warm=.23+.77*pow(max(0.,dot(d.xz,normalize(direction.xz))),4.);
          sky=mix(vec3(.37,.445,.64),vec3(.023,.063,.17),1.-exp(-h*7.));
          sky+=vec3(.69,.245,.076)*exp(-h*12.)*warm+vec3(.28,.067,.041)*exp(-h*7.);
          sky+=mix(vec3(.33,.19,.16),vec3(.085,.117,.17),smoothstep(.0,.32,h))*veil - .067*mist;
          sky+=vec3(.14,.155,.05)*exp(-h*20.);
          sky=mix(sky,mix(vec3(.39,.46,.54),vec3(.04,.08,.16),1.-exp(-h*8.))-mist*.17,wet*.92);
          vec2 stars=fract(d.xz/(h+.25)*176.);
          float seed=texture2D(clouds,floor(d.xz/(h+.25)*176.)/128.+.00390625).r;
          sky+=smoothstep(.984,1.,seed)*(1.-smoothstep(.0,.18,length(stars-.5)))*.56*(1.-wet)*smoothstep(.05,.4,h);
        `:''}
        ${desert?'':`sky=mix(vec3(.63,.74,.72)-.22*wet,sky,smoothstep(-.016,.063,d.y));`}
        gl_FragColor=vec4(sky,1.);
        if(useLinearSky)gl_FragColor.rgb=pow(max(sky,vec3(0.)),vec3(2.2));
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
    const asphalt=mat(0xffffff,{map:surface,roughness:.84,metalness:0,envMapIntensity:.35});
    const wetness={value:0};
    asphalt.onBeforeCompile=shader=>{
      shader.uniforms.puddle=wetness;
      shader.vertexShader='varying vec3 roadUV; attribute float groove;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nroadUV=vec3(uv,groove);');
      shader.fragmentShader='varying vec3 roadUV;uniform float puddle;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          float across=(roadUV.x-.5)*13.6;
          float rubber=abs(across-roadUV.z);
          float polish=1.-smoothstep(.06,.38,abs(rubber-.85));
          float edge=smoothstep(4.7,6.8,abs(across));
          float aggregate=texture2D(map,roadUV.xy*vec2(4.7,2.4)).r-.084;
          float ripples=texture2D(map,roadUV.xy*vec2(.41,.069)).r-.084;
          float waves=sin(across*2.7+roadUV.y*.87)+cos(across*5.2-roadUV.y*1.1);
          float pooled=clamp(.65+.13*waves+ripples*5.-polish*.38,.0,1.);
          float moisture=puddle*smoothstep(.02,.93,pooled);
          diffuseColor.rgb*=.84-.23*(1.-smoothstep(.3,1.85,rubber))-.22*polish-.18*edge;
          diffuseColor.rgb*=.86+.14*smoothstep(.004,.012,abs(fract(roadUV.x*3.+.01)-.5));
          diffuseColor.rgb*=clamp(1.+aggregate*4.+ripples*.93,.53,1.52)*(1.-.49*puddle);
        `)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.1*puddle-.22*moisture-.09*polish+aggregate*.47,.19,.95);
        `)
        .replace('#include <opaque_fragment>',`
          float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
          float shine=moisture*(.16+.84*grazing);
          ${night?`
            float cycle=roadUV.y*${(TAU*6/(lampSteps*step)).toFixed(8)};
            float pool=pow(.5+.5*cos(cycle),3.);
            float lane=pow(abs(roadUV.x-.5)*2.,2.);
            float streak=pow(.5+.5*cos(cycle-1.6+ripples*9.+waves*.19),5.);
            float strip=pow(max(0.,1.-abs(abs(across)+ripples*8.-4.7)*.29),3.);
            outgoingLight*=.53+pool*(.48+lane*.48);
            outgoingLight+=vec3(.62,.79,1.)*streak*(.020+shine*.44)*(.08+lane+strip*1.35);
            outgoingLight+=vec3(.49,.57,.72)*shine*(.02+.18*grazing)*(1.-lane);
          `:`
            outgoingLight+=vec3(.44,.62,.81)*shine*(.07+.42*grazing);
          `}
          #include <opaque_fragment>
          gl_FragColor.a=1.-clamp((.16*puddle+.84*moisture)*(.56+.44*grazing+aggregate*4.),0.,.9);`);
    };
    // A soft pool of cool light follows the car under the floodlights.
    const overhead=night?add(scene,new T.PointLight(0xd8eaff,0,24),0,0,0):null;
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
        if(m.userData.barrier)uv.push(along*.375,0,along*.375,1);
        else uv.push(0,along,1,along);
        if(m===asphalt)groove.push(p.line,p.line);
        if(j<count&&filter(j)){const k=j*2;ids.push(k,k+1,k+2,k+2,k+1,k+3)}
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(groove.length)geo.setAttribute('groove',new T.Float32BufferAttribute(groove,1));
      geo.setIndex(ids);geo.computeVertexNormals();m.side=T.DoubleSide;
      const strip=mesh(scene,geo,m,0,0,0);
      strip.receiveShadow=m.isMeshStandardMaterial===true;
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
    const wetVerge=mat(0xffffff,{map:noise(desert?'#93786b':'#4c712c',.187,40000),roughness:.98,metalness:0});
    if(!desert){
      // Alternating mower passes and fine leaf texture, measured along the track.
      const grass=texture(512,512,(c,w,h)=>{
        let seed=2988;
        const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
        c.fillStyle='#426525';c.fillRect(0,0,w,h);
        for(let i=0;i<8;i++){
          c.fillStyle=i%2?'#ceca5b21':'#0e351c25';c.fillRect(i*64,0,64,h);
        }
        for(let i=0;i<44000;i++){
          const x=w*rand(),y=h*rand();
          c.fillStyle=i%3?'#1a2c1659':'#cbce6b77';
          c.fillRect(x,y,rand()*2+.45,rand()*4+1);
        }
      },true);
      grass.repeat.set(1,1.35);wetVerge.map=grass;
    }
    // Trackside concrete, inset joints, tie holes and rubber scuffs.
    const wall=mat(0xffffff,{roughness:.79,metalness:.015,map:texture(768,96,(ctx,w,h)=>{
      let seed=444;
      const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
      for(let j=0;j<4;j++){
        const x=192*j;
        const tint=ctx.createLinearGradient(0,0,0,h);
        tint.addColorStop(0,j<2?'#f7f2eb':'#f93332');tint.addColorStop(.12,j<2?'#aaa8a2':'#ba191e');
        tint.addColorStop(.77,j<2?'#96908b':'#a61c23');tint.addColorStop(1,j<2?'#55555b':'#48191d');
        ctx.fillStyle=tint;ctx.fillRect(x,0,192,h);
        ctx.fillStyle='#12152088';ctx.fillRect(x,0,2,h);
        for(const dx of [19,167])for(const dy of [17,70]){
          ctx.fillStyle='#16141bbb';ctx.fillRect(x+dx,dy,4,4);
          ctx.fillStyle='#ffffff66';ctx.fillRect(x+dx,dy+4,4,1);
        }
      }
      for(let j=0;j<4500;j++){
        ctx.fillStyle=j%2?'#0000001f':'#ffffff21';
        ctx.fillRect(rand()*w,rand()*h,rand()*3,.9);
      }
      for(let j=0;j<40;j++){
        ctx.fillStyle='#18152137';ctx.fillRect(rand()*w,45+rand()*22,rand()*90,rand()*2);
      }
    },true)});
    wall.userData.barrier=true;
    const rubberLine=flat(0x080809,{transparent:true,opacity:.115,depthWrite:false});
    for(const d of [-1,1]){
      const curb=j=>track.curb(j,d);
      stripe(d*6.38,d*6.56,.017,mark);
      stripe(d*6.56,d*7.6,.022,mark,curb,.074);
      stripe(d*6.56,d*7.6,.031,kerb,j=>curb(j)&&j%2===0,.086);
      stripe(d*6.56,d*8.6,.002,turf,curb);
      stripe(d*6.67,d*12,-.036,wetVerge);
      stripe(d*12,d*40,-.049,verge,undefined,-1);
      stripe(d*40,d*40,-1,verge,undefined,bottom-1);
      stripe(d*2,d*2.52,.012,rubberLine,j=>abs(at(j+9).bend)>.004);
      stripe(d*11.4,d*11.4,-.08,wall,undefined,1.05);
      stripe(d*11.28,d*11.54,1.055,concrete);
      stripe(d*10.91,d*11.4,.022,rubberLine);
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
      if(!night)block(white,i,-20,11.44,17,.4,9.08,-.085);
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
    const wind={value:0};
    if(index===0){
      // Tensioned canopy panels, with a bright lip over the main straight.
      const canopies=[],seams=[];
      for(let s=-183;s<231;s+=18){
        const base=canopies.length/3;
        for(let z=0;z<=8;z++)for(let x=0;x<=6;x++){
          const m=s+z*2.25;
          const ridge=sin(z*PI/8)**2*sin(x*PI/6)**2;
          canopies.push(...pos(sample(m),-11.82-x*2.64,elevation(m)+11.44+ridge*5.2+.22*cos(x*.61)));
          if(x<6&&z<8){
            const a=base+7*z+x;
            seams.push(a,a+1,a+7,a+7,a+1,a+8);
          }
        }
        block(steel,s+9,-19.7,14.18,.16,8.7,.16);
        block(eave,s+9,-19.7,18.55,.22,.21,.21);
        block(steel,s,-13.1,10.36,.084,3.54,.12,-.91);
        block(steel,s,-13.1,7.23,.14,8.3,.14);
        block(screen,s,-11.9,10.58,.29,.88,17.95);
        for(const x of [-11.64,12.46])block(eave,s+9,x,x<0?10.11:7.16,.11,.08,17.92);
      }
      const canopy=new T.BufferGeometry();
      canopy.setAttribute('position',new T.Float32BufferAttribute(canopies,3));
      canopy.setIndex(seams);canopy.computeVertexNormals();
      mesh(scene,canopy,mat(0xfff9ea,{side:T.DoubleSide,roughness:.93,metalness:0}),0,0,0).castShadow=true;
      const fabric=mat(0xe4e8f0),lit=flat(0xffebcc);
      for(let s=-170;s<=220;s+=18){
        block(lit,s,-12.1,10.87,.14,.12,17.95);
        block(lit,s,12.3,7.44,.14,.12,17.95);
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
      cyl(tower,steel,0,41,0,.13,15);
      const banner=texture(240,144,(c,w,h)=>{
        c.fillStyle='#e51136';c.fillRect(0,0,w,h);
        c.fillStyle='#fff';c.beginPath();c.moveTo(0,0);
        for(let j=0;j<5;j++){c.lineTo(59,h*j/5);c.lineTo(92,h*(j+.5)/5)}
        c.lineTo(59,h);c.lineTo(0,h);c.fill();
      });
      const flag=mesh(tower,new T.PlaneGeometry(6.7,3.9,18,3),mat(0xffffff,{map:banner,side:T.DoubleSide}),3.3,46.6,0);
      flag.material.onBeforeCompile=shader=>{
        shader.uniforms.wind=wind;
        shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.z+=uv.x*(.82*sin(uv.x*9.-wind)+.21*cos(uv.y*5.+wind));');
      };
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
        const grad=c.createRadialGradient(64,64,0,64,64,60);
        for(const [r,a] of [[0,1],[.05,.95],[.10,.46],[.26,.094],[.52,.018],[1,0]])grad.addColorStop(r,'rgba(200,225,255,'+a+')');
        c.fillStyle=grad;c.fillRect(0,0,128,128);
        const flare=c.createLinearGradient(0,0,128,0);
        flare.addColorStop(0,'#91bbff00');flare.addColorStop(.5,'#e1f3ffd9');flare.addColorStop(1,'#91bbff00');
        c.fillStyle=flare;c.fillRect(0,63,128,2);
      });
      const spots=keep(new T.BufferGeometry());
      spots.setAttribute('position',new T.Float32BufferAttribute(glowSpots,3));
      const lights=add(scene,new T.Points(spots,keep(new T.PointsMaterial({map:glow,size:22,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))));
      lights.renderOrder=3;
      sun.color.set(0xffe6d5);ambient.color.set(0xc1dbff);ambient.groundColor.set(0x696b82);ambient.intensity=1.10;
      add(scene,new T.DirectionalLight(0xc2dcff,1.16),-15,32,14);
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
      stripe(11.45*d,11.45*d,1.04,meshFence,j=>j*step<(night?598:260)||j*step>track.length-100||index===7||index===3,4.14);
      for(let j=0;j<count;j+=2){
        if(j*step>=(night?598:260)&&j*step<=track.length-100&&index!==7&&index!==3)continue;
        block(edge,j*step,11.45*d,2.58,.075,3.15,.075);
        block(steel,j*step,11.21*d,4.52,.055,.92,.07,d*.55);
      }
      stripe(11.45*d,10.97*d,4.14,meshFence,j=>j*step<(night?598:260)||j*step>track.length-100||index===7||index===3,4.91);
      stripe(6.76*d,7.44*d,.093,mark,j=>j<32&&j%3===0);
    }
    const batches=new Map();
    for(const item of instances){
      if(!batches.has(item[0]))batches.set(item[0],[]);
      batches.get(item[0]).push(item);
    }
    for(const [m,matrices] of batches){
      const set=add(scene,new T.InstancedMesh(cube,m,matrices.length));keep(set);
      set.castShadow=[concrete,white,carbon,steel,edge].includes(m);
      set.receiveShadow=!!m.isMeshStandardMaterial;
      matrices.forEach(([,matrix],i)=>set.setMatrixAt(i,matrix));
    }
    // Crossed foliage cards, batched by species. Keep every trunk clear of nearby switchbacks.
    if(!desert){
      let seed=14513;
      const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
      // Soft contact and directional shade underneath the trees.
      const shadeMat=flat(0xffffff,{map:shadow.map,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide});
      const shadows=keep(add(scene,new T.InstancedMesh(keep(new T.PlaneGeometry()),shadeMat,2000)));
      const shade=new T.Object3D();
      let shadowCount=0;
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
          place(shade,s-1,x-.6,-.032-.951*(abs(x)-12)/28);
          shade.rotation.order='YXZ';shade.rotation.x=-PI/2;
          shade.scale.set(h*.75,h*1.1,1);shade.updateMatrix();
          shadows.setMatrixAt(shadowCount++,shade.matrix);
          for(let side=0;side<2;side++){
            dummy.rotation.y+=PI/2;dummy.updateMatrix();
            trees.setMatrixAt(k,dummy.matrix);trees.setColorAt(k++,tint);
          }
        }
        trees.count=k;trees.castShadow=true;
      }
      shadows.count=shadowCount;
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
      stand.castShadow=true;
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
      const ridgeSteps=1024;
      for(let j=0;j<=ridgeSteps;j++){
        const a=j*TAU/ridgeSteps,r=960-layer*110;
        const height=(.72+.21*sin(a*7)+.19*cos(a*13+index)+.14*sin(a*27+layer*7)+.04*sin(101*a)+.019*sin(189*a+layer)+.017*cos(411*a))*
          (index===6?145:index===2?94:night?41:55)*(1-.24*layer);
        for(const y of [-160,height]){
          v.push(r*sin(a),y,-r*cos(a));uv.push(j/ridgeSteps,y/150);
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
        if(!desert){
          for(let level=0;level<3;level++){
            c.fillStyle=['#48635e42','#294e4d4d','#123a3952'][level];
            c.beginPath();c.moveTo(0,h);
            for(let x=0;x<=w;x++){
              const a=TAU*x/w;
              const y=76+level*13+sin(2*a+level)*14+cos(5*a+level)*6+sin(11*a)*1.8;
              c.lineTo(x,y+sin(x*42.77)*.95);
            }
            c.lineTo(w,h);c.fill();
          }
        }
        // Break up the silhouette with ridges in the haze, lit on just one edge.
        let seed=144+layer;
        const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
        for(let i=0;i<1450;i++){
          const x=w*rand(),y=h*rand(),run=3+rand()*19;
          c.strokeStyle=i%4?'#15273b0a':'#fee2b419';c.lineWidth=.25+rand()*1.6;
          c.beginPath();c.moveTo(x,y);c.lineTo(x+run*.32,y+run*.33);
          c.lineTo(x+run,y+run*.68);c.stroke();
        }
        if(night)for(let i=0;i<490;i++){
          c.fillStyle=i%4?'#ffcd88':'#fff4ca';
          c.fillRect((i*37.45)%w,117+(i%11)*.87,.6,1);
        }
      },true);
      profile.repeat.x=desert?8:4;profile.wrapT=T.ClampToEdgeWrapping;
      const ridge=mesh(scene,geo,flat(0xffffff,{map:profile,side:T.DoubleSide,fog:false,transparent:true,opacity:.83,depthWrite:false}),0,0,0);
      ridge.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.a*=smoothstep(-.11,.16,vMapUv.y);');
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
    const guidePalette=[0x55ffe0,0xff9700,0xff1128].map(c=>new T.Color(c));
    const guideColors=new T.BufferAttribute(new Float32Array(verts.length),3);
    ribbon.setAttribute('color',guideColors);
    ribbon.setAttribute('position',new T.BufferAttribute(verts,3));
    ribbon.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
    ribbon.setIndex(indices);
    const mask=texture(64,128,c=>{
      c.fillStyle='#ffffff68';c.fillRect(0,0,64,128);
      c.fillStyle='#ffffffaf';c.fillRect(0,0,3,128);c.fillRect(61,0,3,128);
      c.lineJoin='round';c.lineWidth=12;c.strokeStyle='#fff';
      c.beginPath();c.moveTo(6,89);c.lineTo(32,43);c.lineTo(58,89);c.stroke();
    },true);
    const line=mesh(scene,ribbon,flat(0xffffff,{vertexColors:true,map:mask,transparent:true,opacity:.98,depthWrite:false,side:T.DoubleSide}),0,0,0);
    line.frustumCulled=false;
    function guide(g){
      line.visible=g.guide;if(!g.guide)return;
      const zones=track.guideZones(g);
      for(let j=0;j<=segments;j++){
        const s=(Math.floor(g.s/step)+j-3)*step,p=sample(s),x=p.line;
        const tone=guidePalette[track.guideColor(zones,s)];
        for(let l=0;l<2;l++){
          const idx=6*j+l*3;
          tone.toArray(guideColors.array,idx);
          verts.set(pos(p,x+(l?.38:-.38),.052+elevation(s)),idx);
        }
      }
      guideColors.needsUpdate=true;
      ribbon.attributes.position.needsUpdate=true;
    }
    // Spin the wheel faces on nearby rivals only. Far cars use the batched slicks.
    const raceWheel=mat(0xffffff,{roughness:.48,metalness:.31,map:texture(256,256,c=>{
      c.scale(2,2);c.translate(64,64);c.fillStyle='#101216';c.fillRect(-64,-64,128,128);
      for(let j=0;j<12;j++){c.rotate(PI/6);c.fillStyle='#565e68';c.fillRect(-3,19,6,23)}
      for(const [r,color,l] of [[43,'#949dab',2],[53,'#ffb62e',3],[12,'#383d47',7]]){
        c.lineWidth=l;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
      }
      c.fillStyle='#e6e5dd';c.font='italic 900 8px Arial';c.textAlign='center';
      for(const text of ['P ZERO','PIRELLI']){
        c.rotate(PI);c.save();c.rotate(-(text.length-1)*.056);
        for(const letter of text){c.fillText(letter,0,-55);c.rotate(.112)}
        c.restore();
      }
      c.fillStyle='#242937';c.beginPath();c.arc(0,0,10,0,TAU);c.fill();
      c.fillStyle='#e44123';c.fillRect(-4,-4,8,8);
    })});
    const disc=keep(new T.CircleGeometry(.349,36));
    const opponents=[];
    // At distance the wheels occupy only a few pixels. Preserve the silhouette
    // and team colours without drawing every suspension rod in the whole field.
    const distantTyre=keep(new T.CylinderGeometry(.36,.36,1,12));
    function opponent(id){
      const car=createCar(id,false);car.team(id);
      // Batch each distant rival into a single draw without changing the local car geometry.
      car.o.updateMatrixWorld(true);
      const positions=[],normals=[],colors=[],indices=[],distant=[];
      const tyreMatrix=new T.Matrix4(),tyreScale=new T.Matrix4();
      car.o.traverse(obj=>{
        if(!obj.geometry||obj.material===shadow)return;
        const geo=obj.geometry,p=geo.attributes.position,n=geo.attributes.normal;
        const normal=new T.Matrix3().getNormalMatrix(obj.matrixWorld),v=vec();
        const wheel=rivalTyres.indexOf(geo);
        const offset=positions.length/3;
        const from=indices.length;
        if(geo.index)for(const i of geo.index.array)indices.push(offset+i);
        else for(let i=0;i<p.count;i++)indices.push(offset+i);
        if(wheel<0&&geo!==cylinder&&geo.type!=='SphereGeometry'&&
           (geo!==cube||max(obj.scale.x,obj.scale.y,obj.scale.z)>.21)){
          for(let i=from;i<indices.length;i++)distant.push(indices[i]);
        }
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld);positions.push(v.x,v.y,v.z);
          v.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();normals.push(v.x,v.y,v.z);
          // Bake contact shading into the single-draw opponent model.
          const h=positions[positions.length-2],c=obj.material.color;
          const shade=.48+.52*Track.clamp(h*1.65,0,1);
          colors.push(c.r*shade,c.g*shade,c.b*shade);
        }
        if(wheel>=0){
          const start=positions.length/3,attr=distantTyre.attributes;
          tyreMatrix.multiplyMatrices(obj.matrixWorld,tyreScale.makeScale(1,wheel?.392:.313,1));
          for(const i of distantTyre.index.array)distant.push(start+i);
          for(let i=0;i<attr.position.count;i++){
            v.fromBufferAttribute(attr.position,i).applyMatrix4(tyreMatrix);
            positions.push(v.x,v.y,v.z);
            v.fromBufferAttribute(attr.normal,i).applyMatrix3(normal).normalize();
            normals.push(v.x,v.y,v.z);colors.push(.006,.007,.009);
          }
        }
      });
      scene.remove(car.o);
      const near=keep(new T.BufferGeometry()),far=keep(new T.BufferGeometry());
      near.setIndex(indices);far.setIndex(distant);
      for(const [name,data] of [['position',positions],['normal',normals],['color',colors]]){
        const attribute=new T.Float32BufferAttribute(data,3);
        near.setAttribute(name,attribute);far.setAttribute(name,attribute);
      }
      return {near,far};
    }
    const rivalMat=mat(0xffffff,{vertexColors:true,metalness:.34,roughness:.29,envMapIntensity:1.04}),models=[];
    // Beads on the lens. Project in screen space, leaving the vanishing
    // point clear. One batch, and no texture copies from the framebuffer.
    const beads=keep(new T.BufferGeometry()),seeds=[];
    for(let i=1;i<=180;i++)seeds.push((i*.75487766)%1,(i*.5698403)%1,(i*.438421)%1);
    beads.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
    const lens=add(scene,new T.Points(beads,keep(new T.ShaderMaterial({
      depthWrite:false,depthTest:false,transparent:true,
      uniforms:{time:{value:0},speed:{value:0},pixels:{value:0},rain:{value:0}},
      vertexShader:`
        uniform float time,speed,pixels,rain;
        varying float alpha;
        void main(){
          float t=fract(time*(.29+position.z*.45)+position.x*23.);
          vec2 pos=position.xy*2.-1.;
          float edge=smoothstep(.22,.85,length(pos*vec2(1.,1.4)));
          float size=.24+.76*pow(position.z,3.);
          pos+=pos*t*t*(.16+speed*.34);
          pos.y-=t*t*(1.-speed)*.33;
          pos.x+=sin(t*12.+position.x*19.)*.004*t;
          gl_Position=vec4(pos,0.,1.);
          gl_PointSize=pixels*size*(.84+.16*t);
          alpha=rain*edge*smoothstep(.0,.11,t)*(1.-smoothstep(.62,1.,t))*(.32+.51*size);
        }`,
      fragmentShader:`
        varying float alpha;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          p.x*=1.17+.18*p.y;
          float d=length(p);
          if(d>1.) discard;
          float rim=smoothstep(.56,.94,d);
          float spec=1.-smoothstep(.04,.31,length(p+vec2(.26,.39)));
          float shine=spec+rim*max(.0,p.y+.13);
          vec3 col=mix(vec3(.05,.085,.12),vec3(.88,.95,1.),shine);
          gl_FragColor=vec4(col,alpha*(.24+rim*.27+.62*shine)*(1.-smoothstep(.83,1.,d)));
        }`
    }))));
    lens.frustumCulled=false;lens.renderOrder=10;
    const trailMat=flat(0xffffff,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:texture(64,256,(c,w,h)=>{
      for(let y=0;y<h;y++){
        const f=y/h,x=32+sin(y*53)*3+sin(y*.11)*2,wave=8+f*16;
        const grad=c.createLinearGradient(x-wave,0,x+wave,0);
        grad.addColorStop(0,'#ff190000');grad.addColorStop(.5,'#ff1500');grad.addColorStop(1,'#ff190000');
        c.globalAlpha=(1-f)*(.53+.28*sin(y*31)+.17*cos(y*3));c.fillStyle=grad;c.fillRect(0,y,w,1);
      }
    })});
    function taillightTrail(o){
      const flare=plane(o,trailMat,0,-.017,3.54,.76,2.95,-PI/2);
      flare.visible=false;return flare;
    }
    const sprayLight=taillightTrail(car.o);
    const drops=new Float32Array(680*6);
    const rainGeo=keep(new T.BufferGeometry());rainGeo.setAttribute('position',new T.BufferAttribute(drops,3));
    const rain=add(scene,new T.LineSegments(rainGeo,keep(new T.LineBasicMaterial({color:0xc2e1ff,transparent:true,depthWrite:false}))));
    rain.frustumCulled=false;
    const travelDir=vec();
    function rainfall(g){
      const speed=min(1,g.v/86);
      lens.visible=rain.visible=g.water>.035;
      if(!rain.visible)return;
      const lensState=lens.material.uniforms;
      lensState.time.value=g.elapsed;
      lensState.speed.value=speed;
      lensState.pixels.value=Track.clamp(canvas.height*.023,11,26);
      lensState.rain.value=g.water;
      beads.setDrawRange(0,Math.ceil((low?98:180)*g.water));
      const n=Math.ceil((low?320:680)*g.water);
      camera.getWorldDirection(travelDir);travelDir.y=0;travelDir.normalize();
      for(let i=0;i<n;i++){
        const f=i*6,u=(i*.618034+g.elapsed*1.94)%1,d=2+((i*.312591+1-(g.s/13)%1)%1)*13;
        const x=(i*.845679%1-.5)*18+.25*u,streak=.13+speed*.39;
        drops[f]=camera.position.x+travelDir.x*d-travelDir.z*x;
        drops[f+1]=camera.position.y+4-u*8;
        drops[f+2]=camera.position.z+travelDir.z*d+travelDir.x*x;
        drops[f+3]=drops[f]+.023-travelDir.x*streak;
        drops[f+4]=drops[f+1]-.19;
        drops[f+5]=drops[f+2]-travelDir.z*streak;
      }
      rainGeo.setDrawRange(0,n*2);
      rain.material.opacity=g.water*(reduced?.31:.17);rainGeo.attributes.position.needsUpdate=true;
    }
    const damp=new T.Color(night?0x515e72:0x9ca8b6),clear=new T.Color(desert?0xffe6cc:0x9cbbb8);
    function weather(g){
      const dir=sky.material.uniforms.direction.value;
      const a=.39+g.elapsed*.002;
      dir.set(sin(a),.2+.08*sin(g.elapsed*.006),-cos(a)).normalize();
      wind.value=g.elapsed*(4+g.water*3);
      sky.material.uniforms.wet.value=g.water;
      sun.position.copy(dir).multiplyScalar(90);sun.intensity=2.65*(1-.83*g.water);
      if(night){
        const pool=.5+.5*cos(g.s/(step*lampSteps)*TAU);
        sun.intensity=(1.04+pool*1.54)*(1-.37*g.water);
        sun.position.set(sin(g.s/track.length*TAU*18)*26,46,cos(g.s/track.length*TAU*22)*24);
        const pitch=step*lampSteps,nearest=Math.round(g.s/pitch)*pitch;
        place(overhead,nearest,Track.clamp(g.x*1.5,-8,8),10.5);
        overhead.intensity=low?0:pool*(132+85*g.water);
        scene.fog.color.set(0x776b88).lerp(damp,g.water);
      }
      else scene.fog.color.copy(clear).lerp(damp,g.water);
      scene.fog.density=(night?.00265:.00185)+g.water*.00365;
      wetness.value=g.water;
      wetVerge.color.setScalar(1-.50*g.water);
      wall.color.setScalar(1-.38*g.water);
      wall.roughness=.76-.45*g.water;
      concrete.color.setScalar(1-.28*g.water);
      kerb.roughness=mark.roughness=.61-.37*g.water;
      asphalt.roughness=.87-.41*g.water;
      slick.bumpMap=slick.map=g.rubber==='W'?treadWet:tread;
      slick.roughness=.56-.29*g.water;
      slick.envMapIntensity=.24+.29*g.water;
      rainfall(g);
    }
    // One point cloud of spray for the grid, using small staggered wakes per rear tyre.
    const wakes=keep(new T.BufferGeometry());
    const perCar=64;
    const sprayPoints=new Float32Array(23*perCar*3);
    wakes.setAttribute('position',new T.BufferAttribute(sprayPoints,3));
    const haze=texture(64,64,c=>{
      const g=c.createRadialGradient(32,32,1,32,32,32);
      g.addColorStop(0,'#e5f1ff88');g.addColorStop(.41,'#c7d7e748');g.addColorStop(1,'#a5bacd00');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    });
    const wake=add(scene,new T.Points(wakes,keep(new T.PointsMaterial({map:haze,size:2.1,transparent:true,depthWrite:false}))));
    wake.frustumCulled=false;
    function plumes(g,cockpit){
      wake.visible=g.water>.18;
      if(!wake.visible)return;
      wake.material.opacity=g.water*(low?.32:reduced?.23:.135);let n=0;
      const density=low?32:perCar;
      function emit(a,o,id){
        if(!o.visible||a.v<7||o.position.distanceToSquared(camera.position)>82**2)return;
        const theta=-o.rotation.y,dx=cos(theta),dz=sin(theta),speed=min(a.v/60,1);
        for(let j=0;j<density;j++){
          const u=(g.elapsed*1.96+(j*17%density)/density+id*.239)%1;
          const side=(j%2?1:-1)*(.84+u*(.29+sin(j*734+id)*1.12));
          const length=1.94+u*(1.9+speed*(id===22?2.45:8));
          sprayPoints[n++]=o.position.x+dx*side-dz*length;
          sprayPoints[n++]=o.position.y+.095+u*speed*((id===22?.56:1.55)+.51*cos(j*458));
          sprayPoints[n++]=o.position.z+dz*side+dx*length;
        }
      }
      if(!cockpit)emit(g,car.o,22);
      for(const a of g.field)emit(a,opponents[a.id],a.id);
      wakes.setDrawRange(0,n/3);wakes.attributes.position.needsUpdate=true;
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
    // The asphalt writes its water mask into otherwise unused opaque alpha.
    // Reconstruct road points from the same frame's depth, then trace reflected
    // rays in screen space. A miss leaves the existing environment lighting intact.
    function wetPass(){
      const target=keep(new T.WebGLRenderTarget(canvas.width,canvas.height,{
        colorSpace:T.SRGBColorSpace,samples:min(4,renderer.capabilities.maxSamples),
        depthTexture:new T.DepthTexture(canvas.width,canvas.height,T.UnsignedIntType)
      }));
      const image=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
      const up=vec(),pixel=new T.Vector2();
      const material=keep(new T.ShaderMaterial({
        depthTest:false,depthWrite:false,
        uniforms:{
          frame:{value:target.texture},depth:{value:target.depthTexture},
          proj:{value:camera.projectionMatrix},pixel:{value:pixel},up:{value:up}
        },
        vertexShader:`varying vec2 coord;
          void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader:`varying vec2 coord;
          uniform sampler2D frame, depth;
          uniform mat4 proj;
          uniform vec3 up;
          uniform vec2 pixel;
          float distanceAt(vec2 xy){
            return proj[3].z/(texture2D(depth,xy).r*2.-1.+proj[2].z);
          }
          vec3 reflectRoad(vec4 base){
            if(base.a>.98)return base.rgb;
            float z=distanceAt(coord);
            if(z>68.)return base.rgb;
            vec2 scale=vec2(proj[0].x,proj[1].y);
            vec3 p=vec3((coord*2.-1.)/scale,-1.)*z;
            vec3 incident=normalize(p);
            vec3 ray=reflect(incident,up);
            float strength=(1.-base.a)*(1.-smoothstep(28.,68.,z));
            float start=.06;
            for(int i=1;i<=21;i++){
              float t=.075*float(i*i)+.1;
              vec3 q=p+ray*t;
              vec2 uv=.5-.5*q.xy*scale/q.z;
              if(any(greaterThan(abs(uv-.5),vec2(.499))))break;
              float gap=-q.z-distanceAt(uv);
              if(gap>0.){
                float end=t;
                for(int j=0;j<4;j++){
                  float mid=.5*(start+end);
                  vec3 m=p+ray*mid;
                  vec2 xy=.5-.5*m.xy*scale/m.z;
                  if(-m.z>distanceAt(xy))end=mid;
                  else start=mid;
                }
                q=p+ray*end;
                uv=.5-.5*q.xy*scale/q.z;
                gap=-q.z-distanceAt(uv);
                if(gap>.28+.065*end)break;
                float edge=1.-smoothstep(.41,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
                vec4 hit=texture2D(frame,uv);
                vec2 blur=pixel*vec2(.88,1.3)*min(4.,1.+.26*end);
                vec3 light=hit.rgb*.32+.17*(texture2D(frame,uv+blur).rgb+texture2D(frame,uv-blur).rgb
                  +texture2D(frame,uv+vec2(blur.x,-blur.y)).rgb+texture2D(frame,uv-vec2(blur.x,-blur.y)).rgb);
                float fade=edge*(1.-smoothstep(9.,33.,end))*smoothstep(.86,1.,hit.a);
                return mix(base.rgb,light,strength*fade*.76);
              }
              start=t;
            }
            return base.rgb;
          }
          void main(){
            gl_FragColor=vec4(reflectRoad(texture2D(frame,coord)),1.);
            #include <colorspace_fragment>
          }`
      }));
      mesh(image,new T.PlaneGeometry(2,2),material,0,0,0).frustumCulled=false;
      function renderWet(ahead){
        target.setSize(canvas.width,canvas.height);
        pixel.set(1/canvas.width,1/canvas.height);
        renderer.setRenderTarget(target);renderer.render(scene,camera);
        up.set(-ahead.x*ahead.y,1,-ahead.z*ahead.y).transformDirection(camera.matrixWorldInverse);
        renderer.setRenderTarget(null);renderer.render(image,eye);
      }
      // A permanent quality downgrade no longer needs the multisampled buffers.
      renderWet.dispose=()=>{
        for(const resource of [target,material,image.children[0].geometry]){
          resources.delete(resource);resource.dispose();
        }
      };
      return renderWet;
    }
    let renderWet;
    // Ignore pauses, initial compilation and tab switches. Only downgrade after
    // repeated slow frames, including a slowdown after a mid-race weather change.
    let lastFrame=0,frames=0,slowFrames=0,slowWindows=0;
    function frameBudget(){
      const now=performance.now(),dt=now-lastFrame;
      lastFrame=now;
      if(low||dt<=0||document.hidden||dt>1000)return;
      if(dt>21)slowFrames++;
      if(++frames<45)return;
      slowWindows=slowFrames>15?slowWindows+1:0;
      frames=slowFrames=0;
      if(slowWindows<2)return;
      slowWindows=0;
      if(reduced){
        low=true;
        sun.castShadow=false;
        renderer.shadowMap.enabled=false;
      }else{
        reduced=true;
        renderWet?.dispose();renderWet=null;
      }
      resize();
    }
    function draw(g){
      if(!width||!height)resize();
      if(!width||!height)return;
      frameBudget();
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
        wheel.parent.rotation.z=side*(.018+(g.bentWheel===slot?.42:0));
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
      trailMat.opacity=g.water*.86;
      sprayLight.visible=!cockpit&&flash&&g.water>.15;
      const dir=angle+g.yaw*(cockpit?.99:.86);
      const ahead=vec(sin(dir),gradient,-cos(dir));
      const pace=min(1,g.v/90);
      const cam=cockpit?.22:-max(6.21+.53*pace,3.9/aspect);
      const fov=(aspect<1?79:53)+pace*3.2;
      if(abs(camera.fov-fov)>.025){camera.fov=fov;camera.updateProjectionMatrix()}
      const bump=(g.hitDelay*.08+g.scrub*.009+g.v*.000042)*sin(g.elapsed*80)
        +(g.kerb?.014*sin(g.s*3.14):g.loose?.009*sin(g.s*4.8):0);
      camera.position.copy(car.o.position).addScaledVector(ahead,cam);
      camera.position.y+=bump+(cockpit?.984:2.24+max(0,1-aspect)*1.3);
      camera.position.x+=cos(dir)*g.sideSlip*.28;camera.position.z+=sin(dir)*g.sideSlip*.28;
      const target=camera.position.clone().addScaledVector(ahead,12);
      target.y-=cockpit?1.78+g.pressure*.13:2.35;
      // Let the driver see into the corner without changing the car heading.
      const glance=Track.clamp(g.turn*.81-g.sideSlip*1.25,-1.34,1.34);
      target.x+=cos(dir)*glance;target.z+=sin(dir)*glance;
      camera.lookAt(target);camera.rotateZ(-g.turn*.013+g.sideSlip*.036);sky.position.copy(camera.position);
      for(const [i,ridge] of hills.entries()){
        ridge.position.copy(camera.position);
        ridge.material.opacity=(i?.87:.5)*(1-.76*g.water);
      }
      guide(g);weather(g);contactEffects(g);
      sun.target.position.copy(car.o.position).addScaledVector(ahead,10);
      sun.position.add(sun.target.position);
      for(const a of g.field){
        if(!opponents[a.id]){
          const geo=models[a.teamIndex]??=opponent(a.teamIndex);
          opponents[a.id]=mesh(scene,geo.near,rivalMat,0,0,0);
          opponents[a.id].castShadow=opponents[a.id].receiveShadow=true;
          const rearLight=add(opponents[a.id],new T.Sprite(rivalGlow),0,.317,2.32);
          rearLight.scale.set(.55,.45,1);
          opponents[a.id].userData.light=rearLight;
          opponents[a.id].userData.trail=taillightTrail(opponents[a.id]);
          opponents[a.id].userData.badge=plane(opponents[a.id],radials[a.teamIndex],0,.807,2.294,1.01,.22);
          plane(opponents[a.id],shadow,0,-.015,0,3.8,8.3,-PI/2);
          const faces=opponents[a.id].userData.faces=group(opponents[a.id]);
          for(const d of [-1,1])for(const z of [-1.69,1.68]){
            const face=mesh(faces,disc,raceWheel,d*(z<0?.990:1.004),.364,z);
            face.rotation.order='YXZ';face.rotation.y=d*PI/2;
          }
        }
        const obj=opponents[a.id];
        const diff=((a.s-g.s)%track.length+track.length*1.5)%track.length-track.length*.5;
        obj.visible=diff>cam-2&&diff<(low?130:255)&&a.s<g.laps*track.length;
        if(obj.visible){
          const model=models[a.teamIndex];
          const near=diff<(reduced?37:58)+(obj.geometry===model.near?4:0);
          obj.geometry=near?model.near:model.far;
          obj.userData.badge.visible=near;
          obj.castShadow=diff<34;
          obj.userData.light.visible=diff<110&&g.water>.2&&((g.elapsed+.12*a.id)%.44<.23);
          obj.userData.trail.visible=obj.userData.light.visible&&diff<70;
          const faces=obj.userData.faces;
          faces.visible=diff<24;
          if(faces.visible)for(const wheel of faces.children)wheel.rotation.z=Math.sign(wheel.position.x)*a.spin;
          place(obj,a.s,a.x,.047,a.yaw||0);obj.rotation.order='YXZ';
          obj.rotation.x=Math.atan(track.slope(a.s));
        }
      }
      plumes(g,cockpit);
      const reflections=!reduced&&g.water>.12;
      sky.material.uniforms.useLinearSky.value=reflections;
      if(reflections){
        renderWet??=wetPass();
        renderWet(ahead);
      }else renderer.render(scene,camera);
    }
    return {resize,draw,dispose};
  }
  return {create};
})();

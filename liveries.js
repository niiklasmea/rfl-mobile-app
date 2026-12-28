'use strict';
// Hues, wordmarks, wing plates and numbers keyed to the order in Racing.teams.
const Liveries=(()=>{
  const specs=[
    ['mclaren','#ff8206','#101318','#101318','1','OKX','Gemini','DP WORLD','workday','Chrome','McLaren','Cisco'],
    ['ferrari','#dd001c','#ffffff','#fff','16','CEVA','hp','UniCredit','UniCredit','hp','RICHARD MILLE','IBM'],
    ['red-bull','#081c59','#ffbf05','#fff','3','ORACLE','Red Bull','ORACLE','Mobil 1','Mobil 1','CARLYLE','Ford'],
    ['mercedes','#10151c','#00d7be','#fff','63','PETRONAS','Microsoft','PETRONAS','Microsoft','Snapdragon','AMG','TeamViewer'],
    ['aston-martin','#006259','#c3f425','#fff','18','aramco','HONDA','aramco','BOSS','coinbase','Cognizant','BOSS'],
    ['alpine','#004cc6','#ff72aa','#ff87b1','43','BWT','eni','BWT','MSC','eni','ALPINE','MSC'],
    ['haas','#f4f3ef','#ed001b','#13141b','87','HAAS','GR','HAAS','Mphasis','ORION 180','TOYOTA','FIX'],
    ['racing-bulls','#fafafa','#092584','#08175a','41','VISA','Red Bull','VISA','Cash App','VISA','HUGO','Mobil'],
    ['williams','#1042a4','#00a4ff','#fff','23','BARCLAYS','ATLASSIAN','ATLASSIAN','KEEPER','KOMATSU','WILLIAMS','brillio'],
    ['audi','#93969d','#fa280a','#151518','27','Revolut','Audi','Audi','VISIT QATAR','Castrol','Audi','NinjaOne'],
    ['cadillac','#f0f3f5','#191d28','#11121a','11','TWG','CADILLAC','CADILLAC','IFS','IFS','Cadillac','Claro']
  ].map(([file,body,trim,ink,no,pod,fin,rear,wing,plate,nose,small])=>({file,body,trim,ink,no,pod,fin,rear,wing,plate,nose,small}));
  const dark='#080c13',white='#ffffff';
  function create(i,texture,mat){
    const s=specs[i],{body,trim,ink}=s;
    const painted=(w,h,fn)=>{
      const map=texture(w,h,fn);map.anisotropy=4;
      return mat(0xffffff,{map,roughness:.245,metalness:.31,envMapIntensity:1.04});
    };
    function text(c,t,x,y,size,color,width,italic=false){
      c.font=(italic?'italic ':'')+'900 '+size+'px Arial';c.fillStyle=color;
      c.textBaseline='middle';c.textAlign='center';c.fillText(t,x,y,width);
    }
    const fill=(c,col)=>{c.fillStyle=col;c.fillRect(0,0,c.canvas.width,c.canvas.height)};
    const shape=(c,col,path)=>{c.fillStyle=col;c.fill(new Path2D(path))};
    const dot=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
    function microsoft(c,x,y,size){
      ['#f35325','#81bc06','#05a6f0','#ffba08'].forEach((col,j)=>{c.fillStyle=col;c.fillRect(x+(j%2)*size,y+(j>>1)*size,size*.92,size*.92)});
    }
    function rings(c,x,y,r){
      c.strokeStyle=trim;c.lineWidth=r*.21;
      for(let j=0;j<4;j++){c.beginPath();c.arc(x+(j-1.5)*r*1.52,y,r,0,Math.PI*2);c.stroke()}
    }
    const pod=painted(1024,256,c=>{
      fill(c,body);
      switch(i){
        case 0:
          shape(c,dark,'M0 94 Q390 180 570 15 L680 0 H1024 V256 H0Z');
          shape(c,body,'M0 25 H1024 L730 70 Q351 94 0 157Z');
          dot(c,320,131,38,'#f22');dot(c,370,131,38,'#ffa900');dot(c,345,131,21,'#ff6300');
          break;
        case 1:
          shape(c,white,'M0 10 Q240 65 550 32 L1024 21 V0 H0Z');
          dot(c,625,126,69,'#e32517');dot(c,625,126,61,'#ffcd00');
          for(let n=-3;n<=3;n++){c.beginPath();c.moveTo(625,176);c.lineTo(625+56*Math.sin(n*.43),126-56*Math.cos(n*.43));c.strokeStyle='#d3120d';c.lineWidth=4;c.stroke()}
          break;
        case 2:
          shape(c,'#133bac','M0 0 H1024 L720 60 0 117Z');shape(c,dark,'M0 138 L1024 59 V256 H0Z');break;
        case 3:
          shape(c,'#cfd6dd','M0 0 Q150 0 360 44 T1024 0 L1024 6 Q492 147 0 40Z');
          shape(c,trim,'M0 54 Q425 167 1024 0 L1024 19 Q415 184 0 68Z');break;
        case 4:
          shape(c,'#003437','M0 150 Q370 282 1024 90 V256 H0Z');
          shape(c,trim,'M0 178 Q550 263 1024 110 Q585 277 0 184Z');break;
        case 5:
          shape(c,dark,'M0 82 L1024 17 V256 H0Z');shape(c,trim,'M0 11 L1024 10 0 38Z');break;
        case 6:
          shape(c,trim,'M0 52 L1024 0 0 21Z');shape(c,dark,'M0 161 Q600 280 1024 43 V256 H0Z');break;
        case 7:
          shape(c,trim,'M0 0 L658 0 1024 107 1024 207 555 28 0 11Z');shape(c,dark,'M0 96 L507 212 1024 175 V256 H0Z');break;
        case 8:
          fill(c,dark);shape(c,'#d7e3ed','M0 60 H1024 L780 181 0 177Z');
          shape(c,trim,'M0 0 H1024 L423 174 0 122Z');text(c,'KOMATSU',635,148,44,'#002362',223);break;
        case 9:
          shape(c,trim,'M657 0 H1024 V256 H542Z');shape(c,dark,'M0 192 L1024 210 V256 H0Z');break;
        case 10:
          shape(c,dark,'M0 0 L367 49 688 20 1024 0 H0 M0 40 L377 218 H1024 V256 H0Z');break;
      }
      const mainX=[504,395,465,470,473,487,505,461,378,404,492][i];
      const mainY=[117,125,140,146,104,121,112,112,80,113,128][i];
      text(c,s.pod,mainX,mainY,[62,60,78,61,83,103,103,87,52,79,94][i],i===0?white:ink,[175,208,377,380,358,330,348,306,236,319,265][i],[3,6,7,10].includes(i));
      if(i!==1&&i!==8)text(c,s.small,216,94,34,i===0||i===7||i===9?dark:white,119);
    });
    const fin=painted(768,256,c=>{
      fill(c,[dark,white,body,dark,body,body,white,white,body,dark,white][i]);
      if(i===0)shape(c,body,'M540 0 H768 V256 H350Z');
      if(i===1){shape(c,body,'M0 195 Q385 165 466 0 H768 V256 H0Z');dot(c,232,82,74,'#1267af')}
      if(i===3)for(let k=0;k<4;k++)shape(c,'#adb5c2','M'+(k*52+92)+' 155 q60 74 119 74 l-34 2 q-65 -3 -85 -76');
      if(i===6){c.fillStyle='#111';c.fillRect(99,28,192,107);c.fillStyle=trim;c.fillRect(194,28,97,107)}
      if(i===8){shape(c,dark,'M0 0 H281 L188 68 H0Z');text(c,'DURACELL',168,35,27,white,115)}
      if(i===9)shape(c,trim,'M0 220 L620 125 380 256 H0Z');
      if(i===10)for(let k=0;k<7;k++){c.fillStyle=dark;c.fillRect(399+k%3*37,73+k*22,270,5)}
      if(i===2||i===7){
        dot(c,237,85,80,'#ffb900');
        shape(c,'#e40023','M113 76 L170 31 228 33 301 62 400 48 335 78 429 122 287 98 216 72 146 117 151 89 86 110Z');
        text(c,'Red Bull',260,176,49,i===7?'#d50925':white,230);
      }else if(i===9)rings(c,285,88,42);
      else{
        if(i===3)microsoft(c,121,68,22);
        text(c,s.fin,i===1?232:i===3?286:i===6?193:252,i===8?103:85,i===1?82:i===6?92:55,[4,5,10].includes(i)?ink: white,i===1?110:229,i!==3);
      }
      text(c,i===1?'44':s.no,496,75,82,i===7?'#f00':i===10?dark:i===3?trim:white,119,true);
    });
    const nose=painted(256,1024,c=>{
      fill(c,i===3?'#aab0b9':body);
      for(const side of [0,1]){
        c.save();if(side){c.translate(256,0);c.scale(-1,1)}
        shape(c,dark,'M0 0 L42 611 60 1000 0 1024Z');
        shape(c,trim,'M32 536 L56 923 68 1012 48 1003Z');
        c.restore();
      }
      if(i===2||i===7)shape(c,'#ffb521','M52 875 Q129 726 205 898 L256 1024 H0Z');
      const sign=i===3?dark:ink;
      text(c,s.nose,128,616,30,sign,150);
      text(c,s.no,128,711,119,sign,139,true);
      if(i===1){dot(c,128,817,37,'#ffcb13');text(c,'Shell',128,817,21,body,65)}
      else text(c,s.small,128,807,35,sign,138);
      text(c,s.wing,128,904,24,sign,108);
    });
    function plate(word,front){
      return painted(512,192,c=>{
        const color=front&&i===0?body:front&&i===4?body:!front&&[7,10].includes(i)?white:dark;
        fill(c,color);
        shape(c,trim,'M0 0 H512 L0 16Z');
        if(i===3&&front)microsoft(c,33,66,34);
        text(c,word,i===3&&front?290:256,106,82,color===white||color==='#ff8206'?dark:white,365);
      });
    }
    return {pod,fin,nose,wing:plate(s.wing,true),plate:plate(s.plate,false)};
  }
  return {specs,create};
})();
if(typeof module!=='undefined')module.exports=Liveries;
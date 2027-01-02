'use strict';
// A single Berlin calendar for the home tile, timer and simulator.
const Racing = (() => {
  const hour = 3600000;
  function schedule(rows,year=2027) {
    const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',hourCycle:'h23'});
    return rows.map(([, , ,month,day])=>{
      const utc=Date.UTC(year,['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(month),+day,20);
      return utc+(20-Number(clock.format(utc)))*hour;
    });
  }
  function status(times,now=Date.now()){
    const index=times.findIndex(start=>now<start+hour);
    if(index<0)return {index:-1,locked:false,left:0};
    const locked=now>=times[index];
    return {index,locked,left:Math.ceil((times[index]+(locked?hour:0)-now)/1000)};
  }
  const pad=n=>String(n).padStart(2,'0');
  const units=s=>[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(pad);
  const teams=[
    ['McLaren','#ff941f','#132537',['Henry Cooper',965,68,279],['David BMW',1571,68,279]],
    ['Ferrari','#ff3548','#ffed70',['Benny Apfelmus',2480,68,279],['Marco Reimi',3082,68,279]],
    ['Red Bull Racing','#495ede','#ffcb21',['Nox Fischer',717,490,205],['Beno Witch',1318,490,205]],
    ['Mercedes','#45dfcd','#202731',['Firebird',2724,504,203],['Shadybug',3323,504,203]],
    ['Aston Martin','#159a82','#d6f75a',['TJ Rossi',471,847,204],['Andreas Blake','alonso']],
    ['Alpine','#448afa','#ffafdc',['Oli Snipz',2980,854,207],['GumbusGoat',3579,854,207]],
    ['Haas','#ebebef','#df1934',['Eric Schieber',545,1213,208],['Leon Tringler',1145,1213,208]],
    ['Racing Bulls','#6254ff','#f4f4ff',['Night Frozen',2903,1204,203],['Bone Janni',3500,1204,203]],
    ['Williams','#258aff','#142972',['Rico Silva',622,1552,231],['OG Manu',1223,1552,231]],
    ['Audi','#ff4e28','#ced5de',['Linus Ninja',2823,1580,203],['Marc Schnell',3421,1580,203]],
    ['Cadillac','#9a9daf','#161827',['Larry Harz',1718,1730,249],['TBC',1068,819,232]]
  ];
  return {schedule,status,units,teams,pad};
})();
if(typeof module!=='undefined')module.exports=Racing;

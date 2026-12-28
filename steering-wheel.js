'use strict';
// A single instrument housing. The live cluster moves between this screen and the chase HUD.
const FormulaWheel=(()=>{
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function dial(x,y,r,label,color,angle){
    return `<g transform="translate(${x} ${y}) scale(${r/58})">
      <circle r="60" fill="#05060a" stroke="#525762" stroke-width="2"/>
      <path d="M-39 33A51 51 0 1 1 39 33" stroke="${color}" stroke-width="9" fill="none"/>
      <path d="M-50 -8A51 51 0 0 1 20 -47" stroke="#eaefeb" stroke-width="9" fill="none"/>
      ${many(21,i=>`<path d="M0 -43v-13" stroke="#0a0c12" stroke-width="${i%5?2:5}" transform="rotate(${i*13-130})"/>`)}
      <g transform="rotate(${angle})">
        <circle r="37" fill="url(#fwMetal)" stroke="#858992" stroke-width="4" stroke-dasharray="3 4"/>
        <circle r="31" fill="#090d15"/><rect x="-12" y="-34" width="24" height="65" rx="8" fill="url(#fwGrip)" stroke="#777b7e" stroke-width="2"/>
        <path d="M0 -37V-14" stroke="white" stroke-width="6"/>
      </g>
      <text y="53" font-size="16" letter-spacing="1">${label}</text>
    </g>`;
  }
  function key(x,y,color,label){
    return `<g transform="translate(${x} ${y})">
      <circle cy="3" r="32" fill="#030508" stroke="#535964" stroke-width="2"/>
      <circle r="25" fill="url(#fwMetal)" stroke="#14181d" stroke-width="3"/>
      <circle r="21" fill="${color}"/><circle r="21" fill="url(#fwCap)"/>
      <text font-size="${label.length>2?15:21}" y="7" stroke="#0007" stroke-width="3" paint-order="stroke">${label}</text>
    </g>`;
  }
  function grip(right){
    return `<g transform="${right?'translate(1000 0) scale(-1 1)':''}">
      <path d="M64 99L205 69L178 215L110 308L71 327Z" fill="url(#fwMetal)" stroke="#12151d" stroke-width="9"/>
      <path d="M49 117L125 87L216 37L257 84L160 127Q141 139 143 163L160 303L286 340L248 418L74 385Z" fill="url(#fwCarbon)" stroke="#04060a" stroke-width="14"/>
      <path d="M238 45Q122 40 77 67C21 101 -9 266 39 371Q55 407 107 411L237 400L215 352L107 341Q65 332 92 181Q102 137 136 119L239 91Z" fill="url(#fwGrip)" stroke="#0b0d12" stroke-width="6"/>
      <path d="M30 304Q10 122 90 72Q119 54 196 55" stroke="#727983" opacity=".6" stroke-width="5" fill="none"/>
      <path d="M93 370Q54 357 55 267M58 201Q74 104 131 91L222 68" stroke="var(--paint)" stroke-width="4" stroke-dasharray="9 6" fill="none"/>
      <path d="M31 178Q69 153 94 174L88 208Q49 191 24 211Z" fill="#10131a" stroke="#404452" stroke-width="2"/>
      <path d="M21 230Q60 208 87 233L84 272Q53 251 20 268Z" fill="#10131a" stroke="#404452" stroke-width="2"/>
      <path d="M22 281Q66 264 86 290L95 328Q68 306 29 319Z" fill="#10131a" stroke="#404452" stroke-width="2"/>
    </g>`;
  }
  function housing(){
    const body="M160 71 Q155 28 204 27L352 12Q500 5 648 12L796 27Q845 28 840 71L815 194Q810 211 827 251L852 304Q873 359 801 402L713 443Q684 454 645 454L355 454Q316 454 287 443L199 402Q127 359 148 304L173 251Q190 211 185 194Z";
    return `<svg class="fwBody" viewBox="0 0 1000 468" fill="white" font-family="Arial,sans-serif" font-weight="900" text-anchor="middle" aria-hidden="true">
      <defs>
        <pattern id="fwCarbon" patternUnits="userSpaceOnUse" width="13" height="13" patternTransform="rotate(32)">
          <rect width="13" height="13" fill="#0b0e13"/><path d="M0 0H6V7H0ZM6 7H13V13H6Z" fill="#1e2229"/><path d="M1 0V6M8 7V13" stroke="#30343e"/>
        </pattern>
        <linearGradient id="fwGrip"><stop stop-color="#07080a"/><stop offset=".18" stop-color="#30343a"/><stop offset=".35" stop-color="#14181e"/><stop offset=".55" stop-color="#05070c"/><stop offset=".9" stop-color="#16191d"/><stop offset="1" stop-color="#020307"/></linearGradient>
        <linearGradient id="fwMetal" x2=".24" y2="1"><stop stop-color="#d6e0e5"/><stop offset=".14" stop-color="#505666"/><stop offset=".42" stop-color="#080c12"/><stop offset=".85" stop-color="#373d47"/><stop offset="1" stop-color="#10121b"/></linearGradient>
        <radialGradient id="fwCap" cx=".35" cy=".2" r=".82"><stop stop-color="#ffffffa0"/><stop offset=".38" stop-color="#ffffff03"/><stop offset="1" stop-color="#020408b5"/></radialGradient>
      </defs>
      ${grip(false)}${grip(true)}
      <text x="128" y="185" font-size="36">−</text><text x="872" y="185" font-size="36">+</text>
      <path d="${body}" stroke="url(#fwMetal)" stroke-width="16" fill="url(#fwCarbon)"/>
      <path d="M171 71Q170 43 198 41L316 28M829 71Q830 43 802 41L684 28" stroke="var(--paint)" stroke-width="7" fill="none"/>
      <rect x="275" y="66" width="450" height="206" rx="21" stroke="url(#fwMetal)" stroke-width="8" fill="#000205"/>
      <rect x="330" y="24" width="340" height="36" rx="15" fill="#03060a" stroke="#4c5360" stroke-width="2"/>
      ${key(218,85,'#00bf84','N')}${key(226,160,'#0687fb','−')}${key(782,85,'#e12030','P')}${key(774,160,'#8e63ff','+')}
      ${key(200,254,'#e33c40','BB')}${key(800,254,'#1ea7ff','DRS')}
      ${dial(227,341,54,'DIFF','#17bbec',-37)}${dial(773,341,54,'BAL','#e55151',40)}
      ${dial(350,361,65,'TYRE','#e0b032',85)}${dial(500,371,73,'STRAT','#18d39c',-12)}${dial(650,361,65,'MODE','#ed5274',-85)}
      ${[278,722,424,576].map((x,i)=>`<circle cx="${x}" cy="${i<2?45:312}" r="9" fill="url(#fwMetal)" stroke="#080a0f" stroke-width="4"/><path d="M${x-4} ${i<2?45:312}h8" stroke="#101010" stroke-width="4"/>`).join('')}
      <g font-size="20"><text x="231" y="218" class="fwABS">ABS</text><text x="769" y="218" class="fwTC">TC</text></g>
    </svg>`;
  }
  // The cowl follows the viewport. The wheel keeps its proportions as it turns.
  function cowl(){
    return `<svg class="fwCowl" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="fwLip" x1="0" x2="0" y1="0" y2="1">
          <stop stop-color="#f0f3f5"/><stop offset=".025" stop-color="#6f7989"/>
          <stop offset=".08" stop-color="#151a20"/><stop offset=".35" stop-color="#030409"/>
          <stop offset="1" stop-color="#0e1118"/>
        </linearGradient>
        <linearGradient id="fwSill" x2=".6" y2=".3">
          <stop stop-color="#080c12"/><stop offset=".43" stop-color="#20252c"/><stop offset=".52" stop-color="#444955"/>
          <stop offset=".65" stop-color="#161b22"/><stop offset="1" stop-color="#05080d"/>
        </linearGradient>
      </defs>
      <path d="M-25 279L298 80Q327 53 440 48H760Q873 53 902 80L1225 279V435H-25Z" fill="url(#fwLip)" stroke="var(--paint)" stroke-width="9"/>
      <path d="M-25 299L302 92Q327 66 440 62H760Q873 66 898 92L1225 299" stroke="#faffff" opacity=".8" fill="none" stroke-width="3"/>
      <path d="M100 361L320 103Q360 67 505 76H695Q840 67 880 103L1100 361V430H100Z" fill="#030407" stroke="#11141b" stroke-width="5"/>
      ${['','translate(1200 0) scale(-1 1)'].map(t=>`<g transform="${t}">
        <path d="M-10 207L288 82Q315 72 303 98L197 420H-10Z" fill="url(#fwSill)" stroke="#131a26" stroke-width="5"/>
        <path d="M-10 220L295 90L284 108L-10 273Z" fill="var(--paint)"/>
        <path d="M-10 230L295 91L286 99L-10 245Z" fill="#fff" opacity=".48"/>
        <path d="M-10 310L248 151L157 364H-10Z" fill="url(#fwCarbon)" stroke="#373d48" stroke-width="2"/>
        <path d="M-10 317L242 161L147 376H-10Z" fill="#02050a" opacity=".4"/>
        <path d="M285 122L174 410" stroke="#6b717c" stroke-width="5"/>
        <path d="M296 112L207 409" stroke="#13171e" stroke-width="12"/>
        <path d="M316 107L246 416" stroke="#2b323a" stroke-dasharray="3 7" stroke-width="4"/>
      </g>`).join('')}
    </svg>`;
  }
  function mount(el,g,shift){
    const base=el.querySelector('#wheelView'),rim=el.querySelector('#wheelRim');
    rim.insertAdjacentHTML('afterbegin',housing());
    el.querySelector('#visor').insertAdjacentHTML('afterbegin',cowl());
    rim.insertAdjacentHTML('beforeend','<div class="fwInputs"><i></i><img alt="" src="./assets/rfl-timing.png"><i></i></div>');
    const [brake,throttle]=rim.querySelectorAll('.fwInputs i');
    const abs=rim.querySelector('.fwABS'),tc=rim.querySelector('.fwTC');
    let drag;
    const reset=()=>{drag=null;g.wheelInput=0};
    base.onpointerdown=e=>{
      if(drag||g.paused||g.phase==='end'||g.totalled||e.button!==0)return;
      e.preventDefault();base.setPointerCapture(e.pointerId);
      const rect=base.getBoundingClientRect();
      drag={id:e.pointerId,x:e.clientX,span:rect.width*.31,side:e.clientX-rect.x-rect.width*.5,moved:false};
    };
    base.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x;
      if(Math.abs(dx)>4)drag.moved=true;
      if(drag.moved)g.wheelInput=Math.min(1,Math.max(-1,dx/drag.span));
    };
    base.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      if(Math.abs(e.clientX-drag.x)>4)drag.moved=true;
      if(!drag.moved&&Math.abs(drag.side)>drag.span*.85)shift(Math.sign(drag.side));
      reset();
    };
    base.onlostpointercapture=base.onpointercancel=e=>{if(drag?.id===e.pointerId)reset()};
    function update(){
      rim.style.transform='rotate('+(g.wheelAngle*2.85)+'rad)';
      brake.style.transform='scaleX('+g.pressure+')';
      throttle.style.transform='scaleX('+g.throttle+')';
      const absColor=g.lock?'#ff525b':g.absActive?'#ffbb30':g.abs?'#9ae9fc':'#707880';
      const tcColor=g.slip>.3?'#ff525b':g.tcActive?'#ffbb30':g.tc?'#9ae9fc':'#707880';
      if(abs.getAttribute('fill')!==absColor)abs.setAttribute('fill',absColor);
      if(tc.getAttribute('fill')!==tcColor)tc.setAttribute('fill',tcColor);
    }
    return {reset,update};
  }
  return {mount};
})();

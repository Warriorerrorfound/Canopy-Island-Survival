/* Original illustrated inventory icons. Each instance has its own paint IDs. */
(() => {
  'use strict';
  let serial=0;
  const leaf=(x,y,rot=0,scale=1)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})"><path d="M0 0 Q-17 -10 -13 -25 Q3 -20 6 -7 Q5 -2 0 0" fill="url(#LEAF)" stroke="#354e2a" stroke-width="1.1"/><path d="M0 0 Q-4 -12 -11 -22 M-3 -8 l-7 -3 M-5 -13 l5 -3" fill="none" stroke="#aac46b" stroke-width=".9"/></g>`;
  const grains=(col)=>`<g fill="none" stroke="${col}" stroke-width="1" opacity=".8"><ellipse rx="12" ry="10"/><ellipse rx="8" ry="6"/><ellipse rx="4" ry="3"/><path d="M-10 -5 l-4 -4 M5 8 l3 5"/></g>`;
  function svg(kind){
    let p='art'+(++serial),body='';
    const log=(x,y,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-24 -9 L13 -13 Q23 -12 25 0 Q24 11 15 13 L-24 10Z" fill="url(#BARK)" stroke="#493827" stroke-width="1.5"/><path d="M-18 -5 Q-4 -9 13 -8 M-16 0 Q0 -4 13 -3 M-17 6 Q-2 2 13 5" fill="none" stroke="#be9461" stroke-width="1.2" opacity=".6"/><ellipse cx="-23" cy="1" rx="9" ry="11" fill="url(#WOOD)" stroke="#654425" stroke-width="1.3"/><g transform="translate(-23 1) scale(.65 .82)">${grains('#936333')}</g></g>`;
    const branch=`<path d="M13 59 Q28 49 42 35 L62 19 M34 43 L29 24 L21 17 M43 35 L56 37 L68 31" fill="none" stroke="#483728" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 58 Q28 48 42 35 L62 19 M34 43 L29 24 L21 17 M43 35 L56 37 L68 31" fill="none" stroke="url(#BARK)" stroke-width="6" stroke-linecap="round"/><path d="M17 55 Q30 45 41 33 L59 20" fill="none" stroke="#c39b6b" stroke-width="1.3"/>`;
    const fruit=`<g transform="translate(0 1)">${leaf(45,27,62,.75)}<path d="M39 26 Q41 18 47 15" stroke="#68492a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M39 27 C54 18 65 34 60 48 C55 63 40 65 33 57 C26 47 26 33 39 27Z" fill="url(#FRUIT)" stroke="#9a5426" stroke-width="1.6"/><path d="M36 34 Q32 38 33 45" stroke="#ffe19a" stroke-width="2.8" fill="none" stroke-linecap="round" opacity=".8"/><path d="M18 42 C23 32 35 32 41 42 C49 54 37 66 25 64 C15 62 12 51 18 42Z" fill="url(#FRUIT)" stroke="#98562b" stroke-width="1.4"/><path d="M21 44 Q24 39 29 39" stroke="#ffdd8e" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
    const meat=(cooked=false)=>`<path d="M12 39 Q14 26 28 23 Q38 15 50 23 Q65 25 68 39 Q70 50 57 59 Q46 68 30 62 Q18 58 12 49Z" fill="url(#${cooked?'CRUST':'MEAT'})" stroke="${cooked?'#59301d':'#773c38'}" stroke-width="2"/><path d="M16 39 Q25 26 36 27 Q49 24 60 35 Q66 42 54 52 Q40 60 27 53 Q17 50 16 39Z" fill="url(#${cooked?'CRUST':'MEAT'})" stroke="${cooked?'#ce8b51':'#e8a18e'}" stroke-width="2.8"/><path d="M23 41 Q33 36 38 40 T55 38 M31 52 Q39 46 43 42" fill="none" stroke="${cooked?'#df9d61':'#f0b3a3'}" stroke-width="2" opacity=".8"/>${cooked?'<path d="M21 32 L47 53 M31 27 L57 46 M42 26 L61 39 M22 48 L45 29 M34 54 L57 35" stroke="#552b1c" stroke-width="2.5" opacity=".75"/>':'<ellipse cx="46" cy="37" rx="7" ry="5" fill="#e7bca5" stroke="#b87c68" stroke-width="1.5"/>'}`;
    const fiber=`<g transform="rotate(25 40 40)"><path d="M22 13 Q31 32 28 40 Q30 53 20 68 L57 68 Q47 52 51 39 Q47 25 58 13Z" fill="#987d40" stroke="#64512b" stroke-width="1.5"/>${Array.from({length:13},(_,i)=>`<path d="M${22+i*2.9} 14 Q${30+i*1.6} 37 ${29+i*1.8} 43 T${21+i*2.9} 68" fill="none" stroke="${['#d6b86c','#a99250','#e1c47d','#796334'][i%4]}" stroke-width="1.7"/>`).join('')}<path d="M27 37 Q40 41 52 36 M27 41 Q40 45 52 40 M28 44 Q40 48 51 43" stroke="#664a28" stroke-width="2.5" fill="none"/></g>`;
    const tool=(type)=>{
      let head=type==='axe'?'<path d="M39 18 Q48 13 62 17 L68 30 Q57 38 45 37 L38 29Z" fill="url(#METAL)" stroke="#48514d" stroke-width="1.6"/><path d="M62 18 L68 30 L62 33" fill="none" stroke="#d5d7c5" stroke-width="2"/>':
        '<path d="M17 30 Q30 12 43 15 Q57 17 69 28 Q52 22 44 23 Q30 22 17 30Z" fill="url(#METAL)" stroke="#47534e" stroke-width="1.6"/>';
      return `<g transform="rotate(20 40 40)"><path d="M36 22 Q40 19 45 22 L44 68 Q40 72 35 68Z" fill="url(#BARK)" stroke="#513720" stroke-width="1.6"/><path d="M38 29 L38 64" stroke="#d2a466" stroke-width="1.5"/>${head}<path d="M35 27 L45 28 M35 30 L45 31 M35 33 L45 34" stroke="#6a5135" stroke-width="2"/></g>`;
    };
    switch(kind){
      case 'stone':body='<path d="M12 50 L19 29 L37 19 L57 23 L69 43 L60 58 L37 65 L19 60Z" fill="url(#ROCK)" stroke="#535b53" stroke-width="1.6"/><path d="M19 29 L34 39 L37 19 M34 39 L57 23 L52 45 L69 43 M34 39 L37 65 L52 45 L60 58 M12 50 L34 39 L19 60" fill="none" stroke="#c0beb0" stroke-width="1.5" opacity=".65"/>';break;
      case 'branch':body=branch;break;
      case 'leaf':body=leaf(30,61,-20,1.65)+leaf(36,57,56,1.2);break;
      case 'fiber':body=fiber;break;
      case 'log':body=log(42,36,-17)+log(39,51,9);break;
      case 'fruit':body=fruit;break;
      case 'seed':body='<g transform="rotate(27 40 40)"><path d="M39 13 C55 25 58 47 48 61 Q40 71 30 60 C19 47 24 25 39 13Z" fill="url(#WOOD)" stroke="#674326" stroke-width="2"/><path d="M39 18 Q33 38 41 61 M34 24 Q27 42 34 54" fill="none" stroke="#9c6839" stroke-width="1.6"/></g>';break;
      case 'water':body='<path d="M31 14 L48 14 L48 23 Q58 28 58 39 L58 61 Q58 67 51 68 L27 68 Q21 67 21 61 L21 40 Q21 29 31 23Z" fill="url(#GLASS)" stroke="#405b58" stroke-width="2"/><path d="M23 43 Q37 39 56 44 L56 61 Q56 65 50 65 L28 65 Q24 64 24 59Z" fill="#69a9a7" opacity=".75"/><path d="M30 12 L49 12 L50 20 L29 20Z" fill="url(#BARK)" stroke="#57452f" stroke-width="1.5"/><path d="M28 34 Q25 37 26 54" stroke="#d6ece1" stroke-width="3" fill="none" stroke-linecap="round"/>';break;
      case 'meat':body=meat();break;
      case 'cooked':body=meat(true);break;
      case 'roasted':body=fruit+'<path d="M24 45 l9 6 M21 51 l8 6 M39 34 l12 7 M38 42 l13 7" stroke="#754024" stroke-width="3" opacity=".7" stroke-linecap="round"/>';break;
      case 'rope':body='<g transform="rotate(-15 40 40)" fill="none" stroke-linecap="round"><ellipse cx="39" cy="43" rx="25" ry="19" stroke="#684b29" stroke-width="8"/><ellipse cx="39" cy="40" rx="22" ry="16" stroke="#c49a59" stroke-width="6"/><ellipse cx="39" cy="37" rx="18" ry="12" stroke="#8f6839" stroke-width="6"/><ellipse cx="39" cy="34" rx="14" ry="9" stroke="#dab477" stroke-width="5"/><path d="M52 45 Q67 49 59 65" stroke="#b58b50" stroke-width="6"/><path d="M19 33 l7 6 M29 26 l6 7 M42 26 l5 7 M55 32 l4 6 M15 44 l7 4 M30 53 l5 5 M46 53 l5 5" stroke="#775330" stroke-width="2"/></g>';break;
      case 'axe':case 'pickaxe':body=tool(kind);break;
      case 'saw':body='<g transform="rotate(31 40 40)"><path d="M34 24 L46 24 L43 67 L36 69 L32 63 L35 58 L32 53 L35 48 L32 42 L35 37Z" fill="url(#METAL)" stroke="#52605b" stroke-width="1.5"/><path d="M34 25 L29 16 Q27 10 35 9 L47 9 Q54 10 52 17 L46 25Z" fill="url(#BARK)" stroke="#5e422a" stroke-width="2"/><path d="M35 16 Q36 13 45 14 L43 19 L37 20Z" fill="#38372a"/></g>';break;
      case 'trowel':body='<g transform="rotate(30 40 40)"><path d="M36 12 Q40 8 45 12 L44 39 L36 39Z" fill="url(#BARK)" stroke="#63492f" stroke-width="1.7"/><path d="M39 35 L42 35 L43 44 L51 48 Q48 63 40 69 Q32 63 28 48 L38 43Z" fill="url(#METAL)" stroke="#52605b" stroke-width="1.5"/><path d="M40 45 L40 65" stroke="#d4d8c6" stroke-width="1.4"/></g>';break;
      case 'basket':body='<path d="M19 32 Q21 10 40 10 Q59 10 61 32" fill="none" stroke="#8b663a" stroke-width="5"/><path d="M13 31 Q40 25 67 31 L60 60 Q40 70 20 60Z" fill="url(#WOOD)" stroke="#684829" stroke-width="2"/><path d="M17 37 Q40 44 64 37 M18 44 Q40 51 62 44 M19 51 Q40 58 60 51 M21 58 Q40 64 58 58 M25 32 l4 30 M35 31 l2 34 M46 31 l-1 34 M56 32 l-4 30" fill="none" stroke="#916637" stroke-width="2"/>';break;
      case 'trailFeed':body='<path d="M22 18 L58 18 L54 27 Q68 45 62 61 Q40 71 18 61 Q12 45 26 27Z" fill="url(#BARK)" stroke="#62482e" stroke-width="2"/><path d="M25 26 Q40 30 55 26 M26 29 Q40 33 54 29" stroke="#d7b576" stroke-width="2.5" fill="none"/><path d="M26 42 Q40 36 54 42 L53 55 Q40 61 27 55Z" fill="#b99a58"/>'+leaf(40,54,35,.52);break;
      case 'saddle':body='<path d="M12 41 Q19 24 32 24 L48 24 Q63 24 68 43 L61 58 Q39 66 18 57Z" fill="#54746a" stroke="#354d44" stroke-width="2"/><path d="M19 42 Q26 26 35 30 Q40 34 47 29 Q59 27 62 42 Q42 51 19 42Z" fill="url(#BARK)" stroke="#65452c" stroke-width="2"/><path d="M25 43 L22 62 M54 44 L58 62" stroke="#8b603a" stroke-width="5"/><path d="M18 60 Q22 68 27 61 M54 61 Q59 68 63 60" fill="none" stroke="#c1a878" stroke-width="2.5"/>';break;
      default:body='<path d="M25 40 L40 22 L55 40 L40 58Z" fill="url(#WOOD)"/>';
    }
    const gradients={
      LEAF:['#c5d789','#6d9947','#375d32'],BARK:['#bf9460','#875b36','#503620'],WOOD:['#e7bc79','#c49251','#986332'],
      FRUIT:['#ffe293','#e7a13e','#ae5925'],ROCK:['#bcb9a7','#858778','#5c6259'],MEAT:['#e4a193','#ba6257','#793b39'],
      CRUST:['#c48950','#91532e','#5d321d'],METAL:['#d9dec9','#91a29a','#566760'],GLASS:['#b9d5c9','#799d94','#4f6d68']};
    let defs=Object.entries(gradients).map(([k,c])=>`<linearGradient id="${p}${k}" x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="${c[0]}"/><stop offset=".48" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`).join('');
    let out=`<svg class="itemArt" viewBox="0 0 80 80" aria-hidden="true"><defs>${defs}</defs><ellipse cx="40" cy="68" rx="26" ry="5" fill="#101c16" opacity=".42"/>${body}</svg>`;
    return out.replace(/url\(#([A-Z]+)\)/g,(_,k)=>'url(#'+p+k+')');
  }
  window.ItemArt={svg};
})();

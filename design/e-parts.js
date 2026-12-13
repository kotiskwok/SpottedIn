/* Spotted In · Direction E · shared parts: map themes, pins, glass tabs, search island, circle bullets, logo. */
const {I,badge,badges,photo,face,faces,SPOTS:S,CATS:C,map,phone}=KIT;
const T={land:'#F5F3EE',water:'#A9D3F5',park:'#C6E5B5',street:'#E9E5DC',street2:'#FFFFFF',nj:'#EFEDE7',lineOp:.32};
const TD={land:'#24262F',water:'#12213A',park:'#1E3226',street:'#2D2F38',street2:'#3A3C46',nj:'#202229',lineOp:.42};
const P=(p)=>KIT.PEOPLE[p].name;
const FR={thai:'mei',lucali:'sonia',librae:'ava',dhamaka:'sonia',winson:'mei',devocion:'maya'};
const CIR={B:['Brunch Girlies','#F45FA0',['kotis','sonia','mei','ava']],W:['Work Lunch','#1B3DB8',['kotis','jun','maya']],T:['Toronto Crew','#1F9D6B',['kotis','ava','jun']]};
const bul=(k,s=30)=>`<span class="bul" style="background:${CIR[k][1]};width:${s}px;height:${s}px;font-size:${Math.round(s*.46)}px">${k}</span>`;
const pinE=(sp)=>{const s=S[sp.id],c=C[s.cat];return `<div class="pinE ${sp.sel?'sel':''}" style="--pc:${c.color}"><div class="d">${I(c.icon,sp.sel?22:15,2)}${FR[sp.id]&&!sp.nof?`<span class="f">${face(FR[sp.id],18)}</span>`:''}</div>${sp.nolbl?'':`<div class="n">${s.name}</div>`}</div>`;};
const nav=(on)=>`<div class="abs gl cap" style="left:50%;transform:translateX(-50%);top:58px;display:flex;padding:4px;gap:2px">${['Map','Explore','Plans','Friends'].map(t=>`<span style="position:relative;padding:8px 13px;border-radius:999px;font-size:14.5px;font-weight:600;${t===on?'background:var(--card);box-shadow:0 1px 4px rgba(0,0,0,.12)':''}">${t}${t==='Friends'&&on!=='Friends'?'<span style="position:absolute;top:3px;right:4px;width:8px;height:8px;border-radius:50%;background:#E5402B"></span>':''}</span>`).join('')}</div>`;
const island=(txt='Search Or Paste A Link',light)=>`<div class="abs" style="left:14px;right:14px;bottom:30px;display:flex;gap:10px;align-items:center"><div class="gl cap" style="flex:1;height:54px;display:flex;align-items:center;gap:10px;padding:0 18px;font-size:17px;color:${light?'#fff':'var(--ink2)'};${light?'background:rgba(0,0,0,.28)':''}">${I('search',20)}<span style="flex:1">${txt}</span>${I('link',20)}</div><div class="rb" style="width:54px;height:54px;background:var(--blue);color:#fff;box-shadow:0 8px 20px rgba(27,61,184,.4)">${I('plus',26,2.4)}</div></div>`;

/* Post-pin (from C) on navy, with A's blue line running through to it. */
function MARK(s){return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="23" fill="#FFFFFF" stroke="rgba(16,24,63,.1)" stroke-width="1"/><path d="M70 26H43a12 12 0 0 0 0 24h14a12 12 0 0 1 0 24H30" stroke="#1B3DB8" stroke-width="11" fill="none" stroke-linecap="round"/><circle cx="70" cy="26" r="9" fill="#FFC425" stroke="#10183F" stroke-width="3.5"/><circle cx="30" cy="74" r="9" fill="#FFFFFF" stroke="#10183F" stroke-width="4.5"/></svg>`}
function MARK2(s){return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="23" fill="#1B3DB8"/><path d="M34 22h32a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H58L50 78l-8-10h-8a10 10 0 0 1-10-10V32a10 10 0 0 1 10-10z" fill="#fff"/><circle cx="50" cy="45" r="9.5" fill="#FFC425"/></svg>`;}

/* Verdict chips: straight pills that lead with a symbol, so they read without colour. */
const VERDICT_ICON={'LOVED IT':'<svg viewBox="0 0 24 24" fill="#E5402B" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
 'IT WAS FINE':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FFC425"/><circle cx="8.6" cy="10" r="1.5" fill="#10183F"/><circle cx="15.4" cy="10" r="1.5" fill="#10183F"/><path d="M8 15.5h8" stroke="#10183F" stroke-width="2" stroke-linecap="round"/></svg>',
 'SKIP IT':'<svg viewBox="0 0 24 24" fill="none" stroke="#B3261E" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'};
addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.stk').forEach(el=>{const k=Object.keys(VERDICT_ICON).find(v=>el.textContent.trim().startsWith(v));if(k)el.insertAdjacentHTML('afterbegin',VERDICT_ICON[k]);}));

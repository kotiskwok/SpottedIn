/* Spotted In · design round 3 · shared mockup kit.
   Real app content (the sample NYC spots in src/logic.js), a drawn NYC map with the
   official subway line colours, line badges, stroke icons and photo stand-ins.
   Every direction page uses the same data so the screens compare like for like. */
(function(){
const K = window.KIT = {};

/* ---------- Data: the app's sample spots, with plausible hours and stations ---------- */
K.CATS = {
  coffee:{name:'Coffee Shop', color:'#FF6B1A', icon:'cup'},
  work:{name:'Coffee Shop To Work At', color:'#1B3DB8', icon:'laptop'},
  food:{name:'Restaurant', color:'#E8242C', icon:'fork'},
  bakery:{name:'Bakery', color:'#FFC425', icon:'croissant'},
  grocery:{name:'Gourmet Grocery', color:'#1F9D6B', icon:'basket'},
  shop:{name:'Cute Shop', color:'#F45FA0', icon:'bag'}
};
K.SPOTS = {
  devocion:{name:'Devoción', cat:'work', area:'Williamsburg', ll:[40.7163,-73.9645], src:'TikTok', st:'Bedford Av', lines:['L'], walk:4, home:24, price:'$', hours:'Open · Closes 7 PM', open:true, note:'Skylight room in the back, big shared tables.', order:['Cortado','Cold Brew']},
  sey:{name:'Sey Coffee', cat:'coffee', area:'Bushwick', ll:[40.7066,-73.9229], src:'Instagram', st:'Morgan Av', lines:['L'], walk:6, home:31, price:'$', hours:'Open · Closes 5 PM', open:true, order:['Filter Of The Day']},
  integral:{name:'Café Integral', cat:'coffee', area:'Nolita', ll:[40.7213,-73.9963], src:'Threads', st:'Spring St', lines:['6'], walk:3, home:12, price:'$', hours:'Open · Closes 6 PM', open:true, note:'Nicaraguan beans.\nGet the cortado.', order:['Cortado','Iced Honey Latte']},
  lucali:{name:'Lucali', cat:'food', area:'Carroll Gardens', ll:[40.6818,-74.0004], src:'TikTok', st:'Carroll St', lines:['F','G'], walk:6, home:18, price:'$$', hours:'Opens 5 PM', open:false, soon:'Asleep · Back Today 5 PM', note:'Cash only.\nLine up before 5.', order:['Plain Pie','Calzone','Pepperoni']},
  thai:{name:'Thai Diner', cat:'food', area:'Nolita', ll:[40.7225,-73.9955], src:'Instagram', st:'Bowery', lines:['J','Z'], walk:3, home:13, price:'$$', hours:'Open · Closes 11 PM', open:true, note:'Thai tea babka French toast.', order:['Thai Tea Babka French Toast','Khao Soi']},
  dhamaka:{name:'Dhamaka', cat:'food', area:'Lower East Side', ll:[40.7186,-73.9880], src:'Added By Name', st:'Delancey St–Essex St', lines:['F','J','M','Z'], walk:2, home:15, price:'$$$', hours:'Opens 5 PM', open:false, order:['Goat Ribs','Chicken Chettinad']},
  eataly:{name:'Eataly Flatiron', cat:'grocery', area:'Flatiron', ll:[40.7421,-73.9897], src:'Added By Name', st:'23 St', lines:['R','W'], walk:1, home:9, price:'$$', hours:'Open · Closes 11 PM', open:true},
  zabars:{name:"Zabar's", cat:'grocery', area:'Upper West Side', ll:[40.7849,-73.9797], src:'TikTok', st:'79 St', lines:['1'], walk:2, home:26, price:'$$', hours:'Open · Closes 7:30 PM', open:true, been:true, note:'Smoked fish counter.'},
  kalustyans:{name:"Kalustyan's", cat:'grocery', area:'Murray Hill', ll:[40.7433,-73.9826], src:'Instagram', st:'28 St', lines:['6'], walk:4, home:10, price:'$$', hours:'Open · Closes 8 PM', open:true, note:'Spices for days.'},
  mcnally:{name:'McNally Jackson', cat:'shop', area:'SoHo', ll:[40.7235,-73.9961], src:'Threads', st:'Prince St', lines:['R','W'], walk:2, home:12, price:'$$', hours:'Open · Closes 10 PM', open:true},
  comingsoon:{name:'Coming Soon', cat:'shop', area:'Lower East Side', ll:[40.7144,-73.9905], src:'Instagram', st:'East Broadway', lines:['F'], walk:4, home:16, price:'$$', hours:'Closes Soon · 6 PM', open:true, closing:true, note:'Colorful homeware.'},
  librae:{name:'Librae Bakery', cat:'bakery', area:'East Village', ll:[40.7279,-73.9910], src:'TikTok', st:'Astor Pl', lines:['6'], walk:3, home:14, price:'$', hours:'Open · Closes 4 PM', open:true, order:['Cardamom Bun','Pistachio Croissant']},
  winson:{name:'Win Son Bakery', cat:'bakery', area:'Williamsburg', ll:[40.7092,-73.9440], src:'Added By Name', st:'Montrose Av', lines:['L'], walk:4, home:27, price:'$', hours:'Open · Closes 3 PM', open:true, note:'Mochi donuts on weekends.', order:['Mochi Donut','Fan Tuan']},
  kinship:{name:'Kinship Coffee', cat:'work', area:'Astoria', ll:[40.7647,-73.9204], src:'Instagram', st:'Broadway', lines:['N','W'], walk:5, home:29, price:'$', hours:'Open · Closes 6 PM', open:true}
};
K.PEOPLE = {
  kotis:{name:'Kotis', c:'#1B3DB8'}, sonia:{name:'Sonia', c:'#F45FA0'}, mei:{name:'Mei', c:'#1F9D6B'},
  maya:{name:'Maya', c:'#FF6B1A'}, jun:{name:'Jun', c:'#7A4FD6'}, ava:{name:'Ava', c:'#E5402B'}
};
/* Official NYC subway line colours. */
K.LINE = {
  '1':['#EE352E','#fff'],'2':['#EE352E','#fff'],'3':['#EE352E','#fff'],
  '4':['#00933C','#fff'],'5':['#00933C','#fff'],'6':['#00933C','#fff'],
  'A':['#0039A6','#fff'],'C':['#0039A6','#fff'],'E':['#0039A6','#fff'],
  'B':['#FF6319','#fff'],'D':['#FF6319','#fff'],'F':['#FF6319','#fff'],'M':['#FF6319','#fff'],
  'G':['#6CBE45','#fff'],'J':['#996633','#fff'],'Z':['#996633','#fff'],'L':['#A7A9AC','#fff'],
  'N':['#FCCC0A','#000'],'Q':['#FCCC0A','#000'],'R':['#FCCC0A','#000'],'W':['#FCCC0A','#000'],'7':['#B933AD','#fff']
};
K.badge = (l,s=18)=>{const [bg,fg]=K.LINE[l]||['#888','#fff'];return `<span class="kb" style="width:${s}px;height:${s}px;background:${bg};color:${fg};font-size:${Math.round(s*.62)}px">${l}</span>`;};
K.badges = (ls,s)=>ls.map(l=>K.badge(l,s)).join('');

/* ---------- Icons: 1.8px stroke line icons drawn for this round ---------- */
const P = {
  pin:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  compass:'<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  route:'<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16"/>',
  list:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 12h8M8 15h5"/>',
  ticket:'<path d="M4 7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  sliders:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  person:'<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  people:'<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="8" r="2.6"/><path d="M15.5 13.2A5 5 0 0 1 21 18"/>',
  chevd:'<path d="M7 10l5 5 5-5"/>', chevr:'<path d="M10 7l5 5-5 5"/>', chevl:'<path d="M14 7l-5 5 5 5"/>',
  arrow:'<path d="M5 12h13M13 6l6 6-6 6"/>', arrowup:'<path d="M7 17L17 7M9 7h8v8"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  train:'<rect x="6" y="3.5" width="12" height="13" rx="3"/><path d="M6 11h12M9 20l-1.5 1.5M15 20l1.5 1.5M9 16.5l-1 2M15 16.5l1 2"/><circle cx="9.5" cy="13.8" r=".6"/><circle cx="14.5" cy="13.8" r=".6"/>',
  walk:'<circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2-6-2.5-2.5 1-4.5 3 2 2.5 1M9.5 8.5L7 10v3M14 15l2 6"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  share:'<path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 12v6.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V12"/>',
  camera:'<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.3"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  layers:'<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>',
  locate:'<path d="M20 4L4 11l7 2 2 7z"/>',
  star:'<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  cal:'<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  sparkle:'<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  home:'<path d="M4 11l8-6.5 8 6.5"/><path d="M6 9.5V20h12V9.5"/>',
  tag:'<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8" cy="8" r="1.3"/>',
  flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  dots:'<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  reserve:'<path d="M5 20h14M7 20v-6h10v6M12 4v3M8 10a4 4 0 0 1 8 0"/>',
  // category glyphs
  cup:'<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3"/>',
  laptop:'<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 18.5h18"/>',
  fork:'<path d="M7 3.5v7a2 2 0 0 0 2 2v8M7 3.5v5M11 3.5v7a2 2 0 0 1-2 2M17 20.5v-17c-2 1.5-3 4-3 7v3h3"/>',
  croissant:'<path d="M4 15c1-6 5-9 8-9s7 3 8 9c-2 1.5-4 1.8-5.5.5L12 9l-2.5 6.5C8 16.8 6 16.5 4 15z"/>',
  basket:'<path d="M4 10h16l-1.6 9.5H5.6z"/><path d="M8 10l3-6M16 10l-3-6M10 13.5v3M14 13.5v3"/>',
  bag:'<path d="M5.5 8h13l-1 12h-11z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  // sources
  tiktok:'<path d="M14 4c.4 2.6 2 4.2 4.5 4.4v3c-1.7 0-3.2-.5-4.5-1.4V15a5 5 0 1 1-5-5v3a2 2 0 1 0 2 2V4z"/>'
};
K.I = (n,s=20,sw=1.8,extra='')=>`<svg class="ki" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${P[n]||''}</svg>`;

/* ---------- Photo stand-ins: flat top-down still lifes, one per spot ----------
   The app shows the spot's own photo (yours, or the best Google photo). These keep the
   mockups honest without stock photography. */
const ill = {
  pizza:(d)=>`<circle cx="100" cy="66" r="50" fill="${d?'#5A3A22':'#C98B4E'}"/><circle cx="100" cy="66" r="42" fill="#D9452B"/><g fill="#F6E6C4"><circle cx="86" cy="52" r="9"/><circle cx="114" cy="60" r="10"/><circle cx="94" cy="82" r="8"/><circle cx="118" cy="84" r="7"/><circle cx="78" cy="72" r="6"/></g><g fill="#2F7D3A"><ellipse cx="102" cy="48" rx="6" ry="3.5" transform="rotate(30 102 48)"/><ellipse cx="106" cy="74" rx="6" ry="3.5" transform="rotate(-20 106 74)"/><ellipse cx="82" cy="62" rx="5" ry="3" transform="rotate(60 82 62)"/></g><path d="M100 66L148 52" stroke="#00000022" stroke-width="2"/><path d="M100 66L70 106" stroke="#00000022" stroke-width="2"/>`,
  coffee:(d)=>`<circle cx="100" cy="66" r="46" fill="${d?'#3B3F4A':'#F4F1EA'}"/><circle cx="100" cy="66" r="31" fill="#6B3E21"/><circle cx="100" cy="66" r="25" fill="#B97A4A"/><path d="M100 82c-10-6-16-12-16-19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 7-6 13-16 19z" fill="#F3DFC3"/><rect x="130" y="62" width="22" height="9" rx="4.5" fill="${d?'#3B3F4A':'#F4F1EA'}"/><rect x="44" y="96" width="34" height="4" rx="2" fill="#B9B3A6" transform="rotate(-30 61 98)"/>`,
  laptop:(d)=>`<rect x="58" y="26" width="90" height="62" rx="5" fill="#C9CCD3"/><rect x="64" y="32" width="78" height="44" rx="2" fill="#2C3140"/><rect x="58" y="80" width="90" height="10" rx="3" fill="#B0B4BD"/><circle cx="160" cy="98" r="15" fill="${d?'#3B3F4A':'#F4F1EA'}"/><circle cx="160" cy="98" r="10" fill="#7A4728"/><rect x="34" y="84" width="22" height="28" rx="2" fill="#F6C343" transform="rotate(-12 45 98)"/>`,
  bakery:(d)=>`<circle cx="100" cy="66" r="48" fill="${d?'#3B3F4A':'#F4F1EA'}"/><g fill="#E9A24B">${[0,1,2,3,4,5,6,7].map(i=>{const a=i/8*Math.PI*2;return `<circle cx="${100+Math.cos(a)*22}" cy="${66+Math.sin(a)*22}" r="11"/>`;}).join('')}</g><g fill="#F7D9E6" opacity=".9">${[0,1,2,3,4,5,6,7].map(i=>{const a=i/8*Math.PI*2;return `<circle cx="${100+Math.cos(a)*22}" cy="${64+Math.sin(a)*22}" r="7.5"/>`;}).join('')}</g><path d="M146 104c6-14 20-18 30-10-4 10-16 16-30 10z" fill="#D58A3A"/>`,
  bowl:(d)=>`<circle cx="100" cy="66" r="50" fill="${d?'#2B3040':'#2F4F6E'}"/><circle cx="100" cy="66" r="42" fill="#E8A23A"/><circle cx="100" cy="66" r="42" fill="none" stroke="#C97F22" stroke-width="3"/><g fill="none" stroke="#F6DFA6" stroke-width="3.2" stroke-linecap="round"><path d="M74 58c8-6 16 6 24 0s16 6 24 0"/><path d="M72 70c8-6 16 6 24 0s16 6 26 0"/><path d="M78 82c8-6 16 6 24 0s14 6 20 0"/></g><circle cx="88" cy="48" r="7" fill="#fff"/><circle cx="88" cy="48" r="3.5" fill="#F2B21B"/><g fill="#3E8E41"><ellipse cx="116" cy="50" rx="7" ry="3" transform="rotate(-25 116 50)"/><ellipse cx="122" cy="80" rx="6" ry="2.6" transform="rotate(20 122 80)"/></g><circle cx="108" cy="88" r="4" fill="#D9452B"/>`,
  grocery:(d)=>`<rect x="40" y="30" width="120" height="76" rx="8" fill="${d?'#4A3B2A':'#D7B98E'}"/><path d="M60 92l34-46 34 46z" fill="#F2C94C"/><circle cx="84" cy="80" r="4" fill="#E4B23A"/><circle cx="100" cy="70" r="3" fill="#E4B23A"/><circle cx="140" cy="52" r="13" fill="#7A9E3B"/><circle cx="62" cy="48" r="9" fill="#8C2B3A"/><circle cx="74" cy="44" r="8" fill="#8C2B3A"/>`,
  shop:(d)=>`<rect x="52" y="82" width="96" height="16" rx="2" fill="#1B3DB8"/><rect x="58" y="66" width="86" height="16" rx="2" fill="#F45FA0"/><rect x="48" y="50" width="92" height="16" rx="2" fill="#FFC425"/><rect x="62" y="34" width="78" height="16" rx="2" fill="#1F9D6B"/><path d="M150 40c10 0 14 10 14 22s-4 36-14 36" fill="none" stroke="${d?'#F45FA0':'#E5402B'}" stroke-width="5"/>`
};
const ART = {devocion:'laptop',kinship:'laptop',sey:'coffee',integral:'coffee',lucali:'pizza',thai:'bowl',dhamaka:'bowl',librae:'bakery',winson:'bakery',eataly:'grocery',zabars:'grocery',kalustyans:'grocery',mcnally:'shop',comingsoon:'shop'};
const GROUND = {laptop:['#DCE3F2','#1C2440'],coffee:['#EFE3D3','#2A2420'],pizza:['#E9DCCB','#2A1E18'],bowl:['#E4E9EF','#1D222C'],bakery:['#F4E4D4','#2D2421'],grocery:['#E6E0CE','#262318'],shop:['#E8E4EE','#211F2A']};
K.photo = (id,{w='100%',h='100%',r=0,dark=false,cls=''}={})=>{const a=ART[id]||'coffee';const g=GROUND[a][dark?1:0];
  return `<div class="kph ${cls}" style="width:${typeof w==='number'?w+'px':w};height:${typeof h==='number'?h+'px':h};border-radius:${r}px;background:${g}"><svg viewBox="0 0 200 132" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ill[a](dark)}</svg></div>`;};

/* ---------- Faces: initials on a colour, as the app does without a photo ---------- */
K.face = (p,s=28,ring='#fff')=>{const x=K.PEOPLE[p]||{name:p,c:'#888'};return `<span class="kf" style="width:${s}px;height:${s}px;background:${x.c};font-size:${Math.round(s*.42)}px;box-shadow:0 0 0 2px ${ring}">${x.name[0]}</span>`;};
K.faces = (ps,s=24,ring='#fff')=>`<span class="kfs">${ps.map(p=>K.face(p,s,ring)).join('')}</span>`;

/* ---------- Map: lower Manhattan, Brooklyn and western Queens ---------- */
const MAN=[[40.7005,-74.0160],[40.7080,-74.0185],[40.7200,-74.0130],[40.7350,-74.0105],[40.7520,-74.0085],[40.7700,-73.9950],[40.7850,-73.9850],[40.8100,-73.9660],[40.8100,-73.9330],[40.7950,-73.9290],[40.7800,-73.9420],[40.7600,-73.9580],[40.7420,-73.9715],[40.7300,-73.9740],[40.7180,-73.9755],[40.7100,-73.9785],[40.7070,-73.9990],[40.7010,-74.0110]];
const BKQ=[[40.640,-74.020],[40.6600,-74.0180],[40.6750,-74.0190],[40.6880,-74.0040],[40.6980,-73.9980],[40.7040,-73.9880],[40.7010,-73.9760],[40.7060,-73.9690],[40.7140,-73.9680],[40.7230,-73.9620],[40.7360,-73.9590],[40.7460,-73.9560],[40.7560,-73.9480],[40.7700,-73.9370],[40.7850,-73.9220],[40.8100,-73.9150],[40.8100,-73.8800],[40.6400,-73.8800]];
const NJ=[[40.8100,-73.9950],[40.7850,-74.0040],[40.7600,-74.0200],[40.7400,-74.0270],[40.7200,-74.0330],[40.6400,-74.0450],[40.6400,-74.0800],[40.8100,-74.0800]];
const GOV=[[40.6935,-74.0185],[40.6905,-74.0130],[40.6860,-74.0160],[40.6880,-74.0230]];
const ROOS=[[40.7720,-73.9420],[40.7740,-73.9400],[40.7560,-73.9530],[40.7545,-73.9550]];
const PARKS=[[[40.7644,-73.9730],[40.7681,-73.9819],[40.8003,-73.9582],[40.7968,-73.9493]],[[40.7195,-73.9530],[40.7230,-73.9545],[40.7225,-73.9475],[40.7190,-73.9480]],[[40.6720,-73.9720],[40.6720,-73.9620],[40.6520,-73.9600],[40.6520,-73.9760]],[[40.7300,-73.9990],[40.7320,-73.9990],[40.7320,-73.9960],[40.7300,-73.9960]],[[40.7105,-73.9620],[40.7140,-73.9610],[40.7135,-73.9580],[40.7100,-73.9590]],[[40.7300,-73.9840],[40.7330,-73.9860],[40.7350,-73.9810],[40.7320,-73.9790]]];
K.SUBWAY = {
  '1':[[40.7020,-74.0130],[40.7150,-74.0090],[40.7280,-74.0050],[40.7357,-74.0020],[40.7506,-73.9910],[40.7680,-73.9819],[40.7849,-73.9790],[40.8100,-73.9640]],
  '6':[[40.7130,-74.0040],[40.7190,-74.0000],[40.7224,-73.9971],[40.7290,-73.9910],[40.7347,-73.9907],[40.7433,-73.9840],[40.7516,-73.9768],[40.7680,-73.9640],[40.8100,-73.9370]],
  'A':[[40.6800,-73.9500],[40.6860,-73.9740],[40.6920,-73.9870],[40.6990,-73.9900],[40.7105,-74.0090],[40.7210,-74.0050],[40.7323,-74.0005],[40.7570,-73.9900],[40.7680,-73.9819],[40.8100,-73.9520]],
  'F':[[40.6450,-73.9790],[40.6610,-73.9800],[40.6800,-73.9950],[40.6880,-73.9900],[40.7020,-73.9900],[40.7140,-73.9890],[40.7183,-73.9879],[40.7230,-73.9900],[40.7380,-73.9960],[40.7540,-73.9840],[40.7620,-73.9680],[40.7600,-73.9400]],
  'G':[[40.6800,-73.9950],[40.6880,-73.9850],[40.6890,-73.9720],[40.6960,-73.9580],[40.7060,-73.9500],[40.7140,-73.9510],[40.7240,-73.9510],[40.7310,-73.9540],[40.7460,-73.9440]],
  'J':[[40.7100,-74.0070],[40.7180,-73.9940],[40.7183,-73.9879],[40.7110,-73.9640],[40.7040,-73.9500],[40.6960,-73.9300]],
  'L':[[40.7398,-74.0024],[40.7370,-73.9970],[40.7320,-73.9860],[40.7300,-73.9810],[40.7173,-73.9567],[40.7140,-73.9500],[40.7110,-73.9400],[40.7066,-73.9229],[40.6990,-73.9120]],
  'N':[[40.7650,-73.9800],[40.7550,-73.9870],[40.7350,-73.9910],[40.7240,-73.9980],[40.7190,-74.0000],[40.7000,-73.9940],[40.6900,-73.9860],[40.6600,-73.9900]],
  '7':[[40.7550,-73.9870],[40.7520,-73.9770],[40.7470,-73.9460],[40.7500,-73.9300]]
};
const LCOL = {'1':'#EE352E','6':'#00933C','A':'#0039A6','F':'#FF6319','G':'#6CBE45','J':'#996633','L':'#A7A9AC','N':'#FCCC0A','7':'#B933AD'};
K.LCOL = LCOL;
let MID=0;
/* view: {c:[lat,lng], z: px per degree of latitude} */
K.proj = (v,w,h)=>{const k=Math.cos(40.72*Math.PI/180);return ([la,ln])=>[w/2+(ln-v.c[1])*v.z*k, h/2-(la-v.c[0])*v.z];};
K.VIEWS = {
  full:{c:[40.7235,-73.9640],z:5900},
  lower:{c:[40.7150,-73.9880],z:13000},
  soho:{c:[40.7195,-73.9935],z:26000},
  brooklyn:{c:[40.6980,-73.9800],z:9000}
};
/* t = theme: {land, water, park, street, street2, nj, lineOp} */
K.map = ({w=393,h=852,view='full',t,lines=true,lineOp,hi=[],route=null,routeStyle={},pins=[],pin,extra=''}={})=>{
  const v=typeof view==='string'?K.VIEWS[view]:view;const pr=K.proj(v,w,h);const id='m'+(++MID);
  const pts=a=>a.map(p=>pr(p).map(n=>n.toFixed(1)).join(',')).join(' ');
  const poly=(a,f,extraAttr='')=>`<polygon points="${pts(a)}" style="fill:${f}" ${extraAttr}/>`;
  const gz=Math.max(6,v.z*0.0011), gz2=Math.max(10,v.z*0.0022);
  let s=`<svg class="kmap" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>
  <pattern id="${id}a" width="${gz}" height="${gz2*1.6}" patternUnits="userSpaceOnUse" patternTransform="rotate(29)"><path d="M0 0V${gz2*1.6}M0 0H${gz}" style="stroke:${t.street}" stroke-width="${v.z>12000?1.4:.8}"/></pattern>
  <pattern id="${id}b" width="${gz*1.1}" height="${gz*1.3}" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><path d="M0 0V${gz*1.3}M0 0H${gz*1.1}" style="stroke:${t.street}" stroke-width="${v.z>12000?1.4:.8}"/></pattern>
  <clipPath id="${id}cm"><polygon points="${pts(MAN)}"/></clipPath><clipPath id="${id}cb"><polygon points="${pts(BKQ)}"/></clipPath></defs>
  <rect width="${w}" height="${h}" style="fill:${t.water}"/>
  ${poly(NJ,t.nj||t.land)}${poly(BKQ,t.land)}${poly(MAN,t.land)}${poly(GOV,t.land)}${poly(ROOS,t.land)}
  <rect width="${w}" height="${h}" fill="url(#${id}a)" clip-path="url(#${id}cm)"/><rect width="${w}" height="${h}" fill="url(#${id}b)" clip-path="url(#${id}cb)"/>
  ${PARKS.map(p=>poly(p,t.park)).join('')}`;
  // main avenues and bridges
  const av=[[[40.7040,-74.0130],[40.8100,-73.9600]],[[40.7090,-74.0005],[40.8100,-73.9480]],[[40.7130,-73.9990],[40.7180,-73.9650]],[[40.7105,-73.9950],[40.7060,-73.9690]],[[40.7090,-74.0000],[40.7000,-73.9900]],[[40.7540,-73.9600],[40.7570,-73.9520]]];
  s+=av.map(a=>`<polyline points="${pts(a)}" fill="none" style="stroke:${t.street2||t.street}" stroke-width="${v.z>12000?4:2}" stroke-linecap="round"/>`).join('');
  if(lines)for(const k in K.SUBWAY){const on=hi.includes(k);const op=on?1:(lineOp??t.lineOp??.35);
    s+=`<polyline points="${pts(K.SUBWAY[k])}" fill="none" stroke="${LCOL[k]}" stroke-width="${on?4:(v.z>12000?3:2)}" stroke-opacity="${op}" stroke-linecap="round" stroke-linejoin="round"/>`;}
  if(route){const rp=route.map(r=>K.SPOTS[r].ll);s+=`<polyline points="${pts(rp)}" fill="none" stroke="${routeStyle.color||'#1B3DB8'}" stroke-width="${routeStyle.width||5}" stroke-linecap="round" stroke-linejoin="round" ${routeStyle.dash?`stroke-dasharray="${routeStyle.dash}"`:''}/>`;}
  s+=extra+'</svg>';
  let ph='';if(pin)pins.forEach((p,i)=>{const sp=typeof p==='string'?{id:p}:p;const [x,y]=pr(K.SPOTS[sp.id].ll);if(x<-40||x>w+40||y<-40||y>h+40)return;ph+=`<div class="kpin" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${pin(sp,i)}</div>`;});
  return `<div class="kmapw" style="width:${w}px;height:${h}px">${s}${ph}</div>`;
};
K.ALL = Object.keys(K.SPOTS);

/* ---------- Phone frame and status bar ---------- */
K.status = (dark)=>`<div class="ksb" style="color:${dark?'#fff':'#000'}"><span>9:41</span><span class="ksbr"><svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.5c2.3 0 4.4.9 6 2.4l1.2-1.3A10.3 10.3 0 0 0 8 .7C5.2.7 2.7 1.8.8 3.6L2 4.9a8.4 8.4 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.6 6.6 0 0 0 8 4.3c-1.8 0-3.4.7-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3zm0 3.6c.4 0 .8.2 1.1.4L8 11.3 6.9 10.1c.3-.2.7-.4 1.1-.4z"/></svg><svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor"/><rect x="24.5" y="4.5" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".5"/></svg></span></div>`;
K.phone = (inner,{dark=false,cls='',label='',sb=null}={})=>`<figure class="kfig"><div class="kphone ${dark?'dark':''} ${cls}">${inner}${K.status(sb??dark)}<div class="khome" style="background:${(sb??dark)?'#fff':'#000'}"></div></div>${label?`<figcaption>${label}</figcaption>`:''}</figure>`;

/* ---------- Shared base CSS ---------- */
const css = `
.kb{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;font-weight:700;font-family:Helvetica,Arial,sans-serif;line-height:1;flex-shrink:0;letter-spacing:0}
.ki{flex-shrink:0;display:block}
.kph{position:relative;overflow:hidden;flex-shrink:0}.kph svg{position:absolute;inset:0;width:100%;height:100%}
.kf{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#fff;font-weight:700;flex-shrink:0;line-height:1}
.kfs{display:inline-flex}.kfs .kf+.kf{margin-left:-7px}
.kmapw{position:absolute;inset:0;overflow:hidden}.kmap{position:absolute;inset:0;display:block}
.kpin{position:absolute;width:0;height:0}
.kfig{margin:0;display:flex;flex-direction:column;align-items:center;gap:14px}
.kfig figcaption{font:500 13px/1.3 Inter,system-ui,sans-serif;color:#5B6178;text-align:center;max-width:393px}
.kphone{position:relative;width:393px;height:852px;border-radius:55px;overflow:hidden;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 0 0 9px #16181D,0 0 0 10px #3A3D45,0 30px 60px rgba(16,24,63,.25);isolation:isolate}
.ksb{position:absolute;left:0;right:0;top:0;height:54px;display:flex;align-items:center;justify-content:space-between;padding:4px 34px 0 50px;font:600 17px/1 Inter,-apple-system,system-ui,sans-serif;z-index:50;pointer-events:none}
.ksbr{display:flex;gap:6px;align-items:center}
.kphone::before{content:'';position:absolute;top:11px;left:50%;width:124px;height:36px;margin-left:-62px;border-radius:20px;background:#000;z-index:51}
.khome{position:absolute;bottom:8px;left:50%;width:140px;height:5px;margin-left:-70px;border-radius:3px;z-index:51}
.kboard{display:flex;flex-wrap:wrap;gap:56px 44px;padding:8px 8px 40px}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
})();

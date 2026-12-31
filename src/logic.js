const C={blue:'#1B3DB8',navy:'#10183F',orange:'#FF6B1A',yellow:'#FFC425',red:'#E8242C',pink:'#F45FA0',green:'#1F9D6B',purple:'#7A4FD6'};
const SWATCHES=[C.orange,C.blue,C.red,C.green,C.pink,C.yellow,C.purple];
const fgFor=c=>c===C.yellow?C.navy:'#fff';
const CATS0=[{id:'coffee',name:'Coffee Shop',color:C.orange,emoji:'☕'},{id:'work',name:'Places to Work At',color:C.blue,emoji:'💻'},{id:'food',name:'Restaurant',color:C.red,emoji:'🍽️'},{id:'bakery',name:'Bakery',color:C.yellow,emoji:'🥐'},{id:'grocery',name:'Gourmet Grocery',color:C.green,emoji:'🧀'},{id:'shop',name:'Cute Shop',color:C.pink,emoji:'🛍️'},{id:'sight',name:'Attraction',color:C.purple,emoji:'🎡'}];
// The work category goes by one name (Kotis, Dec 2026): older copies called "Coffee Shop To Work At" or
// "Coffee Shops/Cafes To Work At" are merged into a single "Places To Work At", and their spots move with them.
const WORK_NAMES=['places to work at','coffee shop to work at','coffee shops/cafes to work at'];
const workMerge=cs=>{cs=cs||[];const isW=c=>c&&WORK_NAMES.includes(String(c.name||'').trim().toLowerCase());const ws=cs.filter(isW);
  if(!ws.length)return {cats:cs,remap:{}};const keep=ws.find(c=>c.id==='work')||ws[0],remap={};ws.forEach(c=>{if(c.id!==keep.id)remap[c.id]=keep.id;});
  return {cats:cs.filter(c=>!isW(c)||c.id===keep.id).map(c=>c.id===keep.id?{...c,name:'Places to Work At'}:c),remap};};
const remapCat=(ps,r)=>Object.keys(r).length?ps.map(p=>r[p.cat]?{...p,cat:r[p.cat]}:p):ps;
// Attractions (Kotis, Dec 2026) came after the other categories, so maps saved before then get it here, unless the
// person already made their own. isSight finds either one.
const isSight=c=>!!c&&(c.id==='sight'||/^\s*((tourist )?attractions?|sights?|sightseeing|landmarks?|景點)\s*$/i.test(c.name||''));
const withSight=cs=>cs.some(isSight)?cs:[...cs,CATS0.find(isSight)];
// Google place types that are attractions, and ones that restaurants and shops can carry too (checked last).
const SIGHT_TYPE=/^(museum|art_museum|history_museum|art_gallery|zoo|aquarium|wildlife_park|amusement_park|water_park|theme_park|roller_coaster|ferris_wheel|amusement_center|park|city_park|state_park|national_park|garden|botanical_garden|beach|hiking_area|observation_deck|scenic_spot|planetarium|castle|monument|sculpture|fountain|historical_place|stadium|arena|movie_theater|performing_arts_theater|opera_house|concert_hall|philharmonic_hall|amphitheatre)$/;
const SIGHT_SOFT=/^(tourist_attraction|historical_landmark|cultural_landmark|plaza|marina|visitor_center)$/;
const EMO_DEF=Object.fromEntries(CATS0.map(c=>[c.id,c.emoji]));
const emo=c=>(c&&(c.emoji||EMO_DEF[c.id]))||'📍';
// Line icons drawn for each category emoji (24px grid, stroked). Emojis without one fall back to the emoji itself.
const CAT_ICON={'☕':'M4 8h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z M16 9h2a2 2 0 0 1 0 4h-2','💻':'M5 6h14v9H5z M3 18h18','🍽️':'M7 3v18 M5 3v5a2 2 0 0 0 4 0V3 M17 3c-2.5 2-2.5 7 0 9v9',
  '🥐':'M4 15c0-5 4-8 8-8s8 3 8 8c-2.5 2.5-13.5 2.5-16 0z M9 9l1 6 M15 9l-1 6','🧀':'M3 10h18l-2 9H5z M8 10l3-6 M16 10l-3-6','🛍️':'M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2',
  '⭐':'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z','🍵':'M5 10h12v3a6 6 0 0 1-12 0z M17 11h1.5a2 2 0 0 1 0 4H16 M9 3v3 M13 3v3',
  '🧋':'M7 7h10l-1.5 13h-7z M6 7h12 M12 7l2-4 M10 16h.01 M13 17h.01 M11.5 13.5h.01','🍜':'M3 11h18a9 9 0 0 1-18 0z M8 11V4 M12 11V4 M16 4l-2 7',
  '🍣':'M3 14c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5z M8 11c1 1.5 7 1.5 8 0','🍕':'M12 21L3 6c6-3 12-3 18 0z M9 10h.01 M14 12h.01 M12 15h.01',
  '🌮':'M3 17a9 9 0 0 1 18 0z M7 13c1-1 2-1 3 0s2 1 3 0 2-1 3 0','🥯':'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4z',
  '🍦':'M7.5 10a4.5 4.5 0 0 1 9 0 M7 10h10l-5 11z','🍷':'M8 3h8l-.5 5a3.5 3.5 0 0 1-7 0z M12 12v8 M8 21h8','🍸':'M4 4h16l-8 9z M12 13v7 M8 21h8',
  '📚':'M5 4h4v16H5z M10 4h4v16h-4z M15 5l3.5-1 3 15-3.5 1z','🌿':'M5 19C5 10 11 5 20 4c-1 9-6 15-15 15z M5 19l8-8',
  '🎨':'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z M7.5 11h.01 M10 7h.01 M15 7h.01',
  '🧘':'M12 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4z M12 9v5 M6 12l6 2 6-2 M7 19l5-3 5 3','🖼️':'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4',
  '📍':'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z M12 7a3 3 0 1 0 0 6a3 3 0 1 0 0-6z','🗽':'M4 5h16M4 12h16M4 19h16',
  '🎡':'M12 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M12 3v14 M5 10h14 M12 10L8 21 M12 10l4 11 M6.5 21h11'};
const iconSvg=(em,px,col)=>CAT_ICON[em]?`<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${CAT_ICON[em]}"/></svg>`:`<span style="font-size:${Math.round(px*.95)}px;line-height:1">${em}</span>`;
const EMOJIS=['⭐','🍵','🧋','🍜','🍣','🍕','🌮','🥯','🍦','🍷','🍸','📚','🌿','🎨','🧘','🖼️'];
const BOROUGHS=['Manhattan','Brooklyn','Queens','Bronx','Staten Island'];
// Cities. Each spot carries its city (none = NYC); the picker on the map header switches the whole app: map, neighborhoods,
// transit for travel times, search area, AI and photo lookups, plus that city's home and Route plan.
// box = [south, west, north, east] for searches; bounds = how far the map can pan. Data for the others is in data/city-data.js.
const CITIES={
  nyc:{id:'nyc',name:'New York City',short:'NYC',emoji:'🗽',q:'New York',qc:'New York City',center:[40.722,-73.97],box:[40.49,-74.27,40.93,-73.68],bounds:[[40.42,-74.35],[40.98,-73.6]],regions:BOROUGHS,transit:'Subway',layerSub:'Stations & Lines',layers:['bus','bike'],busSub:'Local, Select Bus & Express',bike:{name:'Citi Bike',url:'https://gbfs.lyft.com/gbfs/2.3/bkn/en/',ext:'.json'}},
  sg:{id:'sg',name:'Singapore',short:'SG',emoji:'🦁',q:'Singapore',qc:'Singapore',center:[1.3,103.84],box:[1.2,103.6,1.48,104.05],bounds:[[1.12,103.55],[1.52,104.12]],regions:['Central','East','North-East','North','West'],transit:'MRT',layerSub:'MRT & LRT Stations',layers:['bus'],busSub:'SBS, SMRT, Tower Transit & Go-Ahead'},
  hk:{id:'hk',name:'Hong Kong',short:'HKG',emoji:'🌃',q:'Hong Kong',qc:'Hong Kong',center:[22.3,114.17],box:[22.15,113.82,22.57,114.45],bounds:[[22.08,113.75],[22.62,114.5]],regions:['Hong Kong Island','Kowloon','New Territories','Lantau & Islands'],transit:'MTR',layerSub:'MTR Stations',layers:['bus','tram','ferry'],busSub:'KMB, Citybus, NLB & Minibus',tram:{label:'Trams',sub:'Ding Ding Lines on the Island',col:'#007F3D'},ferry:{label:'Ferries',sub:'Star Ferry & Outlying Islands',col:'#0B7BC1'}},
  to:{id:'to',name:'Toronto',short:'TO',emoji:'🍁',q:'Toronto',qc:'Toronto, Ontario, Canada',center:[43.66,-79.39],box:[43.58,-79.64,43.86,-79.11],bounds:[[43.5,-79.78],[43.92,-79.0]],regions:['Downtown','Midtown','East End','West End & York','North York','Scarborough','Etobicoke'],transit:'TTC',layerSub:'Subway & LRT Stations',layers:['tram','bus','bike'],busSub:'TTC Bus Routes',tram:{label:'Streetcars',sub:'TTC Streetcar Routes',col:'#DA251D'},bike:{name:'Bike Share Toronto',url:'https://toronto.publicbikesystem.net/customer/gbfs/v2/en/',ext:''}}};
CITIES.bos={id:'bos',name:'Boston',short:'BOS',emoji:'🦞',q:'Boston, MA',qc:'Boston, Massachusetts',center:[42.355,-71.075],box:[42.22,-71.2,42.43,-70.95],bounds:[[42.15,-71.3],[42.5,-70.85]],
  regions:['Boston','Cambridge','Somerville','Brookline','Nearby'],transit:'The T',layerSub:'Red, Orange, Blue & Green Line Stations',layers:['bus','ferry','bike'],busSub:'MBTA Buses & Silver Line',
  ferry:{label:'Ferries',sub:'MBTA Harbor Ferries',col:'#008EAA'},bike:{name:'Bluebikes',url:'https://gbfs.lyft.com/gbfs/2.3/bos/en/',ext:'.json'}};
CITIES.dc={id:'dc',name:'Washington, DC',short:'DC',emoji:'🏛️',q:'Washington, DC',qc:'Washington, District of Columbia',center:[38.9,-77.03],box:[38.76,-77.25,39.04,-76.88],bounds:[[38.68,-77.45],[39.12,-76.78]],
  regions:['Northwest','Northeast','Southeast','Southwest','Arlington','Alexandria','Maryland','Northern Virginia'],transit:'Metro',layerSub:'Red, Orange, Blue, Silver, Green & Yellow Line Stations',layers:['bus','bike'],busSub:'Metrobus',
  bike:{name:'Capital Bikeshare',url:'https://gbfs.lyft.com/gbfs/2.3/dca-cabi/en/',ext:'.json'}};
CITIES.sf={id:'sf',name:'San Francisco Bay',short:'SF',emoji:'🌁',q:'San Francisco, CA',qc:'San Francisco, California',center:[37.77,-122.42],box:[37.6,-122.55,37.92,-122.15],bounds:[[37.48,-122.72],[38.02,-121.98]],
  regions:['San Francisco','Oakland','Berkeley','East Bay','Peninsula','Marin'],transit:'BART & Muni',layerSub:'BART, Muni Metro & Caltrain Stations',layers:['bus','ferry','bike'],busSub:'Muni & AC Transit',
  ferry:{label:'Ferries',sub:'SF Bay Ferry & Golden Gate Ferry',col:'#0B7BC1'},bike:{name:'Bay Wheels',url:'https://gbfs.lyft.com/gbfs/2.3/bay/en/',ext:'.json'}};
CITIES.ham={id:'ham',name:'Hamilton',short:'HAM',emoji:'🐯',q:'Hamilton, ON',qc:'Hamilton, Ontario, Canada',center:[43.2557,-79.8711],z:13,box:[43.17,-80.03,43.36,-79.7],bounds:[[43.1,-80.15],[43.42,-79.6]],
  regions:['Lower City','West Hamilton','Mountain','Dundas','Ancaster','Stoney Creek','Waterdown'],transit:'GO & HSR',layerSub:'GO Trains, B-Line & A-Line Stops',layers:['bus'],busSub:'HSR Bus Routes'};
// Burlington sits inside Hamilton's box, so it has an outline (poly) and is checked before Hamilton in CITY_ORDER.
CITIES.bur={id:'bur',name:'Burlington',short:'BUR',emoji:'⛵',q:'Burlington, ON',qc:'Burlington, Ontario, Canada',center:[43.335,-79.795],z:13,box:[43.28,-79.95,43.49,-79.69],bounds:[[43.22,-80.05],[43.53,-79.6]],
  poly:[[43.288,-79.795],[43.294,-79.805],[43.3,-79.84],[43.289,-79.885],[43.315,-79.888],[43.332,-79.866],[43.36,-79.875],[43.4,-79.89],[43.48,-79.9],[43.48,-79.83],[43.45,-79.79],[43.385,-79.7],[43.33,-79.765],[43.31,-79.785]],
  regions:['Downtown & Lakeshore','Aldershot','Central','North Burlington','East Burlington'],transit:'GO',layerSub:'GO Lakeshore West Stations',layers:['bus'],busSub:'Burlington Transit'};
// London: Tube, Elizabeth line, DLR and Overground stations (data/city-data.js); trams count for travel but aren't drawn.
CITIES.ldn={id:'ldn',name:'London',short:'LDN',emoji:'💂',q:'London',qc:'London, United Kingdom',center:[51.509,-0.118],box:[51.28,-0.56,51.7,0.34],bounds:[[51.2,-0.75],[51.78,0.45]],
  regions:['Central','North','East','South','West'],transit:'Tube',layerSub:'Tube, Elizabeth Line, DLR & Overground Stations',layers:['bus','ferry'],busSub:'London Buses',
  ferry:{label:'River Boats',sub:'Uber Boat by Thames Clippers',col:'#0B7BC1'}};
// Tokyo: JR, Tokyo Metro, Toei and the private railways (data/city-data.js); the Toden and Setagaya tram stops count for travel but aren't drawn.
CITIES.tyo={id:'tyo',name:'Tokyo',short:'TYO',emoji:'🗼',q:'Tokyo',qc:'Tokyo, Japan',center:[35.68,139.74],box:[35.42,139.4,35.83,139.95],bounds:[[35.35,139.25],[35.9,140.05]],
  regions:['Central','West','North','East','South','Tama','Yokohama & Kawasaki'],transit:'Train',layerSub:'JR, Metro, Toei & Private Railway Stations',layers:[]};
// Taipei: Taipei Metro and the Taoyuan Airport MRT (data/city-data.js).
CITIES.tpe={id:'tpe',name:'Taipei',short:'TPE',emoji:'🧋',q:'Taipei',qc:'Taipei, Taiwan',center:[25.045,121.53],box:[24.9,121.33,25.22,121.7],bounds:[[24.82,121.15],[25.3,121.8]],
  regions:['Central','East','South','North','New Taipei'],transit:'MRT',layerSub:'Taipei Metro & Airport MRT Stations',layers:[]};
// New Jersey: a state map (data/nj-data.js: outline, towns grouped into regions, NJ Transit, PATH and light rail stations).
// Trips start from your NYC home (by car, NJ Transit or PATH) until you set a home here.
CITIES.nj={id:'nj',name:'New Jersey',short:'NJ',emoji:'🍅',state:1,data:'NJS',hoodKm:25,labZ:12,q:'New Jersey',qc:'New Jersey',center:[40.15,-74.6],z:8,minZ:7,box:[38.9,-75.6,41.37,-73.88],bounds:[[38.4,-76.4],[41.8,-73.2]],
  regions:(window.NJS||{}).regions||[],transit:'Train',layerSub:'NJ Transit, PATH & Light Rail Stations',layers:[]};
const CITY_ORDER=['nyc','sg','hk','to','bur','ham','ldn','bos','dc','sf','nj','tyo','tpe'];
// Where each map is (state or country) for Pick A City, which groups cities by state.
Object.assign(CITIES.nyc,{st:'NY',stName:'New York'});Object.assign(CITIES.bos,{st:'MA',stName:'Massachusetts'});Object.assign(CITIES.dc,{st:'DC',stName:'Washington, DC'});Object.assign(CITIES.nj,{st:'NJ',stName:'New Jersey'});Object.assign(CITIES.sf,{st:'CA',stName:'California'});
Object.assign(CITIES.to,{country:'Canada'});Object.assign(CITIES.ham,{country:'Canada'});Object.assign(CITIES.bur,{country:'Canada'});Object.assign(CITIES.sg,{country:'Singapore'});Object.assign(CITIES.hk,{country:'Hong Kong'});Object.assign(CITIES.ldn,{country:'United Kingdom'});Object.assign(CITIES.tyo,{country:'Japan'});Object.assign(CITIES.tpe,{country:'Taiwan'});
// Coming Soon cities (status 'soon'): spots saved there are filed under the city and show on a simple map of it
// (pins only: no transit, neighborhoods or bike layers yet), and people can vote to open it (supabase/cities.sql).
// To open one, give it transit data like the other maps (see "Adding a map" in HANDOFF.md) and take status off.
// 'else' (Somewhere Else) catches spots outside every listed city.
const SOON=[
  ['phl','Philadelphia','PHL','🔔','PA','Pennsylvania','Philadelphia, PA',[39.952,-75.165],[39.85,-75.35,40.15,-74.95]],
  ['chi','Chicago','CHI','🌭','IL','Illinois','Chicago, IL',[41.89,-87.64],[41.64,-87.95,42.08,-87.52]],
  ['la','Los Angeles','LA','🌴','CA','California','Los Angeles, CA',[34.05,-118.3],[33.7,-118.7,34.35,-117.9]],
  ['mia','Miami','MIA','🦩','FL','Florida','Miami, FL',[25.77,-80.2],[25.55,-80.45,25.98,-80.11]],
  ['atx','Austin','ATX','🤠','TX','Texas','Austin, TX',[30.27,-97.74],[30.1,-97.95,30.52,-97.55]],
  ['sea','Seattle','SEA','☕','WA','Washington','Seattle, WA',[47.61,-122.33],[47.48,-122.45,47.75,-122.22]]];
SOON.forEach(([id,name,short,emoji,st,stName,qc,center,box])=>{CITIES[id]={id,name,short,emoji,st,stName,status:'soon',q:qc.split(',')[0],qc,center,box,z:12,
  bounds:[[box[0]-.15,box[1]-.2],[box[2]+.15,box[3]+.2]],regions:[],transit:'',layerSub:'',layers:[]};});
CITIES.else={id:'else',name:'Somewhere Else',short:'Other',emoji:'🌎',status:'soon',q:'',qc:'',center:[39.5,-98.35],box:[-85,-180,85,180],z:4,minZ:2,
  bounds:[[-85,-180],[85,180]],regions:[],transit:'',layerSub:'',layers:[]};
const SOON_ORDER=[...SOON.map(c=>c[0]),'else'];
const ALL_CITIES=[...CITY_ORDER,...SOON_ORDER];
const isSoon=c=>!!((typeof c==='string'?CITIES[c]:c)||{}).status;
// New Jersey's shore along the Hudson, the Kill Van Kull and the Arthur Kill (the NYC box also covers Jersey City, Hoboken and Newark).
const NJ_EDGE=[[41.357,-74.694],[40.995,-73.902],[40.90,-73.925],[40.80,-73.972],[40.75,-74.012],[40.70,-74.035],[40.652,-74.07],[40.642,-74.18],[40.56,-74.248],[40.49,-74.262],[40.3,-74.4],[40.3,-75],[41.357,-75]];
// Which map a spot belongs on, from its coordinates: the five boroughs are NYC, then any other open map whose area it's in,
// then the nearest Coming Soon city it's in, else Somewhere Else.
const cityAt=ll=>{if(!ll||!isFinite(ll[0])||!isFinite(ll[1]))return null;if(inCore(ll))return 'nyc';
  const inB=(c)=>ll[0]>c.box[0]&&ll[0]<c.box[2]&&ll[1]>c.box[1]&&ll[1]<c.box[3];
  const open=CITY_ORDER.find(k=>k!=='nyc'&&inBox(ll,CITIES[k]));if(open)return open;
  const soon=SOON.map(c=>CITIES[c[0]]).filter(inB).sort((a,b)=>km(ll,a.center)-km(ll,b.center))[0];return soon?soon.id:'else';};
// The town and state from a US address ("…, Princeton, NJ 08540, USA" → "Princeton, NJ"), for Somewhere Else spots.
const townOf=a=>{const m=String(a||'').match(/,\s*([^,\d][^,]*?),\s*([A-Z]{2})(?:\s+\d{5}(?:-\d{4})?)?(?:,\s*(?:USA|United States))?\s*$/);return m?m[1].trim()+', '+m[2]:'';};
// Spots filed under NYC (or the removed New York State map, Somewhere Else, or the short-lived jc/nwk ids) move to the map their
// coordinates are on. This is what moves New Jersey saves out of NYC to the New Jersey map; it runs whenever spots load, so it's the same on every device.
const REFILE=new Set(['nyc','nys','else','jc','nwk']);
// The neighborhood (or, on a state map, the town) of a point on any map, not just the open one.
const hoodFor=(id,ll,addr)=>{const c=CITIES[id];if(!c||id==='nyc')return '';
  const A=c.state?(SD(c).towns||[]).map(t=>({name:t[0],c:[t[2],t[3]]})):(((window.CITY_DATA||{})[id]||{}).hoods||[]).map(h=>({name:h.n,c:h.c}));
  const n=A.length?A.reduce((m,a)=>km(ll,a.c)<km(ll,m.c)?a:m):null;if(n&&km(ll,n.c)<(c.state?(c.hoodKm||40):6))return n.name;
  return (townOf(addr).split(',')[0])||'';};
const refile=list=>list.map(p=>{const was=p.city||'nyc';if(!REFILE.has(was))return !p.area&&was!=='nyc'&&CITIES[was]&&isFinite(p.lat)?{...p,area:hoodFor(was,[+p.lat,+p.lng],p.address)}:p;const c=cityAt([+p.lat,+p.lng]);return c&&c!==was?{...p,city:c,area:hoodFor(c,[+p.lat,+p.lng],p.address)||p.area}:p;});
let CUR=CITIES[(()=>{try{return localStorage.getItem('nycList.city')||'';}catch(e){return '';}})()]||CITIES.nyc;
// Spots saved on the removed New York State map stay in the account (and move to the map their coordinates are on).
const GONE_MAPS=new Set(['nys']);
// Web app on a computer (design D3): map full screen, glass sidebar, floating place card. Never in the iPhone app.
const DESK_MQ='(min-width: 1024px) and (min-height: 620px)';
// The iPhone app has a share extension, so its welcome pages teach adding it to the share sheet's favorites.
const OB_SHARE=NATIVE&&!(window.Capacitor.getPlatform&&window.Capacitor.getPlatform()==='android');
// People who signed up before that stop existed see it once on its own, the next time they open the app signed in.
const shareTipSeen=()=>{try{return localStorage.getItem('nycList.shareTip')==='1';}catch(e){return true;}};
// Share-to-save coaching (ShareCoach in view.js). Saving the slow way (pasting a link into Add A Spot, typing a name, a video)
// shows a one-time reminder that Share → Spotted In does it in one tap, twice at most and never once a post has been shared in.
// Each new spot also keeps how it was saved (via: share, paste, clip, name or video), so we can see if the nudges work.
// The tab you were on, reopened when the phone cleared the app in the background (window.__cameBack, set in index.html).
const TABS=['map','explore','plan','lists','guides'];
const lsGet=k=>{try{return localStorage.getItem(k);}catch(e){return null;}},lsSet=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const sharedOnce=()=>lsGet('nycList.sharedOnce')==='1';
const isDeskWide=()=>!NATIVE&&!!(window.matchMedia&&window.matchMedia('(min-width: 1280px)').matches);
const isDesk=()=>!NATIVE&&!!(window.matchMedia&&window.matchMedia(DESK_MQ).matches);
const cityOf=p=>(p&&p.city&&(CITIES[p.city]||GONE_MAPS.has(p.city)))?p.city:'nyc';
const CDATA=()=>(window.CITY_DATA||{})[CUR.id]||{};
// (State maps for New York State and New Jersey were removed; spots saved there show on the NYC map.)
// inCore = inside the five boroughs (NYC's subway area; the NYC box also covers Jersey City and Hoboken, so New Jersey is cut out).
// On a state map, trips may start in the city (your NYC home) and end anywhere in the state.
const SD=c=>{c=c||CUR;return (c.state&&window[c.data])||{};};
const inBox=(ll,c)=>{c=c||CUR;const b=c.box;if(!(ll[0]>b[0]&&ll[0]<b[2]&&ll[1]>b[1]&&ll[1]<b[3]))return false;return c.state&&SD(c).area?inRing(ll,SD(c).area):c.poly?inRing(ll,c.poly):true;};
const inCore=ll=>{const b=CITIES.nyc.box;return ll[0]>b[0]&&ll[0]<b[2]&&ll[1]>b[1]&&ll[1]<b[3]&&!inRing(ll,NJ_EDGE);};
const reach=(a,b)=>CUR.state?(inBox(a)||inCore(a))&&(inBox(b)||inCore(b)):km(a,b)<60;
// State maps use NYC's subway (to reach Grand Central, Penn Station or the PATH) and show regional rail stations on their map.
const NYCISH=()=>CUR.id==='nyc'||!!CUR.state;
// A city's home; a state map borrows your NYC home until you set one there, since trips out of town usually start in the city.
const homeFor=(cm,id)=>((cm||{})[id]||{}).home||(CITIES[id]&&CITIES[id].state?((cm||{}).nyc||{}).home:null)||null;
function setCityData(id){CUR=CITIES[id]||CITIES.nyc;_A=null;_RAILS=null;_RC.clear();for(const k in _LP)delete _LP[k];}
// Apple Maps (MapKit JS). Each map draws its own Apple-colored map first. Once /api/mapkit-token answers and MapKit loads,
// the map swaps its base for Apple's map, drawn underneath Leaflet: pins, subway, routes and taps stay on Leaflet
// and Apple's map follows every move and pinch. If Apple Maps isn't set up or fails, that Apple-colored map stays.
const APPLE={state:'',cbs:[],fail:null};
function appleMaps(cb){if(APPLE.state==='ok')return cb(true);if(APPLE.state==='off')return cb(false);APPLE.cbs.push(cb);if(APPLE.state)return;APPLE.state='loading';
  const done=ok=>{if(APPLE.state!=='loading')return;APPLE.state=ok?'ok':'off';const c=APPLE.cbs;APPLE.cbs=[];c.forEach(f=>{try{f(ok);}catch(e){console.error(e);}});};
  const tok=()=>fetch(API('/api/mapkit-token'),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
  tok().then(j=>{if(!j||!j.token)return done(false);let first=j.token;
    const sc=document.createElement('script');sc.src='https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js';sc.crossOrigin='anonymous';sc.onerror=()=>done(false);
    sc.onload=()=>{try{
      mapkit.addEventListener('configuration-change',ev=>{if(ev.status==='Initialized'||ev.status==='Refreshed')done(true);});
      mapkit.addEventListener('error',ev=>{console.warn('Apple Maps error',ev&&ev.status);if(APPLE.state==='loading')done(false);else if(APPLE.fail)APPLE.fail();});
      mapkit.init({authorizationCallback:d=>{if(first){d(first);first=null;}else tok().then(t=>t&&t.token&&d(t.token));},language:'en'});
      setTimeout(()=>done(false),9000);}catch(e){console.warn('Apple Maps',e);done(false);}};
    document.head.appendChild(sc);});}
const APPLE_PAD=96;
// Photos: crop the middle to w×h and shrink it on the phone before uploading (JPEG).
const shrinkImage=(file,w,h)=>new Promise((res,rej)=>{if(!file)return rej(new Error('none'));
  if(!/^image\//.test(file.type||'')&&!/\.(jpe?g|png|heic|heif|webp|gif)$/i.test(file.name||''))return rej(new Error('Pick A Photo.'));
  const url=URL.createObjectURL(file),img=new Image();img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('That Photo Couldn\u2019t Be Opened. Try A JPEG Or PNG.'));};
  img.onload=()=>{const W=img.naturalWidth,H=img.naturalHeight,r=w/h;let sw=W,sh=W/r;if(sh>H){sh=H;sw=H*r;}const c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(img,(W-sw)/2,(H-sh)/2,sw,sh,0,0,w,h);URL.revokeObjectURL(url);c.toBlob(b=>b?res(b):rej(new Error('That Photo Couldn\u2019t Be Read.')),'image/jpeg',.86);};
  img.src=url;});
const photoErr=e=>e==='setup'?'Photos Need One Setup Step. Run supabase/avatars.sql in Supabase.':(e||'Couldn\u2019t Save the Photo.');
// A spot's picture: the photo you added, else (once GOOGLE_MAPS_API_KEY is set) its best Google Maps photo via /api/photo (AI picks the food or the inside, up to 1600 px). The &v= number is part of the cache key: bump it to skip photo answers browsers and the CDN cached earlier (v=3 skipped the "No Photo." misses cached while Google's quota was used up on 2026-11-29; v=4 skips wrong-place photos cached before the server checked the name and distance, Dec 2026). Spots with a Google place id send it as &id=, so their photo is read by id instead of using Text Search, whose daily quota ran out again on 2026-12-06.
const GPHOTO={on:false};
const placeImg=p=>!p?null:p.photo?p.photo:(GPHOTO.on&&p.name&&isFinite(p.lat)&&isFinite(p.lng)?API('/api/photo?q='+encodeURIComponent([p.name,p.address||p.area,CITIES[cityOf(p)].q].filter(Boolean).join(', '))+'&n='+encodeURIComponent(p.name)+'&ll='+(+p.lat).toFixed(5)+','+(+p.lng).toFixed(5)+'&v=4'+(p.gid?'&id='+encodeURIComponent(p.gid):'')+(NATIVE?'&app=ios':'')):null);
// What to order: a short list of dishes, drinks or products, typed as "Vodka Pizza, Tiramisu" in the Edit sheet.
// Saved notes and dishes stay in English (friends and the public map read them); in Cantonese they're translated for
// display by zhNotes(). The server's note_zh / must_order_zh are kept for later but not saved on spots.
const zhOn=()=>false;
const aiNote=p=>p.note||'';
const aiOrder=p=>p.must_order;
const orderList=t=>(Array.isArray(t)?t:String(t||'').split(/[,\n;·•]+/)).map(x=>String(x).trim().replace(/\s+/g,' ')).filter(x=>x.length>1).slice(0,6);
const ORDER_TTL=30*864e5;
const getWord=c=>{const n=(c&&c.name)||'';return isSight(c)?'Get':/coffee|caf[eé]|bak|restaurant|bar\b|food|eat|dessert|tea|pizza|bagel/i.test(n)?'Order':/shop|store|grocer|market|boutique|book|vintage|thrift/i.test(n)?'Get':'Order';};
// Events (pop-ups, markets, supper clubs): a spot can carry ev = {n: name, d1: 'YYYY-MM-DD', d2?: last day, tm?: '7 PM'}.
// Once the last day has passed (in that map's time zone) the spot drops off the map and Explore, but stays saved.
const evToday=id=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:TZ[id]||TZ.nyc,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}catch(e){return new Date().toISOString().slice(0,10);}};
const okDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'');
const evOf=p=>p&&p.ev&&p.ev.n&&okDay(p.ev.d1)?p.ev:null;
const evOver=p=>{const e=evOf(p);return !!e&&(e.d2&&okDay(e.d2)?e.d2:e.d1)<evToday(cityOf(p));};
const evDay=d=>{const x=new Date(d+'T12:00:00');return x.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});};
const evDays=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
// "Sat, Dec 6 · 7 PM" and "In 5 Days" / "Tomorrow" / "Today" / "On Now · Till Sun" / "Ended Dec 6".
const evInfo=p=>{const e=evOf(p);if(!e)return null;const t=evToday(cityOf(p)),last=okDay(e.d2)&&e.d2>e.d1?e.d2:e.d1,n=evDays(t,e.d1);
  const when=evDay(e.d1)+(last!==e.d1?' – '+evDay(last).replace(/^\w+, /,''):'')+(e.tm?' · '+e.tm:'');
  const rel=last<t?'Ended '+evDay(last).replace(/^\w+, /,''):n>1?'In '+n+' Days':n===1?'Tomorrow':n===0?'Today':'On Now · Till '+evDay(last).split(',')[0];
  return {name:e.n,when,rel,over:last<t,soon:!(last<t)&&n<=1};};
// Nearby Nudges: when you're a short walk from a saved spot you haven't been to (and it's open), a little card pops up.
// Only while the app is open, only if you've already let it use your location, at most one every 90 minutes,
// and never the same spot twice in a week. Turned off in Your Account; the switch is kept on this device.
const NUDGE_KM=.6,NUDGE_GAP=90*6e4,NUDGE_AGAIN=7*864e5;
const nudgeLog=()=>{try{return JSON.parse(localStorage.getItem('nycList.nudge')||'{}')||{};}catch(e){return {};}};
const nudgesOn=()=>{try{return localStorage.getItem('nycList.nudges')!=='off';}catch(e){return true;}};
const locAllowed=()=>window.NYCNative&&NYCNative.locAllowed?NYCNative.locAllowed():(navigator.permissions&&navigator.permissions.query?navigator.permissions.query({name:'geolocation'}).then(r=>r.state==='granted').catch(()=>false):Promise.resolve(false));
// Who wrote a spot's note: noteBy is 'auto:' (the AI, or a tip that came with a saved spot) or 'me:' (typed or chosen by you),
// plus a hash of the text. An older app build can change the note without changing noteBy; the hash then no longer
// matches and the note counts as unknown, like every note saved before noteBy existed. Unknown is never thrown away.
const noteSum=t=>{let h=5381;for(const c of String(t||'').trim())h=(h*33^c.codePointAt(0))>>>0;return h.toString(36);};
const noteTag=(by,t)=>by&&String(t||'').trim()?by+':'+noteSum(t):'';
const noteWho=p=>['auto','me'].find(by=>p.noteBy&&p.noteBy===noteTag(by,p.note))||'';
const noteRows=t=>String(t||'').split(/\n+/).map(x=>x.trim()).filter(Boolean);
const noteWords=t=>' '+String(t||'').normalize('NFKC').toLowerCase().replace(/[’']/g,'').split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ')+' ';
// One note for two copies of a spot: yours beats the AI's, one AI note is enough, and two that may both be yours
// both stay, unless one already says everything in the other.
const mergeNote=(a,b)=>{const pick=p=>({note:p.note,noteBy:noteTag(noteWho(p),p.note)}),A=String(a.note||'').trim(),B=String(b.note||'').trim();
  if(!A||!B)return pick(A||!B?{...a,note:a.note||''}:b);
  const x=noteWho(a),y=noteWho(b);if(x==='auto'||y==='auto')return pick(x==='auto'&&y!=='auto'?b:a);
  const by=x===y?x:'',wa=noteWords(A),wb=noteWords(B),t=wa.trim()&&wb.trim()?(wa.includes(wb)?A:wb.includes(wa)?B:''):(A===B?A:''),note=t||A+'\n'+B;
  return {note,noteBy:noteTag(by,note)};};
// Spots folded before that kept every copy's description, one per line. Your Account → Repeated Descriptions fixes them.
const noteRepeats=p=>!noteWho(p)&&noteRows(p.note).length>1;
// Duplicate spots (same Google place, or the same name within about 150 m on the same map) are folded into one.
// The spot with the most on it (visited, your photo, notes, booking link) stays, and fills its gaps from the others.
const dupName=n=>String(n||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/&/g,'and').replace(/^the\s+/,'').replace(/[^a-z0-9]/g,'');
const spotScore=p=>(p.visited?8:0)+(p.photo?4:0)+(p.note?2+Math.min(2,p.note.length/100):0)+(p.reserve?1:0)+(p.gid?1:0)+(p.address?.5:0)+(p.url?.5:0);
const sameSpot=(a,b)=>{if(cityOf(a)!==cityOf(b))return false;if(a.gid&&b.gid)return a.gid===b.gid;
  const x=dupName(a.name),y=dupName(b.name);if(!x||!y||!isFinite(a.lat)||!isFinite(b.lat))return false;const d=km([+a.lat,+a.lng],[+b.lat,+b.lng]);
  return (x===y&&d<.15)||(Math.min(x.length,y.length)>=5&&(x.startsWith(y)||y.startsWith(x))&&d<.06);};
const mergeSpot=(keep,o)=>{const m={...keep};Object.keys(o).forEach(k=>{if(m[k]==null||m[k]===''||m[k]===0)m[k]=o[k];});
  m.visited=!!(keep.visited||o.visited);return Object.assign(m,mergeNote(keep,o));};
// Returns {list, map: {removedId: keptId}} or null when there's nothing to fold.
const dedupeSpots=list=>{const out=[],map={};let hit=false;
  // Older spots sit later in the list, so walk it backwards: the first one seen of each pair is the original.
  for(let i=list.length-1;i>=0;i--){const p=list[i],j=out.findIndex(q=>sameSpot(q,p));
    if(j<0){out.push(p);continue;}hit=true;const q=out[j],win=spotScore(p)>spotScore(q)?p:q,lose=win===p?q:p;
    out[j]=mergeSpot(win,lose);map[lose.id]=win.id;Object.keys(map).forEach(k=>{if(map[k]===lose.id)map[k]=win.id;});}
  return hit?{list:out.reverse(),map}:null;};
// Map layers you turned on (subway, bus routes, Citi Bike) are remembered on this device. Transit lines start off (sub2) so the map stays clean and fast.
const LAYERS=(()=>{try{return JSON.parse(localStorage.getItem('nycList.layers'))||{};}catch(e){return {};}})();
const saveLayers=o=>{try{localStorage.setItem('nycList.layers',JSON.stringify(o));}catch(e){}};
// Route lines for the map layers, per city and kind: NYC buses from MTA data (/api/bus); the rest are OpenStreetMap files
// built by a GitHub Action (scripts/build-routes.js) into data/routes/<city>-<kind>.json.
const RT={};const loadRoutes=(city,kind)=>{const k=city+':'+kind;return RT[k]||(RT[k]=fetch(city==='nyc'?API('/api/bus'):API('/data/routes/'+city+'-'+kind+'.json')).then(r=>r.ok?r.json():null).then(d=>Array.isArray(d)&&d.length?d:(delete RT[k],null)).catch(()=>(delete RT[k],null)));};
// Bike share GBFS feeds (public, open to browsers): Citi Bike in NYC, Bike Share Toronto. Where the docks are (fetched once) and live counts.
const BIKES={};const bikeOf=()=>BIKES[CUR.id]||(BIKES[CUR.id]={info:null,status:{},at:0,p:null});
const loadBikes=fresh=>{const BIKE=bikeOf(),cfg=CUR.bike;if(!cfg)return Promise.resolve(false);if(BIKE.p)return BIKE.p;if(BIKE.info&&!fresh&&Date.now()-BIKE.at<60000)return Promise.resolve(true);
  const j=u=>fetch(cfg.url+u+cfg.ext,{cache:'no-store'}).then(r=>r.ok?r.json():null);
  BIKE.p=Promise.all([BIKE.info?null:j('station_information'),j('station_status')]).then(([inf,st])=>{
    if(inf&&inf.data)BIKE.info=inf.data.stations.filter(x=>isFinite(x.lat)&&isFinite(x.lon)).map(x=>({station_id:x.station_id,name:x.name,lat:x.lat,lon:x.lon}));
    if(st&&st.data){BIKE.status={};st.data.stations.forEach(x=>BIKE.status[x.station_id]=x);BIKE.at=Date.now();}
    return !!BIKE.info;}).catch(()=>!!BIKE.info).finally(()=>{BIKE.p=null;});return BIKE.p;};
const PAL={Colorful:{water:'#86C8EE',park:'#7FCB8F',air:'#D8D3C8',line:'rgba(255,255,255,.95)',boro:{Manhattan:'#FFE38F',Brooklyn:'#FFC09A',Queens:'#C4D0FF',Bronx:'#FFB5C9','Staten Island':'#D6C6F4'}},
 Minimal:{water:'#D3E4F0',park:'#CDE5C6',air:'#E6E2DA',line:'#E4DCCD',boro:{}},
 // Apple: the app's own map drawn in Apple Maps colors. It shows while Apple's real map loads and if Apple Maps is ever unavailable.
 Apple:{water:'#A6D1F0',park:'#C3E5B8',air:'#E4E1DA',line:'rgba(255,255,255,.9)',land:'#F4F2EE',boroLine:'rgba(120,118,112,.45)',boroW:1.2,label:'#6E6D69',boroLabel:'#5B5A57',boro:{}}};
const RC={'1':'#EE352E','2':'#EE352E','3':'#EE352E','4':'#00933C','5':'#00933C','6':'#00933C','7':'#B933AD','A':'#0039A6','C':'#0039A6','E':'#0039A6','B':'#FF6319','D':'#FF6319','F':'#FF6319','M':'#FF6319','G':'#6CBE45','J':'#996633','Z':'#996633','L':'#A7A9AC','N':'#FCCC0A','Q':'#FCCC0A','R':'#FCCC0A','W':'#FCCC0A','S':'#808183','SIR':'#0039A6'};
const bullet=r=>{if(CUR.state&&(SD().lines||{})[r])return railBul(r);if(!NYCISH()){const x=(CDATA().lines||{})[r];return x?{t:x.t,bg:x.bg,fg:x.fg}:{t:r,bg:'#808183',fg:'#fff'};}return {t:r==='SIR'?'SI':r,bg:RC[r]||'#808183',fg:['N','Q','R','W'].includes(r)?C.navy:'#fff'};};
const r5=n=>Math.round(n*1e5)/1e5;
// Degrees of longitude shrink away from the equator (84 km at NYC, 69 km in London, 111 km in Singapore).
const km=(a,b)=>Math.hypot((a[0]-b[0])*111,(a[1]-b[1])*111*Math.cos((a[0]+b[0])*Math.PI/360));
const mi=k=>(k*0.621).toFixed(1)+' Mi';
const fmtShort=m=>{m=Math.max(1,Math.round(m));return m<60?m+' Min':Math.floor(m/60)+' Hr'+(m%60?' '+m%60+' Min':'');};
const fmtMin=m=>{m=Math.max(1,Math.round(m));return m<60?m+' Min':Math.floor(m/60)+' Hr'+(m%60?' '+m%60+' Min':'');};
const walkMin=(a,b)=>km(a,b)*1.25/0.08;
const rideMin=(a,b,v)=>km(a,b)*1.25/(v||0.45)+1;
// Speed (km per minute) and wait for a set of lines: other cities' streetcars, trams and ferries are slower than rail.
const lineSp=rs=>{if(NYCISH())return {v:0.45,w:4};const L=CDATA().lines||{};let v=0,w=99;rs.forEach(r=>{const x=L[r]||{};v=Math.max(v,x.v||0.45);w=Math.min(w,x.w||4);});return {v:v||0.45,w:w===99?4:w};};
const ST=()=>NYCISH()?(window.NYC_SUBWAY||[]):(CDATA().st||[]);
const nearSt=(p,n=NYCISH()?6:10,max=1.2,rail)=>ST().filter(s=>!rail||!s.k).map(s=>({s,d:km(p,s.c)})).filter(x=>x.d<=max).sort((a,b)=>a.d-b.d).slice(0,n);
const _RC=new Map();
function transitEst(a,b){
 const walk={min:walkMin(a,b),km:km(a,b)*1.3};let best=null;const NA=nearSt(a),NB=nearSt(b);
 for(const x of NA)for(const y of NB){if(x.s.id===y.s.id)continue;const wa=walkMin(a,x.s.c),wb=walkMin(y.s.c,b);
  const sh=x.s.r.filter(r=>y.s.r.includes(r));
  if(sh.length){const sp=lineSp(sh),rm=rideMin(x.s.c,y.s.c,sp.v)+sp.w,t=wa+rm+wb;if(!best||t<best.min)best={min:t,legs:[{k:'walk',to:x.s,min:wa},{k:'ride',from:x.s,to:y.s,r:sh,min:rm},{k:'walk',min:wb}]};}
  else for(const z of ST()){if(z.id===x.s.id||z.id===y.s.id)continue;const r1=x.s.r.filter(r=>z.r.includes(r));if(!r1.length)continue;const r2=z.r.filter(r=>y.s.r.includes(r));if(!r2.length)continue;
   const s1=lineSp(r1),s2=lineSp(r2),m1=rideMin(x.s.c,z.c,s1.v),m2=rideMin(z.c,y.s.c,s2.v),t=wa+s1.w+m1+Math.max(5,s2.w)+m2+wb;
   if(!best||t<best.min)best={min:t,legs:[{k:'walk',to:x.s,min:wa},{k:'ride',from:x.s,to:z,r:r1,min:m1+s1.w},{k:'xfer',at:z,min:5},{k:'ride',from:z,to:y.s,r:r2,min:m2},{k:'walk',min:wb}]};}}
 return {walk,subway:best&&best.min<walk.min-2?best:null};}
// On a state map: a driving estimate, and a regional train (Metro-North, LIRR, Amtrak, NJ Transit, PATH) from
// Grand Central, Penn Station or the PATH when the trip starts in the city. Rough numbers; Google Maps has the real ones.
const CAR={t:'🚗',bg:'#FFF3DF',fg:'#10183F'};
const driveMin=k=>{const r=k*1.25;return 6+(r<=12?r/0.5:24+(r-12)/1.6);};
let _RAILS=null;const RAILS=()=>_RAILS||(_RAILS=(SD().rail||[]).map(([n,l,lat,lng,t])=>({n,l,c:[lat,lng],t})));
const railLine=l=>(SD().lines||{})[l]||{t:'RR',bg:'#555',fg:'#fff',name:'Train',hub:'penn'};
const railBul=l=>{const x=railLine(l);return {t:x.t,bg:x.bg,fg:x.fg};};
const nearRail=(b,max)=>RAILS().map(s=>({s,d:km(b,s.c)})).filter(x=>x.d<=max).sort((x,y)=>x.d-y.d);
// From the station: walk up to about 20 minutes, otherwise a taxi or pickup (8 minutes to get going, so a closer station you can walk from wins).
const lastMile=(c,b,name)=>{const d=km(c,b);return d<1.6?{k:'walk',min:walkMin(c,b)}:{k:'car',min:8+driveMin(d),km:d*1.25};};
function estimate(a,b){const key=a.join()+'|'+b.join();if(_RC.has(key))return _RC.get(key);
 const d=km(a,b),st=!!CUR.state,far=st&&(d>12||!inCore(a)||!inCore(b));
 const out=!st||(inCore(a)&&inCore(b)&&d<40)?transitEst(a,b):{walk:{min:walkMin(a,b),km:d*1.3},subway:null};
 if(far){out.drive={min:driveMin(d),km:d*1.25};out.walk.hide=out.walk.min>150;
  if(inCore(a)&&!inCore(b)){let rb=null;const hubs=SD().hubs||{},toHub={};
   for(const x of nearRail(b,25)){const ln=railLine(x.s.l),hub=hubs[ln.hub];if(!hub)continue;
    const h=toHub[ln.hub]||(toHub[ln.hub]=transitEst(a,hub.c)),hMin=h.subway?h.subway.min:h.walk.min,lm=lastMile(x.s.c,b),t=hMin+8+x.s.t+lm.min;
    const rank=t+(lm.k==='car'?15:0);// a station you can walk from beats a slightly quicker one that needs a taxi
    if(!rb||rank<rb.rank){const hl=h.subway?h.subway.legs.map((l,i,A)=>i===A.length-1&&l.k==='walk'?{...l,to:hub}:l):[{k:'walk',to:hub,min:h.walk.min}];
     rb={min:t,rank,st:x.s,line:ln.name,legs:[...hl,{k:'ride',from:hub,to:x.s,r:[x.s.l],bul:[railBul(x.s.l)],col:ln.bg,min:8+x.s.t,line:ln.name},lm]};}}
   if(rb&&rb.min<out.drive.min*2.5)out.rail=rb;}}
 _RC.set(key,out);return out;}
// The quickest way: subway, then train or car, else walking. noRail for day plans, where hopping on a regional train between stops isn't realistic.
const bestOf=(e,noRail)=>{const o=[];if(e.subway)o.push({mode:'subway',min:e.subway.min});if(e.rail&&!noRail)o.push({mode:'rail',min:e.rail.min});if(e.drive)o.push({mode:'drive',min:e.drive.min});
 if(!e.walk.hide||!o.length)o.push({mode:'walk',min:e.walk.min});return o.sort((x,y)=>x.min-y.min)[0];};
let _A=null;
const areas=()=>{if(_A)return _A;if(CUR.state){_A=(SD().towns||[]).map(t=>({name:t[0],b:t[1],c:[t[2],t[3]]}));return _A;}if(CUR.id!=='nyc'){_A=(CDATA().hoods||[]).map(h=>({name:h.n,b:h.b,c:h.c}));return _A;}const d=window.NYC_MAP;if(!d)return [];_A=d.hoods.filter(h=>h.t!=='air').map(h=>({name:h.n,b:h.b,c:h.c})).sort((a,b)=>a.name.localeCompare(b.name));return _A;};
const inRing=(pt,r)=>{let ins=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const yi=r[i][0],xi=r[i][1],yj=r[j][0],xj=r[j][1];if(((yi>pt[0])!==(yj>pt[0]))&&(pt[1]<(xj-xi)*(pt[0]-yi)/(yj-yi)+xi))ins=!ins;}return ins;};
const hoodAt=ll=>{if(CUR.id!=='nyc'){const A=areas();if(!A.length)return null;const n=A.reduce((m,a)=>km(ll,a.c)<km(ll,m.c)?a:m);return km(ll,n.c)<(CUR.state?(CUR.hoodKm||40):6)?n.name:null;}const d=window.NYC_MAP;if(!d)return null;for(const h of d.hoods){if(h.t==='air')continue;for(const poly of h.p){if(inRing(ll,poly[0])&&!poly.slice(1).some(r=>inRing(ll,r)))return h.n;}}
 const A=areas();return A.length?A.reduce((m,a)=>km(ll,a.c)<km(ll,m.c)?a:m).name:null;};
// How far (km) a pin is from a neighborhood: 0 inside it. NYC has outlines; the other maps only have centers.
const areaKm=(ll,name)=>{const h=CUR.id==='nyc'&&window.NYC_MAP&&NYC_MAP.hoods.find(x=>x.n===name);
  if(!h){const a=areas().find(x=>x.name===name);return a?km(ll,a.c):0;}
  if(h.p.some(poly=>inRing(ll,poly[0])))return 0;const kx=111*Math.cos(ll[0]*Math.PI/180);let best=1e9;
  h.p.forEach(poly=>poly[0].forEach((q,i,r)=>{const n=r[(i+1)%r.length],ax=(q[1]-ll[1])*kx,ay=(q[0]-ll[0])*111,dx=(n[1]-q[1])*kx,dy=(n[0]-q[0])*111,l=dx*dx+dy*dy;
    const t=l?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l)):0;best=Math.min(best,Math.hypot(ax+t*dx,ay+t*dy));}));return best;};
let _SI=null;
const streetIndex=()=>{if(_SI)return _SI;const D=window.NYC_STREETS;if(!D||!D.lines)return null;const G=0.01,cells=new Map(),lines=[];
 D.lines.forEach(a=>{const pts=new Float64Array(a.length-2);let x=0,y=0,mnA=1e9,mxA=-1e9,mnB=1e9,mxB=-1e9;
  for(let i=2;i<a.length;i+=2){x+=a[i];y+=a[i+1];const la=x/1e5,ln=y/1e5;pts[i-2]=la;pts[i-1]=ln;if(la<mnA)mnA=la;if(la>mxA)mxA=la;if(ln<mnB)mnB=ln;if(ln>mxB)mxB=ln;}
  let an=null;if(D.names[a[1]]){let best=0;const n=pts.length/2;for(let i=0;i<n-1;i++){const a0=Math.atan2(pts[2*i+2]-pts[2*i],(pts[2*i+3]-pts[2*i+1])*.76);let j=i+1;
    while(j<n-1){const a1=Math.atan2(pts[2*j+2]-pts[2*j],(pts[2*j+3]-pts[2*j+1])*.76);let d=Math.abs(a1-a0);if(d>Math.PI)d=2*Math.PI-d;if(d>0.12)break;j++;}
    const L=Math.hypot(pts[2*j]-pts[2*i],(pts[2*j+1]-pts[2*i+1])*.76);if(L>best){best=L;an=[pts[2*i],pts[2*i+1],pts[2*j],pts[2*j+1]];}i=j-1;}}
  const idx=lines.length;lines.push({c:a[0],n:D.names[a[1]]||'',pts,an});
  for(let i=Math.floor(mnA/G);i<=Math.floor(mxA/G);i++)for(let j=Math.floor(mnB/G);j<=Math.floor(mxB/G);j++){const k=i+','+j;let v=cells.get(k);if(!v)cells.set(k,v=[]);v.push(idx);}});
 _SI={G,cells,lines};return _SI;};
let STON=true;const _LP={};
const labelPlan=(z,map)=>{const key=z+(STON?'s':'');if(_LP[key])return _LP[key];const SI=streetIndex(),font=(z>=16?'700 11.5px':'700 10px')+' Archivo, sans-serif';
 const mc=document.createElement('canvas').getContext('2d');mc.font=font;const tw={},W=n=>tw[n]??(tw[n]=mc.measureText(n).width);
 const G=48,grid=new Map(),R=8;const circ=(x,y,ang,w)=>{const o=[],n=Math.max(1,Math.ceil(w/14));for(let i=0;i<=n;i++){const t=-w/2+w*i/n;o.push([x+Math.cos(ang)*t,y+Math.sin(ang)*t]);}return o;};
 const hit=cs=>cs.some(([x,y])=>{const gx=Math.floor(x/G),gy=Math.floor(y/G);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const v=grid.get((gx+i)+','+(gy+j));if(v&&v.some(([u,w])=>Math.hypot(u-x,w-y)<R*2))return true;}return false;});
 const put=cs=>cs.forEach(c=>{const k=Math.floor(c[0]/G)+','+Math.floor(c[1]/G);let v=grid.get(k);if(!v)grid.set(k,v=[]);v.push(c);});
 if(STON&&z>=15)ST().forEach(s=>{if(s.k)return;const p=map.project(s.c,z);const w=mc.measureText(s.n).width+s.r.length*15+10;put(circ(p.x+8+w/2,p.y,0,w));put([[p.x,p.y]]);});
 if(z<15&&CUR.id==='nyc')(window.NYC_MAP?.hoods||[]).forEach(hd=>{if(hd.t==='air')return;if(z<14&&hd.a<=0.0005)return;const p=map.project(hd.c,z);put(circ(p.x,p.y,0,Math.min(110,hd.n.length*6)));});
 const cand=[];SI.lines.forEach(ln=>{if(!ln.n||!ln.an||ln.c>(z>=15?2:1))return;const an=ln.an,p=map.project([an[0],an[1]],z),q=map.project([an[2],an[3]],z),L2=Math.hypot(q.x-p.x,q.y-p.y),w=W(ln.n);
  if(L2<w+16)return;let ang=Math.atan2(q.y-p.y,q.x-p.x);if(ang>Math.PI/2)ang-=Math.PI;if(ang<-Math.PI/2)ang+=Math.PI;cand.push({n:ln.n,mx:(p.x+q.x)/2,my:(p.y+q.y)/2,ang,w,pr:ln.c,L2});});
 cand.sort((a,b)=>a.pr-b.pr||b.L2-a.L2);const byName=new Map(),tiles=new Map(),norm=n=>n.toLowerCase().replace(/(\d+)(st|nd|rd|th)\b/g,'$1').replace(/\s+/g,' ');
 for(const c of cand){const nk=norm(c.n),prev=byName.get(nk)||[];if(prev.some(([x,y])=>Math.hypot(x-c.mx,y-c.my)<260))continue;const cs=circ(c.mx,c.my,c.ang,c.w+6);if(hit(cs))continue;put(cs);prev.push([c.mx,c.my]);byName.set(nk,prev);
  const e=c.w/2+6;for(let tx=Math.floor((c.mx-e)/256);tx<=Math.floor((c.mx+e)/256);tx++)for(let ty=Math.floor((c.my-e)/256);ty<=Math.floor((c.my+e)/256);ty++){const k=tx+','+ty;let v=tiles.get(k);if(!v)tiles.set(k,v=[]);v.push(c);}}
 return _LP[key]={font,tiles};};
const SRC={gmaps:{label:'Google Maps',bg:C.green},tiktok:{label:'TikTok',bg:'#10183F'},instagram:{label:'Instagram',bg:'#D9367F'},threads:{label:'Threads',bg:'#2B2B2B'},link:{label:'Website',bg:C.blue},manual:{label:'Added by Name',bg:'#7A809C'}};
const GMAPS_RE=/(^|\/\/|\.)(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)/i;
const detect=u=>!u?null:GMAPS_RE.test(u)?'gmaps':/tiktok\.com/i.test(u)?'tiktok':/instagram\.com|instagr\.am/i.test(u)?'instagram':/threads\.(net|com)/i.test(u)?'threads':/^https?:\/\//i.test(u)?'link':null;
const P=(id,name,cat,area,lat,lng,source,url,note,visited)=>({id,name,cat,area,lat,lng,source,url,note,visited:!!visited,address:''});
const SEED=[
 P('s1','Devoción','work','Williamsburg',40.7163,-73.9645,'tiktok','https://www.tiktok.com/@nyc.cafes/video/1','Skylight Room in the Back, Big Shared Tables'),
 P('s2','Sey Coffee','coffee','Bushwick',40.7066,-73.9229,'instagram','https://www.instagram.com/reel/sey'),
 P('s3','Café Integral','coffee','Nolita',40.7213,-73.9963,'threads','https://www.threads.net/@nyc/post/1','Nicaraguan Beans — Get the Cortado'),
 {...P('s4','Lucali','food','Carroll Gardens',40.6818,-74.0004,'tiktok','https://www.tiktok.com/@nyc.eats/video/2','Cash Only, Line Up Before 5'),price:2},
 {...P('s5','Thai Diner','food','Nolita',40.7225,-73.9955,'instagram','https://www.instagram.com/p/thaidiner','Thai Tea Babka French Toast'),price:2},
 {...P('s6','Dhamaka','food','Lower East Side',40.7186,-73.9880,'manual',''),price:3},
 P('s7','Eataly Flatiron','grocery','Flatiron',40.7421,-73.9897,'manual',''),
 P('s8',"Zabar's",'grocery','Upper West Side',40.7849,-73.9797,'tiktok','https://www.tiktok.com/@nyc/video/3','Smoked Fish Counter',true),
 P('s9',"Kalustyan's",'grocery','Murray Hill',40.7433,-73.9826,'instagram','https://www.instagram.com/p/kalustyans','Spices for Days'),
 P('s10','McNally Jackson','shop','SoHo',40.7235,-73.9961,'threads','https://www.threads.net/@nyc/post/2'),
 P('s11','Coming Soon','shop','Lower East Side',40.7144,-73.9905,'instagram','https://www.instagram.com/p/comingsoon','Colorful Homeware'),
 P('s12','Librae Bakery','bakery','East Village',40.7279,-73.9910,'tiktok','https://www.tiktok.com/@nyc/video/4'),
 P('s13','Win Son Bakery','bakery','Williamsburg',40.7092,-73.9440,'manual','','Mochi Donuts on Weekends'),
 P('s14','Kinship Coffee','work','Astoria',40.7647,-73.9204,'instagram','https://www.instagram.com/p/kinship')];
const LS='nycList.v1';
const _x=0;const toTitle=s=>s.replace(/\S+/g,w=>w[0].toUpperCase()+w.slice(1));
const PRICES=['$','$$','$$$','$$$$'],PRICE_HINT=['Under $20 A Person','$20–40 A Person','$40–80 A Person','$80+ A Person'];
const blank=()=>({id:null,price:0,url:'',name:'',cat:null,area:'auto',address:'',note:'',order:'',pub:false,fpriv:false,evN:'',evD1:'',evD2:'',evTm:'',reserve:'',lat:null,lng:null,newCatOpen:false,newCatName:'',newCatColor:C.purple,newCatEmoji:'⭐'});
const gmaps=(a,b,mode)=>'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(a)+'&destination='+encodeURIComponent(b)+'&travelmode='+mode;
// Directions and places in Apple Maps or Google Maps. Every "open in Maps" asks which one (openMaps → the Maps picker).
// from: 'lat,lng' or '' (= where you are); stops: place strings in order; mode: transit | walking | driving.
const mapsDir=(from,stops,mode)=>{const e=encodeURIComponent,last=stops[stops.length-1];
  // Apple Maps: with no start, a multi-stop day starts at its first stop; multi-stop routes leave the mode to Maps (it doesn't do transit with stops).
  const src=from||(stops.length>1?stops[0]:''),mid=stops.slice(from?0:1,-1);
  return {google:stops.length>1?'https://www.google.com/maps/dir/'+[...(from?[from]:[]),...stops].slice(0,10).map(e).join('/'):'https://www.google.com/maps/dir/?api=1'+(from?'&origin='+e(from):'')+'&destination='+e(last)+(mode?'&travelmode='+mode:''),
    apple:'https://maps.apple.com/directions?'+(src?'source='+e(src)+'&':'')+'destination='+e(last)+mid.slice(0,13).map(w=>'&waypoint='+e(w)).join('')+(mid.length?'':'&mode='+(mode||'transit'))};};
const mapsPlace=p=>({google:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(placeQ(p)),
  apple:'https://maps.apple.com/search?query='+encodeURIComponent(placeQ(p))+(p.lat!=null?'&center='+p.lat+','+p.lng:'')});
// A link shared into the app: ?add=<link> (iPhone Shortcut) or ?url= / ?text= / ?title= (Android share menu).
const SHARED_LINK=(()=>{try{const q=new URLSearchParams(location.search);const raw=['add','url','text','title'].map(k=>q.get(k)||'').join(' ');
  const m=raw.match(/https?:\/\/[^\s"'<>]+/i);if(!m&&!q.has('add'))return '';
  ['add','url','text','title'].forEach(k=>q.delete(k));const rest=q.toString();history.replaceState(null,'',location.pathname+(rest?'?'+rest:'')+location.hash);
  return m?m[0].replace(/[.,!?)\]]+$/,''):'';}catch(e){return '';}})();
const withCity=q=>{const re=CUR.id==='nyc'?/new york|nyc|brooklyn|queens|bronx|staten/i:new RegExp(CUR.q,'i');return re.test(q)?q:q+', '+CUR.qc;};
// Opening hours (from /api/hours, stored on the spot as hours:{p:[[openDay,openMin,closeDay,closeMin]…],s,t}).
// Each map's clock, so Open Now is right wherever you are.
const TZ={nyc:'America/New_York',nys:'America/New_York',nj:'America/New_York',bos:'America/New_York',dc:'America/New_York',to:'America/Toronto',ham:'America/Toronto',bur:'America/Toronto',sg:'Asia/Singapore',hk:'Asia/Hong_Kong',ldn:'Europe/London',tyo:'Asia/Tokyo',tpe:'Asia/Taipei',
  phl:'America/New_York',mia:'America/New_York',chi:'America/Chicago',atx:'America/Chicago',la:'America/Los_Angeles',sf:'America/Los_Angeles',sea:'America/Los_Angeles'};
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],WEEK=10080;
const cityNow=id=>{try{const f=new Intl.DateTimeFormat('en-US',{timeZone:TZ[id]||TZ.nyc,weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()),g=t=>(f.find(x=>x.type===t)||{}).value;
  return DAYS.indexOf(g('weekday'))*1440+(+g('hour')%24)*60+(+g('minute'));}catch(e){const d=new Date();return d.getDay()*1440+d.getHours()*60+d.getMinutes();}};
const clock=m=>{m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mm=m%60;return (h%12||12)+(mm?':'+String(mm).padStart(2,'0'):'')+(h<12?' AM':' PM');};
const HOURS_TTL=30*864e5;
// v:2 answers carry the phone number and come from a name-checked match, so older ones are asked for again once.
const needHours=p=>!p.hours||!p.hours.t||!p.hours.v||Date.now()-p.hours.t>HOURS_TTL;
// {open, label, soon} for a spot right now, or null when its hours aren't known.
const openInfo=(p,now)=>{const h=p.hours;if(!h||h.none)return null;
  if(h.s==='CLOSED_PERMANENTLY')return {open:false,label:'Permanently Closed',gone:true};
  if(h.s==='CLOSED_TEMPORARILY')return {open:false,label:'Temporarily Closed',gone:true};
  const P=h.p||[];if(!P.length)return null;
  if(P.length===1&&P[0][2]==null)return {open:true,label:'Open 24 Hours'};
  const w=now==null?cityNow(cityOf(p)):now;let close=null,next=null;
  for(const [od,om,cd,cm] of P){if(cd==null)continue;const o=od*1440+om;let c=cd*1440+cm;if(c<=o)c+=WEEK;
    for(const x of [w,w+WEEK])if(x>=o&&x<c)close=close==null?c-x:Math.min(close,c-x);
    const d=((o-w)%WEEK+WEEK)%WEEK;if(next==null||d<next.d)next={d,o};}
  if(close!=null){const at=w+close;return {open:true,soon:close<=60,label:(close<=60?'Closes Soon · ':'Open · Closes ')+clock(at)};}
  if(!next)return null;const day=Math.floor((((w+next.d)%WEEK)+WEEK)%WEEK/1440),today=Math.floor(w/1440)%7;
  const when=day===today&&next.d<1440?'':day===(today+1)%7&&next.d<2880?'Tomorrow':DAYS[day];
  if(I18N.zh)return {open:false,label:'休息緊 · '+(when==='Tomorrow'?'聽日':when?'星期'+'日一二三四五六'[DAYS.indexOf(when)]:'')+clock(next.o).replace(/\s+/g,'')+'返黎'};
  return {open:false,label:'Asleep · Back '+(when?when+' ':'')+'at '+clock(next.o)};};
// Reservations: one real booking page per restaurant (found by /api/booking on a tap, or saved from a post), never a guess.
const bookSite=u=>{const h=(()=>{try{return new URL(u).hostname.replace(/^www\./,'');}catch(e){return '';}})();
  return /resy\.com$/.test(h)?'Resy':/opentable\./.test(h)?'OpenTable':/(exploretock|tock)\.com$/.test(h)?'Tock':/sevenrooms\.com$/.test(h)?'SevenRooms':/chope\.co$/.test(h)?'Chope':/yelp\./.test(h)?'Yelp':h?'Website':'';};
const BOOK_TTL=30*864e5;
// A place with several locations is one spot: `lat`/`lng` is the one you saved, and p.locs = [{lat, lng, address, area, gid}]
// are its others on the same map, looked up once by fetchLocs (p.locT = when). All of them get a pin. state.selLoc = {id, i}
// says which one the open card and route are about (none = the saved one).
const locKey=p=>dupName(p.name)+'|'+(+p.lat).toFixed(3)+','+(+p.lng).toFixed(3);
const placeQ=p=>p.address?`${p.name}, ${p.address}, ${CITIES[cityOf(p)].q}`:`${p.name}, ${p.area}, ${CITIES[cityOf(p)].q}`;

const zh0=a=>[...a.state.places,...(a.state.otherPlaces||[])].some(p=>{const t=String(p.note||'').trim();return t&&/[A-Za-z]{3}/.test(t)&&!/[\u4e00-\u9fff]/.test(t)&&!(t in (a._zhNotes||{}))&&!(a._zhTried||new Set()).has(t);});

class Component extends DCLogic {
  mainMapRef=React.createRef(); exMapRef=React.createRef(); planMapRef=React.createRef(); tripMapRef=React.createRef();
  state=(()=>{let s=null;try{s=JSON.parse(localStorage.getItem(LS))}catch(e){}
    const WM=workMerge(s?.cats||CATS0),all=remapCat(refile(s?.places||SEED),WM.remap),cur=CUR.id,cm={nyc:{home:s?.home||null,plan:s?.plan||{ids:['s3','s10','s5','s11'],start:'first'}},...(s?.cities||{})},m0=cm[cur]||{};
    return {places:all.filter(p=>cityOf(p)===cur),otherPlaces:all.filter(p=>cityOf(p)!==cur),cityMeta:cm,city:cur,cityOpen:false,cats:withSight(WM.cats),listOrder:Array.isArray(s?.listOrder)?s.listOrder:[],walletDrag:null,home:homeFor(cm,cur),plan:m0.plan||{ids:[],start:'first'},
      tab:(window.__cameBack&&TABS.includes(lsGet('nycList.tab')))?lsGet('nycList.tab'):(this.props?.startTab==='Explore')?'explore':(this.props?.startTab==='Plan')?'plan':'map',mapCats:[],selId:null,selLoc:null,confirmDel:false,desk:isDesk(),deskWide:isDeskWide(),
      exCats:[],exAreas:[],exPrices:[],exQuery:'',exFilters:false,deck:{key:'',pos:0},deckSeed:1,feedMenu:'',deckDx:0,deckFly:'',passId:(()=>{try{return localStorage.getItem('nycList.pass')||'';}catch(e){return '';}})(),planSheet:'half',planStartOpen:false,planEdit:false,exStage:'pick',exView:'list',hideVisited:false,openNow:false,hoursBusy:false,vibe:null,vibeBusy:false,vibeMsg:'',orderBusy:null,nudge:null,nudgesOn:nudgesOn(),evOnly:false,friendRev:null,frOpen:false,frState:{},frData:{},frMe:null,frSetup:'',frTab:'feed',frProfile:null,frProfTab:'lists',frSpotBack:false,frHours:{},frListOpen:null,frAddOpen:false,frSeeOpen:false,frConfirm:null,frAt:0,frQ:'',frRes:null,frSearching:false,frUDraft:null,frUMsg:'',frUBusy:false,frUEdit:false,pubMap:null,pubState:'',bookBusy:null,stopNoteDraft:null,reviews:{},reviewSheet:null,reviewMenu:null,listsTab:null,themeV:0,tourOpen:false,tourStep:0,tourFirst:false,addOpen:false,placing:false,placingReturn:null,form:blank(),saving:false,toast:null,coach:null,emptyHide:false,emptyReady:false,
      showSubway:LAYERS.sub2===true,showBus:!!LAYERS.bus,showBike:!!LAYERS.bike,showTram:!!LAYERS.tram,showFerry:!!LAYERS.ferry,layersOpen:false,busState:'',bikeState:'',tramState:'',ferryState:'',avatarBusy:false,avatarMsg:'',avatarV:0,spotPhotoBusy:false,gphoto:false,obNeed:false,obStep:0,obName:'',obAddr:'',obRes:[],obBusy:false,obMsg:'',obHome:null,showPass:false,here:null,locating:false,hereFailed:false,routeFor:null,routeMode:'home',routeSpot:null,routeOther:null,routeOtherQ:'',routeOtherRes:[],routeOtherBusy:false,routeOtherMsg:'',routePick:0,pickerOpen:false,
      auth:window.NYCSync&&NYCSync.enabled?'loading':'local',syncState:'',syncEmail:'',acctOpen:false,meOpen:false,stories:[],likes:[],storySetup:'',storyNew:null,storyCam:null,guideAll:null,guideQ:'',guideHits:null,guideFinding:false,guideFindErr:false,guidePay:null,guidePayBusy:false,guideAdmin:null,guideAdminBusy:false,guideAdminAsk:false,guideBuying:'',guideMine:[],guideGot:[],guideGotIds:{},guideMe:null,guideWho:{},guideSetup:'',guideOpen:null,guideMenu:'',guideEd:null,guideDone:null,guideShr:null,guideApply:null,creatorOpen:null,creatorTab:'all',storyView:null,storyMenu:'',badgeNew:null,badgeBusy:false,acctEdit:'',nameDraft:'',nameBusy:false,nameMsg:'',pwCur:'',pwNew:'',pwShow:false,pwBusy:false,pwMsg:'',pwRecover:false,pwSent:false,authMode:'in',authEmail:'',authPass:'',authMsg:'',authBusy:false,authResetSent:false,aiBusy:false,aiStage:'',aiMsg:'',aiPlaces:[],aiSkip:[],aiCityAsk:null,sharePicks:[],noteFixOpen:false,noteFix:{},addMode:'link',aiFor:'',aiAdding:false,sugg:[],suggBusy:false,suggPicked:'',suggNone:'',webBusy:false,webMsg:'',webFor:'',
      imp:null,trips:[],tripsState:'',tripsSync:'',tripHere:[],tripStopMap:false,stopDrag:null,mapsPick:null,tripId:null,tripView:'list',tripSel:null,sharedMaps:{},tripShareOpen:false,tripFriendQ:'',sellFor:null,sellDraft:null,sellRow:null,sellCreator:null,sellBusy:false,sellMsg:'',bought:[],boughtOpen:null,tripPickOpen:false,tripPickQ:'',listChoose:null,
      newTripOpen:false,newTripName:'',newTripDays:0,newTripStart:'',newTripMe:'',newTripAddPid:null,newTripBusy:false,confirmTripDel:false,confirmStopDel:false,confirmNewLink:false,tripEditOpen:false,tripEditName:'',tripEditDays:0,tripEditStart:'',joinInfo:null,addTarget:null,addTargetDay:0,tripPickDay:0,authName:'',acctDel:0,cityVotes:(()=>{try{return JSON.parse(localStorage.getItem('nycList.cityVotes'))||{};}catch(e){return {};}})(),cityCounts:{},shareTipDone:!OB_SHARE||shareTipSeen()};})();

  // ---- cloud sync hooks (used by sync.js) ----
  // Synced data keeps every city's spots in one list (each tagged with its city); home and plan are NYC's for older
  // versions, and the other cities' home/plan live under cities.{sg,hk,to}.
  snapshot(){const s=this.state,cur=CUR.id,meta={...(s.cityMeta||{}),[cur]:{home:s.home,plan:s.plan}},cities={};
    ALL_CITIES.forEach(k=>{if(k!=='nyc'&&meta[k])cities[k]=meta[k];});const ny=meta.nyc||{};
    return {places:[...s.places.map(p=>p.city?p:{...p,city:cur}),...(s.otherPlaces||[])],cats:s.cats,home:ny.home||null,plan:ny.plan||{ids:[],start:'first'},cities,city:cur,listOrder:s.listOrder||[]};}
  emptyData(){return {places:[],cats:CATS0,home:null,plan:{ids:[],start:'first'},cities:{}};}
  isExampleOnly(){const ids=new Set(SEED.map(p=>p.id)),s=this.state;return !(s.otherPlaces||[]).length&&s.places.length===SEED.length&&s.places.every(p=>ids.has(p.id))&&s.cats.length===CATS0.length;}
  // The picked city syncs too: when another device switched, this one follows.
  applyRemote(d){const moved=!!(d.city&&CITIES[d.city]&&d.city!==CUR.id);if(moved){setCityData(d.city);try{localStorage.setItem('nycList.city',d.city);}catch(e){}}
    const names=new Set(areas().map(a=>a.name)),cur=CUR.id,WM=workMerge(d.cats&&d.cats.length?d.cats:CATS0),all=remapCat(refile(d.places||[]),WM.remap),cm={nyc:{home:d.home||null,plan:d.plan||{ids:[],start:'first'}},...(d.cities||{})},m0=cm[cur]||{};
    const places=all.filter(p=>cityOf(p)===cur).map(p=>names.size&&!names.has(p.area)?{...p,area:hoodAt([p.lat,p.lng])||p.area}:p);
    this.setState(st=>({places,otherPlaces:all.filter(p=>cityOf(p)!==cur),cityMeta:cm,cats:withSight(WM.cats),listOrder:Array.isArray(d.listOrder)?d.listOrder:st.listOrder,home:homeFor(cm,cur),plan:m0.plan||{ids:[],start:'first'},
      selId:places.some(p=>p.id===st.selId)?st.selId:null,routeFor:places.some(p=>p.id===st.routeFor)?st.routeFor:null,
      ...(moved?{city:cur,mapCats:[],exCats:[],exAreas:[],exPrices:[],exQuery:'',vibe:null,vibeMsg:'',exStage:'pick',busState:'',tramState:'',ferryState:'',bikeState:''}:{})}),()=>{if(moved)this.cityMoved();});}
  setCity(id){if(!CITIES[id])return;const s=this.state,prev=CUR.id;if(id===prev){this.setState({cityOpen:false});return;}
    const all=[...s.places.map(p=>p.city?p:{...p,city:prev}),...(s.otherPlaces||[])],cm={...(s.cityMeta||{}),[prev]:{home:s.home,plan:s.plan}};
    setCityData(id);try{localStorage.setItem('nycList.city',id);}catch(e){}const m0=cm[id]||{};
    this.setState({places:all.filter(p=>cityOf(p)===id),otherPlaces:all.filter(p=>cityOf(p)!==id),cityMeta:cm,home:homeFor(cm,id),plan:m0.plan||{ids:[],start:'first'},city:id,cityOpen:false,
      selId:null,routeFor:null,mapCats:[],exCats:[],exAreas:[],exPrices:[],exQuery:'',vibe:null,vibeMsg:'',exStage:'pick',placing:false,layersOpen:false,obRes:[],obHome:null,obMsg:'',busState:'',tramState:'',ferryState:'',bikeState:''},()=>this.cityMoved());
    this.toast('Welcome to '+CUR.name+' '+CUR.emoji);}
  cityMoved(){window.NYCNative&&NYCNative.setCity(CUR.short);if(!this.maps)return;const fit=CUR.id==='else'&&this.state.places.filter(p=>isFinite(p.lat)).map(p=>[p.lat,p.lng]);
    this.allMaps().forEach(m=>{try{if(m.kind!=='trip'&&m.kind!=='gpick'){m.map.setMinZoom(CUR.minZ||10);m.map.setMaxBounds(CUR.bounds);}if(fit&&fit.length)m.map.fitBounds(fit,{maxZoom:12,padding:[60,60],animate:false});else m.map.setView(CUR.center,CUR.z||12,{animate:false});}catch(e){}
      if(m.subway){const on=m.map.hasLayer(m.subway);m.subway.remove();this.buildSubway(m);if(on)m.subway.addTo(m.map);}
      if(!m.apple)this.drawBase(m);if(m.streets)try{m.streets.redraw();}catch(e){}m.sig='';m.ids='';m.psig=null;m.touched=false;});
    this.allMaps().forEach(m=>this.fillLayers(m));this.syncMaps();setTimeout(()=>this.refreshVisible(),60);}
  resetLocal(){try{localStorage.removeItem(LS)}catch(e){}this.applyRemote(this.emptyData());this.setState({acctOpen:false,authEmail:'',authPass:''});}

  // Open Add A Spot with a shared link once sign-in has settled, and let AI read it.
  takeShared(){const s=this.state;if(!this._share||!(s.auth==='signedIn'||s.auth==='local'))return;const u=this._share;this._share=null;this._via='share';lsSet('nycList.sharedOnce','1');if(this._shareQ&&this._shareQ.length)setTimeout(()=>this.toast(this._shareQ.length+' More Shared '+(this._shareQ.length===1?'Link':'Links')+' Waiting'),900);
    this.setState({addOpen:true,tab:'map',placing:false,form:{...blank(),url:u},selId:null,routeFor:null,acctOpen:false,lookQ:'',lookResults:[],lookMsg:'',aiMsg:'',aiPlaces:[],aiSkip:[],aiCityAsk:null,addMode:'link',aiFor:'',sugg:[],suggBusy:false,suggPicked:'',suggNone:'',webBusy:false,webMsg:'',webFor:''});
    setTimeout(()=>{if(this.state.form.url===u){if(detect(u)==='link')this.setState({aiMsg:'Link Added. Tap ✨ Fill from Link to Read It.'});else this.aiAuto(u,true);}},400);}
  componentDidMount(){this._on=true;window.__nycApp=this;setTimeout(()=>this.guideOpenLink&&this.guideOpenLink(),2600);this.edgeSwipe();try{const mq=window.matchMedia&&window.matchMedia(DESK_MQ);const mw=window.matchMedia&&window.matchMedia('(min-width: 1280px)');mw&&mw.addEventListener&&mw.addEventListener('change',()=>this.setState({deskWide:isDeskWide()}));mq&&mq.addEventListener&&mq.addEventListener('change',()=>{this.setState({desk:isDesk(),deskWide:isDeskWide()},()=>setTimeout(()=>{try{this.allMaps().forEach(m=>m.map.invalidateSize());}catch(e){}},80));});}catch(e){}this._themeOff=window.onThemeChange&&onThemeChange(()=>this.themeChanged());window.NYCNative&&NYCNative.setCity(CUR.short);fetch(API('/api/photo?probe=1'),{cache:'no-store'}).then(r=>{if(r.status===204&&this._on){GPHOTO.on=true;this.setState({gphoto:true});}}).catch(()=>{});APPLE.fail=()=>{APPLE.state='off';this.allMaps().forEach(m=>this.dropApple(m));};this._share=SHARED_LINK;this._shareQ=[];setTimeout(()=>this.takeShared(),0);
    setTimeout(()=>this.nudgeWatch(),2500);if(NATIVE)setTimeout(()=>{const st=this.state;if(this._on&&st.auth==='signedIn'&&!st.tourOpen&&!st.obOpen&&[...st.places,...(st.otherPlaces||[])].some(p=>/tiktok|insta|threads/.test(p.source||'')))window.NYCNative&&NYCNative.askNotify&&NYCNative.askNotify();},6000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){setTimeout(()=>this.nudgeWatch(),800);if(NATIVE){setTimeout(()=>this.takeShareJobs(),1200);setTimeout(()=>this.clipLook(),1600);}}});window.addEventListener('nyc-push-token',()=>this.savePushToken());window.addEventListener('nyc-open-trip',e=>{const id=e.detail;const go=()=>{if(this.state.trips.some(t=>t.id===id)){this.setState({tab:'lists',acctOpen:false,selId:null});this.openTrip(id);}else if(this._on)setTimeout(go,700);};go();});window.addEventListener('nyc-share-action',e=>this.shareAction(e.detail||{}));window.addEventListener('nyc-shared',async e=>{let links=(e.detail||[]).filter(Boolean);links=await this.shareFilter(links);this.queueShared(links);});window.NYCSync&&NYCSync.attach(this);window.NYCLists&&NYCLists.attach(this);const go=()=>{if(!this._on)return;
    if(window.L&&window.NYC_MAP&&this.mainMapRef.current){
      this.maps={main:this.makeMap(this.mainMapRef.current,'main'),ex:null,plan:null};window.__nycMaps=this.maps;
      const names=new Set(areas().map(a=>a.name));
      this.setState(st=>({places:st.places.map(p=>names.has(p.area)?p:{...p,area:hoodAt([p.lat,p.lng])||p.area})}));
      this.syncMaps();setTimeout(()=>this.refreshVisible(),80);}
    else setTimeout(go,100);};go();}
  // Fold duplicate spots on every map and point plans and the open card at the one that stays.
  foldDupes(){const s=this.state,a=dedupeSpots(s.places||[]),b=dedupeSpots(s.otherPlaces||[]);if(!a&&!b)return false;
    const map={...(a?a.map:{}),...(b?b.map:{})},fix=pl=>pl&&pl.ids?{...pl,ids:[...new Set(pl.ids.map(i=>map[i]||i))]}:pl,cm={};
    Object.keys(s.cityMeta||{}).forEach(k=>{const m=s.cityMeta[k];cm[k]=m?{...m,plan:fix(m.plan)}:m;});
    this.setState({places:a?a.list:s.places,otherPlaces:b?b.list:s.otherPlaces,plan:fix(s.plan),cityMeta:cm,selId:map[s.selId]||s.selId,routeFor:map[s.routeFor]||s.routeFor});
    return Object.keys(map).length;}
  // Repeated Descriptions: every spot with more than one description, the first one ticked. noteFix holds what you
  // changed ({spot id: line number, or 'all'}); saving marks the note as yours, so it isn't listed or doubled again.
  noteFixSave(rows){const by=new Map(rows.map(r=>[r.id,r])),fix=l=>(l||[]).map(p=>{const r=by.get(p.id);if(!r||p.note!==r.was)return p;
      const note=r.pick==='all'?p.note:r.lines[r.pick];return {...p,note,noteBy:noteTag('me',note)};});
    this.setState(st=>({places:fix(st.places),otherPlaces:fix(st.otherPlaces),noteFixOpen:false,noteFix:{}}));
    this.toast(rows.length===1?'Done. 1 Spot Tidied Up.':'Done. '+rows.length+' Spots Tidied Up.');}
  noteFixVals(){const s=this.state,l=[...s.places,...(s.otherPlaces||[])].filter(noteRepeats),close=()=>this.setState({noteFixOpen:false});
    const open={noteFixN:l.length,openNoteFix:()=>this.setState({noteFixOpen:true,noteFix:{}})};if(!s.noteFixOpen||!l.length)return open;
    const rows=l.map(p=>{const lines=noteRows(p.note),c=s.cats.find(x=>x.id===p.cat)||s.cats[0]||{},k=s.noteFix[p.id],pick=k==='all'||lines[k]?k:0;
      const set=k=>()=>this.setState(st=>({noteFix:{...st.noteFix,[p.id]:k}}));
      return {id:p.id,was:p.note,lines,pick,name:p.name,sub:[c.name,p.area].filter(Boolean).join(' · '),bg:c.color,emoji:emo(c),
        opts:[...lines.map((t,i)=>({key:i,t,on:pick===i,go:set(i)})),{key:'all',t:lines.length>2?'Keep All':'Keep Both',on:pick==='all',go:set('all')}]};});
    return {...open,noteFixSheet:{rows,close,save:()=>this.noteFixSave(rows),saveLbl:rows.length===1?'Update 1 Spot':'Update '+rows.length+' Spots'}};}
  // Going back (the left-edge swipe and Android's back button) is in src/back.js.
  componentDidUpdate(){this.backTrack();const s=this.state;
    if(this._tab!==s.tab){this._tab=s.tab;lsSet('nycList.tab',s.tab);}
    if(s.selLoc&&s.selLoc.id!==s.selId&&s.selLoc.id!==s.routeFor)this.setState({selLoc:null});
    if(s.auth==='signedIn'&&(this._lcP!==s.places||this._lcA!==s.auth)){this._lcP=s.places;clearTimeout(this._lcT);this._lcT=setTimeout(()=>this.fetchLocs(),4000);}this._lcA=s.auth;
    if(I18N.zh&&s.auth==='signedIn'&&s.places!==this._zhPl){this._zhPl=s.places;clearTimeout(this._zhT);this._zhT=setTimeout(()=>this.zhNotes(),1500);}
    // spottedinapp.com/creators "Apply" opens /app?creator=apply: once you're signed in, open Guides and the Become A Creator form.
    if(!this._crApply&&s.auth==='signedIn'&&/[?&]creator=apply\b/.test(location.search)){this._crApply=true;try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}
      this.setState({tab:'guides',selId:null});this.guidesLoad&&this.guidesLoad();setTimeout(()=>this.guideApplyStart&&this.guideApplyStart(),1500);}
    if(!this._crHint&&s.auth==='signedOut'&&/[?&]creator=apply\b/.test(location.search)){this._crHint=true;setTimeout(()=>this.toast&&this.toast('Sign In or Make an Account, Then You Can Apply.'),600);}
if(this._ptAuth!==s.auth){this._ptAuth=s.auth;if(s.auth==='signedIn'){setTimeout(()=>this.savePushToken(),1500);setTimeout(()=>this.ensureShareKey(),2000);setTimeout(()=>this.takeShareJobs(),2500);setTimeout(()=>this.clipLook(),3500);setTimeout(()=>this._on&&this.setState({emptyReady:true}),4000);}}if(this._pubAuth!==s.auth){this._pubAuth=s.auth;if(s.auth==='signedIn'){setTimeout(()=>this.loadPubMap(),1200);setTimeout(()=>this.frInit(),1800);setTimeout(()=>this.guidesLoad&&this.guidesLoad(),2400);}else{if(this.state.pubMap)this.setState({pubMap:null});if(this.state.frMe||this.state.frOpen)this.setState({frMe:null,frState:{},frData:{},frOpen:false,frProfile:null});}}if(s.frMe&&(s.frMe.mode!=='none'||(s.frMe.lists||[]).length)&&(this._frP!==s.places||this._frO!==s.otherPlaces||this._frTr!==s.trips)){this._frP=s.places;this._frO=s.otherPlaces;this._frTr=s.trips;clearTimeout(this._frPubT);this._frPubT=setTimeout(()=>this.frPublish(),4000);}if(this._frF!==s.frState&&s.auth==='signedIn'){this._frF=s.frState;clearTimeout(this._frTo);this._frTo=setTimeout(()=>this.loadFriendScores(),1500);}if(this._frT!==s.trips&&s.auth==='signedIn'){this._frT=s.trips;clearTimeout(this._frTo);this._frTo=setTimeout(()=>this.loadFriendScores(),1500);}if(this._nh!==s.here){this._nh=s.here;if(s.here)setTimeout(()=>this._on&&this.checkNudge(),0);}if((this._dp!==s.places||this._do!==s.otherPlaces)&&!s.aiAdding){this._dp=s.places;this._do=s.otherPlaces;const n=this.foldDupes();if(n){this.toast(n===1?'That Spot Was Already on Your Map. Kept Just One.':'Cleaned Up '+n+' Duplicate Spots.');return;}}
if(this.watchPresence)this.watchPresence();if(!this._share&&!s.addOpen&&this._shareQ&&this._shareQ.length&&(s.auth==='signedIn'||s.auth==='local'))this._share=this._shareQ.shift();if(this._share)this.takeShared();
    if(this._pl!==s.places||this._ct!==s.cats||this._hm!==s.home||this._pn!==s.plan||this._op!==s.otherPlaces||this._cm!==s.cityMeta||this._lo!==s.listOrder){this._lo=s.listOrder;this._pl=s.places;this._ct=s.cats;this._hm=s.home;this._pn=s.plan;this._op=s.otherPlaces;this._cm=s.cityMeta;
      try{localStorage.setItem(LS,JSON.stringify(this.snapshot()))}catch(e){}
      window.NYCSync&&NYCSync.queue(this.snapshot());
      clearTimeout(this._tpt);this._tpt=setTimeout(()=>window.NYCLists&&NYCLists.touchPlaces(this.state.places),1500);
      if(s.pubMap&&s.pubMap.live){clearTimeout(this._pubT);this._pubT=setTimeout(()=>this.publishPub(),4000);}}
    if(this.maps&&this._ms!==this.props.mapStyle){const first=this._ms===undefined;this._ms=this.props.mapStyle;if(!first)this.allMaps().forEach(m=>this.drawBase(m));}
    if(this.maps&&this._ss!==s.showSubway){const first=this._ss===undefined;this._ss=s.showSubway;STON=s.showSubway;this.allMaps().forEach(m=>{s.showSubway?m.subway.addTo(m.map):m.subway.remove();if(!first&&m.streets)m.streets.redraw();});}
    const lk=[s.showBus,s.showBike,s.showTram,s.showFerry,s.city].join();
    if(this.maps&&this._lk!==lk){this._lk=lk;saveLayers({sub2:s.showSubway,bus:s.showBus,bike:s.showBike,tram:s.showTram,ferry:s.showFerry});
      this.allMaps().forEach(m=>this.fillLayers(m));clearInterval(this._bikeT);if(s.showBike&&CUR.bike)this._bikeT=setInterval(()=>this.refreshBikes(),60000);}
    if(this._ssv!==s.showSubway){this._ssv=s.showSubway;saveLayers({sub2:s.showSubway,bus:s.showBus,bike:s.showBike,tram:s.showTram,ferry:s.showFerry});}
    this.syncMaps();
    const vk=s.tab+s.exView+s.exStage+s.placing+(s.routeFor||'')+(s.tripId||'')+this.tripViewEff(this.tripCur());
    if(this.maps&&vk!==this._vk){this._vk=vk;setTimeout(()=>this.refreshVisible(),60);setTimeout(()=>this.refreshVisible(),300);}}
  allMaps(){return this.maps?[this.maps.main,this.maps.ex,this.maps.plan,this.maps.trip,this.maps.gpick].filter(Boolean):[];}
  refreshVisible(){if(!this.maps)return;const s=this.state;
    const kick=m=>{const sz=m.map.getSize();m.map.invalidateSize({pan:false});const n=m.map.getSize();if(sz.x!==n.x||sz.y!==n.y||!m._drawn){m._drawn=true;m.map.fire('moveend');}};
    if(s.tab==='map'){kick(this.maps.main);this.maps.main.rsig=null;this.syncRoute();}
    if(s.tab==='explore'&&s.exStage==='results'&&s.exView==='map'){
      if(!this.maps.ex){this.maps.ex=this.makeMap(this.exMapRef.current,'ex');this.syncMaps();}else kick(this.maps.ex);
      const l=this.lists().ex;if(l.length)this.fit(this.maps.ex,l);}
    if(s.tab==='plan'){if(!this.maps.plan){this.maps.plan=this.makeMap(this.planMapRef.current,'plan');}else kick(this.maps.plan);this.maps.plan.psig=null;this.syncPlan(true);}
    if(s.tab==='lists'&&s.tripId&&this.tripMapRef.current){if(!this.maps.trip){this.maps.trip=this.makeMap(this.tripMapRef.current,'trip');}else kick(this.maps.trip);this.syncTrip(true);}}
  makeMap(el,kind){const L=window.L;
    const map=L.map(el,{zoomControl:false,attributionControl:false,minZoom:kind==='trip'||kind==='gpick'?3:(CUR.minZ||10),maxZoom:18,zoomSnap:.5,...(kind==='trip'||kind==='gpick'?{}:{maxBounds:CUR.bounds,maxBoundsViscosity:.8}),preferCanvas:true}).setView(CUR.center,CUR.z||12);
    [['streets',410],['boroLab',450],['hoodBig',450],['hoodSmall',450],['bus',452],['subway',455],['stBul',456],['stLab',457],['bike',458],['route',470]].forEach(([n,z])=>{const p=map.createPane(n);p.style.zIndex=z;if(n!=='subway'&&n!=='route'&&n!=='bus'&&n!=='bike')p.style.pointerEvents='none';p.style.transition='opacity .35s';});
    const m={map,el,kind,base:L.layerGroup().addTo(map),labels:L.layerGroup().addTo(map),sig:'',ids:'',route:L.layerGroup().addTo(map),me:L.layerGroup().addTo(map)};
    this.drawBase(m);this.addStreets(m);this.buildSubway(m);if(this.state.showSubway)m.subway.addTo(map);m.bus=L.layerGroup();m.tram=L.layerGroup();m.ferry=L.layerGroup();m.bike=L.layerGroup();this.fillLayers(m);
    m.layer=L.layerGroup().addTo(map);
    const fade=()=>{const z=map.getZoom();const P=n=>map.getPane(n).style;P('boroLab').opacity=z<12.5&&z>=9.5?1:0;P('hoodBig').opacity=z>=12.5&&z<15?1:0;P('hoodSmall').opacity=z>=14&&z<15?1:0;const sx=!!CUR.state;P('subway').opacity=z>=(sx?7:12.5)?1:0;P('stBul').opacity=!sx&&z>=13.5&&z<15?1:0;P('stLab').opacity=z>=(sx?(CUR.labZ||10):15)?1:0;P('bus').opacity=z>=12?1:0;P('bike').opacity=z>=13.5?1:0;};
    map.on('zoomend',fade);fade();map.on('click',e=>this.onMapClick(e,kind));if(kind==='plan')this.planGestures(m);appleMaps(ok=>{if(ok&&this._on)this.attachApple(m);});return m;}
  // Today's map sits under glass panels: a pinch counts even when a finger lands on one (Leaflet only hears touches that
  // start on the map itself). m.touched remembers that you moved the map, so syncPlan leaves it where you put it.
  planGestures(m){const {map,el}=m,own=()=>{m.touched=true;};map.on('dragstart dblclick',own);el.addEventListener('wheel',own,{passive:true});
    el.parentElement.addEventListener('touchstart',e=>{if(e.touches.length!==2)return;own();if(!el.contains(e.target))map.touchZoom._onTouchStart(e);},{passive:false});}
  // Put Apple's map under this Leaflet map and keep it in step. Leaflet's own base (borough colors, labels,
  // streets) is cleared; Leaflet stops snapping zoom so pinches stay smooth and lined up.
  // On the main map the bottom APPLE_PAD pixels sit under the tab bar, so Apple's logo and Legal link are
  // padded up above it (MapKit fits the rect we give it inside its padding).
  attachApple(m){if(m.apple||!window.mapkit)return;const map=m.map,pad=m.kind==='main'?APPLE_PAD:0;
    const div=document.createElement('div');div.className='apple-base';div.style.cssText='position:absolute;inset:0;z-index:100;pointer-events:none';
    let ak;try{ak=new mapkit.Map(div,{isScrollEnabled:false,isZoomEnabled:false,isRotationEnabled:false,showsCompass:mapkit.FeatureVisibility.Hidden,
      showsScale:mapkit.FeatureVisibility.Hidden,showsZoomControl:false,showsMapTypeControl:false,showsUserLocationControl:false,showsPointsOfInterest:true,
      colorScheme:(window.THEME_DARK&&THEME_DARK())?mapkit.Map.ColorSchemes.Dark:mapkit.Map.ColorSchemes.Light,padding:new mapkit.Padding(0,0,pad,0)});}catch(e){console.warn('Apple Maps map',e);return;}
    m.el.insertBefore(div,m.el.firstChild);m.apple=ak;m.appleDiv=div;m.appleOpt={snap:map.options.zoomSnap,anim:map.options.zoomAnimation,za:map._zoomAnimated};
    m.base.clearLayers();m.labels.clearLayers();if(m.streets){map.removeLayer(m.streets);m.streets=null;}m.el.style.background=(window.THEME_DARK&&THEME_DARK())?'#1A1F3A':'#F2EFE9';
    map.options.zoomSnap=0;map.options.zoomAnimation=false;map._zoomAnimated=false;
    m.appleSync=()=>{const sz=map.getSize();if(!sz.x||!sz.y||!m.apple)return;const b=map.getPixelBounds(),sc=map.options.crs.scale(map.getZoom());
      try{m.apple.setVisibleMapRectAnimated(new mapkit.MapRect(b.min.x/sc,b.min.y/sc,(b.max.x-b.min.x)/sc,Math.max(1,b.max.y-b.min.y-pad)/sc),false);}catch(e){}};
    map.on('move zoom resize viewreset',m.appleSync);m.appleSync();setTimeout(m.appleSync,50);}
  dropApple(m){if(!m.apple)return;const map=m.map;map.off('move zoom resize viewreset',m.appleSync);try{m.apple.destroy();}catch(e){}
    m.appleDiv&&m.appleDiv.remove();m.apple=null;m.appleDiv=null;const o=m.appleOpt;map.options.zoomSnap=o.snap;map.options.zoomAnimation=o.anim;map._zoomAnimated=o.za;
    this.drawBase(m);this.addStreets(m);}

  drawBase(m){const L=window.L,d=window.NYC_MAP,pal=PAL[this.props.mapStyle]||PAL.Apple;if(m.apple)return;
    m.el.style.background=CUR.id==='nyc'?pal.water:(pal.land||'#F4F2EE');m.base.clearLayers();m.labels.clearLayers();
    // Other cities: no outline data, so the backup map is plain land with neighborhood names (Apple Maps draws the real map).
    if(CUR.id!=='nyc'){areas().forEach(a=>L.marker(a.c,{pane:'hoodBig',interactive:false,keyboard:false,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div style="transform:translate(-50%,-50%);white-space:nowrap;font:800 10px Archivo,sans-serif;color:${pal.label||'#6E6D69'};letter-spacing:.3px;text-transform:uppercase">${a.name}</div>`})}).addTo(m.labels));return;}
    d.hoods.forEach(h=>{L.polygon(h.p,{fillColor:h.t==='park'?pal.park:h.t==='air'?pal.air:(pal.boro[h.b]||pal.land||'#FBF6EC'),fillOpacity:1,color:pal.line,weight:.8,interactive:false}).addTo(m.base);
      if(h.t==='air')return;const park=h.t==='park';
      L.marker(h.c,{pane:h.a>0.0005||park?'hoodBig':'hoodSmall',interactive:false,keyboard:false,icon:L.divIcon({className:'',iconSize:[0,0],
        html:`<div style="transform:translate(-50%,-50%);width:max-content;max-width:110px;text-align:center;font-family:Archivo,sans-serif;font-weight:800;font-size:10.5px;line-height:1.1;color:${park?'#14532D':(pal.label||'#10183F')};text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 2px #fff">${h.n}</div>`})}).addTo(m.labels);});
    d.boros.forEach(b=>{L.polygon(b.p,{fill:false,color:pal.boroLine||C.navy,weight:pal.boroW||2.2,opacity:.9,interactive:false}).addTo(m.base);
      L.marker(b.c,{pane:'boroLab',interactive:false,keyboard:false,icon:L.divIcon({className:'',iconSize:[0,0],
        html:`<div style="transform:translate(-50%,-50%);white-space:nowrap;font-family:Archivo,sans-serif;font-weight:900;font-style:italic;font-stretch:100%;font-size:16px;color:${pal.boroLabel||'#10183F'};text-shadow:0 0 4px #fff,0 0 4px #fff">${b.b}</div>`})}).addTo(m.labels);});}
  addStreets(m){const L=window.L;if(m.apple||m.streets)return;if(!streetIndex()){setTimeout(()=>this.addStreets(m),400);return;}
    const Layer=L.GridLayer.extend({createTile(co){const t=document.createElement('canvas'),sz=this.getTileSize(),dpr=Math.min(2,window.devicePixelRatio||1);
      t.width=sz.x*dpr;t.height=sz.y*dpr;t.style.width=sz.x+'px';t.style.height=sz.y+'px';const ctx=t.getContext('2d');ctx.scale(dpr,dpr);
      const z=co.z,SI=streetIndex(),b=this._tileCoordsToBounds(co),nw=co.scaleBy(sz),G=SI.G,map=this._map;
      const maxC=z>=15?3:z>=14?2:1;const seen=new Set(),groups=[[],[],[],[]];
      const pad=0.002;for(let i=Math.floor((b.getSouth()-pad)/G);i<=Math.floor((b.getNorth()+pad)/G);i++)for(let j=Math.floor((b.getWest()-pad)/G);j<=Math.floor((b.getEast()+pad)/G);j++){
        const v=SI.cells.get(i+','+j);if(!v)continue;for(const k of v){if(seen.has(k))continue;seen.add(k);const ln=SI.lines[k];if(ln.c<=maxC)groups[ln.c].push(ln);}}
      const W=[[z>=16?9:z>=15?6:z>=14?4.5:z>=13?3:2],[z>=16?8:z>=15?5.5:z>=14?3.6:z>=13?2.2:1.3],[z>=17?7:z>=16?5:z>=15?3:1.4],[z>=16?3:1.5]];
      const path=ln=>{ctx.beginPath();for(let i=0;i<ln.pts.length;i+=2){const p=map.project([ln.pts[i],ln.pts[i+1]],z);const x=p.x-nw.x,y=p.y-nw.y;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();};
      ctx.lineCap='round';ctx.lineJoin='round';
      [3,2,1,0].forEach(c=>{const g=groups[c];if(!g.length)return;const w=W[c][0];
        if(c<=1){ctx.strokeStyle='rgba(16,24,63,.22)';ctx.lineWidth=w+1.6;g.forEach(path);}
        ctx.strokeStyle=c===0?'#FFF6D6':'#fff';ctx.globalAlpha=c===3?.7:1;ctx.lineWidth=w;g.forEach(path);ctx.globalAlpha=1;});
      if(z>=14){const LP=labelPlan(z,map),tx=co.x,ty=co.y,list=LP.tiles.get(tx+','+ty);
        if(list){ctx.font=LP.font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
          list.forEach(lb=>{ctx.save();ctx.translate(lb.mx-nw.x,lb.my-nw.y);ctx.rotate(lb.ang);ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=3.2;ctx.strokeText(lb.n,0,0);ctx.fillStyle='#3A4266';ctx.fillText(lb.n,0,0);ctx.restore();});}}
      return t;}});
    m.streets=new Layer({pane:'streets',minZoom:12,maxZoom:18,updateWhenZooming:false,keepBuffer:3}).addTo(m.map);}
  buildSubway(m){const L=window.L;m.subway=L.layerGroup();const rend=L.canvas({pane:'subway'});
    // State maps: one dot per station, with every line that stops there (Newark Penn: NJ Transit and PATH).
    const list=CUR.state?Object.values(RAILS().reduce((o,r)=>{const k=r.n+'|'+r.c;const x=o[k]||(o[k]={n:r.n,c:r.c,r:[]});const b=railBul(r.l);if(!x.r.some(l=>railBul(l).t===b.t&&railBul(l).bg===b.bg))x.r.push(r.l);return o;},{})):ST();
    list.forEach(s=>{if(s.k)return;const cm=L.circleMarker(s.c,{renderer:rend,radius:5.5,color:'#fff',weight:2,fillColor:bullet(s.r[0]).bg||C.navy,fillOpacity:1});
      const c0=bullet(s.r[0]).bg,c1=s.r.map(r=>bullet(r).bg).find(c=>c!==c0);if(c1)L.circleMarker(s.c,{renderer:rend,radius:2.4,stroke:false,fillColor:c1,fillOpacity:1,interactive:false}).addTo(m.subway);
      cm.on('click',e=>{window.L.DomEvent.stopPropagation(e);this.toast(s.n+' · '+s.r.map(r=>CUR.id==='nyc'?r:bullet(r).t).join(' '));});cm.addTo(m.subway);
      if(m.kind==='main'){const bl=s.r.slice(0,6).map(r=>{const b=bullet(r);return `<span style="width:14px;height:14px;border-radius:50%;background:${b.bg};color:${b.fg};font-size:8px;font-weight:800;display:inline-flex;align-items:center;justify-content:center">${b.t}</span>`;}).join('');
        L.marker(s.c,{pane:'stBul',interactive:false,keyboard:false,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div style="position:absolute;left:8px;top:-7px;display:flex;gap:1px">${bl}</div>`})}).addTo(m.subway);
        L.marker(s.c,{pane:'stLab',interactive:false,keyboard:false,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div style="position:absolute;left:8px;top:-8px;display:flex;align-items:center;gap:4px;white-space:nowrap;font-family:Archivo,sans-serif;font-weight:800;font-size:10px;color:#10183F;text-shadow:0 0 3px #fff,0 0 3px #fff"><span>${s.n}</span><span style="display:inline-flex;gap:1px">${bl}</span></div>`})}).addTo(m.subway);}});}
  // Bus routes (from /api/bus) as thin lines in each route's MTA color; tap one for its name.
  // Show or hide each map's route and bike layers for the current city and switches.
  fillLayers(m){const s=this.state,has=k=>CUR.layers.includes(k);
    [['bus','showBus'],['tram','showTram'],['ferry','showFerry']].forEach(([k,f])=>{if(s[f]&&has(k))this.fillRoutes(m,k);else if(m[k])m[k].remove();});
    if(s.showBike&&has('bike'))this.fillBike(m);else m.bike.remove();}
  // Route lines (tap one for its number and name). Redrawn when the city changes.
  fillRoutes(m,kind){const L=window.L,city=CUR.id,g=m[kind],flag=kind+'On',st=kind+'State',show={bus:'showBus',tram:'showTram',ferry:'showFerry'}[kind];
    if(m[flag]===city){g.addTo(m.map);return;}
    if(!this.state[st])this.setState({[st]:'loading'});
    loadRoutes(city,kind).then(routes=>{if(!this._on||!this.state[show]||CUR.id!==city)return;
      const what=kind==='bus'?'Bus Routes':((CUR[kind]||{}).label||'Routes');
      if(!routes){this.setState({[st]:'error'});this.toast(what+' Aren\u2019t Available Right Now');return;}
      if(m[flag]!==city){g.clearLayers();m[flag]=city;const rend=L.canvas({pane:'bus',tolerance:6});const T={L:'Local',LTD:'Limited',SBS:'Select Bus',X:'Express'};
        routes.forEach(r=>r.s.forEach(enc=>{const pts=[];let la=enc[0],ln=enc[1];pts.push([la/1e5,ln/1e5]);for(let i=2;i<enc.length;i+=2){la+=enc[i];ln+=enc[i+1];pts.push([la/1e5,ln/1e5]);}
          const ny=city==='nyc';
          L.polyline(pts,{renderer:rend,color:r.c,weight:kind==='tram'?3.6:kind==='ferry'?2.8:r.t==='SBS'?3.5:ny?2.6:2.2,opacity:r.t==='X'?.55:ny||kind!=='bus'?.85:.6,dashArray:r.t==='X'||kind==='ferry'?'6 5':null,lineCap:'round',lineJoin:'round'})
            .on('click',e=>{L.DomEvent.stopPropagation(e);this.toast(ny?r.n+' · '+T[r.t]+(r.l?' · '+r.l:''):[r.n,r.l].filter(Boolean).join(' · ')||what);}).addTo(g);}));}
      if(this.state[show])g.addTo(m.map);if(this.state[st]!=='ok')this.setState({[st]:'ok'});});}
  // Citi Bike docks from Citi Bike's public live feed; tap one for bikes and open docks. Counts refresh every minute.
  fillBike(m){m.bike.addTo(m.map);if(m.bikeCity!==CUR.id){m.bike.clearLayers();m.bikeCity=CUR.id;}if(!this.state.bikeState)this.setState({bikeState:'loading'});const city=CUR.id;
    loadBikes().then(ok=>{if(!this._on||CUR.id!==city)return;if(!ok){this.setState({bikeState:'error'});this.toast((CUR.bike||{}).name+' Isn\u2019t Available Right Now');return;}this.drawBikes(m);if(this.state.bikeState!=='ok')this.setState({bikeState:'ok'});});}
  drawBikes(m){const L=window.L,BIKE=bikeOf();if(!BIKE.info)return;m.bike.clearLayers();const rend=m.bikeRend||(m.bikeRend=L.canvas({pane:'bike',tolerance:4}));
    BIKE.info.forEach(st=>{const q=BIKE.status[st.station_id]||{},bikes=q.num_bikes_available||0,open=q.is_renting!==0&&q.is_installed!==0;
      L.circleMarker([st.lat,st.lon],{renderer:rend,radius:5,color:'#fff',weight:1.6,fillColor:!open?'#A0A3B1':bikes?'#0A6FD6':'#7FA9DA',fillOpacity:1})
        .on('click',e=>{L.DomEvent.stopPropagation(e);const eb=q.num_ebikes_available||0,docks=q.num_docks_available||0;
          this.toast(!open?st.name+' · Closed':st.name+' · '+bikes+(bikes===1?' Bike':' Bikes')+(eb?' ('+eb+' E-Bike'+(eb===1?'':'s')+')':'')+' · '+docks+(docks===1?' Dock':' Docks'));}).addTo(m.bike);});}
  refreshBikes(){if(!this.state.showBike||!CUR.bike)return;loadBikes(true).then(ok=>{if(ok&&this._on)this.allMaps().forEach(m=>this.drawBikes(m));});}
  // Profile photo: crop the middle square, shrink it to 320×320 JPEG on the phone, then upload.
  pickAvatar(file){if(!file||!window.NYCSync)return;this.setState({avatarBusy:true,avatarMsg:''});
    shrinkImage(file,320,320).then(b=>NYCSync.setAvatar(b)).then(r=>{this.setState({avatarBusy:false,avatarMsg:r.ok?'':photoErr(r.error)});if(r.ok)this.toast('Photo Saved.');})
      .catch(e=>this.setState({avatarBusy:false,avatarMsg:(e&&e.message)||'Couldn\u2019t Upload It. Check Your Connection.'}));}
  // A saved spot's own photo (overrides the Google one).
  pickSpotPhoto(id,file){if(!file||!id)return;if(!window.NYCSync||this.state.auth!=='signedIn'){this.toast('Sign In to Add Photos.');return;}
    this.setState({spotPhotoBusy:true});
    shrinkImage(file,1600,1200).then(b=>NYCSync.uploadImage('spot-'+id,b)).then(r=>{this.setState({spotPhotoBusy:false});if(r.error){this.toast(photoErr(r.error));return;}
      this.setState(st=>({places:st.places.map(p=>p.id===id?{...p,photo:r.url}:p)}));this.toast('Photo Added. Cute.');})
      .catch(e=>{this.setState({spotPhotoBusy:false});this.toast((e&&e.message)||'Couldn’t Upload It.');});}
  removeSpotPhoto(id){this.setState(st=>({places:st.places.map(p=>p.id===id?{...p,photo:''}:p)}));window.NYCSync&&NYCSync.removeImage('spot-'+id);}
  removeAvatar(){if(!window.NYCSync)return;this.setState({avatarBusy:true,avatarMsg:''});NYCSync.removeAvatar().then(r=>this.setState({avatarBusy:false,avatarMsg:r.ok?'':r.error})).catch(()=>this.setState({avatarBusy:false}));}
  onMapClick(e,kind){const s=this.state;
    if(kind==='main'&&s.placing){const ll=[r5(e.latlng.lat),r5(e.latlng.lng)],a=hoodAt(ll);
      if(s.placing==='here'){const ret=s.placingReturn;this.setState({placing:false,here:ll,hereAcc:0,hereManual:true,hereFailed:false,locFail:null,...(ret==='plan'?{tab:'plan'}:{}),...(ret&&ret.startsWith('route:')?{routeFor:ret.slice(6),routeMode:'here'}:{})});this.toast('Got It. You’re In '+(a||'NYC'));return;}
      if(s.placing==='home'){const ret=s.placingReturn;this.setState({placing:false,home:{lat:ll[0],lng:ll[1],area:a},routeMode:'home',...(ret==='plan'?{tab:'plan'}:{}),...(ret&&ret.startsWith('route:')?{routeFor:ret.slice(6)}:{})});this.toast('Home Saved in '+(a||'NYC'));return;}
      this.setState(st=>({placing:false,addOpen:true,form:{...st.form,lat:ll[0],lng:ll[1],area:a||st.form.area}}));return;}
    if(kind==='trip'){if(s.tripSel)this.setState({tripSel:null,confirmStopDel:false});return;}
    if(kind!=='plan')this.setState({selId:null,confirmDel:false});}
  fit(m,l,opt){const pts=l.map(p=>Array.isArray(p)?p:[p.lat,p.lng]).filter(p=>p&&isFinite(p[0])&&isFinite(p[1]));if(!pts.length)return;
    try{m.map.fitBounds(window.L.latLngBounds(pts),opt||{padding:[60,60],maxZoom:15});}catch(e){console.log('fit fail',m.kind,JSON.stringify(l).slice(0,200));}}
  priced(catId){const c=this.state.cats.find(x=>x.id===catId);return catId==='food'||!!(c&&/restaurant|bar\b|food|brunch|dinner|eats/i.test(c.name));}
  lists(){const s=this.state,now=s.openNow?cityNow(CUR.id):0,vb=this.vibeOn();
    const open=p=>{if(!s.openNow)return true;const o=openInfo(p,now);return !!(o&&o.open);};
    const live=p=>!evOver(p)&&(!s.evOnly||(evOf(p)&&!evOver(p)));
    let ex=s.places.filter(p=>live(p)&&(!s.exCats.length||s.exCats.includes(p.cat))&&(!s.exAreas.length||s.exAreas.includes(p.area))&&!(s.hideVisited&&p.visited)&&(!s.exPrices.length||!this.priced(p.cat)||s.exPrices.includes(p.price||0))&&open(p)&&(vb?vb.rank.has(p.id):this.exMatchQ(p)));
    if(vb)ex=ex.sort((a,b)=>vb.rank.get(a.id)-vb.rank.get(b.id));
    return {main:s.places.filter(p=>live(p)&&(!s.mapCats.length||s.mapCats.includes(p.cat))&&open(p)),ex};}
  // Vibe search results stay on while the search box still says what was asked.
  vibeOn(){const v=this.state.vibe;if(!v||v.q!==this.state.exQuery.trim())return null;if(!v.rank)v.rank=new Map(v.ids.map((id,i)=>[id,i]));return v;}
  // In Cantonese, the notes on spots show in Cantonese too: notes are translated once (AI, only if the user
  // already agreed to AI use) and kept on this device; the dictionary then swaps them wherever they show.
  zhNotesLoad(){if(this._zhLoaded)return;this._zhLoaded=true;let m={};try{m=JSON.parse(localStorage.getItem('nycList.zhNotes')||'{}')||{};}catch(e){}
    this._zhNotes=m;if(Object.keys(m).length)I18N.add('zh-HK',m);}
  async zhNotes(){if(!I18N.zh)return;if(!this._zhLoaded){this.zhNotesLoad();this.forceUpdate();}if(this._zhBusy||!this.aiAgreed())return;const s=this.state,m=this._zhNotes;
    const todo=[...new Set([...s.places,...(s.otherPlaces||[])].map(p=>String(p.note||'').trim()).filter(t=>t&&/[A-Za-z]{3}/.test(t)&&!/[\u4e00-\u9fff]/.test(t)&&!(t in m)&&!(this._zhTried||new Set()).has(t)))].slice(0,40);
    if(!todo.length)return;const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;if(!token)return;
    this._zhBusy=true;(this._zhTried=this._zhTried||new Set());todo.forEach(t=>this._zhTried.add(t));
    try{const r=await fetch(API('/api/vibe'),{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({op:'zh',texts:todo})});
      const j=await r.json().catch(()=>null);const zh=(j&&j.zh)||[];
      if(zh.length===todo.length){const add={};todo.forEach((t,i)=>{if(zh[i])add[t]=zh[i];});Object.assign(m,add);
        try{localStorage.setItem('nycList.zhNotes',JSON.stringify(m));}catch(e){}I18N.add('zh-HK',add);this.forceUpdate();}}catch(e){}
    this._zhBusy=false;if(zh0(this))setTimeout(()=>this.zhNotes(),500);}
  async runVibe(){const s=this.state,q=s.exQuery.trim();if(s.vibeBusy||q.length<2)return;
    const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;
    if(!token){this.setState({vibeMsg:'Sign In to Use Vibe Search.'});return;}
    if(!s.places.length){this.setState({vibeMsg:'Save a Few Spots First, Then I’ll Match the Vibe.'});return;}
    if(!this.aiOk()){this.setState({vibeMsg:'AI Is Off. Tap Again and Choose OK to Use It.'});return;}
    const cat=Object.fromEntries(s.cats.map(c=>[c.id,c.name]));
    this.setState({vibeBusy:true,vibeMsg:''});
    let j=null,ok=false;try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),30000);
      const r=await fetch(API('/api/vibe'),{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',authorization:'Bearer '+token},
        body:JSON.stringify({q,city:CUR.id,spots:s.places.map(p=>({id:p.id,n:p.name,c:cat[p.cat]||'',a:p.area,s:p.address||'',note:p.note||'',price:p.price||0,v:!!p.visited}))})});
      clearTimeout(t);j=await r.json().catch(()=>null);ok=r.ok;this.plusHit(j);}catch(e){}
    if(this.state.exQuery.trim()!==q){this.setState({vibeBusy:false});return;}
    if(!ok){this.setState({vibeBusy:false,vibeMsg:(j&&j.error)||'Couldn’t Reach Vibe Search. Check Your Connection?'});return;}
    const m=(j&&j.matches)||[];
    this.setState({vibeBusy:false,vibe:{q,ids:m.map(x=>x.id),why:Object.fromEntries(m.map(x=>[x.id,x.why]))},vibeMsg:m.length?'':'Nothing You Saved Fits That Vibe. Try Different Words?'});}
  // Fetch opening hours for spots that don't have them yet (or haven't been checked in a month).
  async fetchHours(ids){if(this._hOff)return;this._hq=this._hq||new Set();
    const s=this.state,want=s.places.filter(p=>ids.includes(p.id)&&needHours(p)&&!this._hq.has(p.id));if(!want.length)return;
    const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;if(!token)return;
    want.forEach(p=>this._hq.add(p.id));const many=want.length>1;if(many)this.setState({hoursBusy:true});
    for(let i=0;i<want.length;i+=25){const part=want.slice(i,i+25);let got=null;
      try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),30000);
        const r=await fetch(API('/api/hours'),{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',authorization:'Bearer '+token},
          body:JSON.stringify({spots:part.map(p=>({id:p.id,q:placeQ(p),n:p.name,ll:[p.lat,p.lng]}))})});clearTimeout(t);
        if(r.status===503){this._hOff=true;break;}if(r.ok)got=(await r.json()).hours||{};}catch(e){}
      if(!got){part.forEach(p=>this._hq.delete(p.id));continue;}
      const t0=Date.now();
      this.setState(st=>({places:st.places.map(p=>p.id in got?{...p,hours:got[p.id]?{...got[p.id],t:t0}:{none:1,t:t0,v:2}}:p)}));}
    if(many)this.setState({hoursBusy:false});}
  // Look up a spot's other locations, once per spot, a few at a time in the background. Runs for spots already saved and new ones.
  async fetchLocs(){if(this._locBusy||this._locOff||this.state.auth!=='signedIn'||!CUR.box||CUR.id==='else')return;this._locBusy=true;this._locTry=this._locTry||new Set();
    try{for(;;){const city=CUR.id,part=this.state.places.filter(p=>!p.locT&&!p.draft&&!evOf(p)&&p.name&&isFinite(p.lat)&&!this._locTry.has(p.id+locKey(p))).slice(0,6);if(!part.length||!this._on)break;
      part.forEach(p=>this._locTry.add(p.id+locKey(p)));
      const got=await Promise.all(part.map(p=>{const a=String(p.area||'').toLowerCase(),n=p.name.trim(),cut=a&&n.toLowerCase().endsWith(' '+a)?n.slice(0,-a.length).replace(/[\s,(·–-]+$/,''):n;
        return this.googleCall({action:'branches',name:cut||n,city,ll:[+p.lat,+p.lng],...(p.gid?{gid:p.gid}:{})});}));
      const by={};part.forEach((p,i)=>{const g=got[i];if(g&&Array.isArray(g.locs))by[p.id]={k:locKey(p),locs:g.locs.map(x=>{const ll=[r5(+x.lat),r5(+x.lng)];return {lat:ll[0],lng:ll[1],address:x.address||'',area:(city==='nyc'?CUR.id==='nyc'&&hoodAt(ll):hoodFor(city,ll,x.full))||'',gid:x.gid||'',c:cityAt(ll)};}).filter(x=>x.c===city).map(({c,...x})=>x)};});
      const put=l=>l.map(p=>by[p.id]&&by[p.id].k===locKey(p)?{...p,locs:by[p.id].locs,locT:Date.now()}:p);
      if(Object.keys(by).length)this.setState(st=>({places:put(st.places),otherPlaces:put(st.otherPlaces||[])}));
      // Google said no to all of them (daily limit, offline): try again the next time the app opens.
      else{this._locOff=true;break;}}}
    finally{this._locBusy=false;}}
  // A spot's other locations that need a pin, as {...loc, i}. One you also saved as its own spot has a pin already.
  locsOf(p){if(!p||!(p.locs||[]).length)return [];const n=dupName(p.name),own=this.state.places.filter(q=>{if(q.id===p.id)return false;const m=dupName(q.name);return m&&(m.startsWith(n)||n.startsWith(m));});
    return p.locs.map((x,i)=>({...x,i})).filter(x=>isFinite(x.lat)&&!own.some(q=>km([+q.lat,+q.lng],[x.lat,x.lng])<.1));}
  // The spot as seen from the location that's picked: its pin, address and neighborhood. Never save what this returns.
  atLoc(p){const l=this.state.selLoc,x=p&&l&&l.id===p.id&&(p.locs||[])[l.i];return x?{...p,lat:x.lat,lng:x.lng,address:x.address,area:x.area||p.area,gid:x.gid||'',hours:null,branch:true}:p;}
  // The location of a spot closest to a point: {km, i} (i null = the one you saved).
  nearLoc(p,ll){return this.locsOf(p).reduce((b,x)=>{const d=km(ll,[x.lat,x.lng]);return d<b.km?{km:d,i:x.i}:b;},{km:km(ll,[+p.lat,+p.lng]),i:null});}
  pickLoc(p,i,fly){this.setState({selId:p.id,selLoc:i==null?null:{id:p.id,i},confirmDel:false});const x=i==null?p:p.locs[i];
    if(fly)setTimeout(()=>this.maps&&this.maps.main.map.flyTo([x.lat,x.lng],15.5,{duration:.6}),fly);}
  toggleOpenNow(){const on=!this.state.openNow;this.setState({openNow:on});if(on)this.fetchHours(this.state.places.map(p=>p.id));}
  // Explore search: every word typed must appear in the spot's name, area, address or note.
  exMatchQ(p){const q=this.state.exQuery.trim().toLowerCase();if(!q)return true;const t=(p.name+' '+p.area+' '+(p.address||'')+' '+(p.note||'')).toLowerCase();return q.split(/\s+/).every(w=>t.includes(w));}
  // Explore deck: the matches in a shuffled order (the seed changes with Shuffle Again). The position resets when the filters change.
  deckList(){const s=this.state,seed=s.deckSeed;if(this.vibeOn())return this.lists().ex;const h=id=>{let x=Math.imul(seed,2654435761)>>>0;for(const ch of String(id))x=Math.imul(x^ch.charCodeAt(0),16777619)>>>0;return x;};
    return [...this.lists().ex].sort((a,b)=>h(a.id)-h(b.id));}
  deckKeyNow(){const s=this.state;return [s.exCats,s.exAreas,s.exPrices,s.hideVisited,s.openNow,this.vibeOn()?'vibe':'',s.exQuery.trim().toLowerCase(),s.deckSeed].map(String).join('|');}
  deckPos(){const s=this.state;return s.deck.key===this.deckKeyNow()?s.deck.pos:0;}
  deckAct(kind){if(this.state.deckFly)return;const pos=this.deckPos(),p=this.deckList()[pos];if(!p)return;
    if(kind==='plan'){if(!this.state.plan.ids.includes(p.id))this.togglePlan(p.id);else this.toast('It’s Already in the Plan, Bestie.');}
    this.setState({deckFly:kind==='plan'?'right':'left'});
    setTimeout(()=>this.setState({deckFly:'',deckDx:0,deck:{key:this.deckKeyNow(),pos:pos+1}}),240);}
  deckDown(e){if(this.state.deckFly)return;this._dg={x:e.clientX,dx:0,moved:false};try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_){}}
  deckMove(e){const g=this._dg;if(!g)return;g.dx=e.clientX-g.x;if(Math.abs(g.dx)>6)g.moved=true;if(g.moved)this.setState({deckDx:g.dx});}
  deckUp(id){const g=this._dg;this._dg=null;if(!g)return;
    if(!g.moved){this.setState({deckDx:0,selId:id,confirmDel:false});return;}
    if(g.dx>90)this.deckAct('plan');else if(g.dx<-90)this.deckAct('skip');else this.setState({deckDx:0});}
  syncMaps(){if(!this.maps)return;const l=this.lists(),s=this.state,f=s.form;let main=l.main;
    if(s.placing==='spot'&&f.lat!=null)main=[...main,{id:'_draft',cat:f.cat,lat:f.lat,lng:f.lng,draft:true}];
    if(s.routeFor){const d=s.places.find(p=>p.id===s.routeFor);main=d?[{...this.atLoc(d),locs:null}]:main;}
    this.syncOne(this.maps.main,main,false);if(this.maps.ex)this.syncOne(this.maps.ex,l.ex,true);
    this.gPickSync&&this.gPickSync();this.syncMe();this.syncRoute();if(this.maps.plan)this.syncPlan(false);if(this.maps.trip)this.syncTrip(false);}
  // Glass pin (mockup): a frosted ring around a colored core with the category's line icon or the stop number,
  // centered on the spot. Selected pins grow and get a yellow halo.
  // num: a stop's place in a plan or day, shown as a small badge so the pin can still show the category icon.
  pinHtml(col,z,sel,faded,label,em,num){const pad=sel?7:Math.max(4,Math.round(z*.11)),core=z-pad*2,fg=fgFor(col);
    return `<div style="position:relative;width:${z}px;height:${z}px;opacity:${faded?.55:1}">${sel?`<div style="position:absolute;inset:-${Math.round(z*.28)}px;border-radius:50%;border:2px solid rgba(255,196,37,.9);background:rgba(255,196,37,.18)"></div>`:''}<div style="position:absolute;inset:0;border-radius:50%;background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(10px) saturate(180%);backdrop-filter:blur(10px) saturate(180%);border:1px solid rgba(255,255,255,.85);box-shadow:0 ${Math.round(z*.14)}px ${Math.round(z*.36)}px rgba(16,24,63,.22),inset 0 1px 0 rgba(255,255,255,.95);display:flex;align-items:center;justify-content:center"><div style="width:${core}px;height:${core}px;border-radius:50%;background:${col};display:flex;align-items:center;justify-content:center">${label?`<span style="color:${fg};font:italic 900 ${Math.round(core*.5)}px Archivo,sans-serif">${label}</span>`:em?iconSvg(em,Math.round(core*.53),fg):`<span style="width:${Math.round(core*.32)}px;height:${Math.round(core*.32)}px;border-radius:50%;background:${fg}"></span>`}</div></div>${num?`<div style="position:absolute;top:-5px;right:-6px;min-width:19px;height:19px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:#10183F;color:#fff;border:2px solid #fff;font:800 10.5px Archivo,sans-serif;display:flex;align-items:center;justify-content:center">${num}</div>`:''}</div>`;}
  syncOne(m,list,fit){const L=window.L,s=this.state,cat=Object.fromEntries(s.cats.map(c=>[c.id,c]));
    const sig=list.map(p=>p.id+p.cat+(p.visited?'v':'')+(p.id===s.selId||p.id===s.routeFor?'s'+(s.selLoc?s.selLoc.i:''):'')+p.lat+p.lng+this.locsOf(p).map(x=>x.i+':'+x.lat+x.lng)).join()+s.cats.map(c=>c.color+emo(c)).join();
    if(sig===m.sig)return;const ids=list.map(p=>p.id).join();const refit=fit&&ids!==m.ids;m.sig=sig;m.ids=ids;m.layer.clearLayers();
    const at=p=>s.selLoc&&s.selLoc.id===p.id?s.selLoc.i:null;
    list.flatMap(p=>[p,...this.locsOf(p).map(x=>({...p,lat:x.lat,lng:x.lng,li:x.i}))]).forEach(p=>{const li=p.li==null?null:p.li,sel=p.draft||p.id===s.routeFor||(p.id===s.selId&&li===at(p)),z=sel?54:34,col=(cat[p.cat]||{}).color||C.orange;
      const mk=L.marker([p.lat,p.lng],{icon:L.divIcon({className:'',html:this.pinHtml(col,z,sel,p.visited&&!sel,null,cat[p.cat]?emo(cat[p.cat]):null),iconSize:[z,z],iconAnchor:[z/2,z/2]}),zIndexOffset:sel?1000:0,interactive:!p.draft});
      if(!p.draft)mk.on('click',e=>{L.DomEvent.stopPropagation(e);if(this.state.placing||this.state.routeFor)return;this.setState({selId:p.id,selLoc:li==null?null:{id:p.id,i:li},confirmDel:false});});mk.addTo(m.layer);});
    if(refit&&list.length)this.fit(m,list);}
  syncMe(){const m=this.maps.main,L=window.L,s=this.state;const sig=JSON.stringify([s.home,s.here,s.hereAcc]);if(sig===m.mesig)return;m.mesig=sig;m.me.clearLayers();
    if(s.home)L.marker([s.home.lat,s.home.lng],{interactive:false,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div style="transform:translate(-50%,-50%);background:#10183F;color:#FFC425;font:italic 900 12px Archivo,sans-serif;font-stretch:100%;padding:5px 10px;border-radius:999px;border:2px solid #fff;box-shadow:0 3px 8px rgba(16,24,63,.4);white-space:nowrap">Home</div>`})}).addTo(m.me);
    if(s.here&&s.hereAcc>25&&s.hereAcc<2000)L.circle(s.here,{radius:s.hereAcc,renderer:L.svg({pane:'route'}),color:C.blue,weight:1.5,opacity:.5,fillColor:C.blue,fillOpacity:.12,interactive:false}).addTo(m.me);
    if(s.here)L.marker(s.here,{interactive:false,zIndexOffset:2000,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div style="transform:translate(-50%,-50%);width:18px;height:18px;border-radius:50%;background:#1B3DB8;border:3px solid #fff;box-shadow:0 0 0 6px rgba(27,61,184,.25)"></div>`})}).addTo(m.me);}
  originPt(){const s=this.state;if(s.routeMode==='here')return s.here;if(s.routeMode==='home')return s.home?[s.home.lat,s.home.lng]:null;
    if(s.routeMode==='other')return s.routeOther?[s.routeOther.lat,s.routeOther.lng]:null;
    const p=s.places.find(x=>x.id===s.routeSpot);return p?[p.lat,p.lng]:null;}
  routeData(){const s=this.state;if(!s.routeFor)return null;const d=this.atLoc(s.places.find(p=>p.id===s.routeFor));if(!d)return null;const a=this.originPt(),b=[d.lat,d.lng];
    if(!a)return {d,a:null,b};if(!reach(a,b))return {d,a,b,far:true};const e=estimate(a,b);
    const opts=[];if(e.subway)opts.push({mode:'subway',min:e.subway.min,legs:e.subway.legs});if(e.rail)opts.push({mode:'rail',min:e.rail.min,legs:e.rail.legs});
    if(e.drive)opts.push({mode:'drive',min:e.drive.min,km:e.drive.km});if(!e.walk.hide||!opts.length)opts.push({mode:'walk',min:e.walk.min,km:e.walk.km});
    opts.sort((x,y)=>x.min-y.min);
    // Driving is always an option (a taxi, a ride share or your own car). In the city it goes after transit and walking, so the subway stays first.
    if(!e.drive){const k=km(a,b);opts.push({mode:'drive',min:driveMin(k),km:k*1.25});}
    return {d,a,b,opts};}
  syncRoute(){const m=this.maps&&this.maps.main;if(!m)return;const L=window.L,r=this.routeData(),s=this.state;
    const o=r&&r.opts?r.opts[Math.min(s.routePick,r.opts.length-1)]:null;const sig=r&&o?JSON.stringify([r.a,r.b,o.mode,o.min]):'';if(sig===m.rsig)return;m.rsig=sig;m.route.clearLayers();if(!o)return;
    const rend=L.svg({pane:'route'});const dash=(p,q)=>L.polyline([p,q],{renderer:rend,color:C.navy,weight:4,dashArray:'1 9',lineCap:'round',interactive:false}).addTo(m.route);
    const pts=[r.a,r.b];
    if(o.mode==='walk')dash(r.a,r.b);
    else if(o.mode==='drive'){L.polyline([r.a,r.b],{renderer:rend,color:'#fff',weight:9,lineCap:'round',interactive:false}).addTo(m.route);L.polyline([r.a,r.b],{renderer:rend,color:C.orange,weight:5,lineCap:'round',interactive:false}).addTo(m.route);}
    else{let cur=r.a;o.legs.forEach(l=>{if(l.k==='walk'||l.k==='car'){const to=l.to?l.to.c:r.b;dash(cur,to);cur=to;}
      else if(l.k==='ride'){L.polyline([l.from.c,l.to.c],{renderer:rend,color:'#fff',weight:10,lineCap:'round',interactive:false}).addTo(m.route);
        L.polyline([l.from.c,l.to.c],{renderer:rend,color:l.col||bullet(l.r[0]).bg||C.navy,weight:6,lineCap:'round',interactive:false}).addTo(m.route);
        [l.from,l.to].forEach(st=>{L.circleMarker(st.c,{renderer:rend,radius:6,color:C.navy,weight:3,fillColor:'#fff',fillOpacity:1,interactive:false}).addTo(m.route);pts.push(st.c);});cur=l.to.c;}});}
    L.circleMarker(r.a,{renderer:rend,radius:8,color:'#fff',weight:3,fillColor:C.navy,fillOpacity:1,interactive:false}).addTo(m.route);
    setTimeout(()=>{try{const map=m.map,b=L.latLngBounds(pts),sz=map.getSize();if(!sz.y)return;const top=150,bot=Math.min(sz.y*.6,500)+10,aH=Math.max(120,sz.y-top-bot),aW=sz.x-70;
      const z=Math.min(16,map.getBoundsZoom(b,false,L.point(sz.x-aW,sz.y-aH)));const c=map.project(b.getCenter(),z).add(L.point(0,(bot-top)/2));
      map.setView(map.unproject(c,z),z,{animate:true});}catch(e){console.log('route fit',e.message);}},30);}
  planStops(){const s=this.state;return s.plan.ids.map(id=>s.places.find(p=>p.id===id)).filter(Boolean);}
  planStartPt(){const s=this.state;if(s.plan.start==='home')return s.home?[s.home.lat,s.home.lng]:null;if(s.plan.start==='here')return s.here;return null;}
  syncPlan(force){const m=this.maps.plan;if(!m)return;const L=window.L,s=this.state,stops=this.planStops(),start=this.planStartPt(),cat=Object.fromEntries(s.cats.map(c=>[c.id,c]));
    const sig=JSON.stringify([stops.map(p=>p.id+p.lat),start,s.cats.map(c=>c.color)]);if(!force&&sig===m.psig)return;m.psig=sig;
    if(!m.planL)m.planL=L.layerGroup().addTo(m.map);m.planL.clearLayers();m.layer.clearLayers();m.sig='';
    const pts=[...(start?[start]:[]),...stops.map(p=>[p.lat,p.lng])];
    if(pts.length>1){const rend=L.svg({pane:'route'});L.polyline(pts,{renderer:rend,color:'#fff',weight:10,lineCap:'round',lineJoin:'round',interactive:false}).addTo(m.planL);L.polyline(pts,{renderer:rend,color:C.blue,weight:6,lineCap:'round',lineJoin:'round',interactive:false}).addTo(m.planL);}
    if(start)L.marker(start,{interactive:false,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div style="transform:translate(-50%,-50%);background:#10183F;color:#FFC425;font:italic 900 11px Archivo,sans-serif;padding:4px 9px;border-radius:999px;border:2px solid #fff;white-space:nowrap">Start</div>`})}).addTo(m.planL);
    stops.forEach((p,i)=>{const c=cat[p.cat],col=(c||{}).color||C.orange;L.marker([p.lat,p.lng],{zIndexOffset:500,icon:L.divIcon({className:'',html:this.pinHtml(col,36,false,false,null,c?emo(c):'📍',String(i+1)),iconSize:[36,36],iconAnchor:[18,18]})})
      .on('click',e=>{L.DomEvent.stopPropagation(e);this.toast((i+1)+'. '+p.name);}).addTo(m.planL);});
    // Fit the route to the screen, but once you've zoomed or moved the map only a changed plan does it again
    // (not a new GPS reading, or coming back to this tab).
    const live=s.plan.start==='here'&&!s.hereManual;
    const fk=JSON.stringify([CUR.id,stops.map(p=>[p.id,p.lat,p.lng]),s.plan.start,start&&(live||start)]);if(fk!==m.fitKey){m.fitKey=fk;m.touched=false;}
    if(pts.length)setTimeout(()=>{if(m.touched)return;
      // Room for the glass panels as they are now, plus half a pin and its number.
      const r=m.el.getBoundingClientRect(),at=k=>{const e=m.el.parentElement.querySelector('[data-plan-'+k+']');return e&&e.getBoundingClientRect();},t=at('top'),b=at('bottom');
      this.fit(m,pts,{paddingTopLeft:[40,(t?t.bottom-r.top:112)+32],paddingBottomRight:[40,(b?r.bottom-b.top:240)+28],maxZoom:15.5});},30);}
  setPlanSheet(v){if(v===this.state.planSheet)return;this.setState({planSheet:v},()=>{if(this.maps&&this.maps.plan){this.maps.plan.psig=null;this.syncPlan(true);}});}
  locate(after,quiet){if(!navigator.geolocation){if(quiet)return;this.setState({hereFailed:true,locFail:'This Browser Doesn\u2019t Share Location. Tap the Map Where You Are Instead.'});return;}
    if(!quiet)this.setState({locating:true,locFail:null});let first=true;if(this._wid!=null)navigator.geolocation.clearWatch(this._wid);
    const ok=pos=>{const ll=[r5(pos.coords.latitude),r5(pos.coords.longitude)];this.setState({here:ll,hereAcc:Math.round(pos.coords.accuracy||0),hereManual:false,locating:false,hereFailed:false,locFail:null});
      if(first){first=false;clearTimeout(this._lt);if(!quiet&&km(ll,CUR.center)>60)this.toast('You Seem to Be Outside '+CUR.short+' Right Now');after&&after(ll);}};
    const bad=err=>{if(!first)return;first=false;clearTimeout(this._lt);if(this._wid!=null){navigator.geolocation.clearWatch(this._wid);this._wid=null;}
      const msg=err&&err.code===1?'Location Is Turned Off for This Page. Allow It in Your Settings, or Tap the Map Where You Are.':'Your Location Didn\u2019t Come Through. Try Again, or Tap the Map Where You Are.';
      if(quiet){this.setState({locating:false});return;}this.setState({locating:false,hereFailed:true,locFail:msg});};
    try{this._wid=navigator.geolocation.watchPosition(ok,bad,{enableHighAccuracy:true,timeout:12000,maximumAge:30000});}catch(e){bad();}
    this._lt=setTimeout(()=>bad({code:3}),14000);}
  // Start watching location for nudges, but only when you've already allowed it (never a surprise permission prompt).
  nudgeWatch(){if(!this.state.nudgesOn||this._wid!=null||document.visibilityState==='hidden')return;
    Promise.resolve(locAllowed()).then(ok=>{if(ok&&this._on&&this._wid==null&&this.state.nudgesOn)this.locate(null,true);}).catch(()=>{});}
  checkNudge(){const s=this.state;if(!s.nudgesOn||!s.here||s.hereManual||s.nudge||s.addOpen||s.placing||(s.hereAcc&&s.hereAcc>150))return;
    const log=nudgeLog(),now=Date.now();if(log.last&&now-log.last<NUDGE_GAP)return;const seen=log.ids||{},dnow=cityNow(CUR.id);
    let best=null,bd=1e9,bi=null;s.places.forEach(p=>{if(p.visited||p.draft||evOver(p)||!isFinite(p.lat)||(seen[p.id]&&now-seen[p.id]<NUDGE_AGAIN))return;
      const n=this.nearLoc(p,s.here),d=n.km;if(d>NUDGE_KM||d>=bd)return;const oi=n.i==null&&openInfo(p,dnow);if(oi&&!oi.open)return;best=p;bd=d;bi=n.i;});
    if(!best)return;const ids={};Object.keys(seen).forEach(k=>{if(now-seen[k]<NUDGE_AGAIN)ids[k]=seen[k];});ids[best.id]=now;
    try{localStorage.setItem('nycList.nudge',JSON.stringify({last:now,ids}));}catch(e){}
    this.setState({nudge:{id:best.id,loc:bi,min:Math.max(1,Math.round(bd*1.25/4.8*60))}});window.NYCNative&&NYCNative.tap();
    clearTimeout(this._nt);this._nt=setTimeout(()=>this.setState(st=>st.nudge&&st.nudge.id===best.id?{nudge:null}:null),20000);}
  setNudges(on){try{localStorage.setItem('nycList.nudges',on?'on':'off');}catch(e){}this.setState({nudgesOn:on,nudge:null},()=>{if(on)this.nudgeWatch();});
    this.toast(on?'Nudges On. I’ll Tap You When You’re Near a Spot.':'Nudges Off.');}
  componentWillUnmount(){this._on=false;if(this._wid!=null&&navigator.geolocation)navigator.geolocation.clearWatch(this._wid);}

  async lookup(q,limit){try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),7000);
    // OpenStreetMap address search. Its servers turn away requests with no Referer, which is how the iPhone app's
    // web view sends them, so the app goes through /api/geocode (same answer, sent with the site's name).
    const qs='format=jsonv2&addressdetails=1&limit='+(limit||5)+'&viewbox='+[CUR.box[1],CUR.box[2],CUR.box[3],CUR.box[0]].join()+'&bounded=1&q='+encodeURIComponent(q);
    const r=await fetch(NATIVE?API('/api/geocode?'+qs):'https://nominatim.openstreetmap.org/search?'+qs,{signal:ac.signal,headers:{'Accept-Language':'en'}});clearTimeout(t);
    if(!r.ok)return null;return await r.json();}catch(e){return null;}}
  async runLookup(){const q=(this.state.lookQ||'').trim()||[this.state.form.name,this.state.form.address].filter(Boolean).join(', ');if(!q){this.setState({lookMsg:'Type an Address or Place Name First.'});return;}
    this.setState({lookBusy:true,lookMsg:'',lookResults:[]});const res=await this.lookup(withCity(q));
    if(res===null){this.setState({lookBusy:false,lookMsg:'Address Lookup Is Down Right Now. Drop a Pin Instead.'});return;}
    if(!res.length){this.setState({lookBusy:false,lookMsg:'No Matches in '+CUR.short+'. Try Cross Streets, or Drop a Pin.'});return;}
    this.setState({lookBusy:false,lookResults:res.slice(0,5)});}
  pickLookup(r){const ll=[r5(+r.lat),r5(+r.lon)],a=r.address||{},area=hoodAt(ll);const street=[a.house_number,a.road].filter(Boolean).join(' ');
    this.setState(st=>({lookResults:[],lookMsg:'',form:{...st.form,lat:ll[0],lng:ll[1],area:area||st.form.area,address:st.form.address||street,name:st.form.name||(r.name&&r.name!==street?r.name:'')}}));this.toast('Found It'+(area?' in '+area:'')+'!');}
  openMaps(o){if(o)this.setState({mapsPick:o});}
  toast(t){this.setState({toast:t});window.NYCNative&&NYCNative.tap();clearTimeout(this._tt);this._tt=setTimeout(()=>this.setState({toast:null}),2400);}
  toggle(k,id){this.setState(st=>({[k]:st[k].includes(id)?st[k].filter(x=>x!==id):[...st[k],id]}));}
  togglePlan(id){const inP=this.state.plan.ids.includes(id);this.setState(st=>({plan:{...st.plan,ids:inP?st.plan.ids.filter(x=>x!==id):[...st.plan.ids,id]}}));this.toast(inP?'Took It Out of the Plan.':'Added to the Plan.');}
  setForm(p){this.setState(st=>({form:{...st.form,...p}}));}
  startPlacing(kind,ret){const f=this.state.form;this.setState({placing:kind,placingReturn:ret||null,addOpen:false,tab:'map',selId:null,routeFor:null});
    setTimeout(()=>{if(!this.maps)return;const mp=this.maps.main.map;mp.invalidateSize();
      if(kind==='spot'&&f.lat!=null)mp.flyTo([f.lat,f.lng],16,{duration:.6});else{const a=areas().find(x=>x.name===f.area);if(kind==='spot'&&a)mp.flyTo(a.c,15,{duration:.6});}},60);}
  autoOrder(){const s=this.state,pts=this.planStops();if(pts.length<2){this.toast('Add at Least 2 Stops First.');return;}const start=this.planStartPt();
    const P=p=>[p.lat,p.lng];const len=o=>{let t=0,c=start;o.forEach(p=>{if(c)t+=km(c,P(p));c=P(p);});return t;};let best=null;
    (start?[null]:pts.map((_,i)=>i)).forEach(si=>{let rem=[...pts],order=[],cur=start;if(si!=null){order.push(rem.splice(si,1)[0]);cur=P(order[0]);}
      while(rem.length){let bi=0,bd=1e9;rem.forEach((p,i)=>{const d=km(cur,P(p));if(d<bd){bd=d;bi=i;}});const p=rem.splice(bi,1)[0];order.push(p);cur=P(p);}
      let imp=true;while(imp){imp=false;for(let i=0;i<order.length-1;i++)for(let k=i+1;k<order.length;k++){const n=[...order.slice(0,i),...order.slice(i,k+1).reverse(),...order.slice(k+1)];if(len(n)<len(order)-1e-9){order=n;imp=true;}}}
      if(!best||len(order)<best.l)best={o:order,l:len(order)};});
    this.setState(st=>({plan:{...st.plan,ids:best.o.map(p=>p.id)}}));this.toast('Reordered for the Shortest Trip. You’re Welcome.');}
  move(i,d){this.setState(st=>{const ids=[...st.plan.ids],j=i+d;if(j<0||j>=ids.length)return null;[ids[i],ids[j]]=[ids[j],ids[i]];return {plan:{...st.plan,ids}};});}
  // Coming Soon demand (supabase/cities.sql): votes, and every spot saved in a city that isn't open yet.
  // Somewhere Else spots count under their town ("else:Princeton, NJ") so the next city can be picked from real saves.
  cityKey(city,p){return city==='else'?'else:'+(townOf(p&&p.address)||'Unknown'):city;}
  async cityNote(key,kind){const c=window.NYCSync&&NYCSync.client&&NYCSync.client();if(!c||this.state.auth!=='signedIn')return false;
    try{const {error}=await c.rpc('nyc_city_note',{p_city:key,p_kind:kind});return !error;}catch(e){return false;}}
  cityDemand(city,p,kind){if(!CITIES[city]||!CITIES[city].status)return;this.cityNote(this.cityKey(city,p),kind);}
  async loadCityCounts(force){const c=window.NYCSync&&NYCSync.client&&NYCSync.client();if(!c||this.state.auth!=='signedIn')return;
    if(!force&&this._ccAt&&Date.now()-this._ccAt<6e4)return;this._ccAt=Date.now();
    try{const [all,mine]=await Promise.all([c.rpc('nyc_city_counts'),c.from('nyc_city_demand').select('city,voted')]);
      const counts={};((all&&all.data)||[]).forEach(r=>{counts[r.city]={v:+r.votes||0,n:+r.people||0};});
      const st={cityCounts:counts};if(mine&&mine.data){const v={};mine.data.forEach(r=>{if(r.voted)v[r.city]=true;});st.cityVotes=v;try{localStorage.setItem('nycList.cityVotes',JSON.stringify(v));}catch(e){}}
      this.setState(st);}catch(e){}}
  voteCity(id){const s=this.state,on=!s.cityVotes[id],c=CITIES[id];if(!c||!c.status||id==='else')return;
    const votes={...s.cityVotes};if(on)votes[id]=true;else delete votes[id];
    const cc=s.cityCounts[id]||{v:0,n:0},counts={...s.cityCounts,[id]:{v:Math.max(0,cc.v+(on?1:-1)),n:Math.max(0,cc.n+(on?1:-1))}};
    this.setState({cityVotes:votes,cityCounts:counts});try{localStorage.setItem('nycList.cityVotes',JSON.stringify(votes));}catch(e){}
    if(on)this.toast('Vote Counted for '+c.name+' '+c.emoji+'\nthe More Votes, the Sooner It Opens.');
    this.cityNote(id,on?'vote':'unvote');}
  // New spots go on the map their coordinates are on; spots in Coming Soon cities count toward opening them.
  fileSpots(list){const out=list.map(p=>{const c=cityAt([+p.lat,+p.lng])||p.city||CUR.id;return {...p,city:c,...(c!==CUR.id&&hoodFor(c,[+p.lat,+p.lng],p.address)?{area:hoodFor(c,[+p.lat,+p.lng],p.address)}:{})};});
    out.forEach(p=>this.cityDemand(p.city,p,'save'));return {here:out.filter(p=>p.city===CUR.id),there:out.filter(p=>p.city!==CUR.id)};}
  async save(){const s=this.state,f=s.form;if(!f.name.trim()||!f.cat||s.saving)return;if(f.check&&f.lat==null){this.toast('Check the Pin First.');return;}const orig=f.id?s.places.find(p=>p.id===f.id):null;
    let ll=f.lat!=null?[f.lat,f.lng]:null;
    if(!ll){this.setState({saving:true});const ao=areas().find(a=>a.name===f.area);
      const q=f.address.trim()?withCity(f.address):f.name+(ao?', '+ao.name:'')+', '+CUR.qc;const res=await this.lookup(q,1);
      if(res&&res[0]){ll=[r5(+res[0].lat),r5(+res[0].lon)];if(ao&&!f.address.trim()&&km(ll,ao.c)>3)ll=null;}
      if(!ll&&ao)ll=[r5(ao.c[0]+(Math.random()-.5)*.004),r5(ao.c[1]+(Math.random()-.5)*.004)];
      this.setState({saving:false});if(!ll){this.toast('Couldn’t Find It. Drop a Pin or Pick a Neighborhood.');return;}}
    // The spot goes on the map its coordinates are on (a Jersey City spot saved from the NYC map is filed under Jersey City).
    const city=cityAt(ll)||CUR.id,away=city!==CUR.id,town=townOf(f.address);
    const area=away?(hoodFor(city,ll,f.address)||CITIES[city].q||''):f.area==='auto'?(hoodAt(ll)||(isSoon(CUR)?(town.split(',')[0]||CUR.q):'Midtown')):f.area;
    const p={id:f.id||('p'+Date.now()),city,name:f.name.trim(),cat:f.cat,area,lat:ll[0],lng:ll[1],url:f.url.trim(),source:detect(f.url.trim())||'manual',address:f.address.trim(),note:f.note.trim(),noteBy:orig&&f.note.trim()===String(orig.note||'').trim()?noteTag(noteWho(orig),f.note):noteTag(f.note.trim()===String(this._aiNote||'').trim()?'auto':'me',f.note),pub:!!f.pub,fpriv:!!f.fpriv,...(()=>{const n=(f.evN||'').trim();return n&&okDay(f.evD1)?{ev:{n,d1:f.evD1,...(okDay(f.evD2)&&f.evD2>f.evD1?{d2:f.evD2}:{}),...((f.evTm||'').trim()?{tm:f.evTm.trim()}:{})}}:{ev:null};})(),order:orderList(f.order),orderChk:orderList(f.order).length?null:(orig&&orig.orderChk)||null,...(f.gid?{gid:f.gid}:{}),reserve:/^https?:\/\//i.test((f.reserve||"").trim())?f.reserve.trim():'',reserveChk:/^https?:\/\//i.test((f.reserve||"").trim())?null:(orig&&orig.reserveChk)||null,price:this.priced(f.cat)?(f.price||0):0,visited:orig?orig.visited:false,...(orig?{}:{via:this.viaOf(f.url)})};
    if(s.addTarget&&!orig){const tid=s.addTarget;this.addStopsTo(tid,[p],false,s.addTargetDay);this.setState({addOpen:false,addTarget:null,addTargetDay:0,tab:'lists',tripId:tid,tripView:'list',tripSel:null});this.toast('Added to the List.');return;}
    if(!orig)this.coachAfter(p.via);
    if(f.fix)this.sharePickFixed(f.fix);
    if(!orig||orig.city!==city)this.cityDemand(city,p,'save');
    if(away){const c=CITIES[city];this.setState(st=>({addOpen:false,tab:'map',selId:null,places:st.places.filter(x=>x.id!==p.id),otherPlaces:[{...(orig||{}),...p,locs:null,locT:0},...(st.otherPlaces||[]).filter(x=>x.id!==p.id)]}));
      this.toast(c.status?'Saved to '+c.name+' '+c.emoji+'\n'+(city==='else'?'It’s Outside Our Cities for Now.':'That City Is Coming Soon.')+'\nFind It in Pick a City.':'Saved to Your '+c.name+' Map '+c.emoji);return;}
    this.setState(st=>({addOpen:false,tab:'map',selId:p.id,mapCats:[],places:orig?st.places.map(x=>x.id===p.id?{...x,...p,...(locKey(x)!==locKey(p)?{locs:null,locT:0}:{})}:x):[p,...st.places]}),
      ()=>setTimeout(()=>{if(this.maps){this.maps.main.map.invalidateSize();this.maps.main.map.flyTo(ll,15,{duration:.8});}},80));
    this.toast(orig?'Saved. Looking Good!':'Stuck It on the Map!!');}
  // Apple requires in-app account deletion. Server: /api/account?do=delete (photos, then nyc_delete_me() from supabase/delete-account.sql).
  async deleteAccount(){const s=this.state;if(s.acctDel===2)return;if(s.acctDel!==1){this.setState({acctDel:1});clearTimeout(this._adt);this._adt=setTimeout(()=>this.setState({acctDel:0}),6000);return;}
    this.setState({acctDel:2});const token=await NYCSync.getToken();
    try{const r=await fetch(API('/api/account?do=delete'),{method:'POST',headers:{authorization:'Bearer '+token}});const j=await r.json().catch(()=>null);
      if(!r.ok){this.setState({acctDel:0});this.toast((j&&j.error)||'Couldn’t Delete the Account Right Now. Try Again?');return;}}
    catch(e){this.setState({acctDel:0});this.toast('Couldn’t Reach the Server. Check Your Connection?');return;}
    try{Object.keys(localStorage).filter(k=>k.startsWith('nycList.')).forEach(k=>localStorage.removeItem(k));}catch(e){}
    await NYCSync.signOut(true);this.setState({acctDel:0});this.toast('Your Account Was Deleted. Come Back Anytime.');}
  openRouteFor(id){const s=this.state;let mode=s.routeMode;if(mode==='home'&&!s.home)mode=s.here?'here':'home';
    const other=s.places.find(p=>p.id!==id);this.setState({routeFor:id,routeMini:false,routeFull:false,selId:null,tab:'map',routeMode:mode,routePick:0,routeSpot:s.routeSpot&&s.routeSpot!==id?s.routeSpot:(other&&other.id)});}
  // Get There › Somewhere Else: any address or place in this map (OpenStreetMap search), with your own saved spots
  // that match the words listed first.
  async searchRouteOther(){const q=(this.state.routeOtherQ||'').trim();if(q.length<2){this.setState({routeOtherMsg:'Type an Address or a Place First.'});return;}
    const lc=q.toLowerCase(),mine=this.state.places.filter(p=>p.id!==this.state.routeFor&&(p.name||'').toLowerCase().includes(lc)).slice(0,3)
      .map(p=>({key:'s'+p.id,name:p.name,sub:p.area||'Saved Spot',lat:p.lat,lng:p.lng}));
    this.setState({routeOtherBusy:true,routeOtherMsg:'',routeOtherRes:mine});const res=await this.lookup(withCity(q),5);
    const found=(res||[]).map((r,i)=>{const a=r.address||{},street=[a.house_number,a.road].filter(Boolean).join(' ');
      return {key:'o'+i,name:r.name&&r.name!==street?r.name:(street||String(r.display_name||'').split(',')[0]),sub:[r.name&&r.name!==street?street:'',a.neighbourhood||a.suburb||a.city_district||''].filter(Boolean).join(' · ')||'Address',lat:r5(+r.lat),lng:r5(+r.lon)};});
    const all=[...mine,...found];
    this.setState({routeOtherBusy:false,routeOtherRes:all,routeOtherMsg:all.length?'':res===null?'Address Search Is Down Right Now. Try Home or My Location.':'No Matches in '+CUR.short+'. Try a Street Address or Cross Streets.'});}

  // ---- Place-name suggestions while typing ----
  // Google's place search (server: /api/places, needs GOOGLE_MAPS_API_KEY in Vercel) when it's set up;
  // otherwise Photon (OpenStreetMap search built for type-ahead).
  suggest(q){clearTimeout(this._sgt);const s=this.state,v=(q||'').trim();
    if(s.form.id||v.length<3||v===s.suggPicked){if(s.sugg.length||s.suggBusy)this.setState({sugg:[],suggBusy:false});return;}
    this._sgt=setTimeout(()=>this.runSuggest(v),350);}
  async googleCall(body){if(this._gOff)return null;const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;if(!token)return null;
    if(!this._gs)this._gs=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2));
    try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),8000);
      const r=await fetch(API('/api/places'),{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({...body,session:this._gs})});clearTimeout(t);
      if(r.status===503||r.status===404){this._gOff=true;return null;}if(!r.ok)return null;return await r.json();}catch(e){return null;}}
  gCat(types){const t=types||[],has=id=>this.state.cats.some(c=>c.id===id)?id:null,any=re=>t.some(x=>re.test(x)),sight=()=>(this.state.cats.find(isSight)||{}).id||null;
    // A museum with a café or a gift shop is still a museum; a café or shop inside one (its main type comes first) isn't.
    const stay=any(/hotel$|^(lodging|motel|hostel)$/);
    if(any(SIGHT_TYPE)&&!stay&&!/restaurant$|_shop$|_store$|^(cafe|bar|pub|bakery|store|market|meal_takeaway)$/.test(t[0]||''))return sight();
    if(any(/^(cafe|coffee_shop|tea_house|cat_cafe|dog_cafe)$/))return has('coffee');
    if(any(/^(bakery|dessert_shop|pastry_shop|confectionery|donut_shop|bagel_shop)$/))return has('bakery');
    if(any(/restaurant$|^(bar|pub|wine_bar|meal_takeaway|food_court|ice_cream_shop|diner|bistro|brunch|sandwich_shop|pizzeria)/))return has('food');
    if(any(/^(grocery_store|supermarket|food_store|market|butcher_shop|liquor_store|deli|asian_grocery_store|convenience_store)$/))return has('grocery');
    if(any(/(_store|_shop)$|^(store|shopping_mall|florist)$/))return has('shop');
    return !stay&&any(SIGHT_SOFT)?sight():null;}
  async runSuggest(q){const s=this.state,c=s.here&&inBox(s.here)?s.here:(s.home?[s.home.lat,s.home.lng]:CUR.center);this.setState({suggBusy:true});
    const g=await this.googleCall({action:'auto',q,near:c,city:CUR.id});
    if(g&&Array.isArray(g.suggestions)){if(this.state.form.name.trim()!==q)return;
      const out=g.suggestions.map(x=>({name:x.name,street:x.sub,hood:'',cat:this.gCat(x.types),gid:x.id}));
      this.setState({suggBusy:false,sugg:out,suggNone:out.length?'':q,suggGoogle:true});return;}
    const out=await this.photonFind(q,c,CUR);if(this.state.form.name.trim()!==q)return;
    if(!out){this.setState({suggBusy:false,sugg:[],suggNone:q});return;}
    this.setState({suggBusy:false,sugg:out,suggNone:out.length?'':q,suggGoogle:false});}
  // Places by name from OpenStreetMap (Photon) inside a city's box; null when it can't be reached.
  async photonFind(q,c,city){
    let feats=null;try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),6000);
      const r=await fetch('https://photon.komoot.io/api/?limit=10&lang=en&bbox='+[city.box[1],city.box[0],city.box[3],city.box[2]].join()+'&lat='+c[0]+'&lon='+c[1]+'&q='+encodeURIComponent(q),{signal:ac.signal});clearTimeout(t);
      if(r.ok)feats=((await r.json()).features)||[];}catch(e){}
    if(!feats)return null;
    const POI=/^(amenity|shop|tourism|leisure|craft|office|club|historic)$/;
    const seen=new Set(),out=[];
    feats.filter(f=>f.properties&&f.properties.name&&f.geometry&&f.properties.osm_key!=='highway').sort((a,b)=>(POI.test(b.properties.osm_key)?1:0)-(POI.test(a.properties.osm_key)?1:0)).forEach(f=>{
      const p=f.properties,ll=[r5(f.geometry.coordinates[1]),r5(f.geometry.coordinates[0])],k=p.name+'|'+Math.round(ll[0]*1e3)+'|'+Math.round(ll[1]*1e3);
      if(seen.has(k)||out.length>=5)return;seen.add(k);
      out.push({name:p.name,ll,street:[p.housenumber,p.street].filter(Boolean).join(' '),hood:(city.id===CUR.id?hoodAt(ll):hoodFor(city.id,ll,''))||p.district||p.locality||p.city||'',cat:this.osmCat(p)});});
    return out;}
  async webFind(){const s=this.state,q=s.form.name.trim();if(s.webBusy||q.length<2)return;
    const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;
    if(!token){this.setState({webMsg:'Sign In to Search the Web.'});return;}
    if(!this.aiOk()){this.setState({webMsg:'AI Is Off. Tap Again and Choose OK to Use It.'});return;}
    clearTimeout(this._sgt);this.setState({webBusy:true,webMsg:'',sugg:[],suggNone:''});
    let j=null;try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),65000);
      const r=await fetch(API('/api/find'),{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',authorization:'Bearer '+token},
        body:JSON.stringify({q,categories:s.cats.map(c=>({id:c.id,name:c.name})),neighborhoods:areas().map(a=>a.name),city:CUR.id})});
      clearTimeout(t);j=await r.json().catch(()=>null);if(!r.ok){this.plusHit(j);this.setState({webBusy:false,webMsg:(j&&j.error)||'Web Search Isn’t Available Right Now.'});return;}}
    catch(e){this.setState({webBusy:false,webMsg:'Couldn’t Reach Web Search. Check Your Connection?'});return;}
    if(this.state.form.name.trim()!==q){this.setState({webBusy:false});return;}
    const places=(j&&j.places)||[];
    if(!places.length){this.setState({webBusy:false,webMsg:(j&&j.message)||'Couldn’t Find It on the Web, Bestie.',suggPicked:q});return;}
    this.setState({webBusy:false,webFor:q,sugg:places.map(p=>({name:p.name,street:p.address||'',hood:this.aiArea(p.neighborhood)||p.neighborhood||'',cat:s.cats.some(c=>c.id===p.category_id)?p.category_id:null,web:p}))});}
  osmCat(p){const k=p.osm_key,v=p.osm_value||'',has=id=>this.state.cats.some(c=>c.id===id)?id:null;
    if(v==='cafe'||(k==='shop'&&(v==='coffee'||v==='tea')))return has('coffee');
    if(v==='bakery'||v==='pastry'||v==='confectionery')return has('bakery');
    if(k==='amenity'&&/^(restaurant|fast_food|food_court|bar|pub|ice_cream|biergarten)$/.test(v))return has('food');
    if(k==='shop'&&/^(deli|cheese|greengrocer|supermarket|butcher|seafood|wine|alcohol|chocolate|spices|health_food|farm|convenience|food|frozen_food|pasta|dairy)$/.test(v))return has('grocery');
    if(k==='shop')return has('shop');
    if((k==='tourism'&&/^(museum|gallery|attraction|zoo|aquarium|theme_park|viewpoint|artwork)$/.test(v))||(k==='leisure'&&/^(park|garden|nature_reserve|water_park|stadium)$/.test(v))
      ||(k==='amenity'&&/^(theatre|cinema|arts_centre|planetarium)$/.test(v))||(k==='natural'&&/^(beach|peak)$/.test(v))||(k==='historic'&&v!=='district'))return (this.state.cats.find(isSight)||{}).id||null;
    return null;}
  async pickSugg(g){if(g.web){this.setState({sugg:[],suggPicked:g.name,suggNone:'',lookResults:[],lookMsg:''});
      await this.aiApply(g.web,true);const f=this.state.form;if(f.name!==g.name)return;
      this.toast(f.lat!=null?'Found It'+(f.area&&f.area!=='auto'?' in '+f.area:'')+'!':'Filled It In. Drop a Pin to Place It.');return;}
    if(g.gid){this.setState({sugg:[],suggPicked:g.name,suggNone:'',lookResults:[],lookMsg:'',suggBusy:true});this.setForm({name:g.name});
      const d=await this.googleCall({action:'detail',id:g.gid});this._gs=null;this.setState({suggBusy:false});
      const p=d&&d.place;if(this.state.form.name!==g.name)return;
      if(!p||p.lat==null){this.toast('Couldn’t Get Its Location. Drop a Pin?');return;}
      const ll=[r5(p.lat),r5(p.lng)],area=hoodAt(ll)||this.aiArea(p.hood),f=this.state.form,cat=f.cat||this.gCat(p.types)||g.cat;
      this.setForm({name:p.name||g.name,lat:ll[0],lng:ll[1],area:area||'auto',address:p.address||f.address,cat,price:f.price||(cat&&this.priced(cat)?p.price||0:0),gid:p.gid||g.gid||''});
      this.setState({suggPicked:p.name||g.name});this.toast('Found It'+(area?' in '+area:'')+'!');return;}
    const f=this.state.form,area=hoodAt(g.ll);
    this.setState({sugg:[],suggPicked:g.name,lookResults:[],lookMsg:''});
    this.setForm({name:g.name,lat:g.ll[0],lng:g.ll[1],area:area||'auto',address:g.street||f.address,cat:f.cat||g.cat});
    this.toast('Found It'+(area?' in '+area:'')+'!');}

  // ---- Permission to send content to the AI services (App Store guideline 5.1.2(i)) ----
  // Asked once, before the first AI feature runs. Until it's given, nothing goes to Anthropic or OpenAI
  // and the Share extension's background reading stays off (links wait for Add A Spot instead).
  aiAgreed(){try{return localStorage.getItem('nycList.aiOk')==='1';}catch(e){return false;}}
  aiOk(){if(this.aiAgreed())return true;
    const ok=window.confirm('Use AI to read posts?\n\nTo find places for you, Spotted In sends what you choose to AI services: links, captions and photos from posts, your search words and saved spots go to Anthropic (Claude); a video\u2019s sound and a few still frames go to OpenAI. They\u2019re used only to answer that request. See the Privacy Policy in Your Account.');
    if(ok){try{localStorage.setItem('nycList.aiOk','1');}catch(e){}this._skDone=false;setTimeout(()=>this.ensureShareKey(),0);}
    else this._aiNo=true;
    return ok;}
  // ---- AI fill from a TikTok / Instagram / Threads link (server: /api/extract) ----
  aiAuto(url,now){clearTimeout(this._ait);const u=(url||'').trim(),src=detect(u);
    if(this.state.form.id||!src||src==='link'||u===this.state.aiFor||this.state.aiBusy||(this._aiNo&&!this.aiAgreed()))return;
    this._ait=setTimeout(()=>{if(this.state.form.url.trim()===u)this.aiFill();},now?50:700);}
  async aiFill(){const s=this.state,f=s.form,url=f.url.trim();if(s.aiBusy)return;
    if(!url&&!f.note.trim()){this.setState({aiMsg:'Paste a Link First.'});return;}
    const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;
    if(!token){this.setState({aiMsg:'Sign In to Use AI Fill.'});return;}
    if(!this.aiOk()){this.setState({aiMsg:'AI Is Off. Tap Again and Choose OK to Use It.'});return;}
    this.setState({aiBusy:true,aiMsg:'',aiPlaces:[],aiSkip:[],aiCityAsk:null,aiFor:url});
    let j=null;try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),45000);
      const r=await fetch(API('/api/extract'),{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',authorization:'Bearer '+token},
        body:JSON.stringify({url,notes:f.note.trim(),categories:this.state.cats.map(c=>({id:c.id,name:c.name})),neighborhoods:areas().map(a=>a.name),city:CUR.id})});
      clearTimeout(t);j=await r.json().catch(()=>null);if(!r.ok){this.plusHit(j);this.setState({aiBusy:false,aiMsg:(j&&j.error)||'AI Fill Isn’t Available Right Now.'});return;}}
    catch(e){this.setState({aiBusy:false,aiMsg:'Couldn’t Reach AI Fill. Check Your Connection?'});return;}
    const places=(j&&j.places)||[];
    if(this.state.form.url.trim()!==url&&url){this.setState({aiBusy:false});return;}
    if(!places.length){this.setState({aiBusy:false,aiMsg:(j&&j.message)||'No Places in This Post, Sadly.'});return;}
    if(this.aiOtherCity(j,places))return;
    this.setState({aiBusy:false,aiPlaces:places,aiSkip:this.pinSkips(places,url),aiMsg:places.length>1?'':'Filled In from '+(detect(url)==='gmaps'?'Google Maps':'the post')+'. Check It Looks Right.'});
    await this.aiApply(places[0],places.length>1);}
  // ---- AI fill from a video saved to the phone: speech-to-text + on-screen text ----
  async aiVideo(file){if(!file||this.state.aiBusy)return;
    if(!/^video\//.test(file.type||'')&&!/\.(mp4|mov|m4v|webm|3gp)$/i.test(file.name||'')){this.setState({aiMsg:'That Isn’t a Video. Pick One from Your Photos.'});return;}
    if(file.size>400*1024*1024){this.setState({aiMsg:'That Video Is Too Big. Try a Clip Under 10 Minutes.'});return;}
    const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;
    if(!token){this.setState({aiMsg:'Sign In to Use AI Fill.'});return;}
    if(!this.aiOk()){this.setState({aiMsg:'AI Is Off. Tap Again and Choose OK to Use It.'});return;}
    const f=this.state.form,url=f.url.trim();
    this.setState({aiBusy:true,aiStage:'🎬 Watching the Video…',aiMsg:'',aiPlaces:[],aiSkip:[],aiCityAsk:null,aiFor:url});
    const frames=await NYCVideo.frames(file,3).catch(()=>[]);
    let transcript='',heardNote='';
    this.setState({aiStage:'🎧 Listening to the Video…'});
    try{const {chunks,trimmed}=await NYCVideo.audioChunks(file);
      for(let i=0;i<chunks.length;i++){
        if(chunks.length>1)this.setState({aiStage:`🎧 Listening… ${i+1} of ${chunks.length}`});
        const r=await fetch(API('/api/transcribe?city='+CUR.id),{method:'POST',headers:{'content-type':'audio/wav',authorization:'Bearer '+token},body:chunks[i]});
        const j=await r.json().catch(()=>null);
        if(!r.ok){heardNote=(j&&j.error)||'Couldn’t Listen to the Video.';break;}
        transcript+=(transcript?' ':'')+((j&&j.text)||'');}
      if(trimmed)heardNote='I Only Listened to the First 10 Minutes.';}
    catch(e){heardNote=e&&e.message==='silent'?'No Talking in This One. I Used What’s on Screen.':'Couldn’t Get the Sound. I Used What’s on Screen.';}
    if(!transcript.trim()&&!frames.length){this.setState({aiBusy:false,aiStage:'',aiMsg:heardNote||'Couldn’t Read This Video.'});return;}
    this.setState({aiStage:'✨ Finding the Places…'});
    let j=null;try{const r=await fetch(API('/api/extract'),{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},
        body:JSON.stringify({url,notes:f.note.trim(),transcript:transcript.trim(),frames,categories:this.state.cats.map(c=>({id:c.id,name:c.name})),neighborhoods:areas().map(a=>a.name),city:CUR.id})});
      j=await r.json().catch(()=>null);if(!r.ok){this.plusHit(j);this.setState({aiBusy:false,aiStage:'',aiMsg:(j&&j.error)||'AI Fill Isn’t Available Right Now.'});return;}}
    catch(e){this.setState({aiBusy:false,aiStage:'',aiMsg:'Couldn’t Reach AI Fill. Check Your Connection?'});return;}
    const places=(j&&j.places)||[];
    if(!places.length){this.setState({aiBusy:false,aiStage:'',aiMsg:'No Specific Places in This Video, Sadly.'+(heardNote?' '+heardNote:'')});return;}
    if(this.aiOtherCity(j,places))return;
    this.setState({aiBusy:false,aiStage:'',aiPlaces:places,aiSkip:this.pinSkips(places,url),aiMsg:places.length>1?(heardNote||''):'Filled In from the Video. Check It Looks Right.'+(heardNote?' '+heardNote:'')});
    await this.aiApply(places[0],true);}
  // The post's spots are in another of the app's cities than the map is set to: ask before switching.
  aiOtherCity(j,places){const c=j&&j.city;if(!c||!CITIES[c]||c===CUR.id)return false;
    this.setState({aiBusy:false,aiStage:'',aiMsg:'',aiCityAsk:{city:c,places}});return true;}
  async aiSwitchCity(){const a=this.state.aiCityAsk;if(!a)return;this.setCity(a.city);
    const places=a.places;this.setState({aiCityAsk:null,aiPlaces:places,aiSkip:this.pinSkips(places,this.state.form.url),aiMsg:places.length>1?'':'Filled In from the Post. Check It Looks Right.'});
    await this.aiApply(places[0],places.length>1);}
  aiArea(name){if(!name)return null;const n=name.toLowerCase().trim(),A=areas();return (A.find(a=>a.name.toLowerCase()===n)||A.find(a=>n.includes(a.name.toLowerCase())||a.name.toLowerCase().includes(n))||{}).name||null;}
  // Is a new spot's pin probably wrong? Google answers with its best guess, so ask first when the place it found has another
  // name (p.match, from the server) or the pin is well outside the post's neighborhood. null = looks right.
  // Pins from a Google Maps link are the place itself. Names are never compared here: api/_match.js does that.
  pinCheck(p,url,city,at){const ll=at||(p&&p.lat!=null?[+p.lat,+p.lng]:null);if(!ll||!isFinite(ll[0])||detect(url||'')==='gmaps')return null;
    const m=p.match||{},here=(city||CUR.id)===CUR.id,want=here?this.aiArea(p.neighborhood):null,far=!!want&&areaKm(ll,want)>(CUR.id==='nyc'?1:CUR.state?20:4);
    if(m.same!==false&&!far)return null;
    const found=[m.name,m.address&&m.address!==m.name?m.address:''].filter(Boolean).join(', '),at0=here?hoodAt(ll):'';
    return {ll:[r5(ll[0]),r5(ll[1])],area:at0||'',msg:(found?'Google found '+found+'.':'The pin landed in '+(at0||'another area')+'.')+(far?'\nThe post points to '+want+'.':'')};}
  pinSkips(places,url,city){return places.map((p,i)=>this.pinCheck(p,url,city)?i:-1).filter(i=>i>=0);}
  // "Yes, That's It" on the card in Add a Spot: use the pin Google found, and the neighborhood it's really in.
  pinYes(){const k=this.state.form.check;if(k)this.setForm({lat:k.ll[0],lng:k.ll[1],area:k.area||'auto',check:null});}
  pinSearch(){const q=this.state.form.name.trim();this.setState({suggPicked:''},()=>{const el=document.getElementById('f-name');if(el){el.focus();el.scrollIntoView({block:'center'});}if(q.length>=3)this.runSuggest(q);});}
  async aiLocate(p,areaName){if(p.lat!=null&&p.lng!=null&&inBox([+p.lat,+p.lng]))return [r5(+p.lat),r5(+p.lng)];
    const ao=areas().find(a=>a.name===areaName);
    // Google's place search first: it knows businesses by name (stalls in food halls too), not just street addresses.
    const g=await this.googleCall({action:'find',q:[p.name,p.address||areaName||p.neighborhood].filter(Boolean).join(', '),city:CUR.id,name:p.name});
    if(g&&g.place&&isFinite(g.place.lat)&&inBox([g.place.lat,g.place.lng])){if(!p.address)p.match={name:g.place.name,address:g.place.address,same:g.place.same};const ll=[r5(g.place.lat),r5(g.place.lng)];if(!ao||km(ll,ao.c)<=4||p.address)return ll;}
    const q=[p.name,p.address,areaName||p.neighborhood].filter(Boolean).join(', ')+', '+CUR.qc;
    let res=await this.lookup(q,1);if((!res||!res[0])&&p.address)res=await this.lookup(withCity(p.address),1);
    if(res&&res[0]){const ll=[r5(+res[0].lat),r5(+res[0].lon)];if(!ao||km(ll,ao.c)<=3)return ll;}return null;}
  async aiApply(p,multi){const s=this.state,catOk=p.category_id&&s.cats.some(c=>c.id===p.category_id),area=this.aiArea(p.neighborhood);
    this.setForm({name:p.name||s.form.name,cat:catOk?p.category_id:s.form.cat,area:area||'auto',address:p.address||'',
      note:s.form.note.trim()&&s.form.note.trim()!==(this._aiNote||'')?s.form.note:aiNote(p),reserve:p.booking_url||s.form.reserve||'',order:(s.form.order||'').trim()?s.form.order:orderList(aiOrder(p)).join(', '),...(p.event&&p.event.name&&okDay(p.event.start_date)?{evN:p.event.name,evD1:p.event.start_date,evD2:okDay(p.event.end_date)?p.event.end_date:'',evTm:p.event.time||''}:{}),price:p.price&&p.price>=1&&p.price<=4?p.price:0,lat:null,lng:null,check:null});
    this._aiNote=aiNote(p);
    const ll=await this.aiLocate(p,area);
    if(this.state.form.name!==p.name)return;
    const exact=p.lat!=null&&!!ll,check=ll&&this.pinCheck(p,this.state.form.url,CUR.id,ll);
    if(check){this.setForm({check});this.setState({aiMsg:''});return;}
    if(ll)this.setForm({lat:ll[0],lng:ll[1],area:(exact&&hoodAt(ll))||area||hoodAt(ll)||'auto'});
    if(!multi&&exact&&detect(this.state.form.url.trim())==='gmaps'){this.setState({aiMsg:'Filled In and Pinned from Google Maps. Check It Looks Right.'});return;}
    const from=detect(this.state.form.url.trim())==='gmaps'?'Google Maps':'the post';
    if(!multi)this.setState({aiMsg:ll?'Filled In and Pinned from '+from+'. Check It Looks Right.':area?'Filled In from '+from+'. It’ll Go in '+area+'. Drop a Pin to Be Exact.':'Filled In from '+from+'. Drop a Pin or Pick a Neighborhood.'});}
  async aiAddAll(){const s=this.state;if(s.aiAdding||!s.aiPlaces.length)return;this.setState({aiAdding:true});
    const url=s.form.url.trim(),made=[];let skipped=0;
    for(const p of s.aiPlaces.filter((_,i)=>!(s.aiSkip||[]).includes(i))){const area=this.aiArea(p.neighborhood);let ll=await this.aiLocate(p,area);const chk=ll&&this.pinCheck(p,url,CUR.id,ll);
      // Ticked after the warning: the pin is right, so the neighborhood is where the pin is. A doubt that only came up now (no pin from the server) isn't saved.
      if(chk&&p.lat==null){skipped++;continue;}
      if(!ll&&area){const ao=areas().find(a=>a.name===area);ll=[r5(ao.c[0]+(Math.random()-.5)*.004),r5(ao.c[1]+(Math.random()-.5)*.004)];}
      if(!ll){skipped++;continue;}
      const cat=p.category_id&&this.state.cats.some(c=>c.id===p.category_id)?p.category_id:(this.state.cats[0]||{}).id;
      made.push({id:'p'+Date.now()+made.length,name:p.name,cat,area:(chk&&chk.area)||area||hoodAt(ll)||'Midtown',lat:ll[0],lng:ll[1],url,source:detect(url)||'manual',address:p.address||'',note:aiNote(p),noteBy:noteTag('auto',aiNote(p)),order:orderList(aiOrder(p)),...(p.event&&p.event.name&&okDay(p.event.start_date)?{ev:{n:p.event.name,d1:p.event.start_date,...(okDay(p.event.end_date)&&p.event.end_date>p.event.start_date?{d2:p.event.end_date}:{}),...(p.event.time?{tm:p.event.time}:{})}}:{}),reserve:p.booking_url||'',price:this.priced(cat)&&p.price?p.price:0,visited:false,via:this.viaOf(url)});}
    if(s.addTarget&&made.length){const tid=s.addTarget;this.addStopsTo(tid,made,false,s.addTargetDay);this.setState({aiAdding:false,addOpen:false,addTarget:null,addTargetDay:0,tab:'lists',tripId:tid,tripView:'list',tripSel:null});
      this.toast(`Added ${made.length} ${made.length===1?'Spot':'Spots'} to the List`+(skipped?` · ${skipped} Couldn’t Be Found`:''));return;}
    const {here,there}=this.fileSpots(made);if(made.length)this.coachAfter(made[0].via);
    this.setState(st=>({aiAdding:false,addOpen:!made.length,tab:made.length?'map':st.tab,mapCats:[],selId:null,places:[...here,...st.places],otherPlaces:[...there,...(st.otherPlaces||[])]}),
      ()=>setTimeout(()=>{if(this.maps&&here.length){this.maps.main.map.invalidateSize();this.fit(this.maps.main,here,{padding:[70,70],maxZoom:15});}},120));
    this.toast(made.length?`Added ${made.length} ${made.length===1?'Spot':'Spots'}`+(skipped?` · ${skipped} Couldn’t Be Found`:''):'Couldn’t Find These on the Map. Add Them One by One?');}

  // Light / dark switched (in Your Account, or the phone's setting under Automatic): redraw, and re-tint Apple's maps.
  themeChanged(){const dark=window.THEME_DARK&&THEME_DARK();this.allMaps().forEach(m=>{if(m.apple)try{m.apple.colorScheme=dark?mapkit.Map.ColorSchemes.Dark:mapkit.Map.ColorSchemes.Light;m.el.style.background=dark?'#1A1F3A':'#F2EFE9';}catch(e){}});
    this.setState(st=>({themeV:st.themeV+1}));}
  // ---- Public Profile Map (supabase/public.sql): a read-only map anyone can open at /m/<slug>, of the spots you pick ----
  pubLink(){const m=this.state.pubMap;return m?SITE()+'/m/'+m.slug:'';}
  pubMissing(e){return /does not exist|could not find|schema cache|PGRST205|42P01/i.test(String((e&&(e.message||e.code))||''));}
  async loadPubMap(){const c=NYCSync.client&&NYCSync.client(),u=NYCSync.currentUser&&NYCSync.currentUser();if(!c||!u)return;
    const {data,error}=await c.from('nyc_public_maps').select('slug,live,mode').eq('owner',u.id).maybeSingle();
    if(error){if(this.pubMissing(error))this.setState({pubState:'missing'});return;}this.setState({pubMap:data||null,pubState:''});}
  // What goes public: never home, notes, plans or lists. Events that are over are left out.
  pubData(mode){const s=this.state,all=[...s.places.map(p=>p.city?p:{...p,city:CUR.id}),...(s.otherPlaces||[])].filter(p=>!GONE_MAPS.has(p.city)&&!p.draft&&isFinite(p.lat)&&!evOver(p));
    const pick=all.filter(p=>mode==='been'?p.visited:mode==='picked'?p.pub:true).slice(0,1500),used=new Set(pick.map(p=>p.cat));
    return {spots:pick.map(p=>({name:p.name,cat:p.cat,area:p.area||'',lat:+p.lat,lng:+p.lng,city:p.city||'nyc',price:this.priced(p.cat)?(p.price||0):0,order:p.order||[],
      ...(evOf(p)?{ev:p.ev}:{}),...(/^https:\/\//.test(p.photo||'')?{photo:p.photo}:{}),...(p.gid?{gid:p.gid}:{}),been:!!p.visited,...(/^https:\/\//.test(p.url||'')?{url:p.url}:{})})),
      cats:s.cats.filter(c=>used.has(c.id)).map(c=>({id:c.id,name:c.name,color:c.color,emoji:c.emoji}))};}
  async setPubMap(ch){const c=NYCSync.client&&NYCSync.client(),u=NYCSync.currentUser&&NYCSync.currentUser();if(!c||!u){this.toast('Sign In to Share Your Map.');return;}
    const cur=this.state.pubMap,name=(NYCSync.displayName&&NYCSync.displayName()||'').trim().split(/\s+/)[0]||'';
    const slug=cur?cur.slug:((name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')||'spots').slice(0,20)+'-'+Math.random().toString(36).slice(2,6));
    const next={live:true,mode:'all',...(cur||{}),...ch,slug};this.setState({pubState:'busy'});
    const {error}=await c.from('nyc_public_maps').upsert({owner:u.id,slug,name,live:next.live,mode:next.mode,data:this.pubData(next.mode),updated_at:new Date().toISOString()},{onConflict:'owner'});
    if(error){this.setState({pubState:this.pubMissing(error)?'missing':''});this.toast(this.pubMissing(error)?'Public Maps Need One Setup Step First.':'Couldn’t Save That. Check Your Connection?');return;}
    this._pubSig=null;this.setState({pubMap:next,pubState:''});
    if(!cur&&next.live)this.toast('Your Map Is Public. Copy the Link and Send It!');else if(ch.live===false)this.toast('Your Public Map Is Off. The Link Stops Working.');}
  // Keep the public copy current, a few seconds after your spots change.
  async publishPub(){const m=this.state.pubMap,c=NYCSync.client&&NYCSync.client(),u=NYCSync.currentUser&&NYCSync.currentUser();if(!m||!m.live||!c||!u)return;
    const data=this.pubData(m.mode),sig=JSON.stringify(data);if(sig===this._pubSig)return;this._pubSig=sig;
    await c.from('nyc_public_maps').update({data,updated_at:new Date().toISOString()}).eq('owner',u.id);}
  async sharePub(){const url=this.pubLink();if(!url)return;const text='My Spotted In Map 🗽';
    if(navigator.share){try{await navigator.share({title:'My Spotted In Map',text,url});return;}catch(e){if(e&&e.name==='AbortError')return;}}
    (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>this.toast('Link Copied. Go Send It!')).catch(()=>this.toast('Press and Hold the Link to Copy It.'));}
  // ---- Share → Spotted In, read straight away (supabase/share.sql, api/_share.js) ----
  // Signed in on the iPhone app: give this phone a share key, so the share sheet can send links for the server to read.
  async ensureShareKey(){if(!NATIVE||!window.NYCNative||!NYCNative.setShareKey)return;const c=NYCSync.client&&NYCSync.client();if(!c||this.state.auth!=='signedIn'||this._skDone||!this.aiAgreed())return;
    let k='';try{k=localStorage.getItem('nycList.shareKey')||'';}catch(e){}
    if(!/^[a-f0-9]{64}$/.test(k)){const b=new Uint8Array(32);crypto.getRandomValues(b);k=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');}
    const {error}=await c.rpc('nyc_set_share_key',{k});if(error)return;
    try{localStorage.setItem('nycList.shareKey',k);}catch(e){}await NYCNative.setShareKey(k);this._skDone=true;}
  async dropShareKey(){this._skDone=false;let k='';try{k=localStorage.getItem('nycList.shareKey')||'';localStorage.removeItem('nycList.shareKey');}catch(e){}
    if(window.NYCNative&&NYCNative.setShareKey)await NYCNative.setShareKey('');const c=NYCSync.client&&NYCSync.client();
    if(k&&c&&crypto.subtle){try{const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k)))].map(x=>x.toString(16).padStart(2,'0')).join('');await c.from('nyc_share_keys').delete().eq('key_hash',h);}catch(e){}}}
  // Add the spots the server read from shared links, then hand back the links still waiting for Add A Spot.
  // How a new spot was saved: from the share sheet, the copied-link offer, a pasted link, a video or by name.
  viaOf(url){const v=this._via;return v==='share'||v==='clip'?v:this.state.addMode==='video'?'video':(url||'').trim()?'paste':'name';}
  // After a slow save (anything but Share → Spotted In): the 1st and 4th one show the "Saw It On TikTok?" reminder.
  coachAfter(via){if(!NATIVE||via==='share'||sharedOnce())return;const n=(+lsGet('nycList.slowSaves')||0)+1;lsSet('nycList.slowSaves',String(n));
    if((n!==1&&n!==4)||(+lsGet('nycList.coachShown')||0)>=2)return;clearTimeout(this._coachT);
    this._coachT=setTimeout(()=>{const s=this.state;if(!this._on||s.addOpen||s.obOpen||s.tourOpen||s.coach||s.nudge||s.sharePicks.length)return;lsSet('nycList.coachShown',String((+lsGet('nycList.coachShown')||0)+1));this.setState({coach:{kind:'after'}});},2800);}
  // A link copied in another app: iOS says whether the clipboard holds a web link without reading it (no "Allow Paste" prompt).
  // Each copy is offered once; the app's own copies (invite links) are marked as seen in native.js.
  async clipLook(){if(!NATIVE||!window.NYCNative||!NYCNative.clipCheck)return;const ok=()=>{const s=this.state;return this._on&&s.auth==='signedIn'&&!s.addOpen&&!s.obOpen&&!s.obNeed&&!s.tourOpen&&!s.coach&&!s.placing&&!s.nudge&&!s.sharePicks.length;};
    if(!ok())return;const r=await NYCNative.clipCheck();const id=r&&r.link&&String(r.id||'');if(!id||lsGet('nycList.clipSeen')===id)return;lsSet('nycList.clipSeen',id);if(ok())this.setState({coach:{kind:'clip'}});}
  async clipTake(){this.setState({coach:null});const r=window.NYCNative&&NYCNative.clipRead?await NYCNative.clipRead():null,m=r&&String(r.text||'').match(/https?:\/\/\S+/);
    if(!m){this.toast('Couldn’t Read That Link.\nPaste It in Add a Spot Instead.');return;}
    const u=m[0].replace(/[)\].,;!?"']+$/,''),had=this.state.places.find(p=>p.url===u)||(this.state.otherPlaces||[]).find(p=>p.url===u);
    if(had){if(this.state.places.includes(had))this.setState({tab:'map',selId:had.id});this.toast('That One’s Already on Your Map.');return;}
    this._via='clip';this.setState({addOpen:true,addTarget:null,tab:'map',placing:false,form:{...blank(),url:u},selId:null,routeFor:null,acctOpen:false,lookQ:'',lookResults:[],lookMsg:'',aiMsg:'',aiPlaces:[],aiSkip:[],aiCityAsk:null,addMode:'link',aiFor:'',sugg:[],suggBusy:false,suggPicked:'',suggNone:'',webBusy:false,webMsg:'',webFor:''});
    this.aiAuto(u,true);}
  // Nothing from the share sheet goes on the map by itself: each read post waits on the server until you review it
  // and tick the spots to keep (sharePicks, the Review sheet), so a "10 best dumplings" video doesn't drop all ten.
  shareSpot(j,p,city,n){const cat=p.category_id&&this.state.cats.some(x=>x.id===p.category_id)?p.category_id:(this.state.cats[0]||{}).id,chk=this.pinCheck(p,j.link,city);
    return {id:'p'+Date.now()+n,job:j.id,name:p.name,cat,area:(city===CUR.id&&((chk&&chk.area)||this.aiArea(p.neighborhood)||hoodAt([+p.lat,+p.lng])))||p.neighborhood||'',lat:r5(+p.lat),lng:r5(+p.lng),url:j.link,source:detect(j.link)||'link',
      address:p.address||'',note:aiNote(p),noteBy:noteTag('auto',aiNote(p)),order:orderList(aiOrder(p)),...(p.event&&p.event.name&&okDay(p.event.start_date)?{ev:{n:p.event.name,d1:p.event.start_date,...(okDay(p.event.end_date)&&p.event.end_date>p.event.start_date?{d2:p.event.end_date}:{}),...(p.event.time?{tm:p.event.time}:{})}}:{}),
      reserve:p.booking_url||'',price:this.priced(cat)&&p.price?p.price:0,visited:false,via:'share',city};}
  // Shared posts the server has read wait on the server as Pick Your Spots cards (sharePicks). Links the share sheet sent
  // wait in _shareWait until the server is done: read ones become cards, and ones it couldn't read (or never got) open Add A Spot.
  takeShareJobs(){if(this._sjBusy)return this._sjBusy;this._sjBusy=this.readShareJobs().finally(()=>{this._sjBusy=null;});return this._sjBusy;}
  async readShareJobs(){const c=NYCSync.client&&NYCSync.client();if(!c||this.state.auth!=='signedIn')return [];
    const {data,error}=await c.from('nyc_share_jobs').select('id,link,status,result,created_at').order('created_at');if(error||!data){this.shareWaitNext();return [];}
    const done=data.filter(j=>j.status==='done'),failed=data.filter(j=>j.status==='failed'),stale=data.filter(j=>j.status==='reading'&&Date.now()-new Date(j.created_at)>3*6e4);
    const picks=[];done.forEach(j=>{const r=j.result||{},city=CITIES[r.city]?r.city:CUR.id,ps=(r.places||[]).filter(p=>p&&p.name&&isFinite(p.lat)&&isFinite(p.lng));
      if(ps.length)picks.push({job:j.id,link:j.link,city,source:r.source||detect(j.link)||'',places:ps});});
    if(picks.length)this.setState(st=>{const have=new Set(st.sharePicks.map(x=>x.job)),add=picks.filter(x=>!have.has(x.job)&&!(this._pickGone||new Set()).has(x.job)).map(x=>({...x,skip:this.pinSkips(x.places,x.link,x.city)}));return add.length?{sharePicks:[...st.sharePicks,...add]}:null;});
    const keep=new Set(picks.map(x=>x.job)),empty=done.filter(j=>!keep.has(j.id)),clear=[...empty,...failed,...stale].map(j=>j.id);if(clear.length)await c.from('nyc_share_jobs').delete().in('id',clear);
    // Remember what each link came to for a few minutes, in case the app hears about the link after its job is cleared.
    // A read post with no places counts as failed, so it opens in Add A Spot.
    const seen=this._shareSeen=this._shareSeen||{},now=Date.now();
    done.filter(j=>keep.has(j.id)).forEach(j=>{seen[j.link]={st:'done',t:now};});[...empty,...failed,...stale].forEach(j=>{seen[j.link]={st:'failed',t:now};});
    Object.keys(seen).forEach(l=>{if(now-seen[l].t>10*6e4)delete seen[l];});
    const reading=new Set(data.filter(j=>j.status==='reading'&&!stale.includes(j)).map(j=>j.link));
    const w=this._shareWait=this._shareWait||{},back=[];
    Object.keys(w).forEach(l=>{const s=seen[l]&&seen[l].t>=w[l]?seen[l].st:reading.has(l)?'reading':'';
      // No job yet: the upload may not have reached the server. After 90 seconds it isn't coming.
      if(s==='done')delete w[l];else if(s==='failed'||(!s&&now-w[l]>9e4)){delete w[l];back.push(l);}});
    if(back.length)this.queueShared(back);
    this.shareWaitNext();
    return {done:new Set(done.map(j=>j.link)),reading};}
  // Check again in a few seconds while links are still being read.
  shareWaitNext(){clearTimeout(this._sjT);if(this._on&&Object.keys(this._shareWait||{}).length)this._sjT=setTimeout(()=>this.takeShareJobs(),6000);}
  // Open Add A Spot with these links, one at a time.
  queueShared(links){if(!links.length)return;this._shareQ.push(...links);if(!this._share&&!this.state.addOpen)this._share=this._shareQ.shift();this.takeShared();}
  // Wait for sign-in to settle on a cold launch, so a share isn't mistaken for one the server never got.
  authSettled(){return new Promise(ok=>{const t0=Date.now(),go=()=>{if(this.state.auth!=='loading'||Date.now()-t0>1e4)ok();else setTimeout(go,250);};go();});}
  // Shared links: the ones the share sheet sent to the server wait for it to finish; Add A Spot opens only for the rest.
  async shareFilter(links){if(!NATIVE||!window.NYCNative||!NYCNative.takeSent)return links;const sent=await NYCNative.takeSent();
    const w=this._shareWait=this._shareWait||{};Object.keys(sent).forEach(l=>{const t=+sent[l]*1000;if(isFinite(t)&&!w[l])w[l]=t;});
    if(!links.some(l=>w[l]))return links;
    await this.authSettled();
    if(this.state.auth!=='signedIn'){links.forEach(l=>delete w[l]);return links;}
    const keep=links.filter(l=>!w[l]);await this.takeShareJobs();
    if(links.some(l=>w[l]))this.toast('Reading That Post. One Sec.');
    return keep;}
  // Pick Your Spots: save the ticked spots from a shared post with several, or none of them.
  async sharePickSave(){const s=this.state,pk=s.sharePicks[0];if(!pk||this._pickBusy)return;this._pickBusy=true;
    const j={id:pk.job,link:pk.link},made=pk.places.filter((_,i)=>!pk.skip.includes(i)).map((p,i)=>this.shareSpot(j,p,pk.city,i));
    (this._pickGone=this._pickGone||new Set()).add(pk.job);
    if(made.length){const {here,there}=this.fileSpots(made);lsSet('nycList.sharedOnce','1');
      this.setState(st=>({sharePicks:st.sharePicks.filter(x=>x.job!==pk.job),tab:'map',selId:null,mapCats:[],places:[...here,...st.places],otherPlaces:[...there,...(st.otherPlaces||[])]}),
        ()=>setTimeout(()=>{if(this.maps&&here.length){this.maps.main.map.invalidateSize();this.fit(this.maps.main,here,{padding:[70,70],maxZoom:15});}},120));
      this.toast(made.length===1?'Spotted '+made[0].name+' on the Map!!':'Spotted '+made.length+' New Spots on the Map!!');}
    else{this.setState(st=>({sharePicks:st.sharePicks.filter(x=>x.job!==pk.job)}));this.toast('Skipped. Nothing Saved from That Post.');}
    this._pickBusy=false;const c=NYCSync.client&&NYCSync.client();if(c)await c.from('nyc_share_jobs').delete().eq('id',pk.job);}
  // Later: hide it for now. It's still waiting on the server and comes back the next time the app opens.
  sharePickLater(){this.setState(st=>({sharePicks:st.sharePicks.slice(1)}));}
  sharePickToggle(i){this.setState(st=>{const [pk,...rest]=st.sharePicks;if(!pk)return null;return {sharePicks:[{...pk,skip:pk.skip.includes(i)?pk.skip.filter(x=>x!==i):[...pk.skip,i]},...rest]};});}
  sharePickAll(){this.setState(st=>{const [pk,...rest]=st.sharePicks;if(!pk)return null;const ask=this.pinSkips(pk.places,pk.link,pk.city),off=pk.skip.some(i=>!ask.includes(i));
    // Tick All leaves the spots with a doubtful pin alone; each of those is ticked or fixed on its own.
    return {sharePicks:[{...pk,skip:off?pk.skip.filter(i=>ask.includes(i)):pk.places.map((_,i)=>i)},...rest]};});}
  // Fix the Pin on a shared spot: open it in Add a Spot, which asks about the pin. Saving it there takes it off the Pick Your Spots card.
  sharePickFix(i){const pk=this.state.sharePicks[0],p=pk&&pk.places[i];if(!p)return;if(pk.city!==CUR.id)this.setCity(pk.city);this._via='share';
    this.setState({addOpen:true,addTarget:null,tab:'map',placing:false,form:{...blank(),url:pk.link,fix:{job:pk.job,p}},selId:null,routeFor:null,acctOpen:false,lookQ:'',lookResults:[],lookMsg:'',aiMsg:'',aiPlaces:[],aiSkip:[],aiCityAsk:null,addMode:'link',aiFor:pk.link,sugg:[],suggBusy:false,suggPicked:'',suggNone:'',webBusy:false,webMsg:'',webFor:''},()=>this.aiApply(p));}
  sharePickFixed({job,p}){let done=false;this.setState(st=>({sharePicks:st.sharePicks.map(x=>{if(x.job!==job)return x;const at=x.places.indexOf(p),places=x.places.filter(y=>y!==p);done=!places.length;
      return {...x,places,skip:at<0?x.skip:x.skip.filter(k=>k!==at).map(k=>k>at?k-1:k)};}).filter(x=>x.places.length)}),
    async()=>{if(!done)return;(this._pickGone=this._pickGone||new Set()).add(job);const c=NYCSync.client&&NYCSync.client();if(c)await c.from('nyc_share_jobs').delete().eq('id',job);});}
  // Plan It / Undo / Open, pressed on "Spotted Lucali On The Map!!".
  async shareAction({job,action}){await this.takeShareJobs();const find=()=>[...this.state.places,...(this.state.otherPlaces||[])].filter(p=>p.job===job);
    const pk=this.state.sharePicks.find(x=>x.job===job);
    if(pk){if(action==='undo'){(this._pickGone=this._pickGone||new Set()).add(job);this.setState(st=>({sharePicks:st.sharePicks.filter(x=>x.job!==job)}));const c=NYCSync.client&&NYCSync.client();if(c)await c.from('nyc_share_jobs').delete().eq('id',job);this.toast('Gone. Nothing Saved from That Post.');}
      else this.setState(st=>({sharePicks:[pk,...st.sharePicks.filter(x=>x.job!==job)],addOpen:false}));return;}
    const ps=find();if(!ps.length)return;
    if(action==='undo'){this.setState(st=>({places:st.places.filter(p=>p.job!==job),otherPlaces:(st.otherPlaces||[]).filter(p=>p.job!==job)}));this.toast('Gone. Spot Deleted.');return;}
    const p=ps[0];if(cityOf(p)!==CUR.id)this.setCity(cityOf(p));
    setTimeout(()=>{if(action==='plan'&&!(this.state.plan.ids||[]).includes(p.id))this.togglePlan(p.id);this.setState({tab:'map',selId:p.id,addOpen:false});
      setTimeout(()=>this.maps&&this.maps.main.map.flyTo([p.lat,p.lng],15.5,{duration:.6}),80);},300);}
  // List notifications: keep this phone's Apple token on the signed-in account (supabase/push.sql).
  async savePushToken(){const t=window.__pushToken,c=NYCSync.client&&NYCSync.client();if(!t||!c||this.state.auth!=='signedIn'||this._ptSaved===t)return;
    const {error}=await c.rpc('nyc_save_push_token',{t,plat:(window.NYCNative&&NYCNative.platform)||'ios'});if(!error)this._ptSaved=t;}
  // Tell the others on a shared list what you added, a few seconds after the last add, in one notification.
  queueListPush(tripId,names,day){const t=(this.state.trips||[]).find(x=>x.id===tripId),me=window.NYCLists&&NYCLists.uid();
    if(!t||!names.length||!(t.owner!==me||(t.members||[]).length))return;const q=(this._lpq=this._lpq||{})[tripId]=this._lpq[tripId]||{names:[],day:day||0};
    names.forEach(n=>{if(n&&!q.names.includes(n))q.names.push(n);});if(q.day!==(day||0))q.day=0;
    clearTimeout(q.timer);q.timer=setTimeout(async()=>{delete this._lpq[tripId];const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;if(!token)return;
      fetch(API('/api/account'),{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({action:'notify',trip:tripId,names:q.names.slice(0,20),day:q.day})}).catch(()=>{});},8000);}
  // Friend Score: the stars that people you share lists with gave a place (their reviews, matched by Google place id or name).
  async loadFriendScores(force){const s=this.state,c=NYCSync.client&&NYCSync.client(),me=window.NYCLists&&NYCLists.uid();if(!c||s.auth!=='signedIn'||!me)return;
    const ids=[...new Set([...(s.trips||[]).flatMap(t=>[t.owner,...(t.members||[]).map(m=>m.user_id)]),...((s.frState&&s.frState.friends)||[]).map(f=>f.id)].filter(x=>x&&x!==me))].sort();
    const key=ids.join();if(!force&&key===this._frKey&&Date.now()-(this._frAt||0)<10*6e4)return;this._frKey=key;this._frAt=Date.now();
    if(!ids.length){this.setState({friendRev:null});return;}
    try{const {data,error}=await c.from('nyc_reviews').select('place_key,place_name,user_id,name,stars').in('user_id',ids.slice(0,200)).limit(3000);if(error||!data)return;
      const byKey={},byName={};data.forEach(r=>{(byKey[r.place_key]=byKey[r.place_key]||[]).push(r);const n=dupName(r.place_name);if(n)(byName[n]=byName[n]||[]).push(r);});
      this.setState({friendRev:{byKey,byName}});}catch(e){}}
  friendScore(p){const f=this.state.friendRev;if(!f||!p)return null;const rows=(p.gid&&f.byKey['g:'+p.gid])||f.byName[dupName(p.name)];if(!rows||!rows.length)return null;
    const avg=rows.reduce((a,r)=>a+r.stars,0)/rows.length,names=[...new Set(rows.map(r=>(r.name||'A Friend').split(' ')[0]))];
    return {score:(Math.round(avg*10)/10).toFixed(1),n:rows.length,who:names.length>2?names.slice(0,2).join(', ')+' +'+(names.length-2):names.join(' & ')};}
  // What to order at a spot saved without dishes: Claude searches reviews and guides (server: /api/booking with kind 'order') and saves the list.
  async findOrder(id){const s=this.state,p=s.places.find(x=>x.id===id);if(!p||s.orderBusy)return;
    const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;if(!token){this.toast('Sign In to Look This Up.');return;}
    this.setState({orderBusy:id});let j=null,ok=false;
    try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),55000);
      const r=await fetch(API('/api/booking'),{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',authorization:'Bearer '+token},
        body:JSON.stringify({kind:'order',name:p.name,address:p.address||'',area:p.area||'',city:cityOf(p),cat:(s.cats.find(c=>c.id===p.cat)||{}).name||'',note:p.note||'',lang:zhOn()?'zh-HK':'en'})});clearTimeout(t);j=await r.json().catch(()=>null);ok=r.ok;this.plusHit(j);}catch(e){}
    if(!ok||!j){this.setState({orderBusy:null});this.toast((j&&j.error)||'Couldn’t Look It Up. Check Your Connection?');return;}
    const items=orderList(j.items||[]),t0=Date.now();
    this.setState(st=>({orderBusy:null,places:st.places.map(x=>x.id!==id?x:items.length?{...x,order:items,orderChk:null}:{...x,orderChk:{t:t0}})}));
    this.toast(items.length?'Found '+items.length+' to Try.':'Nothing Specific Out There Yet. Add Your Own with Edit.');}
  // Looks up a restaurant's one real booking page (server: /api/booking) and saves it on the spot.
  async findBooking(id){const s=this.state,p=s.places.find(x=>x.id===id);if(!p||s.bookBusy)return;
    const token=window.NYCSync&&NYCSync.getToken?await NYCSync.getToken():null;if(!token){this.toast('Sign In to Find Booking Pages.');return;}
    this.setState({bookBusy:id});let j=null,ok=false;
    try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),55000);
      const r=await fetch(API('/api/booking'),{method:'POST',signal:ac.signal,headers:{'content-type':'application/json',authorization:'Bearer '+token},
        body:JSON.stringify({name:p.name,address:p.address||'',area:p.area||'',city:cityOf(p),ll:[p.lat,p.lng],src:p.url||''})});clearTimeout(t);j=await r.json().catch(()=>null);ok=r.ok;this.plusHit(j);}catch(e){}
    if(!ok||!j){this.setState({bookBusy:null});this.toast((j&&j.error)||'Couldn’t Look It Up. Check Your Connection?');return;}
    const t0=Date.now();this.setState(st=>({bookBusy:null,places:st.places.map(x=>x.id!==id?x:j.url?{...x,reserve:j.url,reserveChk:null}:{...x,reserveChk:{t:t0,r:j.reason==='walkin'?'walkin':'notfound'}})}));
    this.toast(j.url?'Found It on '+(j.platform==='Website'?'their website':j.platform)+'. Tap to Book.':j.reason==='walkin'?'Walk-In Only. Just Show Up!':'No Online Booking. Maybe Call Them?');}
  // ---- Reviews (supabase/reviews.sql): stars, a comment and a photo, shared with everyone who saved the same place ----
  // A place is matched across people by its Google place id, looked up once and kept on the spot (p.gid).
  async placeKey(p){if(p.gid)return 'g:'+p.gid;if(this._gidTry&&this._gidTry[p.id])return null;(this._gidTry=this._gidTry||{})[p.id]=1;
    const g=await this.googleCall({action:'find',q:[p.name,p.address||p.area].filter(Boolean).join(', '),city:cityOf(p),near:[p.lat,p.lng]});
    const gp=g&&g.place;if(!gp||!gp.gid||!isFinite(gp.lat)||km([gp.lat,gp.lng],[p.lat,p.lng])>0.4)return null;
    this.setState(st=>({places:st.places.map(x=>x.id===p.id?{...x,gid:gp.gid}:x)}));return 'g:'+gp.gid;}
  async loadReviews(p,force){const c=NYCSync.client&&NYCSync.client();if(!c||this.state.auth!=='signedIn')return;
    const key=await this.placeKey(p);if(!key){this.setState(st=>({reviews:{...st.reviews,[p.id]:{none:true}}}));return;}
    const cur=this.state.reviews[key];if(cur&&!force&&Date.now()-cur.t<120000)return;
    const {data,error}=await c.from('nyc_reviews').select('id,user_id,name,stars,body,photo,created_at,updated_at').eq('place_key',key).order('created_at',{ascending:false}).limit(50);
    if(error){if(/does not exist|42P01|PGRST20[25]/i.test(String(error.message+' '+error.code)))this._revOff=true;this.setState(st=>({reviews:{...st.reviews,[p.id]:{none:true}}}));return;}
    this.setState(st=>({reviews:{...st.reviews,[p.id]:{key},[key]:{t:Date.now(),list:data||[]}}}));}
  openReview(p){const key=(this.state.reviews[p.id]||{}).key;if(!key)return;const me=NYCSync.currentUser&&NYCSync.currentUser(),mine=((this.state.reviews[key]||{}).list||[]).find(r=>me&&r.user_id===me.id);
    this.setState({reviewSheet:{pid:p.id,key,name:p.name,stars:mine?mine.stars:0,body:mine?mine.body:'',photo:mine?mine.photo:'',file:null,preview:'',busy:false,msg:'',mine:!!mine,id:mine?mine.id:null}});}
  async saveReview(){const r=this.state.reviewSheet,c=NYCSync.client&&NYCSync.client();if(!r||r.busy||!c)return;
    if(!r.stars){this.setState({reviewSheet:{...r,msg:'Tap the Stars to Rate It.'}});return;}
    this.setState({reviewSheet:{...r,busy:true,msg:''}});let photo=r.photo||'';
    if(r.file){try{const b=await shrinkImage(r.file,1000,1000),u=await NYCSync.uploadImage('review-'+r.key.replace(/[^\w-]/g,'').slice(0,60),b);if(u.error)throw new Error(photoErr(u.error));photo=u.url;}
      catch(e){this.setState({reviewSheet:{...this.state.reviewSheet,busy:false,msg:(e&&e.message)||'Couldn’t Upload the Photo.'}});return;}}
    const me=NYCSync.currentUser&&NYCSync.currentUser(),row={place_key:r.key,place_name:r.name.slice(0,120),name:((NYCSync.displayName&&NYCSync.displayName())||'Someone').slice(0,60),stars:r.stars,body:r.body.trim().slice(0,1000),photo,updated_at:new Date().toISOString()};
    const {error}=await c.from('nyc_reviews').upsert({...row,user_id:me&&me.id},{onConflict:'place_key,user_id'});
    if(error){this.setState({reviewSheet:{...this.state.reviewSheet,busy:false,msg:'Couldn’t Post It. '+(error.message||'Try Again')}});return;}
    this.setState({reviewSheet:null});this.toast(r.mine?'Review Updated.':'Review Posted. Thanks for Spotting.');this.loadFriendScores(true);const p=this.state.places.find(x=>x.id===r.pid);if(p)this.loadReviews(p,true);}
  async deleteReview(){const r=this.state.reviewSheet,c=NYCSync.client&&NYCSync.client();if(!r||!r.id||!c)return;
    await c.from('nyc_reviews').delete().eq('id',r.id);this.setState({reviewSheet:null});this.toast('Review Deleted.');const p=this.state.places.find(x=>x.id===r.pid);if(p)this.loadReviews(p,true);}
  async reportReview(rv,p){const c=NYCSync.client&&NYCSync.client();if(!c)return;await c.from('nyc_review_reports').insert({review_id:rv.id,reason:'user report'});
    this.setState({reviewMenu:null});this.toast('Thanks. It’s Hidden Now.');this.loadReviews(p,true);}
  async blockReviewer(rv,p){const c=NYCSync.client&&NYCSync.client();if(!c)return;await c.from('nyc_blocks').insert({blocked:rv.user_id});
    this.setState({reviewMenu:null});this.toast('Blocked. You Won’t See '+(rv.name||'Their').split(' ')[0]+'’s Reviews');this.loadReviews(p,true);}
  renderVals(){const s=this.state,obSolo=OB_SHARE&&s.auth==='signedIn'&&!s.obNeed&&!s.shareTipDone&&!s.tourOpen&&!s.addOpen,f=s.form,cat=Object.fromEntries(s.cats.map(c=>[c.id,c])),l=this.lists(),A=areas();
    const catOf=id=>cat[id]||{name:'Uncategorized',color:'#888'};const vis=s.places.filter(p=>p.visited).length;
    const chip=(on,label,onClick,col)=>({label,onClick,bg:on?(col||C.navy):'#fff',fg:on?'#fff':C.navy,border:on?(col||C.navy):'rgba(16,24,63,.14)'});
    const mapChips=[{label:'All',emoji:'🗽',count:s.places.length,dot:s.mapCats.length?C.navy:C.yellow,bg:s.mapCats.length?'#fff':C.navy,fg:s.mapCats.length?C.navy:'#fff',border:s.mapCats.length?'#fff':C.navy,onClick:()=>this.setState({mapCats:[]})},
      {label:s.openNow&&s.hoursBusy?'Checking Hours…':'Open Now',emoji:'',dot:s.openNow?'#fff':C.green,bg:s.openNow?C.green:'#fff',fg:s.openNow?'#fff':C.navy,border:s.openNow?C.green:'#fff',onClick:()=>this.toggleOpenNow()},
      ...(s.places.some(p=>evOf(p)&&!evOver(p))||s.evOnly?[{label:'Events',emoji:'📅',dot:s.evOnly?'#fff':C.orange,bg:s.evOnly?C.orange:'#fff',fg:s.evOnly?'#fff':C.navy,border:s.evOnly?C.orange:'#fff',onClick:()=>this.setState({evOnly:!s.evOnly})}]:[]),
      ...s.cats.map(c=>{const on=s.mapCats.includes(c.id);return {label:c.name,emoji:emo(c),count:s.places.filter(p=>p.cat===c.id).length,dot:on?fgFor(c.color):c.color,bg:on?c.color:'#fff',fg:on?fgFor(c.color):C.navy,border:on?c.color:'#fff',onClick:()=>this.toggle('mapCats',c.id)};})];
    const exTiles=s.cats.map(c=>{const on=s.exCats.includes(c.id),n=s.places.filter(p=>p.cat===c.id).length;
      return {on,n,col:c.color,name:c.name,emoji:emo(c),countLabel:n+(n===1?' Spot Saved':' Spots Saved'),check:on?'✓':'',bg:on?c.color:'#fff',fg:on?fgFor(c.color):C.navy,border:on?c.color:'rgba(16,24,63,.1)',dot:on?fgFor(c.color):c.color,onClick:()=>this.toggle('exCats',c.id)};});
    const exBoroughs=CUR.regions.map(b=>({name:b,areas:A.filter(a=>a.b===b&&s.places.some(p=>p.area===a.name)).map(a=>{const on=s.exAreas.includes(a.name);
      const n=s.places.filter(p=>p.area===a.name&&(!s.exCats.length||s.exCats.includes(p.cat))).length;
      return {on,name:a.name,count:n,bg:on?C.blue:'#fff',fg:on?'#fff':C.navy,border:on?C.blue:'rgba(16,24,63,.12)',op:(n||on)?1:.45,onClick:()=>this.toggle('exAreas',a.name)};})})).filter(b=>b.areas.length);
    const n=l.ex.length,catNames=s.exCats.map(id=>cat[id]?.name).filter(Boolean);
    const exTitle=(!catNames.length?'Every Kind of Place':catNames.length>2?catNames.length+' Categories':catNames.join(' + '))+(s.exPrices.length?' · '+[...s.exPrices].sort().map(i=>PRICES[i-1]).join('/'):'');
    const areaTxt=!s.exAreas.length?'Anywhere in '+CUR.short:s.exAreas.length>2?s.exAreas.length+' Areas':s.exAreas.join(' & ');
    const inPlan=id=>s.plan.ids.includes(id);
    const resultCards=l.ex.map(p=>{const c=catOf(p.cat),src=SRC[p.source]||SRC.manual,ip=inPlan(p.id);
      return {name:p.name,catName:c.name,catBg:c.color,catFg:fgFor(c.color),initial:p.name.replace(/^the\s+/i,'')[0],img:placeImg(p),area:p.area,note:p.note,hasNote:!!p.note,visited:p.visited,
        srcLabel:p.source==='manual'?src.label:'From '+src.label,srcBg:src.bg,ring:p.id===s.selId?C.navy:'transparent',onClick:()=>this.setState({selId:p.id,confirmDel:false}),
        hasPrice:!!p.price,price:PRICES[(p.price||1)-1],planLabel:ip?'In Plan ✓':'+ Plan',planBg:ip?C.navy:'#fff',planFg:ip?C.yellow:C.navy,onPlan:e=>{e.stopPropagation();this.togglePlan(p.id);}};});
    // Explore deck (hybrid Command Center + Spot Deck)
    const deck=this.deckList(),dpos=this.deckPos(),dref=s.here||(s.home?[s.home.lat,s.home.lng]:null);
    const tripMin=p=>{if(!dref||!reach(dref,[p.lat,p.lng]))return null;return bestOf(estimate(dref,[p.lat,p.lng])).min;};
    const vb=this.vibeOn(),dnow=cityNow(CUR.id);
    const deckCards=deck.slice(dpos,dpos+3).map((p,i)=>{const c=catOf(p.cat),w=p.name.trim().split(/\s+/),m=i===0?tripMin(p):null,oi=openInfo(p,dnow);
      return {id:p.id,bold:w[0],light:w.slice(1).join(' '),img:placeImg(p),col:c.color,fg:fgFor(c.color),emoji:emo(c),visited:p.visited,inPlan:inPlan(p.id),
        idx:String(dpos+i+1).padStart(2,'0'),meta:[p.area,p.price&&this.priced(p.cat)?PRICES[p.price-1]:'',m!=null?Math.max(1,Math.round(m))+' MIN '+(s.here?'AWAY':'FROM HOME'):c.name].filter(Boolean).join(' · ').toUpperCase(),
        why:vb&&vb.why[p.id]?'✨ '+vb.why[p.id]:'',hours:oi?oi.label:'',hoursCol:oi?(oi.open?(oi.soon?'#FF6B1A':C.green):'#E8242C'):'',
        onDown:e=>this.deckDown(e),onMove:e=>this.deckMove(e),onUp:()=>this.deckUp(p.id),onCancel:()=>{this._dg=null;this.setState({deckDx:0});}};});
    // Explore feed ("Full-Photo Feed"): every match as a full-screen photo page, swipe up for the next one.
    // Travel minutes are cached per spot and starting point so long feeds stay quick.
    const fRef=dref?dref.map(x=>x.toFixed(4)).join(','):'',fc=this._feedMin||(this._feedMin=new Map());if(fc.size>800)fc.clear();
    const feedMin=p=>{const k=p.id+'|'+fRef+'|'+p.lat+','+p.lng;if(!fc.has(k))fc.set(k,tripMin(p));return fc.get(k);};
    const feedItems=deck.map((p,i)=>{const c=catOf(p.cat),w=p.name.trim().split(/\s+/),m=feedMin(p),oi=openInfo(p,dnow),ip=inPlan(p.id);
      return {id:p.id,bold:w[0],light:w.slice(1).join(' '),img:placeImg(p),col:c.color,fg:fgFor(c.color),emoji:emo(c),visited:p.visited,inPlan:ip,dish:(p.order||[]).slice(0,2).join(' · '),ev:evInfo(p),friend:this.friendScore(p),
        tag:[c.name,p.area,p.price&&this.priced(p.cat)?PRICES[p.price-1]:''].filter(Boolean).join(' · ').toUpperCase(),
        hoursDk:oi?(oi.open?(oi.soon?'#FFB27A':'#7FE0A8'):'#FF8A8F'):'',hours:oi?oi.label:'',hoursCol:oi?((window.THEME_DARK&&THEME_DARK())?(oi.open?(oi.soon?'#FFB27A':'#5BE0A6'):'#FF8A8F'):(oi.open?(oi.soon?'#FF6B1A':C.green):'#E8242C')):'',
        away:m!=null?Math.max(1,Math.round(m))+' Min '+(s.here?'Away':'From Home'):'',why:vb&&vb.why[p.id]?'✨ '+vb.why[p.id]:'',
        idx:(i+1)+' / '+deck.length,last:i===deck.length-1,seen:i<dpos,cur:i===dpos,onJump:e=>{e&&e.stopPropagation();this._dg=null;this.setState({deck:{key:this.deckKeyNow(),pos:i},deckDx:0,deckFly:''});},
        onOpen:()=>this.setState({selId:p.id,confirmDel:false,feedMenu:''}),
        onPlan:e=>{e.stopPropagation();this.togglePlan(p.id);try{window.NYCNative&&NYCNative.tap&&NYCNative.tap();}catch(_){}},
        onGo:e=>{e.stopPropagation();this.openRouteFor(p.id);},
        onShare:async e=>{e.stopPropagation();const url=p.url||gSearch(p),text=p.name+' · Spotted on Spotted In';
          if(navigator.share){try{await navigator.share({title:p.name,text,url});return;}catch(x){if(x&&x.name==='AbortError')return;}}
          (navigator.clipboard?navigator.clipboard.writeText(p.name+'\n'+url):Promise.reject()).then(()=>this.toast('Link Copied. Go Send It!')).catch(()=>this.toast('Couldn’t Copy the Link.'));}};});
    const oneCat=s.exCats.length===1?s.cats.find(c=>c.id===s.exCats[0]):null;
    const feedCats=[{key:'all',label:'All Spots',on:!s.exCats.length,col:'',n:s.places.length,onClick:()=>this.setState({exCats:[],feedMenu:''})},
      ...s.cats.filter(c=>s.places.some(p=>p.cat===c.id)).map(c=>({key:c.id,label:c.name,on:s.exCats.length===1&&s.exCats[0]===c.id,col:c.color,n:s.places.filter(p=>p.cat===c.id).length,onClick:()=>this.setState({exCats:[c.id],feedMenu:''})}))];
    const feedWhen=[{key:'any',label:'Anytime',on:!s.openNow&&!s.hideVisited,onClick:()=>this.setState({openNow:false,hideVisited:false,feedMenu:''})},
      {key:'open',label:'Open Now',on:s.openNow,onClick:()=>{if(!s.openNow)this.toggleOpenNow();this.setState({feedMenu:''});}},
      {key:'new',label:'Haven’t Been',on:s.hideVisited,onClick:()=>this.setState({hideVisited:!s.hideVisited,feedMenu:''})}];
    // Explore EX1b: the filter sheet's When and Category chips, the summary line under the search, and how many filters are on.
    const feedWhenChips=[{key:'open',label:s.openNow&&s.hoursBusy?'Checking…':'Open Now',on:s.openNow,col:C.green,onClick:()=>this.toggleOpenNow()},
      {key:'new',label:'Haven’t Been',on:s.hideVisited,col:'',n:s.places.filter(p=>!p.visited).length,onClick:()=>this.setState({hideVisited:!s.hideVisited})}];
    const feedCatChips=s.cats.filter(c=>s.places.some(p=>p.cat===c.id)).map(c=>({key:c.id,label:c.name,on:s.exCats.includes(c.id),col:c.color,n:s.places.filter(p=>p.cat===c.id).length,onClick:()=>this.toggle('exCats',c.id)}));
    const feedSumm=[s.openNow?'Open Now':'',s.hideVisited?'Haven’t Been':'',s.exCats.length>1?s.exCats.length+' Categories':s.exCats.length?catOf(s.exCats[0]).name:'',s.exAreas.length>1?s.exAreas.length+' Areas':s.exAreas[0]||'',s.exPrices.length?[...s.exPrices].sort().map(i=>PRICES[i-1]).join(' '):''].filter(Boolean);
    const feedFilterN=(s.openNow?1:0)+(s.hideVisited?1:0)+s.exCats.length+s.exAreas.length+s.exPrices.length;
    const catCount={};l.ex.forEach(p=>{catCount[p.cat]=(catCount[p.cat]||0)+1;});
    const exBar=Object.entries(catCount).map(([id,k])=>({col:catOf(id).color,n:k}));
    const exFilterN=s.exAreas.length+s.exPrices.length+(s.hideVisited?1:0)+(s.openNow?1:0);
    const sp=s.places.find(p=>p.id===s.selId);const at=this.atLoc(sp);let sel={};
    if(sp){const c=catOf(sp.cat),src=SRC[sp.source]||SRC.manual,hasUrl=!!sp.url,ip=inPlan(sp.id);let ns=window.NJS&&inRing([at.lat,at.lng],NJS.area)?null:nearSt([at.lat,at.lng],1,2,true)[0];
      // Outside the subway's reach: the nearest regional rail, PATH or light rail station, with the walk or a short drive to it.
      if(!ns&&CUR.state){const r=nearRail([at.lat,at.lng],15)[0];if(r){const lm=lastMile(r.s.c,[at.lat,at.lng]);ns={s:{n:r.s.n+(lm.k==='car'?' · Drive':''),r:[],c:r.s.c},rb:[railBul(r.s.l)],min:lm.min};}}
      sel={name:sp.name,catName:c.name,catBg:c.color,catFg:fgFor(c.color),area:at.area,note:sp.note,hasNote:!!sp.note,noteTwice:noteRepeats(sp),ev:evInfo(sp),friend:this.friendScore(sp),order:sp.order||[],hasOrder:!!(sp.order&&sp.order.length),orderWord:getWord(c),orderBusy:s.orderBusy===sp.id,orderNone:!(sp.order&&sp.order.length)&&(isSight(c)||!!(sp.orderChk&&Date.now()-sp.orderChk.t<ORDER_TTL)),hasUrl,srcBg:src.bg,openLabel:'Open '+src.label,
        hasStation:!!ns,stName:ns?ns.s.n:'',stRoutes:ns?(ns.rb||ns.s.r.slice(0,6).map(bullet)):[],stWalk:ns?fmtMin(ns.min!=null?ns.min:walkMin([at.lat,at.lng],ns.s.c))+' Walk':'',
        cols:hasUrl?'1fr 1fr 1fr':'1fr 1fr',visBg:sp.visited?C.green:'#fff',visFg:sp.visited?'#fff':C.green,visLabel:sp.visited?'Been Here ✓':'Mark Visited',
        planBg:ip?C.blue:'#fff',planFg:ip?'#fff':C.blue,planLabel:ip?'In Plan ✓':'+ Plan',hasPrice:!!sp.price,price:PRICES[(sp.price||1)-1],priceHint:sp.price?PRICE_HINT[sp.price-1].replace(' A Person','/Person'):'',
        srcBadge:hasUrl?'Saved from '+src.label:'',catEmoji:emo(c),catColor:c.color,img:placeImg(sp),ownPhoto:!!sp.photo,photoBusy:s.spotPhotoBusy,
        onPhoto:e=>{const f=e.target.files&&e.target.files[0];e.target.value='';this.pickSpotPhoto(sp.id,f);},removePhoto:()=>this.removeSpotPhoto(sp.id),
        verdict:sp.visited&&VERDICTS[sp.verdict]?sp.verdict:'',
        // Friends Say: friends who have this spot, with their verdict when they gave one.
        // "Who Came With You?" under How Was It: tap friends who were there; the feed says "went with" them.
        withFriends:(()=>{const fr=((s.frState||{}).friends)||[];if(s.auth!=='signedIn'||!sp.visited||!fr.length)return null;const on=new Set((sp.with||[]).map(w=>w.id));
          return fr.map(f=>({id:f.id,name:frFirst(f.name||f.username),initial:((f.name||f.username||'?').trim()[0]||'?').toUpperCase(),bg:frCol(f.id),src:window.NYCSync&&NYCSync.avatarUrl?NYCSync.avatarUrl(f.id,0):null,on:on.has(f.id),
            toggle:()=>this.setState(st=>({places:st.places.map(p=>{if(p.id!==sp.id)return p;const w=(p.with||[]).filter(x=>x.id!==f.id);if(!on.has(f.id))w.push({id:f.id,n:frFirst(f.name||f.username)});return{...p,with:w};})}))})).sort((a,b)=>(b.on?1:0)-(a.on?1:0));})(),
        friendsSay:(()=>{if(!this.frOnSpot||s.auth!=='signedIn')return null;const l=this.frOnSpot(sp);if(!l.length)return null;
          const ppl=l.map(x=>({id:x.f.id,name:frFirst(x.f.name||x.f.username),initial:String(x.f.name||x.f.username||'?')[0].toUpperCase(),bg:frCol(x.f.id),src:window.NYCSync&&NYCSync.avatarUrl?NYCSync.avatarUrl(x.f.id,0):null,v:x.p.v||'',been:!!x.p.been}));
          const top=ppl.find(x=>x.v)||ppl.find(x=>x.been)||ppl[0],more=ppl.length-1;
          const line=top.v?top.name+' '+{loved:'Loved It',fine:'Thought It Was Fine',skip:'Says Skip It'}[top.v]:top.been?top.name+' Has Been':top.name+' Saved It';
          const tp=(l.find(x=>x.f.id===top.id)||{}).p;return {ppl:ppl.slice(0,4),v:top.v,line:more>0?line+' · +'+more:line,open:()=>tp?this.frOpenSpot(top.id,tp,!!tp.been):this.setState({frOpen:true,frProfile:top.id,frProfTab:'saved'})};})()};
      {const site=sp.reserve?bookSite(sp.reserve):'',chk=sp.reserveChk&&Date.now()-sp.reserveChk.t<BOOK_TTL?sp.reserveChk.r:'',busy=s.bookBusy===sp.id;
        sel.showReserve=!!(sp.reserve||this.priced(sp.cat));sel.reserveSaved=!!sp.reserve;sel.reserveBusy=busy;sel.reserveMuted=!sp.reserve&&!!chk&&!busy;
        sel.reserveLabel=sp.reserve?(site==='Website'?'Book on Their Website':'Book on '+site):busy?'Finding Their Booking Page…':chk==='walkin'?'Walk-In Only':chk==='notfound'?'No Online Booking Found':'Find Their Booking Page';
        sel.reserveSub=sp.reserve?'':chk==='walkin'?'Google Lists It as Not Taking Reservations.':chk==='notfound'?'They May Take Bookings by Phone.':'';
        sel.reserveRetry=!sp.reserve&&!!chk&&!busy;}
      {const me=NYCSync.currentUser&&NYCSync.currentUser(),rk=(s.reviews[sp.id]||{}).key,rl=rk&&s.reviews[rk]?s.reviews[rk].list:null;
        sel.revShow=s.auth==='signedIn'&&!this._revOff&&!(s.reviews[sp.id]||{}).none;sel.revLoading=sel.revShow&&!rl;
        if(sel.revShow&&!rk&&!(this._revQ&&this._revQ[sp.id])){(this._revQ=this._revQ||{})[sp.id]=1;setTimeout(()=>this.loadReviews(sp),0);}
        if(rl){const n=rl.length,avg=n?rl.reduce((a,r)=>a+r.stars,0)/n:0,mine=rl.find(r=>me&&r.user_id===me.id);
          Object.assign(sel,{revN:n,revAvg:n?(Math.round(avg*10)/10).toFixed(1):'',revStars:Math.round(avg),revMine:!!mine,revLabel:mine?'Edit Your Review':'Write a Review',
            revList:rl.map(r=>({key:r.id,name:me&&r.user_id===me.id?'You':(r.name||'Someone'),initial:(r.name||'?')[0].toUpperCase(),stars:r.stars,body:r.body,photo:r.photo,isMine:!!(me&&r.user_id===me.id),
              ago:new Date(r.updated_at||r.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:new Date(r.updated_at||r.created_at).getFullYear()===new Date().getFullYear()?undefined:'numeric'}),
              menuOpen:s.reviewMenu===r.id,onMenu:()=>this.setState({reviewMenu:s.reviewMenu===r.id?null:r.id}),onReport:()=>this.reportReview(r,sp),onBlock:()=>this.blockReviewer(r,sp)}))});}
        sel.onWriteReview=()=>this.openReview(sp);}
      {const oi=openInfo(at);sel.hours=oi?oi.label:'';sel.phone=at.hours&&at.hours.ph||'';sel.tel=at.hours&&at.hours.tel?'tel:'+at.hours.tel:'';sel.hoursCol=oi?(oi.open?(oi.soon?'#FF6B1A':C.green):'#E8242C'):'';
        // Look up the hours the first time a spot is opened (in the background; the card updates when they arrive).
        if(needHours(sp)&&!(this._hq&&this._hq.has(sp.id)))setTimeout(()=>this.fetchHours([sp.id]),0);}
      // Every location of a place with several: the one you saved first, then the closest.
      {const more=this.locsOf(sp);if(more.length){const ref=s.here||(s.home?[s.home.lat,s.home.lng]:[sp.lat,sp.lng]),rows=[{i:null,area:sp.area,address:sp.address||''},...more.sort((a,b)=>km(ref,[a.lat,a.lng])-km(ref,[b.lat,b.lng]))],n={};rows.forEach(r=>{n[r.area]=(n[r.area]||0)+1;});
        const cur=s.selLoc&&s.selLoc.id===sp.id?s.selLoc.i:null;
        sel.locs={title:rows.length+' Locations',address:at.address||'',rows:rows.map(r=>({key:r.i==null?'main':r.i,on:r.i===cur,label:(n[r.area]>1&&r.address)||r.area||r.address,address:r.address,go:()=>this.pickLoc(sp,r.i,s.tab==='map'?60:0)}))};}}
      if(s.home&&reach([s.home.lat,s.home.lng],[at.lat,at.lng])){const e=estimate([s.home.lat,s.home.lng],[at.lat,at.lng]),bo=bestOf(e),sub=bo.mode==='subway'?e.subway:null;
        const xf=sub?sub.legs.filter(x=>x.k==='xfer').length:0;
        sel.homeMin=Math.max(1,Math.round(bo.min));sel.homeMode=bo.mode==='subway'?'transit':bo.mode;sel.homeModeLabel=bo.mode==='walk'?'Walk':bo.mode==='drive'?'Drive':bo.mode==='rail'?'Train':CUR.id==='nyc'?'Subway':'Transit';sel.homeHow=sub?(xf?xf+(xf>1?' Transfers':' Transfer'):'No Transfers'):bo.mode==='rail'?'Train':bo.mode==='drive'?'Drive':'Walk';}}
    // route
    const rd=this.routeData();let routeOpts=[],routeMsg='',routeNeedsHome=false;
    if(rd){if(!rd.a){if(s.routeMode==='home'){routeMsg='Save Your Home Once and Every Route Can Start There.';routeNeedsHome=true;}
        else if(s.routeMode==='here')routeMsg=s.locating?'Finding You…':s.hereFailed?'Location Isn’t Coming Through. Tap Where I Am on the Map, or Start from Home.':'Tap My Location to Share Where You Are.';
        else if(s.routeMode==='spot')routeMsg='Pick a Saved Spot to Start From.';}
      else if(rd.far)routeMsg='That Start Point Is Outside '+CUR.short+'. Try Home or Somewhere Closer.';
      else{const aStr=rd.a.join(','),bStr=placeQ(rd.d),pick=Math.min(s.routePick,rd.opts.length-1);
        routeOpts=rd.opts.map((o,i)=>{const on=i===pick;
          const steps=o.mode==='walk'?[{text:'Walk '+mi(o.km)+' to '+rd.d.name,min:fmtMin(o.min),walkDisp:'block',xferDisp:'none',bullets:[]}]:
            o.mode==='drive'?[{text:'Drive or Taxi '+mi(o.km)+' to '+rd.d.name,min:fmtMin(o.min),walkDisp:'none',xferDisp:'none',bullets:[CAR]}]:
            o.legs.map(lg=>lg.k==='walk'?{text:lg.to?'Walk to '+lg.to.n:'Walk to '+rd.d.name,min:fmtMin(lg.min),walkDisp:'block',xferDisp:'none',bullets:[]}:
              lg.k==='car'?{text:'Drive or Taxi to '+rd.d.name,min:fmtMin(lg.min),walkDisp:'none',xferDisp:'none',bullets:[CAR]}:
              lg.k==='xfer'?{text:'Transfer at '+lg.at.n,min:fmtMin(lg.min),walkDisp:'none',xferDisp:'block',bullets:[]}:
              {text:lg.line?lg.line+' to '+lg.to.n:'Ride to '+lg.to.n,min:fmtMin(lg.min),walkDisp:'none',xferDisp:'none',bullets:lg.bul||lg.r.slice(0,4).map(bullet)});
          const gm=o.mode==='walk'?'walking':o.mode==='drive'?'driving':'transit';
          return {title:o.mode==='walk'?'Walk':o.mode==='drive'?'Drive':o.mode==='rail'?'Train':CUR.id==='nyc'?'Subway':'Transit',mins:'~'+fmtMin(o.min),color:o.mode==='walk'?C.navy:o.mode==='drive'?C.orange:C.blue,best:rd.opts.length>1&&o.min===Math.min(...rd.opts.map(x=>x.min)),border:on?C.navy:'transparent',steps,
            onPick:()=>this.setState({routePick:i}),gLabel:o.mode==='walk'?'Walking Route in Maps ↗':o.mode==='drive'?'Driving Route in Maps ↗':o.mode==='rail'?'Train Times in Maps ↗':'Exact Transit Times in Maps ↗',
            onGoogle:e=>{e.stopPropagation();this.openMaps({title:'Open This Route In',...mapsDir(aStr,[bStr],gm)});}};});}}
    const originChips=[chip(s.routeMode==='here',s.locating?'Finding You…':'My Location',()=>{this.setState({routeMode:'here',routePick:0});if(!s.here)this.locate();}),
      chip(s.routeMode==='home',s.home?'Home':'Home (Set It)',()=>this.setState({routeMode:'home',routePick:0})),
      chip(s.routeMode==='other'||s.routeMode==='spot','Somewhere Else',()=>this.setState({routeMode:'other',routePick:0}))];
    // plan
    const stops=this.planStops(),pStart=this.planStartPt();let total=0,walkTot=0,subTot=0;
    const planRows=stops.map((p,i)=>{const c=catOf(p.cat),from=i===0?pStart:[stops[i-1].lat,stops[i-1].lng];let hasLeg=false,legText='',legBullets=[],legOpen=null,legMin=0,legWalk=false;
      if(from&&reach(from,[p.lat,p.lng])){hasLeg=true;const e=estimate(from,[p.lat,p.lng]),bo=bestOf(e,true);
        if(bo.mode==='subway'){legMin=e.subway.min;total+=e.subway.min;subTot+=e.subway.min;legText='Subway · ~'+fmtMin(e.subway.min);legBullets=[...new Set(e.subway.legs.filter(x=>x.k==='ride').flatMap(x=>x.r.slice(0,2)))].slice(0,4).map(bullet);}
        else if(bo.mode==='drive'){legMin=e.drive.min;total+=e.drive.min;subTot+=e.drive.min;legText='Drive · ~'+fmtMin(e.drive.min)+' · '+mi(e.drive.km);legBullets=[CAR];}
        else{legMin=e.walk.min;legWalk=true;total+=e.walk.min;walkTot+=e.walk.min;legText='Walk · ~'+fmtMin(e.walk.min)+' · '+mi(e.walk.km);}
        legOpen=()=>this.openMaps({title:'Open This Leg In',...mapsDir(from.join(','),[placeQ(p)],bo.mode==='subway'?'transit':bo.mode==='drive'?'driving':'walking')});}
      return {id:p.id,catEmoji:emo(c),legMin,legWalk,num:i+1,img:placeImg(p),name:p.name,catName:c.name,catBg:c.color,catFg:fgFor(c.color),area:p.area,hasLeg,legText,legBullets,legOpen,
        onClick:()=>{this.setState({tab:'map',selId:p.id});setTimeout(()=>this.maps&&this.maps.main.map.flyTo([p.lat,p.lng],15.5,{duration:.6}),120);},
        up:e=>{e.stopPropagation();this.move(i,-1);},down:e=>{e.stopPropagation();this.move(i,1);},remove:e=>{e.stopPropagation();this.togglePlan(p.id);},
        upOp:i===0?.3:1,downOp:i===stops.length-1?.3:1};});
    // Timeline clock: leave at plan.leave, stay plan.stay[id] minutes (45 by default) at each stop.
    const STAYS=[15,30,45,60,90,120,180],toMin=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?+m[1]*60+ +m[2]:600;};
    const clock=m=>{m=Math.round(m)%1440;const h=Math.floor(m/60),mm=m%60;return (h%12||12)+':'+String(mm).padStart(2,'0')+(h<12?' AM':' PM');};
    let tNow=toMin(s.plan.leave||'10:00');const leaveClock=clock(tNow);
    planRows.forEach(r=>{tNow+=r.hasLeg?r.legMin:0;r.time=clock(tNow);const st=(s.plan.stay||{})[r.id]||45;r.stay=st;r.stayLbl=st<60?st+' MIN':(st/60)+(st===60?' HR':' HRS');
      r.cycleStay=e=>{e.stopPropagation();const nx=STAYS[(STAYS.indexOf(st)+1)%STAYS.length];this.setState(x=>({plan:{...x.plan,stay:{...(x.plan.stay||{}),[r.id]:nx}}}));};tNow+=st;});
    let backMin=0,backBul=[],backWalk=false;
    if(s.plan.start==='home'&&s.home&&stops.length){const last=stops[stops.length-1],a=[last.lat,last.lng],h=[s.home.lat,s.home.lng];
      if(reach(a,h)){const e=estimate(a,h),bo=bestOf(e,true);backMin=bo.min;backWalk=bo.mode==='walk';backBul=bo.mode==='subway'?[...new Set(e.subway.legs.filter(x=>x.k==='ride').flatMap(x=>x.r.slice(0,2)))].slice(0,4).map(bullet):bo.mode==='drive'?[CAR]:[];}}
    const endClock=clock(tNow+backMin);
    const ps=s.plan.start;const planStartMsg=(ps==='home'&&!s.home)||(ps==='here'&&!s.here);
    const placingTitle=s.placing==='home'?'Tap Where You Live':s.placing==='here'?'Tap Where You Are Now':'Tap to Drop Your Pin';
    let locTitle='',locSub='';if(s.here&&s.tab==='map'&&!s.placing&&!s.routeFor&&!s.selId){const hd=hoodAt(s.here);let nb=null;s.places.forEach(p=>{const d=km(s.here,[p.lat,p.lng]);if(!nb||d<nb.d)nb={p,d};});
      locTitle=(s.hereManual?'You Set Your Spot':'You\u2019re Here')+(hd?' · '+hd:'')+(s.hereAcc>60?' · ±'+Math.round(s.hereAcc*3.28)+' Ft':'');
      locSub=nb?(nb.d<60?'Closest Saved: '+nb.p.name+' · '+fmtMin(walkMin(s.here,[nb.p.lat,nb.p.lng]))+' Walk':'Your Saved Spots Are Back in NYC.'):'';}
    const fsrc=detect(f.url.trim()),hasPin=f.lat!=null,tabC=t=>s.tab===t?C.blue:'#3A4470',tabD=t=>s.tab===t?C.yellow:'transparent';
    return {
      mapDisplay:(s.tab==='map'||s.desk)?'block':'none',desk:s.desk,
      deskSpots:s.desk?l.main.map(p=>{const c=catOf(p.cat);return {id:p.id,name:p.name,sub:[p.area,c.name,this.priced(p.cat)&&p.price?PRICES[p.price-1]:''].filter(Boolean).join(' · '),img:placeImg(p),col:c.color,fg:fgFor(c.color),emoji:emo(c),dish:(p.order||[])[0]||'',visited:p.visited,inPlan:s.plan.ids.includes(p.id),sel:p.id===s.selId,
        onClick:()=>{this.setState({selId:p.id,confirmDel:false,routeFor:null});setTimeout(()=>this.maps&&this.maps.main.map.flyTo([p.lat,p.lng],Math.max(15,this.maps.main.map.getZoom()),{duration:.6}),60);}};}):[],exDisplay:s.tab==='explore'?'block':'none',planDisplay:s.tab==='plan'?'block':'none',
      exPickDisplay:s.exStage==='pick'?'block':'none',exResDisplay:s.exStage==='results'?'flex':'none',exListDisplay:s.exView==='list'?'flex':'none',exMapVis:s.exView==='map'?'visible':'hidden',
      mainMapRef:this.mainMapRef,exMapRef:this.exMapRef,planMapRef:this.planMapRef,
      statsText:`${s.places.length} ${s.places.length===1?'Spot':'Spots'} · ${vis} Visited`,mapChips,exTiles,exBoroughs,
      subBtnBg:s.showSubway?C.navy:'#fff',subBtnFg:s.showSubway?'#fff':C.navy,toggleSubway:()=>this.setState({showSubway:!s.showSubway}),
      layersOpen:s.layersOpen,layersOn:s.showSubway||(s.showBus&&CUR.layers.includes('bus'))||(s.showBike&&!!CUR.bike)||(s.showTram&&!!CUR.tram)||(s.showFerry&&!!CUR.ferry),toggleLayers:()=>this.setState({layersOpen:!s.layersOpen}),closeLayers:()=>this.setState({layersOpen:false}),
      cityShort:CUR.short,cityName:CUR.name,cityEmoji:CUR.emoji,isNyc:CUR.id==='nyc',cityOpen:s.cityOpen,openCity:()=>{this.setState({cityOpen:true,layersOpen:false});this.loadCityCounts();},closeCity:()=>this.setState({cityOpen:false}),
      cityRows:CITY_ORDER.map(k=>{const c=CITIES[k],n=k===CUR.id?s.places.length:(s.otherPlaces||[]).filter(p=>cityOf(p)===k).length;
        return {id:k,name:c.name,short:c.short,emoji:c.emoji,transit:c.transit,count:n,on:k===CUR.id,onClick:()=>this.setCity(k)};}),
      // Pick A City: US cities grouped by state (open maps and Coming Soon ones together), then the rest of the world.
      cityGroups:(()=>{const n=k=>k===CUR.id?s.places.length:(s.otherPlaces||[]).filter(p=>cityOf(p)===k).length;
        const row=k=>{const c=CITIES[k],cc=s.cityCounts[k]||{},cnt=n(k);return {id:k,name:c.name,short:c.short,emoji:c.emoji,soon:!!c.status,count:cnt,on:k===CUR.id,
          sub:c.status?['Coming Soon',cnt?cnt+(cnt===1?' Spot':' Spots'):'',cc.n?cc.n+' Want It':''].filter(Boolean).join(' · '):cnt+(cnt===1?' Spot':' Spots')+' · '+c.transit,
          voted:!!s.cityVotes[k],vote:()=>this.voteCity(k),onClick:()=>this.setCity(k)};};
        const by={};ALL_CITIES.filter(k=>k!=='else'&&CITIES[k].st).forEach(k=>{const g=CITIES[k].stName;(by[g]=by[g]||[]).push(k);});
        // States with an open map first, then the ones you have spots in, then A to Z.
        const open=g=>by[g].some(k=>!isSoon(k)),mine=g=>by[g].reduce((t,k)=>t+n(k),0);
        const us=Object.keys(by).sort((a,b)=>(open(b)-open(a))||(mine(b)-mine(a))||a.localeCompare(b)).map(g=>({label:g,rows:by[g].sort((a,b)=>(isSoon(a)-isSoon(b))||CITIES[a].name.localeCompare(CITIES[b].name)).map(row)}));
        const wb={};ALL_CITIES.filter(k=>CITIES[k].country).forEach(k=>{const g=CITIES[k].country;(wb[g]=wb[g]||[]).push(k);});// one group per country, like the US states
        const world=Object.keys(wb).sort((a,b)=>a.localeCompare(b)).map(g=>({label:g,rows:wb[g].map(row)}));
        return [{label:'United States',big:true},...us,{label:'Around the World',big:true},...world,...(n('else')||CUR.id==='else'?[{label:'Everywhere Else',rows:[row('else')]}]:[])];})(),
      soonCard:isSoon(CUR)?(()=>{const cc=s.cityCounts[CUR.id]||{},voted=!!s.cityVotes[CUR.id];
        return CUR.id==='else'?{emoji:CUR.emoji,title:'Somewhere Else',sub:'Spots Outside Our Cities Wait Here.\nEvery One Counts Toward Picking the Next City.'}
          :{emoji:CUR.emoji,title:CUR.short+' Is Coming Soon',sub:'Your Spots Here Are Saved.\nTransit and Travel Times Arrive When It Opens.',voted,count:cc.n||0,
            btn:voted?'You Voted':'Vote to Open',vote:()=>this.voteCity(CUR.id)};})():null,
      hasLayers:!isSoon(CUR),
      layerRows:(()=>{const lr=(key,label,sub,on,stv,col,onClick)=>({key,label,sub:on&&stv==='loading'?'Loading…':on&&stv==='error'?'Not Available Right Now':sub,on,col,onClick});
        const rows=[{key:'sub',label:CUR.id==='nyc'?'Subway':CUR.transit,sub:CUR.layerSub,on:s.showSubway,col:CUR.id==='nyc'?'#EE352E':CUR.id==='sg'?'#D42E12':CUR.id==='hk'?'#ED1D24':CUR.id==='nys'?'#0039A6':CUR.id==='nj'?'#003DA5':CUR.id==='bos'?'#DA291C':CUR.id==='dc'?'#BF0D3E':CUR.id==='sf'?'#0099D8':CUR.id==='ham'||CUR.id==='bur'?'#00853F':CUR.id==='ldn'?'#DC241F':CUR.id==='tyo'?'#80C342':CUR.id==='tpe'?'#0070BD':'#DA251D',onClick:()=>this.setState({showSubway:!s.showSubway})}];
        CUR.layers.forEach(k=>{
          if(k==='bus')rows.push(lr('bus','Bus Routes',CUR.busSub,s.showBus,s.busState,'#006CB7',()=>this.setState({showBus:!s.showBus,busState:s.busState==='error'?'':s.busState})));
          if(k==='tram')rows.push(lr('tram',CUR.tram.label,CUR.tram.sub,s.showTram,s.tramState,CUR.tram.col,()=>this.setState({showTram:!s.showTram,tramState:s.tramState==='error'?'':s.tramState})));
          if(k==='ferry')rows.push(lr('ferry',CUR.ferry.label,CUR.ferry.sub,s.showFerry,s.ferryState,CUR.ferry.col,()=>this.setState({showFerry:!s.showFerry,ferryState:s.ferryState==='error'?'':s.ferryState})));
          if(k==='bike')rows.push(lr('bike',CUR.bike.name,'Docks with Live Bike Counts',s.showBike,s.bikeState,'#0A6FD6',()=>this.setState({showBike:!s.showBike,bikeState:s.bikeState==='error'?'':s.bikeState})));});
        return rows;})(),
      layersNote:{nyc:'Bus Routes: MTA via data.ny.gov · Citi Bike Live Data',sg:'Routes & Stations: OpenStreetMap Contributors',hk:'Routes & Stations: OpenStreetMap Contributors',to:'Routes: OpenStreetMap · Bike Share Toronto live data'}[CUR.id],
      avatarSrc:s.auth==='signedIn'&&s.avatarV&&window.NYCSync&&NYCSync.currentUser()?NYCSync.avatarUrl(NYCSync.currentUser().id,s.avatarV):null,
      avatarInitial:((window.NYCSync&&NYCSync.displayName())||s.syncEmail||'?').trim().charAt(0).toUpperCase()||'?',
      avatarBusy:s.avatarBusy,avatarMsg:s.avatarMsg,hasAvatar:!!s.avatarV,
      onAvatarFile:e=>{const f=e.target.files&&e.target.files[0];e.target.value='';this.pickAvatar(f);},removeAvatar:()=>this.removeAvatar(),
      locateMe:()=>{this.setState({tab:'map',selId:null,routeFor:null});if(s.here&&!s.locating&&this.maps&&!s.locFail){this.maps.main.map.flyTo(s.here,16,{duration:.6});}this.locate(ll=>this.maps&&this.maps.main.map.flyTo(ll,16,{duration:.7}));},
      locBg:s.locating?C.yellow:s.here?C.blue:'#fff',locFg:s.here&&!s.locating?'#fff':C.navy,
      locLine:!!locTitle,locTitle,locSub,locFailOpen:!!s.locFail&&s.tab==='map'&&!s.placing,locFailMsg:s.locFail||'',closeLocFail:()=>this.setState({locFail:null}),
      setHereOnMap:()=>{this.setState({locFail:null});this.startPlacing('here');},
      placing:!!s.placing,placingTitle,cancelPlacing:()=>{const ret=s.placingReturn;this.setState({placing:false,...(s.placing==='spot'?{addOpen:true}:{}),...(ret==='plan'?{tab:'plan'}:{}),...(ret&&ret.startsWith('route:')?{routeFor:ret.slice(6)}:{})});},
      clearCats:()=>this.setState({exCats:[]}),clearAreas:()=>this.setState({exAreas:[]}),clearCatsLabel:s.exCats.length?'Clear':'',clearAreasLabel:s.exAreas.length?'Clear':'',
      hvTrack:s.hideVisited?C.green:'#CFCBDA',hvKnob:s.hideVisited?'20px':'0px',toggleHideVisited:()=>this.setState({hideVisited:!s.hideVisited}),
      exTitleA:'Where We',exTitleB:new Date().getHours()>=17||new Date().getHours()<4?'Going Tonight?':'Going Today?',
      exGreeting:(()=>{const now=cityNow(CUR.id),open=s.places.filter(p=>{const o=openInfo(p,now);return o&&o.open;}),known=s.places.some(p=>p.hours&&!p.hours.none);
        const ref=s.here||(s.home?[s.home.lat,s.home.lng]:null),near=ref?[...(known?open:s.places)].filter(p=>reach(ref,[p.lat,p.lng])).map(p=>({p,m:bestOf(estimate(ref,[p.lat,p.lng])).min})).sort((a,b)=>a.m-b.m)[0]:null;
        if(!s.places.length)return {lead:'Your Map Is Empty, Bestie.',bold:'',tail:'',next:'Save a Spot You Saw Online and I’ll Take It from There!'};
        const far=near?near.p.name+' Is Only '+Math.max(1,Math.round(near.m))+' Min Away!':'';
        if(known&&open.length)return {lead:'Okay Bestie, ',bold:open.length+(open.length===1?' Spot Is':' Spots Are')+' Open Now',tail:'.',next:far||'Type a Vibe and I’ll Find It.'};
        return {lead:'You’ve Got ',bold:s.places.length+(s.places.length===1?' Spot':' Spots')+' Saved',tail:'.',next:far||'Type a Vibe and I’ll Find It.'};})(),
      exVibes:[['Something Cozy','something cozy'],['Cheap Eats','Cheap Eats Under $20'],['Date Night','date night'],['Surprise Me','']].map(([l,q])=>({label:l,hot:!q,
        onClick:()=>{if(!q){this.setState(st=>({exQuery:'',vibe:null,deckSeed:st.deckSeed+1,deck:{key:'',pos:0}}));this.toast('Shuffled. Trust Me on This One.');return;}
          this.setState({exQuery:q},()=>this.runVibe());}})),openNow:s.openNow,openNowLabel:s.openNow&&s.hoursBusy?'CHECKING…':'OPEN NOW',toggleOpenNow:()=>this.toggleOpenNow(),
      vibeOn:!!vb,vibeBusy:s.vibeBusy,vibeMsg:s.vibeMsg,runVibe:()=>this.runVibe(),clearVibe:()=>this.setState({vibe:null,vibeMsg:''}),
      showVibe:!vb&&s.exQuery.trim().length>=2&&(s.exQuery.trim().split(/\s+/).length>=2||!l.ex.length),vibeQ:s.exQuery.trim(),
      showBtnLabel:n?`Show ${n} ${n===1?'Place':'Places'} →`:'No Matches Yet',showBtnBg:n?C.orange:'#A9ADC2',
      showResults:()=>n&&this.setState({exStage:'results',selId:null}),backToPick:()=>this.setState({exStage:'pick',selId:null}),
      addAllToPlan:()=>{this.setState(st=>({plan:{...st.plan,ids:[...st.plan.ids,...l.ex.map(p=>p.id).filter(id=>!st.plan.ids.includes(id))]}}));this.toast(n+' Spots in Your Plan');},
      exTitle,exSub:`${areaTxt} · ${n} ${n===1?'Place':'Places'}`,
      exView:s.exView,exCount:n,exSaved:s.places.length,exHoods:new Set(l.ex.map(p=>p.area)).size,exBar,exFilterN,exFiltersOpen:s.exFilters,hideVisited:s.hideVisited,
      exPriceLbl:s.exPrices.length?[...s.exPrices].sort().map(i=>PRICES[i-1]).join(' · '):'ANY $',
      exQuery:s.exQuery,onExQuery:e=>this.setState({exQuery:e.target.value}),clearExQuery:()=>this.setState({exQuery:''}),
      toggleExFilters:()=>this.setState({exFilters:!s.exFilters}),closeExFilters:()=>this.setState({exFilters:false}),
      clearExAll:()=>this.setState({exCats:[],exAreas:[],exPrices:[],hideVisited:false,openNow:false,exQuery:'',vibe:null,vibeMsg:''}),
      feedItems,feedKey:this.deckKeyNow(),feedCats,feedWhen,feedMenu:s.feedMenu,
      feedCatLabel:s.exCats.length>1?s.exCats.length+' Categories':oneCat?oneCat.name:'All Spots',
      feedWhenLabel:s.openNow&&s.hideVisited?'Open · New':s.openNow?(s.hoursBusy?'Checking…':'Open Now'):s.hideVisited?'Haven’t Been':'Anytime',
      feedWhenOn:s.openNow||s.hideVisited,feedCatOn:!!s.exCats.length,feedSearchN:s.exAreas.length+s.exPrices.length+(s.exQuery.trim()?1:0)+(vb?1:0),
      openFeedMenu:k=>this.setState({feedMenu:s.feedMenu===k?'':k,exFilters:false}),closeFeedMenu:()=>this.setState({feedMenu:''}),
      openFeedSearch:()=>this.setState({exFilters:true,feedMenu:''}),
      feedWhenChips,feedCatChips,feedFilterN,deckPos:dpos,
      feedLine:(vb?'✨ ':'')+n+(n===1?' Match':' Matches')+(feedSumm.length?' · '+feedSumm.join(' · '):''),deckFirst:dpos===0,
      feedCount:(vb?'✨ ':'')+n+(n===1?' MATCH':' MATCHES')+(feedSumm.length?' · '+feedSumm.join(' · ').toUpperCase():''),
      deckGrab:{onDown:e=>this.deckDown(e),onMove:e=>this.deckMove(e),onCancel:()=>{this._dg=null;this.setState({deckDx:0});}},deckUp:id=>this.deckUp(id),
      deckCards,deckDx:s.deckDx,deckFly:s.deckFly,deckDone:!!n&&dpos>=n,deckEmpty:!n,deckTotal:String(n).padStart(2,'0'),
      deckSkip:()=>this.deckAct('skip'),deckPlan:()=>this.deckAct('plan'),deckOpen:()=>{const p=this.deckList()[this.deckPos()];if(p)this.setState({selId:p.id,confirmDel:false});},deckShuffle:()=>this.setState({deckSeed:s.deckSeed+1,deckDx:0,deckFly:''}),
      listTabBg:s.exView==='list'?'#FFFFFF':'transparent',listTabFg:s.exView==='list'?C.blue:'#fff',mapTabBg:s.exView==='map'?'#FFFFFF':'transparent',mapTabFg:s.exView==='map'?C.blue:'#fff',
      viewList:()=>this.setState({exView:'list'}),viewMap:()=>this.setState({exView:'map'}),resultCards,noResults:!n,
      hasSel:!!sp&&!s.placing&&!s.routeFor,mapChrome:!(sp&&!s.placing&&!s.routeFor)&&!(s.routeFor&&!s.placing),sel,spotCount:s.places.length,visitedCount:s.places.filter(p=>p.visited).length,
      // Nearest saved spot to where you are (only once your location is known), for the card at the bottom of the map.
      // Share-to-save coach: one banner at a time (after a slow save, a copied link, or an empty map). See ShareCoach in view.js.
      shareCoach:(()=>{if(s.auth!=='signedIn'||s.obNeed||obSolo||s.tourOpen)return null;const shut=()=>this.setState({coach:null}),
        how=OB_SHARE?()=>this.setState({coach:null,emptyHide:true,addOpen:false,shareTipDone:false}):null,c=s.coach;
        if(c&&c.kind==='after')return {kind:'after',eyebrow:'Next Time · One Tap',title:'Saw It on TikTok or IG?',line:'Tap Share on the Post, Then Spotted In.',go:how?'Show Me':'',onGo:how,later:'Got It',onLater:shut};
        if(c&&c.kind==='clip')return {kind:'clip',eyebrow:'Copied a Link?',title:'Save It to Your Map',line:'We’ll Read the Post and Pin the Spot.',go:'Save It',onGo:()=>this.clipTake(),later:'Not Now',onLater:shut};
        if(s.emptyReady&&!s.emptyHide&&!s.places.length&&!(s.otherPlaces||[]).length&&s.tab==='map'&&!s.addOpen&&!s.placing&&!s.nudge&&!s.selId)
          return NATIVE?{kind:'empty',eyebrow:'Your Map Is Empty',title:'Start with a Post You Saved',line:'Tap Share on a TikTok, IG or Threads Post, Then Spotted In.',go:how?'Show Me':'Add a Spot',onGo:how,addGo:!how,later:how?'Add a Spot':'Not Now',addLater:!!how,onLater:()=>this.setState({emptyHide:true})}
            :{kind:'empty',eyebrow:'Your Map Is Empty',title:'Start with a Post You Saved',line:'Paste a TikTok, IG or Threads Link.\nAI Finds the Spot and Pins It.',go:'Add a Spot',addGo:true,later:'Not Now',onLater:()=>this.setState({emptyHide:true})};
        return null;})(),
      // Add A Spot: a reminder at the top that sharing from the app is faster (not for links that came in from the share sheet).
      shareRow:NATIVE&&!s.addTarget&&!f.id&&this._via!=='share',shareRowHow:OB_SHARE?()=>this.setState({addOpen:false,sugg:[],shareTipDone:false}):null,
      nudgeCard:(()=>{const n=s.nudge,p=n&&s.places.find(x=>x.id===n.id);if(!p)return null;const oi=openInfo(p,cityNow(CUR.id)),c=catOf(p.cat);
        return {name:p.name,min:n.min,img:placeImg(p),em:emo(c),col:c.color,
          line:p.order&&p.order.length?'Get the '+p.order[0]+'.':oi?oi.label+'.':'You’ve Been Meaning to Go.',
          onShow:()=>{clearTimeout(this._nt);const i=s.nudge.loc!=null&&(p.locs||[])[s.nudge.loc]?s.nudge.loc:null;this.setState({nudge:null,tab:'map',routeFor:null,acctOpen:false});this.pickLoc(p,i,80);},
          onLater:()=>{clearTimeout(this._nt);this.setState({nudge:null});}};})(),
      pub:{on:!!(s.pubMap&&s.pubMap.live),link:this.pubLink().replace(/^https?:\/\//,''),busy:s.pubState==='busy',missing:s.pubState==='missing',signedIn:s.auth==='signedIn',
        modes:[['all','All Spots'],['been','Been There'],['picked','Hand-Picked']].map(([k,l])=>({key:k,label:l,on:!!(s.pubMap&&s.pubMap.mode===k),onClick:()=>this.setPubMap({mode:k})})),
        picked:(s.pubMap&&s.pubMap.mode==='picked')?[...s.places,...(s.otherPlaces||[])].filter(p=>p.pub).length:0,
        turnOn:()=>this.setPubMap({live:true}),turnOff:()=>this.setPubMap({live:false}),share:()=>this.sharePub(),open:()=>window.open(this.pubLink(),'_blank'),retry:()=>this.loadPubMap()},
      nudgesOn:s.nudgesOn,toggleNudges:()=>this.setNudges(!s.nudgesOn),
      nearest:(()=>{if(!s.here||s.tab!=='map'||s.placing||s.routeFor||s.selId)return null;let best=null,bd=1e9,bi=null;s.places.forEach(p=>{if(p.visited)return;const n=this.nearLoc(p,s.here);if(n.km<bd){bd=n.km;best=p;bi=n.i;}});if(!best||bd>8)return null;
        const c=catOf(best.cat),walk=Math.max(1,Math.round(bd*1.25/4.8*60));return {name:best.name,img:placeImg(best),catName:c.name,col:c.color,fg:fgFor(c.color),em:emo(c),big:walk>99?Math.round(walk/60):walk,unit:walk>99?'hr':'min',
          onClick:()=>this.pickLoc(best,bi,60)};})(),onMapTab:s.tab==='map',delLabel:s.confirmDel?'Tap Again to Delete':'Delete',closeSel:()=>this.setState({selId:null,confirmDel:false}),
      openSource:()=>sp&&window.open(sp.url,'_blank'),
      onReserve:()=>{if(!sp)return;if(sp.reserve){window.open(sp.reserve,'_blank');return;}const chk=sp.reserveChk&&Date.now()-sp.reserveChk.t<BOOK_TTL;if(!chk)this.findBooking(sp.id);},
      retryReserve:()=>sp&&this.findBooking(sp.id),findOrderSel:()=>sp&&this.findOrder(sp.id),openRoute:()=>sp&&this.openRouteFor(sp.id),togglePlanSel:()=>sp&&this.togglePlan(sp.id),
      setVerdict:k=>{if(!sp)return;this.setState(st=>({places:st.places.map(p=>p.id===sp.id?{...p,visited:true,vat:p.vat||Date.now(),verdict:p.verdict===k?'':k}:p)}));},
      toggleVisited:()=>{if(!sp)return;this.setState(st=>({places:st.places.map(p=>p.id===sp.id?{...p,visited:!p.visited,vat:p.visited?null:Date.now()}:p)}));if(!sp.visited)this.toast('Been There, Ate That.');},
      editSel:()=>sp&&this.setState({addOpen:true,addMode:'name',form:{...blank(),id:sp.id,price:sp.price||0,url:sp.url||'',name:sp.name,cat:sp.cat,area:sp.area,address:sp.address||'',note:sp.note||'',order:(sp.order||[]).join(', '),pub:!!sp.pub,fpriv:!!sp.fpriv,evN:(sp.ev&&sp.ev.n)||'',evD1:(sp.ev&&sp.ev.d1)||'',evD2:(sp.ev&&sp.ev.d2)||'',evTm:(sp.ev&&sp.ev.tm)||'',reserve:sp.reserve||'',lat:sp.lat,lng:sp.lng}}),
      deleteSel:()=>{if(!sp)return;if(!s.confirmDel)return this.setState({confirmDel:true});this.setState(st=>({places:st.places.filter(p=>p.id!==sp.id),plan:{...st.plan,ids:st.plan.ids.filter(x=>x!==sp.id)},selId:null,confirmDel:false}));this.toast('Gone. Spot Deleted.');},
      routeOpen:!!rd&&!s.placing,routeMini:!!s.routeMini,routeFull:!!s.routeFull,routeCollapse:()=>this.setState(s.routeFull?{routeFull:false}:{routeMini:true}),routeExpand:()=>this.setState({routeMini:false}),routeGrow:()=>this.setState({routeFull:true,routeMini:false}),routeGrabTap:()=>this.setState({routeFull:!s.routeFull}),routeDest:rd?rd.d.name:'',closeRoute:()=>{const id=s.routeFor;this.setState({routeFor:null,selId:id});},
      originChips,originIsSpot:s.routeMode==='spot',originIsOther:s.routeMode==='other',routeOtherQ:s.routeOtherQ,routeOtherBusy:s.routeOtherBusy,routeOtherMsg:s.routeOtherMsg,
      routeOtherLabel:s.routeOther&&s.routeOther.name,onRouteOtherQ:e=>this.setState({routeOtherQ:e.target.value}),searchRouteOther:e=>{if(e&&e.preventDefault)e.preventDefault();this.searchRouteOther();},
      routeOtherRes:(s.routeOtherRes||[]).map(r=>({...r,on:!!s.routeOther&&s.routeOther.lat===r.lat&&s.routeOther.lng===r.lng,pick:()=>this.setState({routeOther:{name:r.name,lat:r.lat,lng:r.lng},routeOtherRes:[],routeOtherQ:r.name,routePick:0})})),
      clearRouteOther:()=>this.setState({routeOther:null,routeOtherQ:'',routeOtherRes:[],routeOtherMsg:''}),routeSpotVal:s.routeSpot||'',onRouteSpot:e=>this.setState({routeSpot:e.target.value,routePick:0}),
      spotOptions:s.places.filter(p=>p.id!==s.routeFor).map(p=>({id:p.id,name:p.name+' · '+p.area})),
      routeHasMsg:!!routeMsg,routeMsg,routeNeedsHome,routeNeedsHere:!!rd&&!rd.a&&s.routeMode==='here'&&s.hereFailed,setHereRoute:()=>this.startPlacing('here','route:'+s.routeFor),setHome:()=>this.startPlacing('home','route:'+s.routeFor),routeChangeHome:s.routeMode==='home'&&!!s.home,homeArea:s.home?(s.home.area||'Pin on the Map'):'',changeHomePlan:()=>this.startPlacing('home','plan'),changeHomeAcct:()=>{this.setState({acctOpen:false});this.startPlacing('home');},planChangeHome:ps==='home'&&!!s.home,routeOpts,
      planSummary:stops.length?`${stops.length} ${stops.length===1?'Stop':'Stops'} · ~${fmtMin(total)} of Travel`:'Line Up a Few Spots for One Great Day.',
      planStartChips:[chip(ps==='first','First Stop',()=>this.setState(st=>({plan:{...st.plan,start:'first'}}))),
        chip(ps==='home',s.home?'Home':'Home (Set It)',()=>{this.setState(st=>({plan:{...st.plan,start:'home'}}));if(!s.home)this.startPlacing('home','plan');}),
        chip(ps==='here','My Location',()=>{this.setState(st=>({plan:{...st.plan,start:'here'}}));if(!s.here)this.locate();})],
      planStartMsg,planStartMsgText:ps==='home'?'Set Your Home to Start There.':'Waiting for Your Location…',
      autoOrder:()=>this.autoOrder(),openPicker:()=>this.setState({pickerOpen:true}),closePicker:()=>this.setState({pickerOpen:false}),
      planEmpty:!stops.length,planHas:!!stops.length,planRows,planStopsN:stops.length,
      planSheetFull:s.planSheet==='full',planStartOpen:s.planStartOpen,togglePlanStart:()=>this.setState({planStartOpen:!s.planStartOpen}),planEdit:s.planEdit,togglePlanEdit:()=>this.setState({planEdit:!s.planEdit}),togglePlanSheet:()=>this.setPlanSheet(s.planSheet==='full'?'half':'full'),
      planSheetDown:e=>{this._ps={y:e.clientY};try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_){}},
      planSheetUp:e=>{const g=this._ps;this._ps=null;if(!g)return;const dy=e.clientY-g.y;if(dy<-30)this.setPlanSheet('full');else if(dy>30)this.setPlanSheet('half');else this.setPlanSheet(s.planSheet==='full'?'half':'full');},
      planLeave:s.plan.leave||'10:00',onPlanLeave:e=>{const v=e.target.value;if(v)this.setState(x=>({plan:{...x.plan,leave:v}}));},leaveClock,endClock,
      planStartLabel:ps==='home'?(s.home?'Leave Home':'Home (Set It)'):ps==='here'?'Leave from Here':'Start at the First Stop',planFromFirst:ps==='first',
      planEndLabel:backMin?'Back Home':'Done for the Day',planBack:backMin?{min:fmtShort(backMin),walk:backWalk,bullets:backBul}:null,
      planHr:Math.floor(Math.round(total)/60),planMin:Math.round(total)%60,planRide:Math.round(subTot),planWalkMin:Math.round(walkTot),
      startRoute:()=>{const q=stops.map(placeQ);if((pStart?1:0)+q.length>1)this.openMaps({title:'Open Your Day In',...mapsDir(pStart?pStart.join(','):'',q,'transit')});},
      planBig:total?(total<60?String(Math.round(total)):Math.floor(total/60)+':'+String(Math.round(total%60)).padStart(2,'0')):'0',planBigUnit:total<60?'min':'hr',
      planWalk:walkTot?fmtShort(walkTot):'—',planSub:subTot?fmtShort(subTot):'—',clearPlan:()=>this.setState(st=>({plan:{...st.plan,ids:[]}})),planCount:s.plan.ids.length,
      pickerOpen:s.pickerOpen,pickerRows:s.places.map(p=>{const c=catOf(p.cat),ip=inPlan(p.id);return {name:p.name,catName:c.name,catBg:c.color,emoji:emo(c),area:p.area,chk:ip?'✓':'',chkBg:ip?C.orange:'#fff',ring:ip?C.orange:'transparent',
        onClick:()=>this.setState(st=>({plan:{...st.plan,ids:ip?st.plan.ids.filter(x=>x!==p.id):[...st.plan.ids,p.id]}}))};}),
      goMap:()=>this.setState({tab:'map',selId:null,placing:false,routeFor:null,tripSel:null}),goExplore:()=>this.setState({tab:'explore',selId:null,placing:false,routeFor:null,tripSel:null}),goPlan:()=>this.setState({tab:'plan',selId:null,placing:false,routeFor:null,tripSel:null}),
      tabMapFg:tabC('map'),tabMapDot:tabD('map'),tabExFg:tabC('explore'),tabExDot:tabD('explore'),tabPlanFg:tabC('plan'),tabPlanDot:tabD('plan'),
      openAdd:()=>{this._via='add';this.setState({addOpen:true,addTarget:null,tripSel:null,placing:false,form:blank(),selId:null,routeFor:null,lookQ:'',lookResults:[],lookMsg:'',aiMsg:'',aiPlaces:[],aiSkip:[],aiCityAsk:null,addMode:'link',aiFor:'',sugg:[],suggBusy:false,suggPicked:'',suggNone:'',webBusy:false,webMsg:'',webFor:''});},closeAdd:()=>this.setState({addOpen:false,sugg:[],...(s.addTarget?{addTarget:null,tab:'lists'}:{})}),
      hasSugg:!!s.sugg.length&&!f.id,suggRows:s.sugg.map(g=>{const c=s.cats.find(x=>x.id===g.cat);return {name:g.name,sub:[g.street,g.hood].filter(Boolean).join(' · ')||'NYC',emoji:c?emo(c):'📍',bg:c?c.color:'#E9E4DA',onPick:()=>this.pickSugg(g)};}),
      suggBusy:s.suggBusy&&!s.sugg.length&&!f.id,closeSugg:()=>this.setState({sugg:[],suggPicked:f.name.trim()}),
      suggWeb:!!s.sugg.length&&s.sugg[0].web,suggGoogle:!!s.sugg.length&&!!s.sugg[0].gid,suggTitle:s.sugg.length&&s.sugg[0].web?'Found on the Web':'Is It One of These?',
      webShow:!f.id&&!s.webBusy&&f.name.trim().length>=3&&(!!s.sugg.length&&!s.sugg[0].web||s.suggNone===f.name.trim()),
      webLabel:s.sugg.length?'✨ Not Here? Search the Web':'✨ Not Found? Search the Web',webFind:()=>this.webFind(),
      webBusy:s.webBusy,webHasMsg:!!s.webMsg&&!s.webBusy,webMsg:s.webMsg,
      aiShow:!f.id&&!!f.url.trim(),aiVidShow:!f.id,onVideo:e=>{const fl=e.target.files&&e.target.files[0];e.target.value='';this.aiVideo(fl);},aiBtn:s.aiBusy?(s.aiStage||'✨ Reading the Post…'):s.aiFor&&s.aiFor===f.url.trim()?'✨ Read It Again':'✨ Fill from Link',aiBusy:s.aiBusy,
      aiRun:()=>this.aiFill(),aiCityAsk:s.aiCityAsk?(()=>{const c=CITIES[s.aiCityAsk.city],n=s.aiCityAsk.places.length;return {title:(n===1?'This Spot Is':'These Spots Are')+(c.id==='else'?' Outside Our Cities':' in '+c.name),emoji:c.emoji,sub:'Your Map Is Set to '+CUR.name+'. Switch to See '+(n===1?'it':'them')+' on the Map.'+(c.status?' '+(c.id==='else'?'They Wait Under Somewhere Else.':c.name+' Is Coming Soon, So It’s a Simple Map for Now.'):''),btn:'Switch to '+c.short+' '+c.emoji,go:()=>this.aiSwitchCity(),stay:()=>this.setState({aiCityAsk:null,aiMsg:'Kept '+CUR.name+'. Switch Cities from the Map to Save '+(n===1?'that spot':'those spots')+'.'}),stayLbl:'Stay in '+CUR.short};})():null,aiHasMsg:!!s.aiMsg&&!s.aiBusy,aiMsg:s.aiMsg,aiMulti:s.aiPlaces.length>1&&!s.aiBusy,aiCount:s.aiPlaces.length,
      aiPickCount:s.aiPlaces.length-(s.aiSkip||[]).length,aiAddAllLabel:s.aiAdding?'Adding…':`Add ${s.aiPlaces.length-(s.aiSkip||[]).length} to ${s.addTarget?'The List':'My Map'}`,aiAddAll:()=>this.aiAddAll(),
      aiRows:s.aiPlaces.map((p,i)=>{const c=cat[p.category_id];return {name:p.name,emoji:c?emo(c):'📍',bg:c?c.color:'#A9ADC2',sub:[c&&c.name,p.neighborhood].filter(Boolean).join(' · ')||'NYC',on:p.name===f.name,onPick:()=>this.aiApply(p),warn:(this.pinCheck(p,f.url)||{}).msg||'',checked:!(s.aiSkip||[]).includes(i),onCheck:e=>{e.stopPropagation();const k=s.aiSkip||[];this.setState({aiSkip:k.includes(i)?k.filter(x=>x!==i):[...k,i]});}};}),
      ...this.noteFixVals(),
      // Review sheet for posts read by the share sheet: tick the spots to keep. Waits while Add A Spot, the intro or the tour is open.
      sharePick:(()=>{const pk=s.sharePicks[0];if(!pk||s.addOpen||s.placing||s.obOpen||s.obNeed||s.tourOpen||s.auth!=='signedIn')return null;
        const n=pk.places.length,k=n-pk.skip.length,ask=this.pinSkips(pk.places,pk.link,pk.city),src=(SRC[pk.source]||{}).label,c0=s.cats[0],ci=CITIES[pk.city];
        return {title:n===1?'Save This Spot?':'Pick Your Spots',sub:(src&&src!=='Website'?'From Your '+src+' Share':'From the Post You Shared')+(n>1?' · Found '+n+'. Untick Any You Don’t Want.':'. Check It Looks Right.'),
          where:pk.city!==CUR.id&&ci?'These Go on Your '+ci.name+' Map '+ci.emoji:'',multi:n>1,allLbl:pk.skip.some(i=>!ask.includes(i))?'Tick All':'Untick All',onAll:()=>this.sharePickAll(),
          rows:pk.places.map((p,i)=>{const c=cat[p.category_id]||c0||{name:'Spot',color:'#A9ADC2'},on=!pk.skip.includes(i);
            return {key:i,name:p.name,emoji:emo(c),bg:c.color,sub:[c.name,p.neighborhood].filter(Boolean).join(' · '),note:aiNote(p).trim(),order:orderList(aiOrder(p)).slice(0,3).join(', '),on,onClick:()=>this.sharePickToggle(i),warn:ask.includes(i)?this.pinCheck(p,pk.link,pk.city).msg:'',onFix:()=>this.sharePickFix(i)};}),
          saveLbl:!k?'Skip This Post':n===1?'Save It':k===1?'Save 1 Spot':'Save '+k+' Spots',none:!k,onSave:()=>this.sharePickSave(),later:()=>this.sharePickLater(),more:s.sharePicks.length-1};})(),
      aiConfHigh:s.aiPlaces.length>0&&s.aiPlaces.every(p=>p.confidence==='high'),
      addMode:f.id?'name':(s.addMode||'link'),setAddMode:m=>this.setState({addMode:m}),aiReads:({tiktok:'CAPTION · COVER · SPOKEN WORDS',instagram:'CAPTION · COVER IMAGE',threads:'POST TEXT · IMAGE',gmaps:'NAME · ADDRESS · PIN',link:'PAGE TITLE · DESCRIPTION'})[fsrc]||'AUDIO · ON-SCREEN TEXT',srcShort:fsrc?(fsrc==='link'?'WEBSITE':fsrc==='gmaps'?'MAPS':SRC[fsrc].label.toUpperCase()):'',formId:f.id||null,
      addY:s.addOpen?'0%':'105%',formTitle:f.id?'Edit Spot':s.addTarget?'Add to the List':'Add a Spot',formFor:s.addTarget?((s.trips.find(t=>t.id===s.addTarget)||{}).name||''):'',form:f,
      pinAsk:f.check&&!hasPin?{msg:f.check.msg,yes:()=>this.pinYes(),search:()=>this.pinSearch()}:null,
      hasPin,noPin:!hasPin,pinLine:hasPin?(f.area!=='auto'?f.area:(hoodAt([f.lat,f.lng])||'On the Map')):'',startPlacing:()=>this.startPlacing('spot'),
      onUrl:e=>{const v=e.target.value;this.setForm({url:v});this.aiAuto(v);},onName:e=>{const v=e.target.value;this.setForm({name:v});if(s.webMsg)this.setState({webMsg:''});this.suggest(v);},onArea:e=>this.setForm({area:e.target.value}),
      onAddress:e=>this.setForm({address:e.target.value}),onNote:e=>this.setForm({note:e.target.value}),onReserveField:e=>this.setForm({reserve:e.target.value}),onOrderField:e=>this.setForm({order:e.target.value}),showPubField:!!(s.pubMap&&s.pubMap.live&&s.pubMap.mode==='picked'),togglePubField:()=>this.setForm({pub:!s.form.pub}),showFprivField:!!(s.frMe&&s.frMe.mode&&s.frMe.mode!=='none'),toggleFprivField:()=>this.setForm({fpriv:!s.form.fpriv}),onEvN:e=>this.setForm({evN:e.target.value}),onEvD1:e=>this.setForm({evD1:e.target.value}),onEvD2:e=>this.setForm({evD2:e.target.value}),onEvTm:e=>this.setForm({evTm:e.target.value}),
      reviewSheet:s.reviewSheet&&{...s.reviewSheet,close:()=>this.setState({reviewSheet:null}),setStars:n=>this.setState(st=>({reviewSheet:{...st.reviewSheet,stars:n,msg:''}})),
        onBody:e=>this.setState({reviewSheet:{...this.state.reviewSheet,body:e.target.value}}),
        onPhoto:e=>{const f0=e.target.files&&e.target.files[0];e.target.value='';if(!f0)return;const r=this.state.reviewSheet;if(r.preview)try{URL.revokeObjectURL(r.preview);}catch(x){}
          this.setState({reviewSheet:{...r,file:f0,preview:URL.createObjectURL(f0)}});},
        removePhoto:()=>this.setState({reviewSheet:{...this.state.reviewSheet,file:null,preview:'',photo:''}}),save:()=>this.saveReview(),del:()=>this.deleteReview()},
      themeOpts:[['system','Automatic','M12 3a9 9 0 1 0 0 18V3z M12 3a9 9 0 0 1 0 18'],['light','Light','M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10 M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4'],['dark','Dark','M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z']].map(([k,l,ic])=>({key:k,label:l,icon:ic,on:(window.THEME_PREF?THEME_PREF():'system')===k,onClick:()=>window.setThemePref&&setThemePref(k)})),langOpts:[['en','English'],['zh-HK','廣東話']].map(([k,l])=>({key:k,label:l,on:(window.I18N?I18N.lang:'en')===k,onClick:()=>window.I18N&&I18N.set(k)})),showReserveField:!!(f.reserve||(f.cat&&this.priced(f.cat))),
      pasteUrl:()=>navigator.clipboard?.readText().then(t=>{this.setForm({url:t.trim()});this.aiAuto(t.trim(),true);}).catch(()=>this.toast('Long-Press the Field to Paste.')),
      hasSrcBadge:!!fsrc,srcBadge:fsrc?(fsrc==='link'?'Website Link':SRC[fsrc].label+' Link Detected'):'',srcBadgeBg:fsrc?SRC[fsrc].bg:C.navy,
      formCats:s.cats.map(c=>{const on=f.cat===c.id;return {name:c.name,emoji:emo(c),bg:on?c.color:'#fff',fg:on?fgFor(c.color):C.navy,border:on?c.color:'rgba(16,24,63,.12)',dot:on?fgFor(c.color):c.color,onClick:()=>this.setForm({cat:c.id})};}),
      toggleNewCat:()=>this.setForm({newCatOpen:!f.newCatOpen}),onNewCatName:e=>this.setForm({newCatName:e.target.value}),
      swatches:SWATCHES.map(w=>({color:w,ring:f.newCatColor===w?C.navy:'#fff',onClick:()=>this.setForm({newCatColor:w})})),
      emojiChoices:EMOJIS.map(e=>({e,bg:f.newCatEmoji===e?'#FFF3DF':'#fff',ring:f.newCatEmoji===e?C.navy:'rgba(16,24,63,.12)',onClick:()=>this.setForm({newCatEmoji:e})})),
      addCat:()=>{const nm=toTitle(f.newCatName.trim());if(!nm)return;const id='c'+Date.now();this.setState(st=>({cats:[...st.cats,{id,name:nm,color:st.form.newCatColor,emoji:st.form.newCatEmoji||'⭐'}],form:{...st.form,cat:id,newCatOpen:false,newCatName:''}}));},
      areaGroups:CUR.regions.map(b=>({b,areas:A.filter(a=>a.b===b)})),
      save:()=>this.save(),saveBg:(f.name.trim()&&f.cat)?C.orange:'#A9ADC2',saveLabel:s.saving?'Looking It Up…':f.id?'Save Changes':s.addTarget?'Add It to the List':'Pin It to My Map',
      lookQ:s.lookQ||'',onLookQ:e=>this.setState({lookQ:e.target.value}),onLookKey:e=>{if(e.key==='Enter')this.runLookup();},runLookup:()=>this.runLookup(),lookBtn:s.lookBusy?'…':'Find',
      lookHasMsg:!!s.lookMsg,lookMsg:s.lookMsg||'',lookHasResults:!!(s.lookResults&&s.lookResults.length),
      lookResults:(s.lookResults||[]).map(r=>{const a=r.address||{};const title=r.name||[a.house_number,a.road].filter(Boolean).join(' ')||r.display_name.split(',')[0];
        const sub=[a.house_number&&r.name?[a.house_number,a.road].join(' '):a.road,hoodAt([+r.lat,+r.lon])].filter(Boolean).filter(v=>v!==title).join(' · ');return {title,sub,onPick:()=>this.pickLookup(r)};}),
      hasToast:!!s.toast,toast:s.toast,mapsPick:s.mapsPick?{title:s.mapsPick.title||'Open In',apple:()=>{window.open(s.mapsPick.apple,'_blank');this.setState({mapsPick:null});},google:()=>{window.open(s.mapsPick.google,'_blank');this.setState({mapsPick:null});},close:()=>this.setState({mapsPick:null})}:null,
      // Welcome pages after signing in for the first time: what to call you, then home (optional).
      obOpen:s.auth==='signedIn'&&(s.obNeed||obSolo),obSolo,obStep:obSolo?3:s.obStep,obName:s.obName,obAddr:s.obAddr,obRes:s.obRes,obBusy:s.obBusy,obMsg:s.obMsg,obHome:s.obHome,
      obFirst:(s.obName||'').trim().split(/\s+/)[0]||'Friend',
      obStart:()=>this.setState({obStep:1,obName:s.obName||((window.NYCSync&&NYCSync.displayName())||'').trim().split(/\s+/)[0]||'',obMsg:''}),
      obBack:()=>this.setState({obStep:Math.max(0,s.obStep-1),obMsg:''}),
      onObName:e=>this.setState({obName:e.target.value,obMsg:''}),
      obNameNext:e=>{e&&e.preventDefault&&e.preventDefault();if(!(s.obName||'').trim()){this.setState({obMsg:'Even a Nickname Works.'});return;}this.setState({obStep:2,obMsg:''});},
      onObAddr:e=>this.setState({obAddr:e.target.value,obMsg:''}),
      obFind:async e=>{e&&e.preventDefault&&e.preventDefault();const q=(this.state.obAddr||'').trim();if(!q){this.setState({obMsg:'Type an Address or Cross Streets First.'});return;}
        this.setState({obBusy:true,obMsg:'',obRes:[]});const res=await this.lookup(withCity(q),4);
        if(res===null){this.setState({obBusy:false,obMsg:'Address Search Is Down Right Now. You Can Skip and Add Home Later.'});return;}
        const rows=res.map(r=>{const ll=[r5(+r.lat),r5(+r.lon)],a=r.address||{};return {label:[a.house_number&&a.road?a.house_number+' '+a.road:(a.road||r.name||String(r.display_name).split(',')[0]),a.suburb||a.neighbourhood||a.city_district].filter(Boolean).join(', '),lat:ll[0],lng:ll[1],area:hoodAt(ll)||a.suburb||a.city_district||''};});
        this.setState({obBusy:false,obRes:rows,obMsg:rows.length?'':'No Match in NYC Yet. Try Adding the Borough or a Cross Street.'});},
      obPick:r=>this.setState({obHome:r,obRes:[],obAddr:r.label}),
      // iPhone app only: one more stop that shows how to pin Spotted In to the share sheet's favorites.
      obShare:OB_SHARE,obShareTry:()=>{try{navigator.share&&navigator.share({title:'Spotted In',url:SITE()}).catch(()=>{});}catch(e){}},obShareNext:()=>{try{localStorage.setItem('nycList.shareTip','1');}catch(e){}this.setState(obSolo?{shareTipDone:true}:{obStep:4,obMsg:'',shareTipDone:true});},
      obHomeNext:()=>this.setState({obStep:OB_SHARE?3:4,obMsg:''}),obSkipHome:()=>this.setState({obStep:OB_SHARE?3:4,obHome:null,obMsg:''}),
      obDone:()=>{const name=(this.state.obName||'').trim(),h=this.state.obHome;if(h)this.setState({home:{lat:h.lat,lng:h.lng,area:h.area}});
        this.setState({obNeed:false,obStep:0,tourOpen:true,tourStep:0,tourFirst:true,tab:'map',selId:null});if(window.NYCSync)NYCSync.finishOnboarding(name);},
      // How-to tour: five swipeable cards after sign-up, and again from Your Account → How To Use Spotted In.
      tourOpen:s.tourOpen,tourStep:s.tourStep,tourFirst:s.tourFirst,tourName:(((window.NYCSync&&NYCSync.displayName&&NYCSync.displayName())||s.obName||'').trim().split(/\s+/)[0])||'Friend',
      tourGo:i=>this.setState({tourStep:Math.max(0,Math.min(6,i))}),
      tourClose:()=>{const first=this.state.tourFirst;this.setState({tourOpen:false,tourStep:0,tourFirst:false});
        if(first)this.toast('Welcome to the City, '+((((window.NYCSync&&NYCSync.displayName&&NYCSync.displayName())||this.state.obName||'').trim().split(/\s+/)[0])||'bestie')+'!!');},
      openTour:()=>this.setState({acctOpen:false,tourOpen:true,tourStep:0,tourFirst:false}),
      showPass:s.showPass,toggleShowPass:()=>this.setState({showPass:!s.showPass}),
      authOpen:s.auth==='signedOut',authUp:s.authMode==='up',authEmail:s.authEmail,authPass:s.authPass,authMsg:s.authMsg,hasAuthMsg:!!s.authMsg,
      authReset:s.authMode==='reset',authResetSent:s.authMode==='reset'&&!!s.authResetSent,
      authBtn:s.authBusy?'One Sec…':s.authMode==='up'?'Create My Account':s.authMode==='reset'?(s.authResetSent?'Send It Again':'Email Me a Link'):'Sign In',
      authTitle:s.authMode==='up'?'Make Your Account':s.authMode==='reset'?'Reset Your Password':'Welcome Back',authTitleA:s.authMode==='up'?'Make Your':s.authMode==='reset'?'Reset Your':'Welcome',authTitleB:s.authMode==='up'?'Account':s.authMode==='reset'?'Password':'Back',
      authSub:s.authMode==='reset'?'Enter Your Email and We’ll Send You a Link to Set a New Password.':'Sign In to Keep Your Spots in Sync on Every Device.',
      authSwitch:s.authMode==='up'?'Already Have an Account? Sign In':s.authMode==='reset'?'Back to Sign In':'New Here? Create an Account',
      authResetNote:'Check Your Email for a Link to Set a New Password.'+(NATIVE?' It Opens in Your Browser. Then Come Back and Sign In Here.':' It Signs You Right In.'),
      authForgot:()=>this.setState({authMode:'reset',authMsg:'',authResetSent:false,authPass:''}),
      onAuthEmail:e=>this.setState({authEmail:e.target.value}),onAuthPass:e=>this.setState({authPass:e.target.value}),
      authSubmit:e=>{e&&e.preventDefault&&e.preventDefault();NYCSync.submit();},authToggle:()=>this.setState({authMode:s.authMode==='in'?'up':'in',authMsg:'',authResetSent:false}),
      syncOn:s.auth==='signedIn',syncDot:({saved:C.green,saving:C.yellow,syncing:C.yellow,offline:'#A9ADC2'})[s.syncState]||'#A9ADC2',
      syncLabel:({saved:'All Changes Saved',saving:'Saving…',syncing:'Syncing…',offline:'Offline. Saves When You’re Back Online.'})[s.syncState]||'Connecting…',
      openAcct:()=>s.auth==='signedIn'&&this.setState({acctOpen:true}),closeAcct:()=>{this.setState({acctOpen:false});this.acctEditClose();},acctOpen:s.acctOpen&&s.auth==='signedIn',
      syncEmail:s.syncEmail,signOut:()=>{const t=window.__pushToken,c=NYCSync.client&&NYCSync.client();this._ptSaved=null;this.dropShareKey().catch(()=>{}).then(()=>t&&c?c.from('nyc_push_tokens').delete().eq('token',t):null).catch(()=>{}).then(()=>NYCSync.signOut());},
      delAcctLabel:s.acctDel===2?'Deleting…':s.acctDel===1?'Tap Again to Delete Everything. This Can’t Be Undone.':'Delete My Account',deleteAccount:()=>this.deleteAccount(),privacyUrl:SITE()+'/privacy.html',termsUrl:SITE()+'/terms.html',syncNow:()=>{NYCSync.syncNow();this.toast('Syncing…');},
      showPrice:!!f.cat&&this.priced(f.cat),priceHint:f.price?PRICE_HINT[f.price-1]+' · Tap Again to Clear':'How Pricey Is It? Optional.',
      priceChips:PRICES.map((lb,i)=>{const on=f.price===i+1;return {label:lb,bg:on?C.green:'#fff',fg:on?'#fff':C.navy,border:on?C.green:'rgba(16,24,63,.14)',onClick:()=>this.setForm({price:on?0:i+1})};}),
      exShowPrice:!s.exCats.length||s.exCats.some(id=>this.priced(id)),clearPrices:()=>this.setState({exPrices:[]}),clearPricesLabel:s.exPrices.length?'Clear':'',
      exPriceChips:PRICES.map((lb,i)=>{const on=s.exPrices.includes(i+1),n=s.places.filter(p=>this.priced(p.cat)&&p.price===i+1).length;return {on,label:lb,count:n+(n===1?' Spot':' Spots'),bg:on?C.green:'#fff',fg:on?'#fff':C.navy,border:on?C.green:'rgba(16,24,63,.12)',onClick:()=>this.toggle('exPrices',i+1)};}),
      ...this.listVals(),...this.friendVals(),...this.storyVals(),...this.guideVals(),...this.badgeVals(),...this.plusVals(),...this.acctVals(),...this.impVals(),...this.sellVals()};
  }
}

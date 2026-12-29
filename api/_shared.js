// Helpers shared by the API functions. Files starting with "_" are not deployed as routes.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://octgaltlmqwcqewbxocb.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_aP3g7MgD21wvpdskSfHU4A_WCFAC1Tg';

// The iPhone app runs its pages from capacitor://localhost and calls these functions across origins.
const ORIGINS = new Set(['capacitor://localhost', 'ionic://localhost', 'http://localhost', 'https://localhost']);
function cors(req, res) {
  const o = req.headers.origin;
  if (o && ORIGINS.has(o)) {
    res.setHeader('access-control-allow-origin', o);
    res.setHeader('vary', 'origin');
    res.setHeader('access-control-allow-headers', 'authorization, content-type');
    res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
    res.setHeader('access-control-max-age', '86400');
  }
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return true; }
  return false;
}

function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}

// Only people signed in to this app (checked with Supabase) may use the paid AI services.
async function requireUser(req, res) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) { send(res, 401, { error: 'Sign in to use AI fill.' }); return null; }
  try {
    const u = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_KEY, authorization: 'Bearer ' + token } });
    if (!u.ok) { send(res, 401, { error: 'Your sign-in expired. Sign in again?' }); return null; }
    return await u.json();
  } catch (e) { send(res, 502, { error: 'Couldn’t check your sign-in. Try again?' }); return null; }
}

// Supabase's server key (SUPABASE_SERVICE_ROLE_KEY): a secret key (sb_secret_…) or the older service_role JWT (eyJ….….…).
// Only the key itself is taken from the saved value, so a stray space, line break or arrow pasted with it does no harm.
const sbKey = () => { const v = process.env.SUPABASE_SERVICE_ROLE_KEY || ''; return (v.match(/sb_secret_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/) || [v.replace(/[^\x21-\x7e]/g, '')])[0]; };
// Secret keys go in `apikey` only, as Supabase's docs ask (they aren't JWTs); the older JWT goes in both headers.
const sbHeaders = h => { const k = sbKey(); return { apikey: k, ...(k.startsWith('sb_') ? {} : { authorization: 'Bearer ' + k }), ...(h || {}) }; };

async function readRaw(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body);
  const chunks = []; for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = await readRaw(req);
  return JSON.parse(raw.toString('utf8') || '{}');
}

// Cities the app supports. Prompts are written for NYC; localize() swaps in the chosen city's names and examples.
const CITIES = {
  nyc: { name: 'New York City', short: 'NYC', area: 'the five boroughs of New York City', eg: '"Williamsburg", "Nolita"', eg1: '"Midtown East"', addr: '"4 E 43rd St"', box: [40.49, -74.27, 40.93, -73.68] },
  sg: { name: 'Singapore', short: 'Singapore', area: 'Singapore', eg: '"Tiong Bahru", "Tanjong Pagar"', eg1: '"Tiong Bahru"', addr: '"78 Yong Siak St"', box: [1.2, 103.6, 1.48, 104.05] },
  hk: { name: 'Hong Kong', short: 'Hong Kong', area: 'Hong Kong (Hong Kong Island, Kowloon, the New Territories and the outlying islands)', eg: '"Sheung Wan", "Mong Kok"', eg1: '"Sheung Wan"', addr: '"18 Hollywood Rd"', box: [22.15, 113.82, 22.57, 114.45] },
  bos: { name: 'Boston', short: 'Boston', area: 'Boston and its close neighbors (Cambridge, Somerville, Brookline and nearby towns)', eg: '"Back Bay", "North End"', eg1: '"South End"', addr: '"100 Hanover St"', box: [42.22, -71.2, 42.43, -70.95] },
  dc: { name: 'Washington, DC', short: 'DC', area: 'Washington, DC and its close neighbors (Arlington, Alexandria, Bethesda, Silver Spring and nearby)', eg: '"Dupont Circle", "Navy Yard"', eg1: '"Shaw"', addr: '"1309 5th St NE"', box: [38.76, -77.25, 39.04, -76.88] },
  // Burlington is inside Hamilton's box: listed first, with its outline, so cityAt() finds it before Hamilton.
  bur: { name: 'Burlington', short: 'Burlington', area: 'Burlington, Ontario (Downtown Burlington, Aldershot, Brant Hills, Millcroft, Alton Village and Appleby)', eg: '"Downtown Burlington", "Aldershot"', eg1: '"Brant Hills"', addr: '"390 Brant St"', box: [43.28, -79.95, 43.49, -79.69],
    poly: [[43.288,  -79.795],  [43.294,  -79.805],  [43.3,  -79.84],  [43.289,  -79.885],  [43.315,  -79.888],  [43.332,  -79.866],  [43.36,  -79.875],  [43.4,  -79.89],  [43.48,  -79.9],  [43.48,  -79.83],  [43.45,  -79.79],  [43.385,  -79.7],  [43.33,  -79.765],  [43.31,  -79.785]] },
  ham: { name: 'Hamilton', short: 'Hamilton', area: 'Hamilton, Ontario (with Dundas, Ancaster, Stoney Creek and Waterdown)', eg: '"James Street North", "Locke Street"', eg1: '"Westdale"', addr: '"100 King St W"', box: [43.17, -80.03, 43.36, -79.7] },
  ldn: { name: 'London', short: 'London', area: 'Greater London (the City, the West End and every London borough)', eg: '"Shoreditch", "Peckham"', eg1: '"Soho"', addr: '"10 Greek St"', box: [51.28, -0.56, 51.7, 0.34] },
  tyo: { name: 'Tokyo', short: 'Tokyo', area: 'Tokyo (the 23 wards and the Tama area) plus Yokohama and Kawasaki', eg: '"Shimokitazawa", "Nakameguro"', eg1: '"Shibuya"', addr: '"1-2-3 Jinnan, Shibuya City"', box: [35.42, 139.4, 35.83, 139.95] },
  tpe: { name: 'Taipei', short: 'Taipei', area: 'Taipei and New Taipei (Banqiao, Yonghe, Zhonghe, Sanchong, Xindian, Tamsui)', eg: '"Da\'an", "Ximending"', eg1: '"Zhongshan"', addr: '"No. 12, Lane 8, Yongkang St"', box: [24.9, 121.33, 25.22, 121.7] },
  to: { name: 'Toronto', short: 'Toronto', area: 'the City of Toronto', eg: '"Kensington Market", "Leslieville"', eg1: '"Queen West"', addr: '"100 Queen St W"', box: [43.58, -79.64, 43.86, -79.11] },
  // Coming Soon cities (status 'soon' in src/logic.js): spots there are saved on a simple map of the city.
  // New Jersey (outline matches data/nj-data.js in the app). The NYC box also covers Jersey City and Hoboken; cityAt() sends them here.
  nj: { name: 'New Jersey', short: 'New Jersey', pin: 'NJ', state: true, area: 'New Jersey (Jersey City, Hoboken, Bergen County, Newark, Montclair, Princeton, the Jersey Shore, South Jersey and the Skylands)',
    eg: '"Hoboken", "Montclair"', eg1: '"Asbury Park"', addr: '"221 Washington St"', box: [38.9, -75.6, 41.37, -73.88],
    poly: [[41.357, -74.694], [40.995, -73.902], [40.90, -73.925], [40.80, -73.972], [40.75, -74.012], [40.70, -74.035], [40.652, -74.07],
      [40.642, -74.18], [40.56, -74.248], [40.49, -74.262], [40.47, -73.96], [40.20, -73.96], [39.90, -74.03], [39.5, -74.17], [39.30, -74.40], [38.92, -74.84],
      [38.93, -74.97], [39.20, -75.12], [39.40, -75.45], [39.55, -75.58], [39.70, -75.53], [39.86, -75.33], [39.95, -75.15], [40.10, -74.87],
      [40.21, -74.77], [40.42, -74.97], [40.57, -75.21], [40.85, -75.10], [40.98, -75.14], [41.20, -74.87]] },
  phl: { soon: 1, name: 'Philadelphia', short: 'Philly', area: 'Philadelphia', eg: '"Fishtown", "Rittenhouse"', eg1: '"Old City"', addr: '"1200 Frankford Ave"', box: [39.85, -75.35, 40.15, -74.95] },
  chi: { soon: 1, name: 'Chicago', short: 'Chicago', area: 'Chicago and its close neighbors (Evanston, Oak Park)', eg: '"Wicker Park", "West Loop"', eg1: '"Logan Square"', addr: '"1500 N Milwaukee Ave"', box: [41.64, -87.95, 42.08, -87.52] },
  la: { soon: 1, name: 'Los Angeles', short: 'LA', area: 'Los Angeles and its close neighbors (Santa Monica, Pasadena, Glendale, Culver City)', eg: '"Silver Lake", "Koreatown"', eg1: '"Arts District"', addr: '"3300 Sunset Blvd"', box: [33.7, -118.7, 34.35, -117.9] },
  sf: { name: 'San Francisco Bay', short: 'SF', area: 'San Francisco and its close neighbors (Oakland, Berkeley, Emeryville, Alameda, Daly City, Sausalito and nearby)', eg: '"Mission District", "Hayes Valley"', eg1: '"North Beach"', addr: '"500 Valencia St"', box: [37.6, -122.55, 37.92, -122.15] },
  mia: { soon: 1, name: 'Miami', short: 'Miami', area: 'Miami and Miami Beach', eg: '"Wynwood", "Little Havana"', eg1: '"Brickell"', addr: '"2500 NW 2nd Ave"', box: [25.55, -80.45, 25.98, -80.11] },
  atx: { soon: 1, name: 'Austin', short: 'Austin', area: 'Austin, Texas', eg: '"South Congress", "East Austin"', eg1: '"Zilker"', addr: '"1500 S Congress Ave"', box: [30.1, -97.95, 30.52, -97.55] },
  sea: { soon: 1, name: 'Seattle', short: 'Seattle', area: 'Seattle', eg: '"Capitol Hill", "Ballard"', eg1: '"Fremont"', addr: '"1500 Pike Pl"', box: [47.48, -122.45, 47.75, -122.22] },
  // Somewhere Else: spots outside every listed city. No search box.
  else: { soon: 1, any: 1, name: 'any city', short: 'any city', area: 'any city in the world', eg: '"Downtown", "Old Town"', eg1: '"Downtown"', addr: '"123 Main St"', box: [-85, -180, 85, 180] }
};
// New Jersey's shore along the Hudson and the Arthur Kill: the NYC box also covers Jersey City, Hoboken and Newark.
const NJ_EDGE = [[41.357, -74.694], [40.995, -73.902], [40.90, -73.925], [40.80, -73.972], [40.75, -74.012], [40.70, -74.035], [40.652, -74.07], [40.642, -74.18], [40.56, -74.248], [40.49, -74.262], [40.3, -74.4], [40.3, -75], [41.357, -75]];
const cityFor = id => CITIES[id] || CITIES.nyc;
const inRing = (lat, lng, r) => { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const yi = r[i][0], xi = r[i][1], yj = r[j][0], xj = r[j][1]; if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) ins = !ins; } return ins; };
const inCityBox = (lat, lng, c) => !!c && lat > c.box[0] && lat < c.box[2] && lng > c.box[1] && lng < c.box[3] && (!c.poly || inRing(lat, lng, c.poly));
// Which map a point is on (same order as cityAt in src/logic.js): the five boroughs, other open maps, the nearest
// Coming Soon city, else Somewhere Else.
const cityAt = (lat, lng) => {
  if (!isFinite(lat) || !isFinite(lng)) return null;
  if (inCityBox(lat, lng, CITIES.nyc) && !inRing(lat, lng, NJ_EDGE)) return 'nyc';
  const ks = Object.keys(CITIES).filter(k => k !== 'nyc' && k !== 'else' && inCityBox(lat, lng, CITIES[k]));
  const open = ks.find(k => !CITIES[k].soon); if (open) return open;
  const mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], d = k => { const m = mid(CITIES[k].box); return Math.hypot(lat - m[0], lng - m[1]); };
  return ks.sort((a, b) => d(a) - d(b))[0] || 'else';
};
function localize(s, c) {
  if (!c || c === CITIES.nyc) return s;
  if (c.state) s = String(s).replace(/NYC neighborhood/g, 'Town or neighborhood');
  return String(s).replace(/the five boroughs of New York City/g, c.area).replace(/New York City/g, c.name).replace(/\bNYC\b/g, c.short)
    .replace(/"Williamsburg", "Nolita"/g, c.eg).replace(/"Midtown East"/g, c.eg1).replace(/"4 E 43rd St"/g, c.addr).replace(/"69 Grand St"/g, c.addr);
}
// The same for every string inside an object (tool schemas).
const localizeObj = (o, c) => JSON.parse(JSON.stringify(o), (k, v) => typeof v === 'string' ? localize(v, c) : v);

// What kinds of place to look for: attractions only when the person's categories have one for them
// (app versions before Dec 2026 don't, and would file a museum under their first category).
const hasSights = cats => (cats || []).some(c => c && (c.id === 'sight' || /attraction|sight|landmark|museum/i.test(c.name || '')));
const placeKinds = cats => 'restaurants, cafes, bakeries, bars, shops, markets' + (hasSights(cats) ? ', attractions such as museums, parks, gardens, viewpoints and landmarks,' : '') + ' and similar';

module.exports = { cors, send, requireUser, sbKey, sbHeaders, readRaw, readJson, CITIES, cityFor, inCityBox, cityAt, localize, localizeObj, placeKinds };

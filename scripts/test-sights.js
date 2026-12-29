// node scripts/test-sights.js : which places are filed as attractions, and that every map gets the category once.
const fs = require('fs'), path = require('path'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = read('src/logic.js'), at = s => { const i = src.indexOf('\n' + s); assert(i >= 0, s); return i + 1; };
const line = s => src.slice(at(s), src.indexOf('\n', at(s)));
const method = (name, next) => src.slice(at('  ' + name), at('  ' + next));
const imp = read('src/import.js'), impCat = imp.slice(imp.indexOf('  impCat(types)'), imp.indexOf('  // A starred place from'));
const lib = new Function(line('const CATS0=').replace(/^/, "const C={};") + src.slice(at('const isSight='), at('const EMO_DEF=')) + line('const getWord=') + '\n' +
  imp.match(/^const IMP_OTHER = .*$/m)[0] + '\nclass T{constructor(cats){this.state={cats}}\n' + method('gCat(types)', 'async runSuggest') + method('osmCat(p)', 'async pickSugg') + impCat.replace(/,\s*$/, '') +
  '}\nreturn {CATS0,withSight,getWord,T};')();
const { CATS0, withSight, getWord, T } = lib, t = new T(CATS0);
const is = (n, a, b) => { assert.deepEqual(a, b, n); console.log('ok  ' + n); };

const old = CATS0.filter(c => c.id !== 'sight'), own = [...old, { id: 'c1', name: 'Attractions' }];
is('older maps get the category', withSight(old).map(c => c.id), CATS0.map(c => c.id));
is('only once', withSight(withSight(old)).length, CATS0.length);
is('your own Attractions category is kept instead', withSight(own), own);
is('and new attractions go in it', new T(own).gCat(['museum']), 'c1');
is('no dishes to look up', getWord(CATS0.find(c => c.id === 'sight')), 'Get');

for (const [n, types, add, bulk] of [
  ['museum with a café and shop', ['museum', 'cafe', 'store', 'tourist_attraction'], 'sight', 'sight'],
  ['museum, main type not first', ['point_of_interest', 'store', 'museum'], 'sight', 'sight'],
  ['park', ['park', 'point_of_interest'], 'sight', 'sight'],
  ['observation deck', ['observation_deck', 'tourist_attraction'], 'sight', 'sight'],
  ['only a tourist attraction', ['tourist_attraction', 'establishment'], 'sight', 'sight'],
  ['famous deli', ['restaurant', 'tourist_attraction', 'historical_landmark'], 'food', 'food'],
  ['famous deli, other order', ['tourist_attraction', 'restaurant'], 'food', 'food'],
  ['café inside a museum', ['cafe', 'museum'], 'coffee', 'coffee'],
  ['food hall', ['shopping_mall', 'tourist_attraction'], 'shop', 'shop'],
  ['hotel with a garden', ['hotel', 'garden', 'tourist_attraction'], null, null],
  ['coffee shop', ['coffee_shop', 'cafe'], 'coffee', 'coffee'],
  ['gym', ['gym'], null, null]]) { is('add: ' + n, t.gCat(types), add); is('import: ' + n, t.impCat(types), bulk); }
is('map search: museum', t.osmCat({ osm_key: 'tourism', osm_value: 'museum' }), 'sight');
is('map search: hotel', t.osmCat({ osm_key: 'tourism', osm_value: 'hotel' }), null);
is('map search: café', t.osmCat({ osm_key: 'amenity', osm_value: 'cafe' }), 'coffee');
console.log('All passed.');

// node scripts/test-notes.js : what happens to the notes when copies of a spot are folded into one (src/logic.js).
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../src/logic.js'), 'utf8').split('\n');
const at = s => { const i = src.findIndex(l => l.startsWith(s)); assert(i >= 0, s); return i; };
const { dedupeSpots, noteTag, noteWho, noteRepeats } = new Function('cityOf', src[at('const km=')] + '\n' +
  src.slice(at('const noteSum='), at('// Map layers you turned on')).join('\n') + '\nreturn {dedupeSpots,noteTag,noteWho,noteRepeats};')(() => 'nyc');
const AI = 'Cozy Thai Spot with Great Brunch', AI2 = 'Great Thai Brunch in a Cozy Spot', MINE = 'Sit at the bar, ask for Nok';
const spot = (note, by, x) => ({ name: 'Thai Diner', lat: 40.7203, lng: -73.9957, note, noteBy: noteTag(by, note), ...x });
// Newest first, as the app keeps them.
const fold = (...l) => { const r = dedupeSpots(l.map((p, i) => ({ id: 'p' + (9 - i), ...p }))); assert.equal(r.list.length, 1); return r.list[0]; };
const is = (name, p, note, who, rep) => { assert.equal(p.note, note, name); assert.equal(noteWho(p), who, name); assert.equal(noteRepeats(p), !!rep, name); console.log('ok  ' + name); };

is('two AI notes: the first stays', fold(spot(AI2, 'auto'), spot(AI, 'auto')), AI, 'auto');
is('three AI notes: still one', fold(spot('Go for Brunch', 'auto'), spot(AI2, 'auto'), spot(AI, 'auto')), AI, 'auto');
is('typed first, AI later', fold(spot(AI, 'auto'), spot(MINE, 'me')), MINE, 'me');
is('AI first, typed later', fold(spot(MINE, 'me'), spot(AI, 'auto')), MINE, 'me');
is('typed stays when the AI copy wins', fold(spot(MINE, 'me'), spot(AI, 'auto', { visited: true, photo: 'x' })), MINE, 'me');
is('two typed notes both stay', fold(spot('Cash only', 'me'), spot(MINE, 'me')), MINE + '\nCash only', 'me');
is('old note and AI: the old one stays', fold(spot(AI, 'auto'), spot(MINE, '')), MINE, '');
is('two old notes both stay and are listed', fold(spot(AI2, ''), spot(AI, '')), AI + '\n' + AI2, '', true);
is('old notes with the same words: one', fold(spot('great thai brunch', ''), spot('Great Thai Brunch.', '')), 'Great Thai Brunch.', '');
is('one old note inside the other: the longer', fold(spot('Great Thai Brunch in Nolita', ''), spot('Great Thai Brunch', '')), 'Great Thai Brunch in Nolita', '');
is('part of a word is not the same words', fold(spot('Bar', ''), spot('Barbecue', '')), 'Barbecue\nBar', '', true);
is('an empty note is filled in with its author', fold(spot(AI, 'auto'), spot('', '', { visited: true })), AI, 'auto');
is('an old note keeps no borrowed author', fold(spot('', ''), spot(MINE, '')), MINE, '');
is('Chinese notes', fold(spot('必食流心芝士撻', ''), spot('抵食', '')), '必食流心芝士撻\n抵食', '', true);
is('edited by an older app: unknown, so kept', fold(spot(AI2, 'auto'), { ...spot(AI, 'auto'), note: MINE }), MINE, '');
console.log('All passed.');

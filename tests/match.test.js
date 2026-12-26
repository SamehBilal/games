// node tests/match.test.js
const assert = require('assert'), M = require('../js/match.js'), Import = require('../js/import.js'), Store = require('../js/store.js'), Source = require('../js/sources.js');
const a = (title, x = {}) => ({ title, ...x });
// The same game under its other names and small misspellings.
assert(M.same(a('The Witcher 3: Wild Hunt'), a('witcher iii wild hunt')));
assert(M.same(a('Grand Theft Auto V'), a('Grand Theft Auto 5')));
assert(M.same(a('Monopoly'), a('Monoply')));
assert(M.same(a('x', { alt: 'شطرنج' }), a('الشطرنج')) === false);
assert(M.same(a('x', { alt: 'لعبة الطاولة' }), a('لعبه الطاوله')));
// Sequels, remakes, and a board game and video game of one name are different.
assert(!M.same(a('Hades'), a('Hades II')));
assert(!M.same(a('Doom', { year: 1993 }), a('Doom', { year: 2016 })));
assert(M.same(a('Doom', { year: 2015 }), a('Doom', { year: 2016 })));
assert(!M.same(a('Catan', { format: 'BOARD' }), a('Catan', { format: 'VIDEO' })));
assert(M.same(a('Catan', { format: 'BOARD' }), a('Catan', { format: 'CARD' })));
assert(M.same(a('Catan', { format: 'BOARD' }), a('Catan')));
assert(!M.same(a('Uno', { wd: 1 }), a('Uno', { wd: 2 })));
assert(M.same(a('Catan', { bgg: 13 }), a('Die Siedler', { bgg: 13 })));
// Search: by another name, by the start of a word, by maker, by platform.
const lib = [a('Grand Theft Auto V', { by: 'Rockstar North', aka: 'GTA V | GTA 5', platforms: 'Windows, PlayStation 4' }), a('Chess', { alt: 'شطرنج' })];
assert.equal(M.search(lib, 'gta 5')[0].item.title, 'Grand Theft Auto V');
assert.equal(M.search(lib, 'شطر')[0].item.title, 'Chess');
assert.equal(M.search(lib, 'rockstar').length, 1);
assert.equal(M.search(lib, 'playstation').length, 1);
assert.equal(M.search(lib, 'tetris').length, 0);
assert.equal(M.parseLine('3. Hades'), 'Hades');
assert.equal(M.parseLine('7 Wonders'), '7 Wonders');
assert.deepEqual(M.parseTitle('Doom (2016)'), { title: 'Doom', year: 2016 });
// BoardGameGeek's collection: played or rated is played, the rest is wanted.
const bgg = Import.list(`objectname,objectid,rating,numplays,weight,own,fortrade,want,wanttobuy,wanttoplay,prevowned,preordered,wishlist,wishlistpriority,wishlistcomment,comment,average,yearpublished,minplayers,maxplayers,playingtime,originalname
"Catan",13,7.5,12,0,1,0,0,0,0,0,0,0,3,,"With family, on Fridays",7.1,1995,3,4,120,"CATAN"
Wingspan,266192,N/A,0,0,0,0,0,0,1,0,0,1,1,,,8.0,2019,1,5,70,`);
assert.deepEqual(bgg.map(b => [b.title, b.status, b.score, b.at, b.own, b.level, b.max, b.duration, b.bgg]), [['Catan', 'done', 8, 12, true, '', 4, 120, 13], ['Wingspan', 'want', 0, 0, false, 'now', 5, 70, 266192]]);
assert.equal(bgg[0].notes, 'With family, on Fridays');
// Any table with titles, whatever scale its scores are on.
assert.deepEqual(Import.list('Title,Platform,Status,Rating,Playtime\nHades,PC,Completed,90,62h 40m\nTetris,Game Boy,Backlog,,').map(b => [b.title, b.on, b.status, b.score, b.at]), [['Hades', 'PC', 'done', 9, 63], ['Tetris', 'Game Boy', 'want', 0, 0]]);
assert.deepEqual(Import.list('Name;Backlog;Completed;Retired\r\nHades;;X;\r\nAnthem;;;X\r\nOri;X;;').map(b => b.status), ['done', 'dropped', 'want']);
assert.deepEqual(Import.list('Game,Status\nA,Playing\nB,Played\nC,Unplayed\nD,On hold').map(b => b.status), ['playing', 'done', 'want', 'paused']);
assert.equal(Import.list('a,b\n1,2'), null);
// What is stored: only known shapes.
const c = Store.clean({ title: 'X', format: 'VIDEO', status: 'done', score: 99, at: -3, cover: 'javascript:1', min: 4, max: 2, links: [{ url: 'javascript:alert(1)' }, { url: 'store.steampowered.com/x' }], top: true, on: 'Microsoft Windows' });
assert.deepEqual([c.at, c.times, c.score, c.cover, c.max, c.links.length, c.top, c.on], [0, 1, 10, '', 4, 1, false, 'Windows']);
assert.equal(Store.clean({ cover: 'https://example.com/a.jpg' }).cover, '');
assert(Store.clean({ cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/292030/library_600x900.jpg' }).cover);
const t = Store.clean({ title: 'Chess', format: 'BOARD', status: 'done', on: 'Windows', hours: 9, times: 4 });
assert.deepEqual([t.at, t.times, t.on, t.hours], [1, 0, '', 0]);
// Hours played stay when a game goes back to the want list.
assert.equal(Store.clean({ format: 'VIDEO', status: 'want', at: 12 }).at, 12);
// PC, console, mobile and table; the platform it is played on counts before the ones it came out for.
assert.deepEqual(Store.groups({ platforms: 'Windows, PlayStation 4, Nintendo Switch, Android, iOS' }), ['pc', 'console', 'mobile']);
assert.deepEqual(Store.groups({ platforms: 'Windows, Android', on: 'Android' }), ['mobile']);
assert.deepEqual(Store.groups({ format: 'CARD', platforms: '' }), ['table']);
assert.deepEqual(['Windows Phone', 'PS5', 'Steam Deck', 'Xbox 360', 'Game Boy', 'macOS', 'NES', 'PSP', 'iOS'].map(Store.group), ['mobile', 'console', 'pc', 'console', 'console', 'pc', 'console', 'console', 'mobile']);
assert(Store.PLATFORMS.every(Store.group));
// The days played. A big first number was played before today.
assert.deepEqual(Store.track([], 0, 1, 'd1'), [['d1', 0], ['d1', 1]]);
assert.deepEqual(Store.track([['d1', 0], ['d1', 1]], 1, 2, 'd1'), [['d1', 0], ['d1', 2]]);
assert.deepEqual(Store.track([['d1', 0], ['d1', 2]], 2, 5, 'd2'), [['d1', 0], ['d1', 2], ['d2', 5]]);
assert.deepEqual(Store.track([], 0, 40, 'd1'), [['d1', 40]]);
assert.deepEqual(Store.track(Store.track([], 0, 40, 'd1'), 40, 41, 'd1'), [['d1', 40], ['d1', 41]]);
assert.deepEqual(Store.track([['d1', 0], ['d1', 2]], 2, 1, 'd1'), [['d1', 1]]);
assert.deepEqual(Store.daily({ log: [['d1', 0], ['d1', 3], ['d2', 5], ['d3', 90]] }), [['d1', 3], ['d2', 2]]);
assert.equal(Store.time({ format: 'BOARD', at: 4, duration: 45 }), 3);
assert.deepEqual([1, 2, 5].map(n => Store.seats({ min: 2, max: 4 }, n)), [false, true, false]);
// Genres under one name.
assert.equal(Source.genres(['action role-playing game', 'Role Playing', 'open world video game']), 'Role-playing, Action, Open world');
// A release known only by its year.
const y = new Date().getUTCFullYear() + 1, soon = Source.fromItem(1, { label: [{ v: 'Z', l: 'en' }], kind: [{ v: 'x/Q7889' }], date: [{ v: `${y}-01-01T00:00:00Z` }], next: [{ v: `${y}-01-01T00:00:00Z|9` }] });
assert.deepEqual([soon.near, new Date(soon.nextAt * 1000).toISOString().slice(0, 10), soon.format], ['year', `${y}-12-31`, 'VIDEO']);
console.log('ok');

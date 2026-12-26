// The games live in this browser's IndexedDB. Backups are plain JSON files.
// The books site shares this address on GitHub Pages, so every name kept here has "games" in it.
(function () {
  const TEXT = ['title', 'native', 'alt', 'aka', 'by', 'genres', 'series', 'platforms', 'on', 'with', 'notes'];
  const PICK = {
    status: ['', 'want', 'playing', 'done', 'paused', 'dropped'],
    level: ['', 'now', 'soon', 'maybe'],
    format: ['', 'VIDEO', 'BOARD', 'CARD'],
    near: ['', 'month', 'year'],            // when only the month or the year of a coming release is known
  };
  // Whole numbers and their largest value. 0 = not known.
  // at: hours played, or for a table game the times it was played. hours: how long it takes to finish. duration: minutes for one play at a table.
  const NUM = { at: 99999, hours: 9999, duration: 9999, min: 99, max: 999, score: 10, year: 2200, wd: 1e10, steam: 1e10, bgg: 1e10, ios: 1e12, times: 99, nextAt: 1e11, community: 100 };
  const DAY = /^\d{4}-\d\d-\d\d$/;
  const COVER = /^(data:image\/(webp|jpeg|png);base64,[\w+/=]+|https:\/\/((?:upload|thumb)\.wikimedia\.org|cdn\.cloudflare\.steamstatic\.com|is\d-ssl\.mzstatic\.com)\/[\w./%(),!~:*'+-]+)$/;

  // Board, card and dice games: counted by times played, not by hours.
  const table = b => b.format === 'BOARD' || b.format === 'CARD';

  // ---------- Platforms ----------
  const PLATFORMS = [
    [/^(microsoft )?windows(?! (phone|mobile))|steam(os| deck)|^linux|mac ?os|macintosh|dos\b|^pc\b|browser|amiga|commodore|zx spectrum|msx|apple ii/i, 'pc'],
    [/android|\bios\b|ipad|iphone|symbian|java (me|platform, micro)|windows (phone|mobile)|n-gage|blackberry|huawei|harmony|mobile|phone|هاتف|موبايل/i, 'mobile'],
    [/playstation|\bps ?([1-5p]\b|vita)|xbox|nintendo|switch|wii|game ?(boy|cube)|sega|mega drive|genesis|dreamcast|saturn|atari|neo.?geo|arcade|3do|master system|game gear|turbografx|stadia|console|\bn(es|64)\b|\bsnes\b/i, 'console'],
  ];
  const SHORT = [[/^microsoft windows$|^windows$/i, 'Windows'], [/^linux.*/i, 'Linux'], [/^mac ?os.*|^classic mac.*|^macintosh.*/i, 'macOS'], [/^super nintendo.*/i, 'Super Nintendo'], [/^nintendo entertainment system$/i, 'NES'], [/^xbox series x.*/i, 'Xbox Series X/S'], [/^(sega )?(mega drive|genesis).*/i, 'Mega Drive'], [/^ipados$/i, 'iOS'], [/^nintendo gamecube$/i, 'GameCube'], [/^playstation portable$/i, 'PSP'], [/^playstation vita$/i, 'PS Vita'], [/^java platform.*/i, 'Java ME'], [/^(ms-|pc )?dos$/i, 'DOS'], [/^arcade.*/i, 'Arcade'], [/^web browser$/i, 'Browser']];
  const NAMES = ['Windows', 'macOS', 'Linux', 'Steam Deck', 'PlayStation 5', 'PlayStation 4', 'PlayStation 3', 'PlayStation 2', 'PlayStation', 'PSP', 'PS Vita', 'Xbox Series X/S', 'Xbox One', 'Xbox 360', 'Xbox', 'Nintendo Switch 2', 'Nintendo Switch', 'Wii U', 'Wii', 'Nintendo 3DS', 'Nintendo DS', 'GameCube', 'Nintendo 64', 'Super Nintendo', 'NES', 'Game Boy Advance', 'Game Boy Color', 'Game Boy', 'Mega Drive', 'Dreamcast', 'Arcade', 'Android', 'iOS'];
  const split = s => String(s || '').split(/[,،]/).map(x => x.trim()).filter(Boolean);
  const platform = s => (SHORT.find(([re]) => re.test(s.trim())) || [0, s.trim()])[1];
  const group = s => (PLATFORMS.find(([re]) => re.test(s)) || [0, ''])[1];
  // Where a game counts: the platform it is played on, or while that isn't chosen, every one it came out for.
  const groups = b => table(b) ? ['table'] : [...new Set(split(b.on || b.platforms).map(group).filter(Boolean))];

  // A link: web addresses only, so a backup file can't slip in anything that runs.
  function link(raw) {
    let text = String(raw?.url ?? '').trim();
    if (!text) return null;
    if (!/^[a-z][a-z\d+.-]*:/i.test(text)) text = 'https://' + text;
    try {
      const u = new URL(text);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.') || text.length > 2000) return null;
      return { name: String(raw.name ?? '').trim().slice(0, 80), url: u.href };
    } catch { return null; }
  }
  // Only known fields, in known shapes: backup files are checked through here too.
  function clean(raw) {
    const b = {};
    b.id = typeof raw.id === 'string' && /^[\w-]{4,64}$/.test(raw.id) ? raw.id : globalThis.crypto?.randomUUID?.() || 'g' + Date.now() + Math.random().toString(36).slice(2);
    for (const k of TEXT) b[k] = raw[k] == null ? '' : String(raw[k]).trim().slice(0, 5000);
    for (const k in PICK) b[k] = PICK[k].includes(raw[k]) ? raw[k] : '';
    for (const k in NUM) { const n = Math.round(+raw[k]); b[k] = n > 0 ? Math.min(NUM[k], n) : 0; }
    for (const k of ['top', 'fav', 'own', 'full', 'sample', 'offlist']) b[k] = raw[k] === true;
    for (const k of ['started', 'finished']) b[k] = DAY.test(raw[k]) ? raw[k] : '';
    b.on = b.on && platform(b.on);
    if (b.max && b.max < b.min) b.max = b.min;
    b.links = (Array.isArray(raw.links) ? raw.links : []).map(link).filter(Boolean).slice(0, 20);
    // The hours or plays reached on each day, oldest first.
    b.log = (Array.isArray(raw.log) ? raw.log : []).filter(e => Array.isArray(e) && DAY.test(e[0]) && Number.isInteger(e[1]) && e[1] >= 0 && e[1] < 1e5).map(e => [e[0], e[1]]).slice(-800);
    b.tint = /^#[0-9a-f]{6}$/i.test(raw.tint) ? raw.tint : '';
    b.cover = COVER.test(raw.cover) ? raw.cover : '';
    b.added = Number(raw.added) || Date.now();
    b.updated = Number(raw.updated) || Date.now();
    // What doesn't go with the list it is on is dropped.
    if (table(b)) { b.hours = 0; b.full = false; b.on = ''; b.times = 0; if (b.status === 'done') b.at = b.at || 1; }
    else { b.duration = 0; if (b.status === 'done') b.times = b.times || 1; }
    if (b.status !== 'done') b.full = false;
    if (b.status !== 'want') { b.top = false; b.level = ''; }
    if (!b.nextAt) b.near = '';
    return b;
  }

  // More than a day's worth at once was played before and only written down now, so it belongs to no day.
  const LOT = 24;
  // The log after the number played goes from one to another. A first number typed in is mostly from before, too.
  function track(log, from, to, day) {
    log = [...log];
    if (from === to) return log;
    if (to - from > LOT || (!from && to > 3) || to < from) { while (log.at(-1)?.[0] === day) log.pop(); log.push([day, to]); return log; }
    if (log.at(-1)?.[1] !== from) log.push([day, from]);
    if (log.length > 1 && log.at(-1)[0] === day && log.at(-2)[0] === day) log[log.length - 1] = [day, to]; else log.push([day, to]);
    return log;
  }

  let db;
  const open = () => new Promise((ok, no) => {
    const r = indexedDB.open('my-games', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('games', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const run = (mode, fn) => new Promise((ok, no) => {
    const tx = db.transaction('games', mode), req = fn(tx.objectStore('games'));
    tx.oncomplete = () => ok(req && req.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
  // Other open tabs load their list again after a change here.
  const channel = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('my-games') : null;
  const tell = r => { channel?.postMessage('changed'); return r; };

  const api = {
    clean, link, table, groups, group, platform, split, track, PLATFORMS: NAMES,
    // Hours or plays on each day: what each entry adds to the one before it.
    daily(b) { const out = []; for (let i = 1; i < b.log.length; i++) { const n = b.log[i][1] - b.log[i - 1][1]; if (n > 0 && n <= LOT) out.push([b.log[i][0], n]); } return out; },
    // In hours, whichever way it is counted. An hour stands in for a table game of unknown length.
    time: (b, n = b.at) => table(b) ? n * (b.duration || 60) / 60 : n,
    // Whether so many people can play it.
    seats: (b, n) => b.max || b.min ? n >= (b.min || 1) && n <= (b.max || b.min) : false,
    async all() { db = db || await open(); return run('readonly', s => s.getAll()); },
    put: list => run('readwrite', s => { list.forEach(b => s.put(b)); }).then(tell),
    remove: ids => run('readwrite', s => { ids.forEach(id => s.delete(id)); }).then(tell),
    onChange: fn => channel?.addEventListener('message', fn),
  };
  if (typeof module !== 'undefined') module.exports = api; else window.Store = api;
})();

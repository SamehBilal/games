// Title matching: forgiving search, and "is this the same game?" for spotting duplicates. English and Arabic.
// No page here, so tests/match.test.js can run it in node.
(function (root) {
  const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'to', 'لعبه']);
  const ROMAN = { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', xii: '12', xiii: '13', xiv: '14', xv: '15', xvi: '16' };
  const ORDINAL = { first: '1', second: '2', third: '3', fourth: '4', fifth: '5', الاول: '1', الثاني: '2', الثالث: '3', الرابع: '4', الخامس: '5' };

  const memo = fn => { const seen = new Map(); return s => { s = String(s || ''); let v = seen.get(s); if (v === undefined) { if (seen.size > 20000) seen.clear(); v = fn(s); seen.set(s, v); } return v; }; };
  const norm = memo(s => s.normalize('NFKC').toLowerCase()
    // Accents go, but Japanese voicing marks are part of the letter.
    .normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0653-\u0655]/g, '').normalize('NFC')
    .replace(/ـ/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim());
  const tokens = memo(s => {
    const all = norm(s).split(' ').filter(Boolean).map(t => ROMAN[t] || ORDINAL[t] || t.replace(/^(\d+)(st|nd|rd|th)$/, '$1').replace(/^s(\d)$/, '$1'));
    const kept = all.filter(t => !STOP.has(t));
    return kept.length ? kept : all;
  });
  const isNum = t => /^\d+$/.test(t);

  // One letter changed, added or dropped at most.
  function oneEdit(a, b) {
    if (a === b) return true;
    if (a.length < b.length) [a, b] = [b, a];
    if (a.length - b.length > 1) return false;
    let i = 0;
    while (i < b.length && a[i] === b[i]) i++;
    return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) : a.slice(i + 1) === b.slice(i);
  }
  // How well one typed word fits one stored word, 0 to 1. Numbers must be exact or a prefix.
  function wordScore(q, t) {
    if (q === t) return 1;
    if (t.startsWith(q)) return q.length > 1 ? .9 : .5;
    if (isNum(q) || isNum(t)) return 0;
    if (q.length >= 4 && t.length >= 4 && oneEdit(q, t)) return .75;
    if (q.length >= 3 && t.includes(q)) return .6;
    return 0;
  }
  // Other names (GTA 5, PUBG) help to find a game, but don't decide that two are the same.
  const names = b => [b.title, b.native, ...String(b.alt || '').split(' | ')].filter(Boolean);
  function score(b, query) {
    const qs = tokens(query);
    if (!qs.length) return 0;
    const other = tokens([b.by, b.genres, b.series, b.platforms, b.on, b.with, b.notes].filter(Boolean).join(' '));
    let best = 0;
    for (const n of [...names(b), ...String(b.aka || '').split(' | ').filter(Boolean)]) {
      const ts = tokens(n);
      let sum = 0, all = true;
      for (const q of qs) {
        const s = Math.max(0, ...ts.map(t => wordScore(q, t)), ...other.map(t => wordScore(q, t) * .6));
        if (!s) all = false;
        sum += s;
      }
      if (all) best = Math.max(best, sum / qs.length + (norm(n) === norm(query) ? 1 : norm(n).startsWith(norm(query)) ? .3 : 0));
    }
    return best;
  }
  const search = (list, query) => list.map(item => ({ item, score: score(item, query) })).filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));

  const covers = (a, b) => a.every(x => b.some(y => x === y || (x.length >= 5 && !isNum(x) && !isNum(y) && oneEdit(x, y))));
  const sameWords = (a, b) => a.length > 0 && b.length > 0 && covers(a, b) && covers(b, a);
  const kind = b => b.format ? b.format === 'VIDEO' ? 1 : 2 : 0;
  // Two known numbers from one place decide it. Otherwise one of the names has to match in full, and what is known of the
  // year and the kind has to agree: Doom of 1993 isn't Doom of 2016, and Catan the board game isn't Catan the video game.
  function same(a, b) {
    for (const k of ['wd', 'bgg', 'steam', 'ios']) if (a[k] && b[k]) return String(a[k]) === String(b[k]);
    if (kind(a) && kind(b) && kind(a) !== kind(b)) return false;
    if (a.year && b.year && Math.abs(a.year - b.year) > 1) return false;
    return names(a).some(x => names(b).some(y => sameWords(tokens(x), tokens(y))));
  }
  // "Doom (2016)" is the title and the year. A year without brackets may be the title (FIFA 2005).
  function parseTitle(text) {
    const m = String(text).trim().match(/^(.+?)\s*[([]((?:19|20)\d\d)[)\]]$/);
    return m ? { title: m[1], year: +m[2] } : { title: String(text).trim(), year: 0 };
  }
  // "3. Hades" or "- Hades": the title alone. A number with no dot after it may belong to the title (7 Wonders).
  const parseLine = line => String(line).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().replace(/^(?:[-*•]\s+|[\d٠-٩]{1,3}\s*[.)]\s+)/, '').trim();

  const api = { norm, tokens, score, search, same, parseLine, parseTitle };
  if (typeof module !== 'undefined') module.exports = api; else root.Match = api;
})(this);

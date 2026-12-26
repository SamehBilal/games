// Lists from elsewhere as games for this library: BoardGameGeek's collection file, and any other table (.csv) with a column of titles.
(function (root) {
  // Rows of a CSV file. Quoted fields may hold commas, quotes and line breaks.
  function rows(text) {
    const mark = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',', out = [[]];
    let field = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) { if (c !== '"') field += c; else if (text[i + 1] === '"') { field += c; i++; } else quoted = false; }
      else if (c === '"') quoted = true;
      else if (c === mark) { out.at(-1).push(field); field = ''; }
      else if (c === '\n') { out.at(-1).push(field); field = ''; out.push([]); }
      else if (c !== '\r') field += c;
    }
    out.at(-1).push(field);
    return out.filter(r => r.some(Boolean));
  }
  const table = text => { const [head, ...all] = rows(text.replace(/^\ufeff/, '')); return all.map(r => Object.fromEntries((head || []).map((h, i) => [h.trim().toLowerCase(), (r[i] || '').trim()]))); };
  const yes = v => !!v && !/^(0|no|false|n)$/i.test(v);
  // Played or rated is played; the rest is to play, whether it is owned or wished for.
  function bgg(all) {
    return all.map(r => {
      const plays = +r.numplays || 0, score = Math.round(+r.rating) || 0;
      return { title: r.objectname, native: r.originalname || '', bgg: +r.objectid || 0, format: 'BOARD', year: +r.yearpublished || 0, score, at: plays, min: +r.minplayers || 0, max: +r.maxplayers || 0, duration: +r.playingtime || 0, own: r.own === '1',
        community: Math.round((+r.average || 0) * 10), notes: r.comment || '', status: plays || score ? 'done' : 'want', level: !(plays || score) && +r.wishlistpriority === 1 ? 'now' : '' };
    });
  }
  const COLUMN = { title: ['title', 'name', 'game', 'game title', 'game name'], on: ['platform', 'console', 'system'], status: ['status', 'list', 'shelf', 'shelves', 'category'], score: ['rating', 'score', 'review', 'my rating'], at: ['hours', 'hours played', 'playtime', 'time played', 'playtime (hours)'], notes: ['notes', 'comment', 'comments', 'review notes'], finished: ['completed on', 'completion date', 'finished', 'date finished'], year: ['year', 'release year'] };
  const STATE = [[/backlog|want|wish|plan|unplayed|to play|not started|أريد/i, 'want'], [/drop|abandon|retired|شطب|تركت/i, 'dropped'], [/hold|pause|shelved/i, 'paused'], [/^play(ing)?$|currently|in progress|ألعبها/i, 'playing'], [/complet|finish|beat|played|done|100|لعبتها|أنهي/i, 'done']];
  // "12", "12.5" and "12h 30m" are hours.
  const hours = v => { const m = /^(\d+)\s*h(?:ours?)?\s*(?:(\d+)\s*m)?/i.exec(v) || /^(\d+):(\d\d)/.exec(v); return m ? +m[1] + (+m[2] >= 30 ? 1 : 0) : Math.round(parseFloat(v)) || 0; };
  function any(all) {
    const col = k => COLUMN[k].find(c => c in all[0]), at = Object.fromEntries(Object.keys(COLUMN).map(k => [k, col(k)]));
    if (!at.title) return null;
    // Scores out of five, ten or a hundred: the largest one tells which.
    const top = Math.max(0, ...all.map(r => parseFloat(r[at.score]) || 0)), scale = top > 10 ? .1 : top <= 5 ? 2 : 1;
    // Some keep a column for each list instead of one column with its name.
    const flags = ['playing', 'completed', 'finished', 'retired', 'dropped', 'backlog', 'wishlist', 'played'].filter(k => k in all[0]);
    return all.map(r => {
      const said = r[at.status] || flags.find(k => yes(r[k])) || '', score = Math.min(10, Math.round((parseFloat(r[at.score]) || 0) * scale)), day = /^\d{4}-\d\d-\d\d/.exec(r[at.finished] || '')?.[0] || '';
      const status = (STATE.find(([re]) => re.test(said)) || [0, day || score ? 'done' : 'want'])[1];
      return { title: r[at.title], on: r[at.on] || '', status, score, at: hours(r[at.at] || ''), notes: r[at.notes] || '', finished: status === 'done' ? day : '', year: +r[at.year] || 0 };
    });
  }
  // Null when the file is none of these.
  function list(text) {
    const all = table(text);
    if (!all.length) return null;
    const got = 'objectname' in all[0] && 'objectid' in all[0] ? bgg(all) : any(all);
    return got && got.filter(b => b.title);
  }
  const api = { list };
  if (typeof module !== 'undefined') module.exports = api; else root.Import = api;
})(this);

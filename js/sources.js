// Where games come from. Video, board and card games: Wikidata, with covers and stories from Wikipedia, and covers from Steam
// for games sold there. Phone games: Apple's App Store search. None of them needs a key. They are sent only the title being
// looked up, or the numbers of games already here when their details are checked.
(function (root) {
  const Match = root.Match || require('./match.js'), Store = root.Store || require('./store.js');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const HEAD = typeof window === 'undefined' ? { 'User-Agent': 'games-library/1.0' } : {};
  async function get(url, again = 2) {
    const r = await fetch(url, { headers: { ...HEAD, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    // Too many questions in a short while: wait as long as asked.
    if (r.status === 429 && again) { await wait(Math.min(30, +r.headers.get('Retry-After') || 5) * 1000); return get(url, again - 1); }
    if (!r.ok) throw Object.assign(new Error(r.status), { status: r.status });
    return r.json();
  }
  const arabic = s => /\p{Script=Arabic}/u.test(s);

  // The sources word genres in many ways ("action role-playing game", "Role Playing"); here each has one name.
  const GENRES = [[/role.?playing|\brpg\b/i, 'Role-playing'], [/battle royale/i, 'Battle royale'], [/shoot/i, 'Shooter'], [/platform/i, 'Platformer'], [/puzzle|tile.matching|match.?3|sokoban/i, 'Puzzle'], [/strateg|tactic|tower defen|4x|wargame/i, 'Strategy'], [/racing|driving/i, 'Racing'], [/sport|football|soccer|basketball/i, 'Sports'], [/fight|beat .?em|hack and slash/i, 'Fighting'],
    [/horror/i, 'Horror'], [/surviv/i, 'Survival'], [/rogue/i, 'Roguelike'], [/metroidvania/i, 'Metroidvania'], [/stealth/i, 'Stealth'], [/open.world|sandbox|nonlinear/i, 'Open world'], [/simulat|city.building|management/i, 'Simulation'], [/visual novel|interactive (fiction|film|drama)|walking/i, 'Story'], [/adventure/i, 'Adventure'], [/action/i, 'Action'], [/music|rhythm/i, 'Music'], [/multiplayer online|\bmoba\b|mmo/i, 'Online'],
    [/card|deck/i, 'Cards'], [/dice/i, 'Dice'], [/word|trivia|quiz/i, 'Words and quizzes'], [/party|deduction/i, 'Party'], [/co-?operative/i, 'Co-operative'], [/german-style|euro/i, 'Euro'], [/abstract/i, 'Abstract'], [/econom|trading game/i, 'Economic'], [/family|child|casual/i, 'Family']];
  const genres = all => [...new Set(all.flatMap(g => GENRES.filter(([re]) => re.test(g)).map(x => x[1])))].slice(0, 5).join(', ');

  // ---------- Wikidata ----------
  const VIDEO = ['Q7889', 'Q4393107', 'Q16070115', 'Q1066707', 'Q209163', 'Q848991', 'Q1121542', 'Q865493'];
  const CARD = ['Q142714', 'Q3177859', 'Q734698'];
  const BOARD = ['Q131436', 'Q3244175', 'Q788553', 'Q573573', 'Q1515156', 'Q1272194', 'Q1643932', 'Q21608615', 'Q15220419'];
  const wiki = (host, q, again) => get(`https://${host}/w/api.php?${new URLSearchParams({ format: 'json', formatversion: 2, origin: '*', ...q })}`, again);
  const num = q => +q.slice(1), tail = u => u.split('/').pop();
  const sparql = async (q, again) => (await get('https://query.wikidata.org/sparql?' + new URLSearchParams({ format: 'json', query: q }), again)).results.bindings;

  // Everything needed about many games in one question, a row for each fact.
  const WORDS = [['dev', 'P178'], ['pub', 'P123'], ['design', 'P287'], ['author', 'P50'], ['genre', 'P136'], ['on', 'P400'], ['part', 'P179']];
  const VALUES = [['date', 'P577'], ['name', 'P1476'], ['min', 'P1872'], ['max', 'P1873'], ['mins', 'P2047'], ['steam', 'P1733'], ['bgg', 'P2339'], ['ios', 'P3861'], ['pic', 'P18']];
  async function items(ids) {
    if (!ids.length) return [];
    const rows = await sparql(`SELECT ?i ?p ?v WHERE { VALUES ?i { ${ids.map(i => 'wd:Q' + i).join(' ')} }
      { ?i rdfs:label ?v. FILTER(LANG(?v) IN ("en","ar","mul")) BIND("label" AS ?p) } UNION { ?i skos:altLabel ?v. FILTER(LANG(?v) IN ("en","ar","mul")) BIND("aka" AS ?p) }
      UNION { ?i wdt:P31 ?v. BIND("kind" AS ?p) } UNION { ?i wdt:P31 ?k. ?k rdfs:label ?v. FILTER(LANG(?v) = "en") BIND("kindname" AS ?p) } UNION { ?i wikibase:sitelinks ?v. BIND("weight" AS ?p) }
      ${WORDS.map(([k, p]) => `UNION { ?i wdt:${p} ?${k}. ?${k} rdfs:label ?v. FILTER(LANG(?v) IN ("en","mul")) BIND("${k}" AS ?p) }`).join('\n')}
      ${VALUES.map(([k, p]) => `UNION { ?i wdt:${p} ?v. BIND("${k}" AS ?p) }`).join('\n')}
      UNION { ?i p:P577/psv:P577 ?d. ?d wikibase:timeValue ?t; wikibase:timePrecision ?r. FILTER(?t > NOW()) BIND("next" AS ?p) BIND(CONCAT(STR(?t), "|", STR(?r)) AS ?v) }
      UNION { ?i p:P444 ?s. ?s ps:P444 ?v; pq:P447 wd:Q150248. BIND("critics" AS ?p) }
      ${['en', 'ar'].map(l => `UNION { ?a schema:about ?i; schema:isPartOf <https://${l}.wikipedia.org/>; schema:name ?v. BIND("${l}wiki" AS ?p) }`).join('\n')} }`);
    const by = new Map(ids.map(i => [i, {}]));
    for (const r of rows) { const f = by.get(num(tail(r.i.value))); if (f) (f[r.p.value] ||= []).push({ v: r.v.value, l: r.v['xml:lang'] }); }
    return ids.map(id => [id, by.get(id)]).filter(([, f]) => f.label).map(([id, f]) => fromItem(id, f));
  }
  function fromItem(id, f) {
    const all = k => [...new Set((f[k] || []).map(x => x.v))], first = k => all(k)[0] || '', label = l => f.label.find(x => x.l === l)?.v || '';
    const kinds = all('kind').map(tail), is = l => kinds.some(k => l.includes(k));
    const format = is(VIDEO) && !(first('bgg') && !first('on')) ? 'VIDEO' : is(CARD) ? 'CARD' : is(BOARD) || first('bgg') ? 'BOARD' : '', table = Store.table({ format });
    const native = f.name?.[0] || { v: '', l: '' }, ar = label('ar'), own = native.l?.startsWith('ar') ? native.v : '', title = own || label('en') || label('mul') || native.v || ar;
    const dates = all('date').map(d => Date.parse(d)).filter(Boolean).sort((a, b) => a - b), out = dates[0] || 0;
    // A release on its way. "In 2027" is kept as its last day, and said as the year.
    let nextAt = 0, near = '';
    if (out > Date.now()) {
      const [t, precision] = (all('next').sort()[0] || new Date(out).toISOString() + '|11').split('|'), d = new Date(t);
      near = +precision < 10 ? 'year' : +precision < 11 ? 'month' : '';
      nextAt = (near === 'year' ? Date.UTC(d.getUTCFullYear(), 11, 31) : near === 'month' ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0) : +d) / 1000 | 0;
    }
    const critics = all('critics').map(v => /^(\d{1,3})\s*(\/\s*100|%)?$/.exec(v.trim())).filter(Boolean).map(m => +m[1]).filter(n => n > 10 && n <= 100);
    return {
      // Old games are written small there (chess).
      title: title.replace(/^[a-z](?=[a-z ])/, c => table ? c.toUpperCase() : c), native: native.v, alt: [...new Set([ar, own && label('en')])].filter(x => x && x !== title).join(' | '), aka: all('aka').filter(x => x.length < 40).slice(0, 12).join(' | '),
      by: table ? (['design', 'author', 'dev'].map(all).find(x => x.length) || []).slice(0, 2).join(', ') || (all('pub').length === 1 ? first('pub') : '') : all('dev').slice(0, 2).join(', ') || first('pub'),
      genres: genres([...all('genre'), ...(table ? all('kindname') : [])]), format, platforms: table ? '' : [...new Set(all('on').map(Store.platform))].slice(0, 16).join(', '),
      min: +first('min') || 0, max: Math.max(0, ...all('max').map(Number).filter(Boolean)), duration: table ? Math.round(+first('mins')) || 0 : 0, year: out ? new Date(out).getUTCFullYear() : 0, nextAt, near,
      series: first('part'), wd: id, steam: +first('steam') || 0, bgg: +first('bgg') || 0, ios: +first('ios') || 0, community: critics.length ? Math.max(...critics) : 0,
      en: first('enwiki'), ar: first('arwiki'), pic: first('pic'), weight: Math.min(100, +first('weight') || 0), cover: '',
    };
  }

  // ---------- Covers ----------
  // The tall case from Steam, then the box at the top of the Wikipedia article, then the App Store icon, then a photo from Commons.
  // A very wide picture is a banner or a logo, so it isn't taken.
  const steamCover = id => `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900.jpg`;
  const fine = o => o && o.width <= o.height * 1.6 && /\.(jpe?g|png|webp)(\?|$)/i.test(o.source) && !/logo|wordmark|icon\b/i.test(o.source);
  async function posters(list, again) {
    await Promise.all(list.filter(b => !b.cover && b.steam && b.format === 'VIDEO').map(async b => { try { const url = steamCover(b.steam), r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(8000) }); if (r.ok) b.cover = url; } catch { /* the next place is asked */ } }));
    for (const [host, k] of [['en.wikipedia.org', 'en'], ['ar.wikipedia.org', 'ar']]) {
      const some = list.filter(b => !b.cover && b[k]);
      try {
      for (let i = 0; i < some.length; i += 50) {
        const part = some.slice(i, i + 50), q = (await wiki(host, { action: 'query', prop: 'pageimages', piprop: 'original', pilicense: 'any', pilimit: 50, titles: part.map(b => b[k]).join('|') }, again)).query, was = new Map((q.normalized || []).map(n => [n.from, n.to]));
        for (const b of part) { const o = q.pages.find(p => p.title === (was.get(b[k]) || b[k]))?.original; if (fine(o)) b.cover = o.source.split('?')[0]; }
      }
      } catch (e) { if (again !== 0) throw e; }
    }
    const phones = list.filter(b => !b.cover && b.ios);
    if (phones.length) try { const all = await lookup(phones.map(b => b.ios)); phones.forEach(b => { b.cover = all.find(a => a.ios === b.ios)?.cover || ''; }); } catch { /* stays without */ }
    const photos = list.filter(b => !b.cover && b.pic).slice(0, 50), file = b => 'File:' + decodeURIComponent(tail(b.pic)).replace(/_/g, ' ');
    if (photos.length) try {
      const q = (await wiki('commons.wikimedia.org', { action: 'query', prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: 500, titles: photos.map(file).join('|') }, again)).query;
      for (const b of photos) { const o = q.pages.find(p => p.title === file(b))?.imageinfo?.[0]; if (o && fine({ width: o.width, height: o.height, source: o.thumburl })) b.cover = o.thumburl.split('?')[0]; }
    } catch { /* stays without */ }
    return list;
  }

  // ---------- The App Store ----------
  function fromApp(a) {
    return {
      title: String(a.trackName || '').replace(/\s*[™®]/g, '').trim(), native: '', alt: '', aka: '', by: a.artistName || '', genres: genres((a.genres || []).filter(g => g !== 'Games')), format: 'VIDEO', platforms: 'iOS', min: 0, max: 0, duration: 0,
      year: +String(a.releaseDate || '').slice(0, 4) || 0, nextAt: 0, near: '', series: '', wd: 0, steam: 0, bgg: 0, ios: a.trackId, community: Math.round((a.averageUserRating || 0) * 20), cover: a.artworkUrl512 || a.artworkUrl100 || '', weight: Math.min(60, Math.log10((a.userRatingCount || 0) + 1) * 9),
      story: String(a.description || '').split(/\n\s*\n/).slice(0, 3).join('\n'), url: String(a.trackViewUrl || '').split('?')[0],
    };
  }
  const isGame = a => (a.genreIds || []).includes('6014');
  const lookup = async ids => (await get(`https://itunes.apple.com/lookup?id=${ids.join(',')}`)).results.filter(isGame).map(fromApp);
  const apps = async text => (await get(`https://itunes.apple.com/search?${new URLSearchParams({ term: text, entity: 'software', genreId: 6014, limit: 12 })}`, 0)).results.filter(isGame).map(fromApp);

  // The best known by that name, and as typed with the last word unfinished. Asked through the query service, since
  // Wikidata's own search page allows only a few questions a minute.
  async function searchItems(text, n) {
    const kinds = 'haswbstatement:' + [...VIDEO, ...CARD, ...BOARD].map(k => 'P31=' + k).join('|'), clean = text.replace(/["*?~:|\\()[\]{}<>]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const look = (q, sort, n) => `{ SERVICE wikibase:mwapi { bd:serviceParam wikibase:endpoint "www.wikidata.org"; wikibase:api "Search"; wikibase:limit ${n}; mwapi:srlimit "${n}"; mwapi:srsort "${sort}"; mwapi:srsearch ${JSON.stringify(q)}. ?t wikibase:apiOutput mwapi:title. } }`;
    const rows = await sparql(`SELECT DISTINCT ?t WHERE { ${look(`inlabel:"${clean}" ${kinds}`, 'incoming_links_desc', 20)} UNION ${look(`${clean}* ${kinds}`, 'relevance', n)} }`, 0);
    return items(rows.map(r => num(r.t.value)));
  }
  const bare = ({ weight, en, ar, pic, story, url, ...b }) => b;
  const PROPS = { steam: 'P1733', bgg: 'P2339', ios: 'P3861' };

  const api = {
    genres, fromItem, fromApp,
    async find(text, n = 12, phones = true) {
      const { title, year } = Match.parseTitle(text), [a, b] = await Promise.allSettled([searchItems(title, n), phones ? apps(title) : []]);
      if (a.status === 'rejected' && (b.status === 'rejected' || !b.value.length)) throw a.reason;
      const q = Match.norm(title), names = b => [b.title, b.native, ...b.alt.split(' | '), ...b.aka.split(' | ')].map(Match.norm).filter(Boolean), near = b => names(b).some(x => x.includes(q));
      const known = a.value || [], phone = (b.value || []).filter(p => near(p) && !known.some(w => w.ios === p.ios || (w.format === 'VIDEO' && Match.norm(w.title) === Match.norm(p.title))));
      const rank = b => (names(b).slice(0, 2).includes(q) ? 100 : names(b).includes(q) ? 85 : names(b).some(x => x.startsWith(q)) ? 45 : near(b) ? 20 : 0) + b.weight * .7 + (year && b.year ? (Math.abs(b.year - year) <= 1 ? 80 : -80) : 0);
      const some = [...known, ...phone.slice(0, known.some(near) ? 4 : 8)].filter(b => b.title && b.format).sort((x, y) => rank(y) - rank(x)).slice(0, n);
      // Said on the page when only one of the two answered.
      // Covers don't hold the answer up: one that can't be had at once is found after the game is added.
      return Object.assign((await posters(some, 0).catch(() => some)).map(bare), { missing: a.status === 'rejected' ? 'most' : b.status === 'rejected' ? 'phones' : '' });
    },
    // Everything about one that is already known by a number. Undefined when nothing is.
    async details(b) {
      if (b.wd) return (await posters(await items([b.wd]))).map(bare)[0];
      for (const k in PROPS) if (b[k]) { const [w] = await api.byNumber(k, [b[k]]); if (w) return w; }
      return b.ios ? (await lookup([b.ios])).map(bare)[0] : undefined;
    },
    // Many by the number another site gives them.
    async byNumber(kind, ids) {
      const out = [];
      for (let i = 0; i < ids.length; i += 40) {
        const rows = await sparql(`SELECT ?i WHERE { VALUES ?t { ${ids.slice(i, i + 40).map(x => `"${+x}"`).join(' ')} } ?i wdt:${PROPS[kind]} ?t }`);
        out.push(...(await posters(await items([...new Set(rows.map(r => num(tail(r.i.value))))]))).map(bare));
      }
      return out;
    },
    // Many by Wikidata number, for games on their way.
    many: async ids => { const out = []; for (let i = 0; i < ids.length; i += 40) out.push(...await items(ids.slice(i, i + 40))); return out.map(bare); },
    // What an opened game shows besides: what it is about, where to find it, and what goes with it.
    async more(b, lang = 'en') {
      const out = { story: '', lang: 'en', links: [], kin: [] }, jobs = [];
      if (b.wd) jobs.push((async () => {
        const rows = await sparql(`SELECT ?p ?v WHERE { { wd:Q${b.wd} wdt:P179 ?s. ?v wdt:P179 ?s. BIND("kin" AS ?p) } UNION { wd:Q${b.wd} wdt:P155|wdt:P156 ?v. BIND("kin" AS ?p) } UNION { wd:Q${b.wd} wdt:P8646|^wdt:P8646 ?v. BIND("add" AS ?p) } UNION { wd:Q${b.wd} wdt:P144|^wdt:P144 ?v. ?v wdt:P31 ?k. VALUES ?k { ${[...VIDEO, ...CARD, ...BOARD].map(k => 'wd:' + k).join(' ')} } BIND("same" AS ?p) }
          UNION { wd:Q${b.wd} wdt:P2816 ?v. BIND("hltb" AS ?p) } UNION { wd:Q${b.wd} wdt:P3418 ?v. BIND("play" AS ?p) } UNION { wd:Q${b.wd} wdt:P856 ?v. BIND("site" AS ?p) }
          ${['en', 'ar'].map(l => `UNION { ?a schema:about wd:Q${b.wd}; schema:isPartOf <https://${l}.wikipedia.org/>; schema:name ?v. BIND("${l}" AS ?p) }`).join(' ')} }`);
        const of = p => rows.filter(r => r.p.value === p).map(r => r.v.value), ids = p => of(p).map(u => num(tail(u)));
        const l = lang === 'ar' && of('ar')[0] ? 'ar' : 'en', page = of(l)[0], add = new Set(ids('add')), same = new Set(ids('same')), kin = [...new Set([...add, ...ids('kin'), ...same])].filter(i => i && i !== b.wd).slice(0, 40);
        const [text, others] = await Promise.all([
          page ? wiki(`${l}.wikipedia.org`, { action: 'query', prop: 'extracts', exintro: 1, explaintext: 1, titles: page }) : null,
          items(kin).then(all => posters(all.filter(k => k.format).sort((x, y) => add.has(y.wd) - add.has(x.wd) || Math.abs((x.year || 9999) - b.year) - Math.abs((y.year || 9999) - b.year)).slice(0, 14).sort((x, y) => (x.year || 9999) - (y.year || 9999)))),
        ]);
        const story = text?.query.pages[0].extract;
        if (story) { out.story = story.replace(/ ?\([\s,;]*\)/g, '').trim(); out.lang = l; }
        if (of('site')[0]) out.links.push({ name: 'Official site', url: of('site')[0] });
        if (of('hltb')[0]) out.links.push({ name: 'How long to beat', url: `https://howlongtobeat.com/game/${encodeURIComponent(of('hltb')[0])}` });
        if (of('play')[0]) out.links.push({ name: 'Google Play', url: `https://play.google.com/store/apps/details?id=${encodeURIComponent(of('play')[0])}` });
        if (page) out.links.push({ name: 'Wikipedia', url: `https://${l}.wikipedia.org/wiki/${encodeURIComponent(page.replace(/ /g, '_'))}` });
        out.kin = others.map(k => ({ how: add.has(k.wd) ? 'ADD' : same.has(k.wd) ? 'VERSION' : !k.year || !b.year || k.year === b.year ? 'SAME' : k.year < b.year ? 'BEFORE' : 'AFTER', ...bare(k) }));
      })());
      else if (b.ios) jobs.push(lookup([b.ios]).then(([a]) => { if (a) { out.story = a.story; if (a.url) out.links.push({ name: 'App Store', url: a.url }); } }));
      const done = await Promise.allSettled(jobs);
      if (done.length && done.every(d => d.status === 'rejected')) throw done[0].reason;
      if (b.steam) out.links.unshift({ name: 'Steam', url: `https://store.steampowered.com/app/${b.steam}/` });
      if (b.bgg) out.links.unshift({ name: 'BoardGameGeek', url: `https://boardgamegeek.com/boardgame/${b.bgg}` });
      if (b.ios && b.wd) out.links.push({ name: 'App Store', url: `https://apps.apple.com/app/id${b.ios}` });
      return out;
    },
    // Asked for afresh: the browser's own copy, from showing the picture, isn't one a page may read.
    picture: async url => { const r = await fetch(url, { cache: 'reload' }); if (!r.ok) throw new Error(r.status); return Cover.fromBlob(await r.blob()); },
  };
  if (typeof module !== 'undefined') module.exports = api; else root.Source = api;
})(typeof window === 'undefined' ? globalThis : window);

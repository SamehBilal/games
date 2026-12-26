// Reports: how much was played, and what it is made of. Everything is counted on the spot; every bar opens the games behind it.
(function () {
  const $ = id => document.getElementById(id), esc = Cover.esc, { L, S, N, num } = I18N, { list, look, table, onWhat, GROUPS, groups, genres, format, days, ymd, status } = App;
  const is = s => b => b.status === s, time = b => Store.time(b);
  const sum = (l, f) => l.reduce((s, b) => s + f(b), 0);
  let picks = [];
  const names = b => b.by.split(/[,،]/).map(s => s.trim()).filter(Boolean);
  const pick = (title, all) => picks.push({ title, ids: all.map(b => b.id) }) - 1;
  // Games by one value or several, the biggest group first.
  function group(all, of) {
    const m = new Map();
    for (const b of all) for (const k of [of(b)].flat().filter(Boolean)) m.has(k) ? m.get(k).push(b) : m.set(k, [b]);
    return [...m].map(([label, some]) => ({ label: String(label), list: some })).sort((a, b) => b.list.length - a.list.length);
  }
  const card = (en, ar, body, note = '', wide = false) => `<section class="rp-card ${wide ? 'wide' : ''}"><h3>${I18N.mode === 'mixed' ? `${en} <span lang="ar" class="ar">${ar}</span>` : S(en, ar)}</h3>${note && `<p class="rp-note">${note}</p>`}${body}</section>`;
  const tile = (n, en, ar, small = '') => `<div class="rp-tile"><b>${n}</b><span>${L(en, ar)}</span>${small && `<small>${small}</small>`}</div>`;
  function bars(en, ar, rows, { note, show = r => num(r.n), of = r => r.list.length, say = r => N(r.n, 'game') } = {}) {
    rows = rows.map(r => ({ ...r, n: of(r) })).filter(r => r.n > 0);
    if (!rows.length) return '';
    const max = Math.max(...rows.map(r => r.n));
    return card(en, ar, `<div class="rp-bars">${rows.map(r => `<button type="button" class="rp-row" ${r.id ? `data-one="${r.id}"` : `data-pick="${pick(r.label, r.list)}"`} aria-label="${esc(`${r.label}: ${say(r)}`)}"><span class="rp-l"><bdi>${esc(r.label)}</bdi></span><b>${show(r)}</b><span class="rp-t"><i class="rk1" style="width:${(r.n / max * 100).toFixed(1)}%"></i></span></button>`).join('')}</div>`, note);
  }
  function cols(en, ar, rows, note, wide) {
    const n = r => r.n ?? r.list.length, max = Math.max(...rows.map(n));
    return max > 0 ? card(en, ar, `<div class="rp-cols ${rows.length > 12 ? 'many' : ''}">${rows.map(r => `<button type="button" ${n(r) ? '' : 'disabled'} data-pick="${pick(r.label, r.list)}" title="${esc(`${r.label}: ${num(n(r))}`)}" aria-label="${esc(`${r.label}: ${num(n(r))}`)}"><span class="rp-c"><b>${n(r) || ''}</b><i style="height:${(n(r) / max * 145).toFixed(1)}px"></i></span><small>${esc(r.short)}</small></button>`).join('')}</div>`, note, wide) : '';
  }

  function draw() {
    const all = list(), done = all.filter(is('done')), begun = all.filter(b => b.at || ['playing', 'done', 'paused', 'dropped'].includes(b.status)), rated = all.filter(b => b.score), video = begun.filter(b => !table(b)), boards = begun.filter(table);
    picks = [];
    if (!all.length) { $('rpBody').innerHTML = `<p class="rp-none">${S('Add some games and the reports will fill up.', 'أضف ألعابًا وستمتلئ التقارير.')}</p>`; return; }
    const hours = sum(begun, time), locale = I18N.mode === 'ar' ? 'ar-EG-u-nu-latn' : 'en';
    const daily = new Map(), who = new Map();
    all.forEach(b => Store.daily(b).forEach(([d, n]) => { daily.set(d, (daily.get(d) || 0) + Store.time(b, n)); who.set(d, new Set([...(who.get(d) || []), b])); }));
    const month = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 29 + i); const k = ymd(d); return { label: d.toLocaleDateString(locale, { day: 'numeric', month: 'long' }), short: String(d.getDate()), n: Math.round((daily.get(k) || 0) * 10) / 10, list: [...(who.get(k) || [])] }; });
    const year = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); const k = ymd(d).slice(0, 7); return { label: d.toLocaleDateString(locale, { month: 'long', year: 'numeric' }), short: d.toLocaleDateString(locale, { month: I18N.mode === 'ar' ? 'numeric' : 'short' }), list: done.filter(b => b.finished.startsWith(k)) }; });
    const states = [['done', 'Played', 'لعبتها', 'rk1'], ['playing', 'Playing', 'ألعبها', 'rk2'], ['want', 'Want to play', 'أريد أن ألعبها', 'rk3'], ['paused', 'On hold', 'متوقفة', 'rk4'], ['dropped', 'Dropped', 'تركتها', 'rk4']].map(([k, en, ar, cls]) => ({ en, ar, cls, list: all.filter(is(k)) })).filter(r => r.list.length);
    const decades = group(begun, b => b.year && Math.floor(b.year / 10) * 10).sort((a, b) => a.label - b.label).map(r => ({ ...r, label: S(`${r.label}s`, `عقد ${r.label}`), short: r.label }));
    const best = group(rated, names).filter(r => r.list.length > 1).map(r => ({ ...r, avg: sum(r.list, b => b.score) / r.list.length })).sort((a, b) => b.avg - a.avg).slice(0, 8);
    const one = (some, f) => [...some].sort((a, b) => f(b) - f(a)).slice(0, 8).map(b => ({ label: b.title, id: b.id, list: [b] }));
    const owned = all.filter(b => b.own), idle = owned.filter(b => b.status === 'want');
    // Only games whose platform was chosen: the rest would count for every platform they came out on.
    const where = Object.entries(GROUPS).map(([k, w]) => ({ label: S(...w), list: begun.filter(b => (table(b) || b.on || groups(b).length === 1) && groups(b).includes(k)) }));
    const sides = [['1', b => Store.seats(b, 1)], ['2', b => Store.seats(b, 2)], ['3', b => Store.seats(b, 3)], ['4', b => Store.seats(b, 4)], ['5', b => Store.seats(b, 5)], ['6+', b => (b.max || b.min) >= 6]].map(([k, f]) => ({ label: S(`Good for ${k}`, `تصلح لعدد ${k}`), short: k, list: all.filter(b => table(b) && b.status !== 'want' && f(b)) }));
    $('rpBody').innerHTML = `<div class="rp-top"><div class="rp-hero"><b>${num(hours)}</b><p>${L('hours played', 'ساعة لعب')}</p><small>${S(`${N(done.length, 'game')} played, of ${num(all.length)} on my lists`, `لعبت ${N(done.length, 'game')} من ${num(all.length)} في قوائمي`)}</small></div>
      <div class="rp-tiles">${tile(num(sum(video, b => b.times)), 'video games finished', 'ألعاب فيديو أنهيتها', S(`${(hours / 24).toFixed(1)} days of play in all`, `${(hours / 24).toFixed(1)} يومًا من اللعب إجمالًا`))}
        ${tile(num(sum(boards, b => b.at)), 'plays at the table', 'مرات على الطاولة', S(`of ${N(boards.length, 'game')}`, `في ${N(boards.length, 'game')}`))}
        ${tile(rated.length ? (sum(rated, b => b.score) / rated.length).toFixed(1) : '–', 'my average score', 'متوسط تقييمي', rated.length ? S(`over ${N(rated.length, 'game')}`, `من ${N(rated.length, 'game')}`) : '')}
        ${tile(num(owned.length), 'games I own', 'ألعاب أملكها', idle.length ? S(`${N(idle.length, 'game')} not played yet`, `منها ${N(idle.length, 'game')} لم ألعبها`) : '')}
        ${tile(num(all.filter(b => b.full).length), 'completed 100%', 'أكملتها 100%')}${tile(num(all.filter(b => b.fav).length), 'favourites', 'المفضلة')}</div></div>
      ${card('My lists', 'قوائمي', `<div class="rp-whole">${states.map(r => `<button type="button" class="${r.cls}" style="flex-grow:${r.list.length}" data-pick="${pick(S(r.en, r.ar), r.list)}" aria-label="${esc(`${S(r.en, r.ar)}: ${r.list.length}`)}"></button>`).join('')}</div><p class="rp-key">${states.map(r => `<span><i class="${r.cls}"></i><span>${L(r.en, r.ar)}</span> <b>${r.list.length}</b></span>`).join('')}</p>`)}
      ${cols('Hours played each day', 'ساعات اللعب كل يوم', month, S('The last 30 days, from the hours and plays marked as you go.', 'آخر 30 يومًا، من الساعات والمرات التي تسجلها.'), true)}
      <div class="rp-grid">${cols('Finished each month', 'ما أنهيته كل شهر', year)}
        ${bars('Where I play', 'أين ألعب', where)}
        ${bars('Platforms', 'المنصات', group(video, b => b.on).slice(0, 10))}
        ${bars('Genres', 'الأنواع', group(begun, genres).slice(0, 12))}
        ${cols('My scores', 'تقييماتي', Array.from({ length: 10 }, (_, i) => ({ label: S(`Score ${i + 1}`, `تقييم ${i + 1}`), short: String(i + 1), list: rated.filter(b => b.score === i + 1) })))}
        ${bars('Studios', 'الاستوديوهات', group(video, names).slice(0, 10))}
        ${bars('Designers of table games', 'مصممو ألعاب الطاولة', group(boards, names).slice(0, 10))}
        ${bars('Makers I rate highest', 'أعلى الصنّاع في تقييمي', best, { of: r => r.avg, show: r => r.avg.toFixed(1), say: r => r.avg.toFixed(1), note: S('With two or more games rated.', 'ممن قيّمت له لعبتين أو أكثر.') })}
        ${bars('Most time spent on', 'أكثر ما أخذ من وقتي', one(begun, time), { of: r => time(r.list[0]), say: r => N(Math.round(r.n), 'hour'), show: r => r.n < 1 ? '<1' : num(r.n), note: S('In hours.', 'بالساعات.') })}
        ${bars('Most played at the table', 'أكثر ما لُعب على الطاولة', one(boards, b => b.at), { of: r => r.list[0].at, say: r => N(r.n, 'play') })}
        ${cols('Table games by number of players', 'ألعاب الطاولة حسب عدد اللاعبين', sides, S('Those I have played, by how many can sit down.', 'مما لعبته، حسب من يمكنهم المشاركة.'))}
        ${bars('Kinds', 'الأشكال', group(begun, format))}
        ${bars('Series', 'السلاسل', group(begun, b => b.series).filter(r => r.list.length > 1).slice(0, 10))}
        ${cols('Years they came out', 'سنوات الصدور', decades)}</div>
      <p class="rp-note rp-end">${S('A table game with no known length is counted as an hour. Hours come only from what you write down.', 'لعبة الطاولة مجهولة المدة تُحسب بساعة. والساعات مما تكتبه أنت فقط.')}</p>`;
  }
  $('rpBody').onclick = e => {
    const one = e.target.closest('[data-one]'), p = picks[e.target.closest('[data-pick]')?.dataset.pick];
    if (one) return look(one.dataset.one);
    if (!p) return;
    $('rpl-h').innerHTML = `<bdi>${esc(p.title)}</bdi><small>${N(p.ids.length, 'game')}</small>`;
    $('rpRows').innerHTML = p.ids.map(id => list().find(b => b.id === id)).filter(Boolean).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).map(b => `<li><button type="button" data-act="look" data-id="${b.id}"><div class="mini">${Cover.html(b)}</div><span><b dir="auto">${esc(b.title)}</b><small>${esc([b.by, b.year].filter(Boolean).join(' · '))}</small></span><em>${esc(b.score ? `${b.score}/10` : status(b))}</em></button></li>`).join('');
    $('rpList').showModal();
  };
  addEventListener('drawn', () => { if ($('reports').open) draw(); });
  window.Reports = { open() { draw(); $('reports').showModal(); } };
})();

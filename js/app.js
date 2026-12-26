(function () {
  const $ = id => document.getElementById(id), esc = Cover.esc, { L, S, N, tip, num } = I18N;
  let list = [], sawFilter = 'all', sawGenre = '', sawSeats = '', sawAll = false, wantFilter = 'all', wantAll = false, holdFilter = 'all', holdPick = null, rowSize = 0;
  const byId = id => list.find(b => b.id === id);

  // ---------- What each game is ----------
  const on = s => b => b.status === s;
  const held = b => b.status === 'paused' || b.status === 'dropped';
  const { table, groups, time } = Store;
  const SECTIONS = [['next', 'Up next', 'التالية', b => b.top], ['playing', 'Playing', 'ألعبها', on('playing')], ['want', 'Want to play', 'أريدها', on('want')], ['played', 'I played', 'لعبتها', on('done')], ['hold', 'On hold', 'متوقفة', held]];
  const STATUS = { want: ['Want to play', 'أريد أن ألعبها', 'keep'], playing: ['Playing', 'ألعبها الآن', 'play'], done: ['Played it', 'لعبتها', 'check'], paused: ['On hold', 'متوقفة', 'pause'], dropped: ['Dropped', 'تركتها', 'cross'] };
  const LEVELS = [['now', 'Right away', 'حالًا'], ['soon', 'Soon', 'قريبًا'], ['', 'Not set', 'غير محدد'], ['maybe', 'Maybe', 'ربما']];
  const rank = b => LEVELS.findIndex(l => l[0] === b.level);
  const FORMATS = { VIDEO: ['Video game', 'لعبة فيديو'], BOARD: ['Board game', 'لعبة طاولة'], CARD: ['Card game', 'لعبة ورق'] };
  const format = b => FORMATS[b.format] ? S(...FORMATS[b.format]) : '';
  const GROUPS = { pc: ['PC', 'كمبيوتر'], console: ['Console', 'أجهزة الألعاب'], mobile: ['Mobile', 'الهاتف'], table: ['Board and card', 'طاولة وورق'] };
  const inGroup = k => b => groups(b).includes(k);
  const out = b => !(b.nextAt * 1000 > Date.now());
  const again = b => b.times > 0 && b.status !== 'done';
  // Video games are counted in hours, table games in times played.
  const count = (b, n = b.at) => N(n, table(b) ? 'play' : 'hour');
  const played = b => b.at ? table(b) ? S(`played ${N(b.at, 'time')}`, `لُعبت ${N(b.at, 'time')}`) : N(b.at, 'hour') : '';
  const status = b => [
    b.status === 'done' ? table(b) ? S('You play it', 'تلعبها') : b.times > 1 ? S(`You finished it ${N(b.times, 'time')}`, `أنهيتها ${N(b.times, 'time')}`) : S('You played it', 'لعبتها') : b.status === 'playing' ? again(b) ? S('Playing it again', 'تلعبها من جديد') : S('You’re playing it', 'تلعبها الآن')
      : b.status === 'want' ? S('You want to play it', 'تريد أن تلعبها') + (again(b) ? S(' again', ' مرة أخرى') : '') : held(b) ? S(...STATUS[b.status]) : S('Not on any list', 'ليست في أي قائمة'),
    played(b), b.own && S('you own it', 'تملكها'), b.full && '100%', b.top && S('on the Up next shelf', 'على رف التالية'), b.fav && S('a favourite', 'من المفضلة'), b.score && `${b.score}/10`,
  ].filter(Boolean).join(' · ');
  const seats = b => { const lo = b.min || b.max, hi = b.max || b.min; return !hi ? '' : lo === hi ? N(hi, 'player') : S(`${lo} to ${hi} players`, `من ${lo} إلى ${hi} ${hi > 10 ? 'لاعبًا' : 'لاعبين'}`); };
  // The platform it is played on, or a few of those it came out for.
  const onWhat = b => b.on || Store.split(b.platforms).slice(0, 3).join(', ') + (Store.split(b.platforms).length > 3 ? '…' : '');
  const meta = b => [b.by, b.year, table(b) ? format(b) : onWhat(b), table(b) && seats(b), table(b) && b.duration && N(b.duration, 'minute')].filter(Boolean);
  const metaLine = b => meta(b).map(v => `<bdi>${esc(v)}</bdi>`).join(' · ');

  // When it comes out: the day, or only the month or year when that is all that is known.
  const locale = I18N.mode === 'ar' ? 'ar-EG-u-nu-latn' : 'en';
  const at = (b, o) => new Date(b.nextAt * 1000).toLocaleDateString(locale, { timeZone: 'UTC', ...o });
  const airs = b => {
    if (out(b)) return '';
    const when = at(b, b.near === 'year' ? { year: 'numeric' } : b.near === 'month' ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' });
    return b.near ? S(`Comes out in ${when}`, `تصدر في ${when}`) : S(`Comes out ${when}`, `تصدر ${when}`);
  };

  // ---------- Pieces ----------
  const glyph = i => `<i class="gl i-${i}" aria-hidden="true"></i>`;
  const ibtn = (act, b, en, ar, icon, cls = '') => `<button type="button" class="btn small ${cls}" data-act="${act}" data-id="${b.id}">${glyph(icon)}<span>${L(en, ar)}</span></button>`;
  const ico = (act, b, en, ar, icon, cls = '') => `<button type="button" class="ico i-${icon} ${cls}" data-act="${act}" data-id="${b.id}" data-tip="${esc(tip(en, ar))}" aria-label="${esc(`${S(en, ar)}: ${b.title}`)}"></button>`;
  const tog = (act, b, yes, en, ar, icon, v = '') => `<button type="button" class="tog lbl" data-act="${act}" data-id="${b.id}" data-v="${v}" aria-pressed="${yes}">${glyph(icon)}<span>${L(en, ar)}</span></button>`;
  const chip = (act, k, en, ar, n, yes) => `<button type="button" class="chip" data-act="${act}" data-k="${esc(k)}" aria-pressed="${yes}">${L(en, ar)} <i>${n}</i></button>`;
  const empty = (text, as, en, ar) => `<div class="empty"><p>${text}</p>${as ? `<button class="btn cobalt" data-act="quick" data-as="${as}">${L(en, ar)}</button>` : ''}</div>`;
  const more = (act, n) => `<div class="acts rr-more"><button class="btn cobalt" data-act="${act}">${L('Show all', 'اعرض الكل')} <span>(${n})</span></button></div>`;
  const opener = b => `<button class="plain" data-act="look" data-id="${b.id}">${esc(b.title)}</button>`;
  const site = u => new URL(u).hostname.replace(/^www\./, '');
  const linked = b => b.links.map(l => `<a class="ico i-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" data-tip="${esc(l.name || site(l.url))} ↗" aria-label="${esc(`${l.name || site(l.url)}: ${b.title}`)}"></a>`).join('');
  // Every other list, as a round menu on the card.
  const options = b => Object.entries(STATUS).filter(([k]) => k !== b.status).map(([k, [en, ar]]) => `<option value="${k}">${esc(tip(en, ar))}</option>`).join('');
  const mover = b => `<span class="ico i-move" data-tip="${esc(tip('Move to', 'انقل إلى'))}"><select data-move data-id="${b.id}" aria-label="${esc(S(`Move ${b.title} to another list`, `انقل ${b.title} إلى قائمة أخرى`))}"><option value="">${esc(tip('Move to', 'انقل إلى'))}</option>${options(b)}</select></span>`;

  // ---------- Saving ----------
  // The buttons on a table game speak of "we".
  const ymd = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), today = () => ymd(new Date());
  const days = (from, to = today()) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;
  // What moving to a list changes besides the list itself. Hours and plays are kept whatever the list.
  function moved(b, to) {
    if (to === b.status) return {};
    if (to === 'playing') return { status: to, ...(b.status === 'done' && !table(b) ? { started: today(), finished: '' } : { started: b.started || today() }) };
    // Finished just now, or played long ago: only the first one is dated.
    if (to === 'done') return { status: to, times: table(b) ? 0 : (b.times || 0) + 1, at: table(b) ? b.at || 1 : b.at || 0, finished: b.status === 'playing' || b.status === 'paused' ? today() : b.finished };
    return { status: to };
  }
  const SAID = { want: ['Moved to Want to play', 'انتقلت إلى أريد أن ألعبها'], playing: ['Now playing', 'بدأت لعبها'], done: ['Saved as played', 'سُجّل أنك لعبتها'], paused: ['Put on hold', 'أوقفتها مؤقتًا'], dropped: ['Marked as dropped', 'سُجّل أنك تركتها'] };
  async function save(changed, message, removed = [], extra) {
    const ids = new Set([...changed, ...removed].map(b => b.id)), before = list.filter(b => ids.has(b.id));
    const fresh = changed.map(b => { const c = Store.clean({ ...b, updated: Date.now() }); const o = before.find(o => o.id === c.id); return o ? { ...c, log: Store.track(c.log, o.at, c.at, today()) } : c; });
    try {
      if (fresh.length) await Store.put(fresh);
      if (removed.length) await Store.remove(removed.map(b => b.id));
    } catch (e) {
      toast(S('That wasn’t saved: this browser refused to store it. Save a backup file and free up some space.', 'لم تُحفظ: المتصفح رفض التخزين. احفظ نسخة احتياطية وأفرغ بعض المساحة.'));
      throw e;
    }
    list = list.filter(b => !ids.has(b.id)).concat(fresh);
    render();
    if (message) toast(message, async () => {
      const made = fresh.filter(b => !before.some(o => o.id === b.id)).map(b => b.id);
      if (before.length) await Store.put(before);
      if (made.length) await Store.remove(made);
      await load();
    }, S('Undo', 'تراجع'), extra);
    return fresh;
  }
  const change = (b, patch, message, extra) => save([{ ...b, ...patch }], message, [], extra);
  function move(b, to) {
    const rate = to === 'done' && !b.score ? [S('Rate it', 'قيّمها'), () => look(b.id)] : null;
    return change(b, moved(b, to), to === 'playing' && b.status === 'done' ? S('Playing it again', 'تلعبها من جديد') : S(...SAID[to]), rate);
  }
  // The hours or plays reached. Playing something that waits on another list starts it; one already played stays where it is.
  function reach(b, n) {
    n = Math.max(0, Math.min(99999, Math.round(+n) || 0));
    if (n === b.at) return render();
    return change(b, { ...(n > b.at && !['playing', 'done'].includes(b.status) ? moved(b, 'playing') : {}), at: n }, S(`${count(b, n)} saved`, table(b) ? `حُفظ أنها لُعبت ${count(b, n)}` : `حُفظ لها ${count(b, n)}`));
  }
  // Details that arrive on their own go in quietly: nothing is redrawn until the end, and changes made meanwhile are kept.
  async function quiet(patches) {
    const put = [];
    for (const [id, patch] of patches) { const b = byId(id); if (b) { const c = Store.clean({ ...b, ...patch }); list[list.indexOf(b)] = c; put.push(c); } }
    if (put.length) await Store.put(put);
  }
  async function load() { list = (await Store.all()).map(Store.clean); render(); }

  let toastTimer;
  function toast(text, run, label, extra) {
    const t = $('toast');
    if (t.matches(':popover-open')) t.hidePopover();
    ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(t);   // a modal blocks clicks outside itself
    t.textContent = text;
    for (const [name, f] of [extra, run && [label, run]].filter(Boolean)) {
      const u = document.createElement('button');
      u.textContent = name; u.onclick = () => { t.hidePopover(); f(); };
      t.append(u);
    }
    t.showPopover();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), extra ? 12000 : 7000);
  }
  // Closing a dialog would take an open toast with it.
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', () => {
    const t = $('toast');
    if (!d.contains(t)) return;
    const open = t.matches(':popover-open');
    ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(t);
    if (open) t.showPopover();
  }));

  // ---------- Sections ----------
  const drawn = new Map();
  const put = (id, html) => { if (drawn.get(id) !== html) { drawn.set(id, html); $(id).innerHTML = html; } };
  const newest = (a, b) => b.added - a.added, order = (a, b) => a.localeCompare(b, undefined, { numeric: true });

  // The shelf at the top: 3D Book Shelf (Sumit).
  const EXAMPLES = ['Supergiant Games|Hades', 'Klaus Teuber|Catan', 'Nintendo|Super Mario Odyssey', 'Naughty Dog|The Last of Us', 'ustwo Games|Monument Valley', 'CD Projekt Red|The Witcher 3', 'Alan R. Moon|Ticket to Ride', 'Mojang|Minecraft', 'Namco|Tekken 3', 'Mattel|Uno', 'FromSoftware|Elden Ring', 'Elizabeth Hargrave|Wingspan']
    .map((s, i) => { const [by, title] = s.split('|'); return { id: 'example-' + i, title, by, native: '', format: [1, 6, 9, 11].includes(i) ? 'BOARD' : 'VIDEO', example: true }; });
  const why = b => b.example ? S('An example. Yours will stand here', 'مثال. ألعابك ستقف هنا') : airs(b) || status(b);
  const shelf = Shelf3D($('next'), { onOpen: (id, rect) => byId(id) ? look(id, rect) : openQuick(), caption: b => [b.title, Cover.second(b), b.example ? b.by : meta(b).join(' · '), why(b)] });
  let shelfKey = '';
  function drawNext() {
    // Nothing chosen yet: what is being played, then what is wanted, then everything, then examples.
    let all = list.filter(b => b.top).sort((a, b) => rank(a) - rank(b) || a.added - b.added);
    for (const f of [on('playing'), on('want'), () => true]) if (!all.length) all = list.filter(f).sort(newest).slice(0, 24);
    if (!all.length) all = EXAMPLES;
    $('openText').innerHTML = list.length ? L('Open', 'افتح') : L('Add your first game', 'أضف أول لعبة');
    $('endCount').textContent = list.length ? S(`${N(list.filter(on('done')).length, 'game')} played`, `لعبت ${N(list.filter(on('done')).length, 'game')}`) : '';
    put('e-next', list.length ? '' : `<div class="acts"><button class="btn" data-act="import">${L('Import my list', 'استورد قائمتي')}</button><button class="btn" data-act="bulk">${L('Paste a list', 'الصق قائمة')}</button><button class="btn" data-act="samples">${L('Try it with samples', 'جرّبها بأمثلة')}</button></div>`);
    const key = JSON.stringify(all.map(b => [b.id, b.updated, b.cover.length, b.title, b.native, b.format]));
    if (key !== shelfKey) { shelfKey = key; shelf.set(all); }
  }
  EXAMPLES.forEach(b => { b.cover = ''; });

  // Playing: one game fills the stage with its own artwork and logo, as on a console's home screen. The others wait in the row below it.
  let staged = null, entering = false;
  function drawPlaying() {
    const all = list.filter(on('playing')).sort((a, b) => (b.log.at(-1)?.[0] || b.started).localeCompare(a.log.at(-1)?.[0] || a.started) || newest(a, b));
    const soon = list.filter(b => ['playing', 'want'].includes(b.status) && !out(b) && !b.near && b.nextAt * 1000 < Date.now() + 60 * 864e5).sort((a, b) => a.nextAt - b.nextAt);
    const coming = soon.length ? `<div class="wk"><h3 class="mg-h">${L('Out in the next two months', 'تصدر خلال شهرين')}</h3><ul>${soon.map(b => `<li><button data-act="look" data-id="${b.id}"><span class="mini">${Cover.html(b)}</span><span><b dir="auto">${esc(b.title)}</b><em>${esc(onWhat(b))}</em><em>${at(b, { weekday: 'long', day: 'numeric', month: 'long' })}</em></span></button></li>`).join('')}</ul></div>` : '';
    const now = all.find(b => b.id === staged) || all[0];
    put('b-playing', !all.length ? empty(S('What you’re playing goes here, with the hours you put in.', 'هنا ما تلعبه الآن مع ساعات اللعب.'), 'playing', 'Add what I’m playing', 'أضف ما ألعبه') + coming
      : stats() + playing(now) + (all.length > 1 ? `<div class="st-row" role="group" aria-label="${S('Games you are playing', 'ما تلعبه الآن')}">${all.map(b => tile(b, b === now)).join('')}</div>` : '') + coming);
  }
  function stats() {
    const daily = new Map(), back = k => { const d = new Date(); d.setDate(d.getDate() - k); return ymd(d); };
    list.forEach(b => Store.daily(b).forEach(([d, n]) => daily.set(d, (daily.get(d) || 0) + time(b, n))));
    const week = [0, 1, 2, 3, 4, 5, 6].reduce((s, k) => s + (daily.get(back(k)) || 0), 0);
    let streak = 0;
    for (let i = 0; ; i++) { if (daily.get(back(i))) streak++; else if (i) break; }
    const waits = list.filter(b => b.own && b.status === 'want').length;
    return `<div class="nw-stats">${[[week, 'hours this week', 'ساعات هذا الأسبوع'], [streak, streak === 1 ? 'day in a row' : 'days in a row', 'أيام متتالية'], [waits, 'owned and not played yet', 'أملكها ولم ألعبها بعد']].map(([n, en, ar]) => `<p><b>${num(n)}</b><span>${L(en, ar)}</span></p>`).join('')}</div>`;
  }
  const part = b => Math.min(100, b.at / b.hours * 100);
  const bar = b => b.hours ? `<div class="prog-bar ${b.hours <= 26 ? 'cells' : ''}" style="--n:${b.hours}" role="img" aria-label="${S(`${b.at} of about ${b.hours} hours`, `${b.at} من نحو ${b.hours} ساعة`)}"><i style="width:${part(b).toFixed(1)}%"></i></div>` : '';
  const atBox = b => `<label class="tk-ep"><span class="lbl">${table(b) ? L('Times played', 'مرات اللعب') : L('Hours', 'الساعات')}</span><span><input data-at data-id="${b.id}" value="${b.at}" inputmode="numeric" maxlength="5" autocomplete="off" aria-label="${esc(table(b) ? S(`How many times you played ${b.title}`, `كم مرة لعبت ${b.title}`) : S(`Hours you played ${b.title}`, `ساعات لعبك في ${b.title}`))}">${b.hours ? `<i>/ ${b.hours}</i>` : ''}</span></label>`;
  // The wide artwork comes from Steam. A game that isn't there, or a page without internet, has its cover on a backdrop made of itself.
  const STEAM = 'https://cdn.cloudflare.steamstatic.com/steam/apps/', gone = new Set(), shapes = new Map();
  const pic = (b, file, cls) => `<img class="${cls}" src="${STEAM}${b.steam}/${file}" data-steam="${b.steam}" alt="" loading="lazy" decoding="async" draggable="false">`;
  const real = b => b.steam && !gone.has(b.steam);
  // With its logo on the picture a game's name isn't written again, only read out.
  function wide(b) {
    const own = b.cover ? `<img class="wd-back" src="${esc(b.cover)}" alt="" draggable="false"><img class="wd-cover" src="${esc(b.cover)}" alt="" draggable="false"${shapes.has(b.cover) ? ` style="aspect-ratio:${shapes.get(b.cover)}"` : ''}>` : `<span class="wd-cover">${Cover.html(b)}</span>`;
    return `<div class="wd${real(b) ? ' real' : ''}" style="--avg:${Cover.tint(b)}" data-act="look" data-id="${b.id}" aria-hidden="true">${real(b) ? pic(b, 'library_hero.jpg', 'wd-art') + pic(b, 'logo.png', 'wd-logo') : ''}<span class="wd-own">${own}</span></div>`;
  }
  document.addEventListener('error', e => {
    const i = e.target, w = i.dataset?.steam && i.closest('.wd, .pop');
    if (!w) return;
    if (i.matches('.wd-logo')) { w.classList.add('unnamed'); return i.remove(); }
    gone.add(+i.dataset.steam); w.classList.remove('real');
  }, true);
  // A square box or a photo was stored standing on a case in its own colours (see fromBlob). Here only the picture itself is shown:
  // its two edges are the strongest pair of lines at the same distance from the top and the bottom.
  function shape(img) {
    if (img.naturalWidth !== 400 || img.naturalHeight !== 560) return '5/7';
    const c = document.createElement('canvas'), H = 560, W = 100; c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, row = W * 4;
    const step = y => { let s = 0; for (let i = 0; i < row; i++) if (i % 4 < 3) s += Math.abs(d[y * row + i] - d[(y - 1) * row + i]); return s / W / 3; };
    const smooth = y => { let s = 0; for (let i = 4; i < row; i++) if (i % 4 < 3) s += Math.abs(d[y * row + i] - d[y * row + i - 4]); return s / W / 3; };
    let best = 0, at = 0;
    for (let y = 24; y < 230; y++) { const s = Math.min(Math.max(step(y), step(y + 1)), Math.max(step(H - y), step(H - y - 1))); if (s > best) { best = s; at = y; } }
    const plain = at && [.25, .5, .75].every(k => smooth(Math.round(at * k)) < 5 && smooth(H - 1 - Math.round(at * k)) < 5);
    return best > 7 && plain ? `400/${H - 2 * at - 4}` : '5/7';
  }
  document.addEventListener('load', e => {
    const i = e.target;
    if (!i.matches?.('img.wd-cover') || !i.src.startsWith('data:') || shapes.has(i.src)) return;
    try { shapes.set(i.src, shape(i)); i.style.aspectRatio = shapes.get(i.src); } catch { /* it stays a standing cover */ }
  }, true);

  // The character on the stage's artwork, in the same place, to step out of it.
  function stepOut(b) {
    const c = real(b) && cutout(b), [l, y, r] = c?.stage || [];
    return c?.stage ? `<div class="hh-cut" aria-hidden="true"><img src="${c.src}" alt="" draggable="false" style="left:calc(50cqw + ${((l - 960) / 6.2).toFixed(2)}cqh);top:${(y / 6.2).toFixed(2)}cqh;width:${((r - l) / 6.2).toFixed(2)}cqh"></div>` : '';
  }
  function playing(b) {
    const t = table(b), blocked = !out(b), left = b.hours && !b.times ? b.hours - b.at : 0;
    const note = airs(b) || (t ? [seats(b), b.duration && N(b.duration, 'minute')].filter(Boolean).join(' · ') : left > 0 ? S(`About ${N(left, 'hour')} left`, `باقي نحو ${N(left, 'hour')}`) : '');
    return `<article class="hh${entering ? ' enter' : ''}" data-id="${b.id}">${wide(b)}${stepOut(b)}
      <div class="hh-panel"><div class="hh-head"><h3 dir="auto">${opener(b)}</h3>${Cover.also(b, 'p', 'tk-ar')}<p class="prog-note" dir="auto">${esc(t ? b.by : b.on || b.by)}</p></div>
      <div class="hh-run"><div class="hh-at">${atBox(b)}${note ? `<p class="prog-note">${note}</p>` : ''}</div>${bar(b)}</div>
      <div class="hh-acts"><button type="button" class="btn solid" data-act="plus" data-id="${b.id}" ${blocked ? 'disabled' : ''} aria-label="${esc(t ? S(`We played ${b.title} once more`, `لعبنا ${b.title} مرة أخرى`) : S(`I played ${b.title} for another hour`, `لعبت ${b.title} ساعة أخرى`))}">${blocked ? S('Not out yet', 'لم تصدر بعد') : t ? S('We played again', 'لعبناها مرة أخرى') : S('Played an hour', 'لعبت ساعة')}</button>
        <div class="acts icos">${ico('done', b, ...(t ? ['Move to What I played', 'انقلها إلى ما لعبته'] : ['Finished it', 'أنهيتها']), 'check')}${ico('pause', b, 'Put on hold', 'أوقفها مؤقتًا', 'pause')}${ico('drop', b, 'Drop it', 'اتركها', 'cross')}${linked(b)}${mover(b)}</div></div></div></article>`;
  }
  const tile = (b, now) => `<button type="button" class="st" data-act="stage" data-id="${b.id}" aria-pressed="${now}"><span class="st-pic" aria-hidden="true">${b.cover ? `<img src="${esc(b.cover)}" alt="" draggable="false">` : Cover.html(b)}</span><span class="st-in"><b dir="auto">${esc(b.title)}</b><span>${N(b.at, table(b) ? 'play' : 'hour')}</span>${b.hours ? `<i class="st-bar"><i style="width:${part(b).toFixed(1)}%"></i></i>` : ''}</span></button>`;

  // Want to play: "3D card hover effects where products pop out" by NaushadAP. The cover leans back, and the character steps out of it with the title.
  const cutout = b => { const s = 's' + b.steam, w = 'w' + b.wd, k = CUTOUTS[s] ? s : CUTOUTS[w] ? w : ''; return k && { ...CUTOUTS[k], src: `assets/cutouts/${k}.webp` }; };
  function pop(b) {
    const c = cutout(b), has = c && !c.none, art = real(b) && has && c.at !== undefined;    // the wide artwork has no title on it, so the logo stands on it from the start. Without a cut-out it only comes in when the cover leans back
    return `<div class="pop${real(b) ? ' real' : ''}${art ? ' art' : ''}" style="--avg:${Cover.tint(b)}${has ? `;--w:${c.w}%;--up:${-(c.up || 15)}%;--x:${c.x || 50}%` : ''}" data-act="look" data-id="${b.id}" aria-hidden="true">
      <div class="pop-back">${b.cover ? `<img src="${esc(b.cover)}" alt="" draggable="false">` : Cover.html(b)}${real(b) ? pic(b, 'library_hero.jpg', 'pop-art').replace('<img', `<img style="object-position:${c?.at ?? 50}% 0"`) : ''}</div>
      ${has ? `<img class="pop-out" src="${c.src}" alt="" loading="lazy" decoding="async" draggable="false">` : ''}${real(b) ? pic(b, 'logo.png', 'pop-title') : has || !b.ios ? '' : `<b class="pop-title" dir="auto">${esc(b.title)}</b>`}</div>`;
  }
  const brief = b => [table(b) && seats(b), table(b) ? b.duration && N(b.duration, 'minute') : b.hours && N(b.hours, 'hour'), b.year].filter(Boolean).join(' · ');
  const wanted = () => list.filter(b => b.status === 'want' && (wantFilter === 'all' || (GROUPS[wantFilter] ? inGroup(wantFilter)(b) : wantFilter === 'own' ? b.own : wantFilter === 'buy' ? !b.own : b.level === wantFilter.slice(1))));
  const poster = b => `<article class="mc" data-id="${b.id}">${pop(b)}${b.level ? `<p class="mc-when ${b.level}">${S(...LEVELS[rank(b)].slice(1))}</p>` : ''}
        <div class="mc-in"><h3 dir="auto">${opener(b)}</h3>${Cover.also(b, 'p', 'mc-ar')}<p class="prog-note" dir="auto">${[b.by, !table(b) && onWhat(b)].filter(Boolean).map(v => `<bdi>${esc(v)}</bdi>`).join(' · ')}</p><p class="prog-note">${airs(b) || brief(b)}</p>
        <div class="acts icos">${ico('start', b, 'Start playing', 'ابدأ اللعب', 'play', 'solid')}${ico('done', b, 'I already played it', 'لعبتها من قبل', 'check')}${ico('own', b, ...(b.own ? ['You own it', 'تملكها', 'owned'] : ['I own it', 'أملكها', 'box']))}${ico('top', b, ...(b.top ? ['Take off Up next', 'أزلها من التالية', 'starred'] : ['Up next', 'التالية', 'star']))}
          <span class="ico i-flag ${b.level}" data-tip="${esc(b.level ? tip(...LEVELS[rank(b)].slice(1)) : tip('How soon', 'متى'))}"><select data-level data-id="${b.id}" aria-label="${esc(S(`How soon you want to play ${b.title}`, `متى تريد أن تلعب ${b.title}`))}">${LEVELS.map(([k, en, ar]) => `<option value="${k}"${k === b.level ? ' selected' : ''}>${esc(tip(en, ar))}</option>`).join('')}</select></span>${linked(b)}${mover(b)}</div></div></article>`;
  function drawWant() {
    const all = list.filter(on('want'));
    const tabs = [['all', 'All', 'الكل', all.length], ...Object.entries(GROUPS).map(([k, w]) => [k, ...w, all.filter(inGroup(k)).length]), ...(all.some(b => b.own) ? [['own', 'I own it', 'أملكها', all.filter(b => b.own).length], ['buy', 'Not mine yet', 'لا أملكها', all.filter(b => !b.own).length]] : []), ...LEVELS.filter(l => l[0]).map(([k, en, ar]) => ['.' + k, en, ar, all.filter(b => b.level === k).length])].filter(t => t[3]);
    if (!tabs.some(t => t[0] === wantFilter)) wantFilter = 'all';
    const full = wanted().sort((a, b) => b.top - a.top || rank(a) - rank(b) || newest(a, b)), some = wantAll || full.length <= 30 ? full : full.slice(0, 24);
    put('b-want', !all.length ? empty(S('Games you want to play go here.', 'هنا ما تريد أن تلعبه.'), 'want', 'Add a game to play', 'أضف لعبة تريدها')
      : `<div class="want-top"><div class="chips" role="group" aria-label="${S('Show', 'اعرض')}">${tabs.map(([k, en, ar, n]) => chip('wanttab', k, en, ar, n, k === wantFilter)).join('')}</div>${full.length > 1 ? `<button class="btn solid" data-act="lucky">${glyph('dice')}<span>${L('Pick one for me', 'اختر لي')}</span></button>` : ''}</div>
      <div class="mc-grid">${some.map(poster).join('')}</div>${some.length < full.length ? more('wantall', full.length) : ''}`);
  }

  // What I played: Reading Room, every one on its board.
  const SAW = [['all', 'All', 'الكل', () => true], ['fav', 'Favourites', 'المفضلة', b => b.fav], ...Object.entries(GROUPS).map(([k, w]) => [k, ...w, inGroup(k)]), ['own', 'I own it', 'أملكها', b => b.own], ['full', '100%', '100%', b => b.full], ['again', 'Finished again', 'أعدت إنهاءها', b => b.times > 1], ['unrated', 'Not rated', 'بلا تقييم', b => !b.score]];
  const lastDay = b => [b.finished, b.log.at(-1)?.[0] || ''].sort().at(-1);
  const SORT = {
    finished: ['Last played', 'آخر ما لعبته', (a, b) => lastDay(b).localeCompare(lastDay(a)) || newest(a, b)], score: ['My score', 'تقييمي', (a, b) => b.score - a.score || b.fav - a.fav || order(a.title, b.title)], time: ['Time played', 'مدة اللعب', (a, b) => time(b) - time(a) || order(a.title, b.title)],
    title: ['Title', 'الاسم', (a, b) => order(a.title, b.title)], year: ['Year', 'السنة', (a, b) => b.year - a.year || order(a.title, b.title)], added: ['Last added', 'آخر إضافة', newest],
  };
  const genres = b => b.genres.split(/[,،]/).map(s => s.trim()).filter(Boolean);
  function perRow() {
    const box = $('b-played'), w = box.clientWidth, n = w < 520 ? 3 : Math.max(3, Math.round((w / 160 - .11) / 1.17));
    box.style.setProperty('--size', Math.max(1, (w - 1) / (n * 1.17 + .11)) + 'px');
    return n;
  }
  // What the filters above the shelves leave.
  const shown = () => list.filter(b => b.status === 'done' && SAW.find(s => s[0] === sawFilter)[3](b) && (!sawGenre || genres(b).includes(sawGenre)) && (!sawSeats || Store.seats(b, +sawSeats)));
  function drawPlayed() {
    const mine = list.filter(on('done'));
    $('tools').hidden = !mine.length;
    $('count').textContent = mine.length ? [[mine.filter(b => !table(b)).length, 'video'], [mine.filter(table).length, 'board']].filter(x => x[0]).map(x => N(...x)).join(' / ') : '';
    const tabs = SAW.map(([k, en, ar, f]) => [k, en, ar, mine.filter(f).length]).filter(t => t[3]);
    if (!tabs.some(t => t[0] === sawFilter)) sawFilter = 'all';
    put('chips', tabs.map(([k, en, ar, n]) => chip('sawtab', k, en, ar, n, k === sawFilter)).join(''));
    const most = Math.min(12, Math.max(0, ...mine.map(b => b.max || b.min)));
    if (sawSeats > most) sawSeats = '';
    $('seatsPick').hidden = !most;
    put('seats', `<option value="">${tip('Any number', 'أي عدد')}</option>` + Array.from({ length: most }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join(''));
    $('seats').value = sawSeats;
    const by = new Map();
    mine.forEach(b => genres(b).forEach(g => by.set(g, (by.get(g) || 0) + 1)));
    if (!by.has(sawGenre)) sawGenre = '';
    $('genrePick').hidden = !by.size;
    put('genre', `<option value="">${tip('All', 'الكل')}</option>` + [...by].sort((a, b) => b[1] - a[1]).map(([g, n]) => `<option value="${esc(g)}">${esc(g)} (${n})</option>`).join(''));
    $('genre').value = sawGenre;
    const full = shown().sort(SORT[$('sort').value][2]);
    const n = rowSize = perRow(), rows = [], some = Math.ceil(36 / n) * n, show = sawAll || full.length <= some + n ? full : full.slice(0, some);
    for (let i = 0; i < show.length; i += n) rows.push(show.slice(i, i + n));
    put('b-played', !mine.length ? empty(S('Every game you played will line up on these shelves.', 'كل ما لعبته سيصطف على هذه الرفوف.'), 'done', 'Add what I played', 'أضف ما لعبته')
      : !show.length ? empty(S('None here.', 'لا شيء هنا.'))
      : rows.map(r => `<div class="rr-row">${r.map(b => `<button class="rr-book" data-act="look" data-id="${b.id}" aria-label="${esc(`${b.title}. ${status(b)}`)}">${Cover.html(b)}<span class="rr-marks">${b.full ? '<i class="full">100%</i>' : ''}${b.score ? `<i>${b.score}</i>` : ''}${b.fav ? '<i class="need heart">♥</i>' : ''}</span></button>`).join('')}</div><div class="rr-names" aria-hidden="true">${r.map(b => `<span data-act="look" data-id="${b.id}"><b dir="auto">${esc(b.title)}</b>${Cover.also(b, 'b', 'rr-too')}</span>`).join('')}</div>`).join('') + (show.length < full.length ? more('sawall', full.length) : ''));
  }

  // On hold and dropped: Book Shelf (realvjy). The picked one faces you, the rest show their spines.
  function drawHold() {
    const all = list.filter(held), tabs = [['all', 'All', 'الكل', all.length], ['paused', 'On hold', 'متوقفة', all.filter(on('paused')).length], ['dropped', 'Dropped', 'تركتها', all.filter(on('dropped')).length]].filter(t => t[3]);
    if (!tabs.some(t => t[0] === holdFilter)) holdFilter = 'all';
    put('holdTabs', tabs.map(([k, en, ar, n]) => chip('holdtab', k, en, ar, n, k === holdFilter)).join(''));
    const some = all.filter(b => holdFilter === 'all' || b.status === holdFilter).sort((a, b) => b.updated - a.updated), b = some.find(x => x.id === holdPick) || some[0];
    holdPick = b?.id;
    const x = document.querySelector('.fx-row')?.scrollLeft || 0;
    put('b-hold', !b ? empty(S('What you stopped, for now or for good, waits here with the hours you played.', 'ما أوقفته مؤقتًا أو تركته ينتظر هنا مع ساعات لعبه.'))
      : `<div class="fx-scene"><div class="fx-row">${some.map(i => `<button class="fx-book" data-act="pick" data-id="${i.id}" aria-label="${esc(i.title)}"><span class="fx-spine">${Cover.spine(i)}</span><span class="fx-cover">${Cover.html(i)}</span></button>`).join('')}</div></div><div class="fx-info" id="fxInfo"></div>`);
    if (!b) return;
    document.querySelector('.fx-row').scrollLeft = x;
    pick(b);
  }
  // Picking only swaps classes, so the cases slide instead of being redrawn.
  function pick(b) {
    holdPick = b.id;
    document.querySelectorAll('.fx-book').forEach(el => { const yes = el.dataset.id === b.id; el.classList.toggle('on', yes); el.setAttribute('aria-pressed', yes); });
    $('fxInfo').innerHTML = `<h3 dir="auto">${esc(b.title)}</h3>${Cover.also(b, 'p', 'fx-ar')}<p class="lbl cob" dir="auto">${metaLine(b)}</p><p>${esc(status(b))}</p>${b.notes ? `<p dir="auto">${esc(b.notes)}</p>` : ''}
      <div class="acts">${ibtn('start', b, 'Pick it up again', 'أكمل اللعب', 'play', 'solid')}${b.status === 'paused' ? ibtn('drop', b, 'Drop it', 'اتركها', 'cross') : ibtn('want', b, 'Give it another chance', 'فرصة أخرى', 'keep')}${ibtn('look', b, 'Open', 'افتح', 'pad')}</div>`;
  }

  function drawFoot() {
    const mine = list.filter(on('done')).sort(newest), step = Math.max(1, Math.floor(mine.length / 70));
    put('footSpines', mine.filter((b, i) => i % step === 0).slice(0, 70).map((b, i) => `<i style="--h:${[100, 92, 96, 88, 98, 90][i % 6]}%">${Cover.spine(b)}</i>`).join(''));
    $('footSpines').hidden = !mine.length;
    put('footLists', SECTIONS.map(([k, en, ar]) => `<a class="lbl" href="#${k}">${L(en, ar)}</a>`).join(''));
    put('footCount', [[mine.length, 'played', 'لعبتها'], [list.filter(on('playing')).length, 'playing', 'ألعبها'], [list.filter(on('want')).length, 'to play', 'أريدها']].map(([n, en, ar]) => `<span><b>${n}</b> ${L(en, ar)}</span>`).join(''));
  }

  const ICONS = { next: 'star', playing: 'play', want: 'keep', played: 'check', hold: 'pause' };
  function render() {
    // Redrawing replaces buttons, so put the keyboard focus back where it was.
    const f = document.activeElement?.closest?.('main [data-act], main [data-at], main select'), home = f?.closest('section')?.id;
    const sel = f && (f.dataset.act ? `[data-act="${f.dataset.act}"]` : 'at' in f.dataset ? '[data-at]' : 'level' in f.dataset ? '[data-level]' : '[data-move]') + (f.dataset.id ? `[data-id="${f.dataset.id}"]` : f.dataset.k ? `[data-k="${CSS.escape(f.dataset.k)}"]` : '');
    if (!$('tabs').firstChild) $('tabs').innerHTML = '<div class="tab-ind" aria-hidden="true"></div>' + SECTIONS.map(([k, en, ar]) => `<a class="lbl i-${ICONS[k]}" href="#${k}" data-k="${k}" data-n="${S(en, ar)}">${L(en, ar)} <i></i></a>`).join('');
    SECTIONS.forEach(([k, , , is]) => { $('tabs').querySelector(`[data-k=${k}] i`).textContent = list.filter(is).length; });
    drawNext(); drawPlaying(); drawWant(); drawPlayed(); drawHold(); drawFoot(); spy();
    if (sel && home) document.querySelector(`#${home} ${sel}`)?.focus({ preventScroll: true });
    if (!$('answer').hidden) answer();
    if ($('look').open) drawLook();
    $('clearSamples').hidden = !samples().length;
    $('detailsBtn').hidden = !list.some(bare);
    const last = localStorage.getItem('games-backup');
    $('backupNote').textContent = last ? S(`Last backup: ${new Date(+last).toLocaleDateString()}`, `آخر نسخة: ${new Date(+last).toLocaleDateString(locale)}`) : S('Your lists are stored in this browser only. Save a backup file now and then.', 'قوائمك محفوظة في هذا المتصفح فقط. احفظ نسخة احتياطية بين حين وآخر.');
    dispatchEvent(new Event('drawn'));
  }

  // ---------- "Did I play it?" ----------
  function answer() {
    const q = $('q').value.trim(), box = $('answer');
    if (!q) { box.hidden = true; return; }
    const hits = Match.search(list, q), one = hits.find(h => Match.same(h.item, { title: q }))?.item || (hits.length === 1 ? hits[0].item : null), had = hits.filter(h => h.item.status === 'done').length;
    const [kind, head] = one ? [one.status === 'done' ? 'own' : 'want', status(one)] : hits.length ? ['some', S(`${hits.length} matches, ${had ? `${had} you played` : 'none you played'}`, `${hits.length} نتائج، لعبت منها ${had}`)] : ['none', S('You haven’t played it', 'لم تلعبها')];
    box.innerHTML = `<p class="verdict ${kind}">${esc(head)}</p><ul>${hits.slice(0, 30).map(({ item: b }) => `<li><button data-act="look" data-id="${b.id}"><span class="mini">${Cover.html(b)}</span><span><b dir="auto">${esc(b.title)}</b><span dir="auto">${metaLine(b)}</span><em>${esc(status(b))}</em></span></button></li>`).join('')}</ul>
      <div class="acts"><button class="btn small" data-act="online">${glyph('plus')}<span>${L('Find it online and add it', 'ابحث عنها وأضفها')}</span></button></div>`;
    box.hidden = false;
  }
  $('q').oninput = $('q').onfocus = answer;
  $('find').addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('q').focus(); $('answer').hidden = true; }
    if (e.key === 'Enter' && e.target === $('q') && $('q').value.trim()) { e.preventDefault(); const b = $('answer').querySelector('li button'); b ? b.click() : ACT.online(); }
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#find, dialog, #toast')) $('answer').hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest('input, textarea, select, dialog')) { e.preventDefault(); $('q').focus(); $('q').select(); } });

  // ---------- One game, opened ----------
  let looking, from = null, folding = false;
  const extras = new Map();          // what the sources add to an opened game, for as long as the page is open
  const known = b => b.wd || b.ios;
  const fact = (k, v) => v ? `<div><dt class="lbl">${k}</dt><dd dir="auto">${esc(v)}</dd></div>` : '';
  const rise = html => html ? `<div class="d-mask"><div class="d-rise">${html}</div></div>` : '';
  const HOW = { BEFORE: ['Before it', 'قبلها'], AFTER: ['After it', 'بعدها'], ADD: ['Expansion', 'إضافة'], VERSION: ['Another version', 'نسخة أخرى'], SAME: ['Same series', 'السلسلة نفسها'] };
  function page(b) {
    const x = extras.get(b.id), links = [...b.links, ...(x?.links || []).map(Store.link).filter(l => l && !b.links.some(m => site(m.url) === site(l.url)))];
    const other = Cover.also(b, 'bdi', '');
    const t = table(b), main = !out(b) ? '' : b.status === 'playing' || (t && b.status === 'done') ? ibtn('plus', b, ...(t ? ['We played it again', 'لعبناها مرة أخرى'] : ['I played an hour', 'لعبت ساعة']), 'plus', 'cobalt') : b.status === 'done' ? ibtn('start', b, 'Play it again', 'العبها من جديد', 'renew') : ibtn('start', b, ...(held(b) ? ['Pick it up again', 'أكمل اللعب'] : ['Start playing', 'ابدأ اللعب']), 'play', 'cobalt');
    const finish = b.status === 'playing' && !t ? ibtn('done', b, 'Finished it', 'أنهيتها', 'check') : '';
    const info = `<div class="pg-info">${rise(b.by && `<p class="pg-by lbl" dir="auto">${esc(b.by)}</p>`)}${rise(`<h2 dir="auto">${esc(b.title)}</h2>`)}${rise(other && `<p class="pg-other">${other}</p>`)}
      ${rise(`<p class="pg-meta lbl">${[format(b), b.year, seats(b), b.duration && N(b.duration, 'minute'), b.hours && S(`about ${N(b.hours, 'hour')}`, `نحو ${N(b.hours, 'hour')}`)].filter(Boolean).join(' / ')}</p>`)}${rise(`<p class="pg-status">${esc(status(b))}.${airs(b) ? ' ' + airs(b) + '.' : ''}</p>`)}
      ${rise(`<dl>${fact(S('I play on', 'ألعبها على'), b.on)}${fact(S('Came out on', 'صدرت على'), Store.split(b.platforms).slice(0, 9).join(', '))}${fact(S('Genres', 'الأنواع'), b.genres)}${fact(S('Series', 'السلسلة'), b.series)}${fact(S('Started', 'بدأتها'), b.started)}${fact(S('Finished', 'أنهيتها'), b.finished)}${b.started && b.finished >= b.started ? fact(S('Took', 'أخذت'), N(days(b.started, b.finished), 'day')) : ''}${fact(S('Last played', 'آخر مرة'), t && lastDay(b))}${fact(b.wd ? 'Metacritic' : t ? 'BoardGameGeek' : 'App Store', b.community && (b.wd ? `${b.community}/100` : t ? `${(b.community / 10).toFixed(1)}/10` : `${(b.community / 20).toFixed(1)}/5`))}${fact(S('I play with', 'ألعبها مع'), b.with)}</dl>`)}
      ${rise(`<div class="acts">${main}${finish}${ibtn('edit', b, 'Edit', 'تعديل', 'pen')}</div>`)}
      ${rise(links.length ? `<p class="pg-links lbl">${S('Links', 'روابط')}: ${links.slice(0, 7).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(l.name || site(l.url))}</bdi> ↗</a>`).join(' ')}</p>` : '')}</div>`;
    const marks = `<div class="pg-marks"><div><h3>${S('My lists', 'قوائمي')}</h3><div class="togs">${Object.entries(STATUS).map(([k, [en, ar, icon]]) => tog('status', b, b.status === k, en, ar, icon, k)).join('')}</div></div>
      ${b.status === 'want' ? `<div><h3>${S('How soon', 'متى')}</h3><div class="togs">${tog('top', b, b.top, 'Up next', 'التالية', b.top ? 'starred' : 'star')}${LEVELS.filter(l => l[0]).map(([k, en, ar]) => tog('level', b, b.level === k, en, ar, 'flag', k)).join('')}</div></div>`
        : `<div><h3>${S('My score', 'تقييمي')}</h3><div class="togs rate" role="group" aria-label="${S('My score', 'تقييمي')}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button type="button" class="tog${n < b.score ? ' under' : ''}" data-act="score" data-id="${b.id}" data-v="${n}" aria-pressed="${n === b.score}">${n}</button>`).join('')}${tog('fav', b, b.fav, 'Favourite', 'المفضلة', b.fav ? 'hearted' : 'heart')}</div></div>`}
      <div><h3>${t ? S('Times played', 'مرات اللعب') : S('Time played', 'مدة اللعب')}</h3>${atBox(b)}${bar(b)}<div class="togs">${tog('own', b, b.own, 'I own it', 'أملكها', b.own ? 'owned' : 'box')}${b.status === 'done' && !t ? tog('full', b, b.full, 'Completed 100%', 'أكملتها 100%', 'cup') : ''}</div></div>
      <div><h3>${S('Notes', 'ملاحظات')}</h3><p class="pg-notes"${b.notes ? ' dir="auto" tabindex="0"' : ''}>${esc(b.notes) || `<span class="hint">${S('No notes yet. Use Edit to write some.', 'لا ملاحظات بعد. اكتبها من تعديل.')}</span>`}</p></div></div>`;
    // What goes with it: Wikidata's when it answers, or the same series here.
    const mine = list.filter(k => k !== b && b.series && Match.norm(k.series) === Match.norm(b.series)), kin = [...(x?.kin || []).map((k, i) => [k, list.find(m => Match.same(m, k)), HOW[k.how], i]), ...mine.filter(m => !x?.kin.some(k => Match.same(k, m))).map(m => [m, m, ['Same series', 'السلسلة نفسها']])];
    const extra = `<div class="pg-more">${x?.story ? `<div class="pg-story"><h3>${S('About it', 'نبذة عنها')}</h3><p class="pg-notes" dir="${x.lang === 'ar' ? 'rtl' : 'ltr'}" lang="${x.lang}" tabindex="0">${esc(x.story)}</p></div>` : ''}
      ${kin.length ? `<div class="pg-kin"><h3>${S('Goes with it', 'مما يرافقها')}</h3><ul class="kin">${kin.map(([k, m, how, i]) => `<li><button ${m ? `data-act="look" data-id="${m.id}"` : `data-act="kin" data-v="${i}"`}><span class="mini">${Cover.html(Store.clean(m || k))}</span><span><b dir="auto">${esc((m || k).title)}</b><em>${S(...how)}${k.year ? ` · ${k.year}` : ''}</em>${table(k) !== t ? `<em>${format(k)}</em>` : ''}<em>${m ? esc(status(m)) : `+ ${S('Want to play', 'أريد أن ألعبها')}`}</em></span></button></li>`).join('')}</ul></div>` : ''}${!x && known(b) ? `<p class="hint" id="extraNote">${S('Looking for what it’s about…', 'نبحث عن نبذة عنها…')}</p>` : ''}</div>`;
    return info + `<div class="pg-cover"><div class="poster">${Cover.html(b)}</div></div>` + marks + extra;
  }
  // Long titles and small windows: the contents get a little smaller until they fit without scrolling.
  const narrow = matchMedia('(max-width: 900px), (max-height: 480px)');
  function fit() {
    const pg = $('look').querySelector('.pg');
    if (!$('look').open || !pg) return;
    $('look').classList.toggle('tall', narrow.matches);
    let z = 1;
    do pg.style.setProperty('--z', z.toFixed(2)); while (!narrow.matches && pg.scrollHeight > pg.clientHeight + 1 && (z -= .04) >= .65);
    if (narrow.matches) pg.style.setProperty('--z', 1);
  }
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function look(id, rect) {
    const b = byId(id), d = $('look');
    if (!b) return;
    const opening = !d.open;
    if (opening) from = rect || null;
    looking = id;
    $('answer').hidden = true;
    if (d.contains($('toast'))) document.body.append($('toast'));
    d.setAttribute('aria-label', b.title);
    d.innerHTML = `<div class="look-in"><div class="pg">${page(b)}</div></div><div class="look-top"><button class="btn box" data-close>${glyph('cross')}<span>${L('Close', 'إغلاق')}</span></button><div class="logo" aria-hidden="true"><svg class="logo-mark" viewBox="0 0 32 17" fill="currentColor"><use href="#mark"/></svg></div></div>`;
    if (opening) d.showModal();
    fit();
    if (opening && !calm.matches) unfold(d);
    if (known(b) && !extras.has(id)) Source.more(b, I18N.mode === 'ar' ? 'ar' : 'en').then(x => { extras.set(id, x); if (looking === id && d.open && !folding) drawLook(); },
      () => { if (looking === id && $('extraNote')) $('extraNote').textContent = S('More about it couldn’t be loaded. Check your connection.', 'تعذّر تحميل النبذة. تأكد من الاتصال.'); });
  }
  // After a change, the open page is rewritten in place.
  function drawLook() {
    const b = byId(looking), d = $('look'), a = document.activeElement?.dataset || {}, pg = d.querySelector('.pg');
    if (!b) return d.close();
    const y = pg.scrollTop, x = pg.querySelector('.kin')?.scrollLeft || 0;
    pg.innerHTML = page(b);
    fit();
    pg.scrollTop = y;
    if (x && pg.querySelector('.kin')) pg.querySelector('.kin').scrollLeft = x;
    if (a.act) d.querySelector(`[data-act="${a.act}"]${a.v ? `[data-v="${a.v}"]` : ''}`)?.focus({ preventScroll: true });
  }
  // The 3D shelf's opening: a sheet unfolds from the tilted cover, the words rise, and the cover comes through like ink.
  function clipFrom() {
    const r = typeof from === 'function' ? from() : from, w = innerWidth, h = innerHeight, ok = r && r.width && r.bottom > 0 && r.top < h, b = ok ? r : new DOMRect(w * .4, h * .25, w * .2, h * .5), px = n => `${Math.max(0, n).toFixed(1)}px`;
    $('look').style.transformOrigin = `${b.x + b.width / 2}px ${b.y + b.height / 2}px`;
    return { clipPath: `inset(${px(b.top)} ${px(w - b.right)} ${px(h - b.bottom)} ${px(b.left)} round 2px)`, transform: 'rotate(-4.5deg)' };
  }
  const FLAT = { clipPath: 'inset(0px 0px 0px 0px round 0px)', transform: 'rotate(0deg)' };
  function unfold(d) {
    d.animate([clipFrom(), FLAT], { duration: 1050, easing: 'cubic-bezier(.76,0,.18,1)' });
    d.querySelectorAll('.d-rise').forEach((el, i) => el.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 900, delay: 620 + i * 75, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    // Beside the page's contents, which may be rewritten while the ink is still moving.
    d.querySelector('.poster').insertAdjacentHTML('beforeend', `<svg class="ink" viewBox="-22 -37 419 699" preserveAspectRatio="none" aria-hidden="true"><defs>
      <filter id="ink-f" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".013" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="95" xChannelSelector="R" yChannelSelector="G"/></filter>
      <mask id="ink-m" maskUnits="userSpaceOnUse" x="-150" y="-150" width="675" height="925"><rect x="-150" y="-150" width="675" height="925" fill="#fff"/><g filter="url(#ink-f)">${[[118, 230], [268, 417], [196, 83], [72, 528], [315, 174], [206, 597], [182, 326]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0"/>`).join('')}</g></mask></defs>
      <rect x="-22" y="-37" width="419" height="699" fill="#EBE9E4" mask="url(#ink-m)"/></svg>`);
    const svg = d.querySelector('.ink'), blobs = [...svg.querySelectorAll('circle')], wait = [0, 120, 220, 300, 360, 420, 180], start = performance.now() + 520;
    (function tick(now) {
      blobs.forEach((b, i) => { const p = Math.max(0, Math.min(1, (now - start - wait[i]) / 1250)); b.setAttribute('r', ((1 - (1 - p) ** 3) * 580).toFixed(1)); });
      if (now - start < 1700 && svg.isConnected) requestAnimationFrame(tick); else svg.remove();
    })(performance.now());
    setTimeout(() => svg.remove(), 3000);
  }
  function fold() {
    const d = $('look');
    if (folding) return;
    if (calm.matches) return d.close();
    folding = true;
    d.querySelectorAll('.look-top, .pg > *').forEach(el => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }));
    const all = [d.animate([FLAT, clipFrom()], { duration: 780, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'forwards' }), d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 480, easing: 'ease-out', fill: 'forwards' })];
    setTimeout(() => { d.close(); all.forEach(a => a.cancel()); folding = false; }, 790);
  }
  $('look').addEventListener('cancel', e => { e.preventDefault(); fold(); });

  // ---------- Add and edit ----------
  const form = $('form'), F = form.elements, FIELDS = ['title', 'status', 'level', 'format', 'on', 'at', 'hours', 'duration', 'min', 'max', 'score', 'started', 'finished', 'times', 'by', 'series', 'year', 'platforms', 'genres', 'native', 'alt', 'with', 'notes'], MARKS = ['top', 'fav', 'own', 'full'];
  let editing = null, base = {}, asked = 0, found = [];
  F.format.innerHTML = `<option value="">${S('Not set', 'غير محدد')}</option>` + Object.entries(FORMATS).map(([k, f]) => `<option value="${k}">${tip(...f)}</option>`).join('');
  $('platformList').innerHTML = Store.PLATFORMS.map(p => `<option value="${p}">`).join('');
  function fill(b) {
    FIELDS.forEach(k => { F[k].value = b[k] || ''; });
    ['status', 'level'].forEach(k => F[k].forEach(r => { r.checked = r.value === b[k]; }));
    MARKS.forEach(k => { F[k].checked = b[k]; });
    F.plays.value = b.at || '';
    F.link.value = b.links[0]?.url || '';
  }
  function openForm(b, isNew) {
    editing = isNew ? null : b;
    base = Store.clean({ status: 'want', ...b });
    form.reset(); fill(base); asked++;
    $('edit-h').textContent = isNew ? S('Add a game', 'أضف لعبة') : S('Edit', 'تعديل');
    $('del').hidden = isNew;
    $('found').innerHTML = '';
    $('seriesList').innerHTML = [...new Set(list.map(x => x.series).filter(Boolean))].map(v => `<option value="${esc(v)}">`).join('');
    sync();
    $('edit').showModal();
  }
  const draft = () => ({ ...base, ...Object.fromEntries(FIELDS.map(k => [k, F[k].value])), ...Object.fromEntries(MARKS.map(k => [k, F[k].checked])), ...(table({ format: F.format.value }) ? { at: F.plays.value } : {}), links: F.link.value.trim() ? [{ ...(base.links[0]?.url === F.link.value.trim() ? base.links[0] : {}), url: F.link.value }, ...base.links.slice(1)] : base.links.slice(1) });
  function sync() {
    const d = draft();
    form.querySelectorAll('[data-when]').forEach(el => { el.hidden = !el.dataset.when.split(' ').includes(d.status); });
    form.querySelectorAll('[data-for]').forEach(el => { el.hidden = (el.dataset.when && !el.dataset.when.split(' ').includes(d.status)) || (el.dataset.for === 'table') !== table(d); });
    $('noPic').hidden = !base.cover;
    $('pic').innerHTML = Cover.html({ ...d, title: d.title || S('Title', 'الاسم') });
    const twin = d.title.trim() && list.find(b => b.id !== editing?.id && Match.same(b, d));
    $('dupe').hidden = !twin;
    $('dupe').innerHTML = twin ? `<b dir="auto">${esc(twin.title)}</b><br>${esc(status(twin))}` : '';
  }
  form.addEventListener('input', e => { e.target.setCustomValidity?.(''); sync(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = !F.title.value.trim() ? [F.title, S('Write the title first.', 'اكتب الاسم أولًا.')] : F.link.value.trim() && !Store.link({ url: F.link.value }) ? [F.link, S('That isn’t a web address.', 'هذا ليس رابطًا.')] : null;
    if (bad) { bad[0].setCustomValidity(bad[1]); bad[0].reportValidity(); return; }
    const d = draft();
    // Moving it to another list here dates it, as the buttons do; a date typed in wins.
    if (editing && d.status !== editing.status) { const m = moved(editing, d.status); for (const k of ['started', 'finished']) if (d[k] === editing[k] && m[k] !== undefined) d[k] = m[k]; if (+d.times === editing.times && m.times) d.times = m.times; }
    $('edit').close();
    const [made] = await save([d], editing ? S('Changes saved', 'حُفظت التغييرات') : S('Added', 'أُضيفت'));
    localise([made.id]);
  });
  $('del').onclick = async () => { const b = editing; $('edit').close(); if ($('look').open) $('look').close(); await save([], S('Deleted', 'حُذفت'), [b]); };
  $('photo').onchange = async e => {
    const f = e.target.files[0], turn = asked;
    e.target.value = '';
    try { const p = await Cover.fromBlob(f); if (turn === asked) { Object.assign(base, p); sync(); } } catch { toast(S('That picture couldn’t be opened. Try a JPG or PNG.', 'تعذّر فتح الصورة. جرّب JPG أو PNG.')); }
  };
  $('noPic').onclick = () => { base.cover = base.tint = ''; sync(); };
  const thumb = x => x.cover ? `<img src="${esc(x.cover)}" alt="" loading="lazy">` : '<span class="nopic"></span>';
  const OFFLINE = () => S('Wikidata can’t be reached. Check your connection and try again.', 'تعذّر الوصول إلى ويكي بيانات. تأكد من الاتصال وحاول مجددًا.');
  $('lookup').onclick = async () => {
    const q = F.title.value.trim(), turn = ++asked;
    if (!q) return F.title.focus();
    $('found').innerHTML = `<p class="hint">${S('Looking…', 'نبحث…')}</p>`;
    let html;
    try { const r = await Source.find(+F.year.value > 1900 && !Match.parseTitle(q).year ? `${q} (${F.year.value})` : q); if (turn !== asked) return; found = r; html = r.length ? `<ul class="found">${r.map((x, i) => `<li><button type="button" data-n="${i}">${thumb(x)}<span><b dir="auto">${esc(x.title)}</b><span>${metaLine(x)}</span></span></button></li>`).join('')}</ul>` : `<p class="hint">${S('Nothing found. Try its English or original name.', 'لم نجد شيئًا. جرّب الاسم الإنجليزي أو الأصلي.')}</p>`; } catch { html = `<p class="hint">${OFFLINE()}</p>`; }
    if (turn === asked) $('found').innerHTML = html;
  };
  $('found').onclick = e => {
    const x = found[e.target.closest('[data-n]')?.dataset.n];
    if (!x) return;
    // What was typed about playing it stays; the facts come from the sources.
    base = Store.clean({ ...draft(), ...x }); fill(base);
    $('found').innerHTML = ''; sync();
  };

  // ---------- Quick add: type, pick, next ----------
  const Q = $('quickForm').elements;
  let picks = [], sel = -1, added = [], webTimer, turnNo = 0, sure = '';
  const HELP = S('Pick one from the results, or press Enter to add the first exact match.', 'اختر من النتائج، أو اضغط إدخال لإضافة المطابق تمامًا.');
  function openQuick(as, text = '') {
    if (as) $('quickForm').querySelector(`[name=as][value=${as}]`).checked = true;
    added = []; picks = []; sel = -1; sure = '';
    $('qTitle').value = text; $('qHelp').textContent = HELP; say(''); drawPicks(); drawAdded();
    $('quick').showModal(); $('qTitle').focus();
    if (text) hunt(0);
  }
  function say(html) { $('qMsg').innerHTML = html; $('qMsg').hidden = !html; }
  // Samples (js/samples.js) never count as the owner's: a real list replaces them.
  const samples = () => list.filter(b => b.sample), own = () => list.filter(b => !b.sample);
  const mineOf = p => list.find(x => Match.same(x, p));
  function drawPicks() {
    $('qList').innerHTML = picks.map((p, i) => { const m = mineOf(p); return `<li role="option" id="qo${i}" data-n="${i}" aria-selected="${i === sel}">${thumb(p)}<span><b dir="auto">${esc(p.title)}</b><span>${metaLine(p)}</span></span>${m ? `<em>${S(...STATUS[m.status || 'want'])}</em>` : ''}</li>`; }).join('');
    $('qTitle').setAttribute('aria-expanded', picks.length > 0);
    sel >= 0 ? $('qTitle').setAttribute('aria-activedescendant', 'qo' + sel) : $('qTitle').removeAttribute('aria-activedescendant');
    $('qo' + sel)?.scrollIntoView({ block: 'nearest' });
  }
  function drawAdded() {
    const all = added.map(byId).filter(Boolean);
    $('qAdded').innerHTML = all.length ? `<h3>${S(`${N(all.length, 'game')} added`, `أضفت ${N(all.length, 'game')}`)}</h3><ul class="added">${all.map(b => `<li><span class="mini">${Cover.html(b)}</span><span><b dir="auto">${esc(b.title)}</b><span>${esc(status(b))}</span></span><button type="button" class="link" data-undo="${b.id}">${S('Remove', 'أزلها')}</button></li>`).join('')}</ul>` : '';
  }
  function hunt(delay = 450) {
    const text = $('qTitle').value.trim(), turn = ++turnNo;
    clearTimeout(webTimer);
    if (text.length < 2) { picks = []; drawPicks(); $('qHelp').textContent = HELP; return; }
    webTimer = setTimeout(async () => {
      $('qHelp').textContent = S('Looking…', 'نبحث…');
      try { const r = await Source.find(text); if (turn !== turnNo) return; picks = r; $('qHelp').textContent = r.missing ? S(...MISSING[r.missing]) : r.length ? HELP : S('Nothing by that name. Try its English or original name, or press Enter to add it as typed.', 'لا شيء بهذا الاسم. جرّب الاسم الإنجليزي أو الأصلي، أو اضغط إدخال لإضافته كما كتبته.'); }
      catch { if (turn !== turnNo) return; picks = []; $('qHelp').textContent = S('The search can’t be reached. Press Enter to add it as typed, and find its details later.', 'تعذّر الوصول إلى البحث. اضغط إدخال لإضافته كما كتبته وابحث عن تفاصيله لاحقًا.'); }
      sel = -1; drawPicks();
    }, delay);
  }
  $('qTitle').oninput = () => { sure = ''; say(''); hunt(); };
  $('qTitle').onkeydown = e => {
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !picks.length) return;
    e.preventDefault();
    sel = e.key === 'ArrowDown' ? Math.min(picks.length - 1, sel + 1) : Math.max(-1, sel - 1);
    drawPicks();
  };
  // As on each list: something played counts once; something being played starts today.
  const placed = (p, to) => Store.clean({ ...p, ...moved({ status: '', times: 0, at: 0, started: '', finished: '', format: p.format }, to), added: Date.now() });
  const MISSING = { most: ['Only phone games can be searched right now. Try again in a minute for the rest.', 'يمكن البحث عن ألعاب الهاتف فقط الآن. حاول بعد دقيقة للباقي.'], phones: ['The App Store can’t be searched right now, so some phone games may be missing.', 'تعذّر البحث في App Store الآن، فقد تنقص بعض ألعاب الهاتف.'] };
  async function quickAdd(p) {
    const m = mineOf(p), to = Q.as.value;
    const old = m?.sample ? [m] : [];            // a sample gives way to the real one
    if (m && !m.sample && m.status === to) { say(`<b dir="auto">${esc(m.title)}</b><br>${esc(status(m))}`); return; }
    if (m && !m.sample) { await change(m, { ...moved(m, to), own: m.own || Q.own.checked }); say(`<b dir="auto">${esc(m.title)}</b><br>${S('Was already here, and moved.', 'كانت هنا، وانتقلت إلى القائمة الجديدة.')}`); drawPicks(); return; }
    const [made] = await save([{ ...placed(p, to), own: Q.own.checked }], '', old);
    added.unshift(made.id); say(''); drawAdded(); drawPicks();
    bare(made) ? enrich([made.id]).then(drawAdded) : localise([made.id]);
  }
  $('quickForm').onsubmit = async e => {
    e.preventDefault();
    const text = $('qTitle').value.trim();
    if (!text) return;
    const exact = sel >= 0 ? picks[sel] : picks.find(p => Match.same(p, Match.parseTitle(text))) || picks.find(p => p.aka.split(' | ').some(x => Match.norm(x) === Match.norm(text)));
    if (!exact && picks.length && sure !== text) { sure = text; say(S('Pick the right one from the results, or press Enter again to add it as typed.', 'اختر الصحيح من النتائج، أو اضغط إدخال مرة أخرى لإضافته كما كتبته.')); return; }
    turnNo++; clearTimeout(webTimer);
    await quickAdd(exact || Match.parseTitle(text));
    $('qTitle').value = ''; picks = []; sel = -1; drawPicks(); $('qHelp').textContent = HELP; $('qTitle').focus();
  };
  // Clicking keeps the results open, so several games go in with one click each.
  $('qList').onclick = async e => { const p = picks[e.target.closest('[data-n]')?.dataset.n]; if (p) { await quickAdd(p); $('qTitle').focus(); } };
  $('qAdded').onclick = async e => { const b = byId(e.target.dataset.undo); if (b) { added = added.filter(x => x !== b.id); await save([], '', [b]); drawAdded(); drawPicks(); } };
  $('qFull').onclick = () => { const p = { ...(picks[sel] || { title: $('qTitle').value }), status: Q.as.value, own: Q.own.checked }; $('quick').close(); openForm(p, true); };

  // ---------- Add a list ----------
  const bulk = $('bulkForm').elements, shared = () => ({ format: bulk.format.value, on: bulk.on.value, own: bulk.own.checked });
  function bulkParse() {
    const add = [], skip = [];
    for (const p of bulk.list.value.split('\n').map(Match.parseLine).filter(Boolean).map(l => ({ ...Match.parseTitle(l), ...shared() }))) ([...own(), ...add].some(x => Match.same(x, p)) ? skip : add).push(p);
    return { add, skip };
  }
  $('bulkForm').oninput = () => {
    const { add, skip } = bulkParse();
    $('bulkGo').disabled = !add.length;
    $('bulkGo').textContent = add.length ? S(`Add ${N(add.length, 'game')}`, `أضف ${N(add.length, 'game')}`) : S('Add', 'أضف');
    $('bulkNote').innerHTML = skip.length ? `<div class="dupe"><p>${S('Already here or repeated, so skipped:', 'موجودة أو مكررة، فلن تُضاف:')}</p><ul>${skip.map(b => `<li dir="auto">${esc(b.title)}</li>`).join('')}</ul></div>` : '';
  };
  $('bulkForm').onsubmit = async e => {
    e.preventDefault();
    const { add } = bulkParse(), now = Date.now();
    if (!add.length) return;
    $('bulk').close();
    const made = await save(add.map((p, i) => ({ ...placed(p, bulk.as.value), added: now - i })), S(`${N(add.length, 'game')} added. Finding their covers…`, `أضفت ${N(add.length, 'game')}. نبحث عن أغلفتها…`), samples());
    enrich(made.map(b => b.id));
  };

  // ---------- Details and covers in the background ----------
  const bare = b => !b.offlist && (!known(b) || !b.cover);
  // What was found about a title, as changes to the one here. What is the owner's own stays, and so does an Arabic title.
  function facts(b, { status, at, score, notes, times, started, finished, on, with: _, own, hours, ...m }) {
    const p = Object.fromEntries(Object.entries(m).filter(([k, v]) => v || k === 'nextAt' || k === 'near'));
    if (/\p{Script=Arabic}/u.test(b.title)) delete p.title;
    if (b.cover.startsWith('data:')) { delete p.cover; delete p.tint; }
    // The number of the very edition in an imported list isn't changed for another edition's.
    for (const k of ['bgg', 'steam', 'ios']) if (b[k]) delete p[k];
    return p;
  }
  let busy = Promise.resolve();
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const queue = f => (busy = busy.then(f, f));       // one errand at a time
  // Finds each by number, or by a title that matches in full. Anything less certain is left for Edit.
  const enrich = ids => queue(async () => {
    let got = 0, failed = 0;
    const todo = ids.map(byId).filter(b => b && bare(b)), listed = todo.filter(b => b.bgg && !known(b));
    const take = async (id, m) => { const now = byId(id); if (m && now && !list.some(x => x !== now && known(m) && ((m.wd && x.wd === m.wd) || (m.ios && x.ios === m.ios)))) { await quiet([[id, facts(now, m)]]); return true; } };
    // An imported list has BoardGameGeek's numbers: many in one question.
    if (listed.length > 1) try { const all = await Source.byNumber('bgg', listed.map(b => b.bgg)); for (const b of listed) if (await take(b.id, all.find(m => m.bgg === b.bgg)) && !bare(byId(b.id))) got++; render(); } catch { failed = 1; }
    for (const { id } of todo) {
      const b = byId(id);
      if (!b || !bare(b)) continue;
      if (failed >= 3) break;
      try {
        let m = known(b) || b.steam || b.bgg ? await Source.details(b) : null;
        if (!m && !known(b)) { const q = b.year ? `${b.title} (${b.year})` : b.title, is = x => Match.same(x, b); m = (await Source.find(q, 8, false)).find(is) || (table(b) ? null : (await Source.find(q, 8)).find(is)); if (m && !m.cover) m = await Source.details(m) || m; }
        failed = 0;
        if (await take(id, m)) { got++; render(); }
      } catch { failed++; }
      await wait(600);                                // the sources ask not to be hurried
    }
    localise(ids);
    return { got, offline: failed >= 3 };
  });
  // Covers are kept here, small, so the library opens without internet.
  async function localise(ids) {
    const todo = ids.filter(id => byId(id)?.cover.startsWith('https:')), done = [];
    const worker = async () => {
      while (todo.length) {
        const id = todo.shift(), url = byId(id)?.cover;
        if (!url) continue;
        try { const p = await Source.picture(url); if (byId(id)?.cover === url) done.push([id, { cover: p.cover, tint: p.tint }]); } catch { /* shown from where it is until next time */ }
        if (done.length >= 12) await quiet(done.splice(0));
      }
    };
    await Promise.all([1, 2, 3].map(worker));
    if (done.length) await quiet(done.splice(0));
  }
  // Release dates of games on their way, which often move. On its own at most every twelve hours.
  async function refresh(byHand) {
    const due = list.filter(b => b.status !== 'dropped' && b.wd && b.nextAt);
    if (!byHand && Date.now() - (+localStorage.getItem('games-checked') || 0) < 12 * 36e5) return;
    if (!due.length) { if (byHand) toast(S('Every game on your lists is already out', 'كل ما في قوائمك صدر بالفعل')); return; }
    if (byHand) toast(S('Checking…', 'نفحص…'));
    let now;
    try { now = await Source.many(due.map(b => b.wd)); } catch { if (byHand) toast(OFFLINE()); return; }
    const found = due.map(b => [b, now.find(x => x.wd === b.wd)]).filter(x => x[1]), news = found.filter(([b, m]) => b.nextAt !== m.nextAt).length;
    await quiet(found.map(([b, m]) => [b.id, { nextAt: m.nextAt, near: m.near, year: m.year || b.year }]));
    localStorage.setItem('games-checked', Date.now());
    render();
    if (byHand) toast(news ? S(`The date changed for ${N(news, 'game')}`, `تغيّر موعد ${N(news, 'game')}`) : S('No date has changed', 'لم يتغير أي موعد'));
  }

  // ---------- Backup and import ----------
  function backup() {
    if (samples().length && !own().length) return toast(S('Only samples are here, so there is nothing to back up', 'هنا أمثلة فقط، فلا شيء لحفظه'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'my-games', version: 1, saved: new Date().toISOString(), games: own() }, null, 1)], { type: 'application/json' }));
    a.download = `alaabi-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    localStorage.setItem('games-backup', Date.now());
    render();
  }
  async function bringIn(all) {
    const add = [];
    for (const b of all) if (![...own(), ...add].some(x => Match.same(x, b))) add.push(b);
    const had = all.length - add.length;
    if (!add.length) return toast(all.length ? S('Those are all here already', 'كلها موجودة هنا') : S('That list is empty', 'القائمة فارغة'));
    const now = Date.now(), made = await save(add.map((b, i) => ({ ...b, added: now - i })), S(`${N(add.length, 'game')} added${had ? `, ${had} already here` : ''}`, `أضفت ${N(add.length, 'game')}${had ? `، و${had} موجودة` : ''}`), samples());
    enrich(made.map(b => b.id));
  }
  $('file').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    let text = '', data;
    try { text = await f.text(); } catch { /* answered below */ }
    if ($('import').open) $('import').close();
    const come = /^\s*\{/.test(text) ? null : Import.list(text);
    if (come) return bringIn(come);
    try { data = JSON.parse(text); } catch { /* answered below */ }
    if (data?.app !== 'my-games' || !Array.isArray(data.games)) return toast(S('That isn’t an Alaabi backup, or a table with a column of titles.', 'هذا ليس نسخة من ألعابي ولا جدولًا فيه عمود للأسماء.'));
    // The newer version of each wins, and nothing here is removed.
    const back = data.games.filter(b => b?.title).map(Store.clean).filter(b => !byId(b.id) || b.updated > byId(b.id).updated);
    if (back.length) { await Store.put(back); await Store.remove(samples().map(b => b.id)); }
    await load();
    toast(back.length ? S(`${N(back.length, 'game')} restored`, `استُرجع ${N(back.length, 'game')}`) : S('Everything in that backup is already here', 'كل ما في النسخة موجود هنا'));
  };
  // ---------- Clicks ----------
  function redraw(draw, box, k) { draw(); dispatchEvent(new Event('drawn')); $(box).querySelector(`.chip[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); }
  // A light runs over the cards and stops on one.
  async function draw1(el, can, cardsAre, none) {
    const one = can[Math.random() * can.length | 0], cards = [...document.querySelectorAll(cardsAre)];
    if (!one) return toast(none);
    el.disabled = true;
    if (!calm.matches) for (let i = 0; i < 9 && cards.length > 1; i++) { const c = cards[Math.random() * Math.min(12, cards.length) | 0]; c.classList.add('lit'); await wait(70 + i * 12); c.classList.remove('lit'); }
    el.disabled = false;
    look(one.id, cards.find(c => c.dataset.id === one.id)?.querySelector('.cov, .pop-back')?.getBoundingClientRect());
  }
  const ACT = {
    quick: (b, el) => openQuick(el.dataset.as),
    online: () => { const q = $('q').value.trim(); $('answer').hidden = true; $('q').value = ''; openQuick('', q); },
    look: (b, el) => look(b.id, (el.closest('li, article, .rr-book, .fx-book') || el).querySelector('.cov, .pop-back')?.getBoundingClientRect()),
    stage: b => { staged = b.id; entering = true; drawPlaying(); entering = false; document.querySelector(`.st[data-id="${b.id}"]`)?.focus({ preventScroll: true }); },
    pick, edit: b => openForm(b),
    start: b => move(b, 'playing'), done: b => move(b, 'done'), pause: b => move(b, 'paused'), drop: b => move(b, 'dropped'), want: b => move(b, 'want'),
    plus: async (b, el) => {
      return reach(b, b.at + 1);
    },
    status: (b, el) => b.status === el.dataset.v ? null : move(b, el.dataset.v),
    score: (b, el) => change(b, { score: b.score === +el.dataset.v ? 0 : +el.dataset.v }),
    fav: b => change(b, { fav: !b.fav }), full: b => change(b, { full: !b.full }),
    own: b => change(b, { own: !b.own }, b.own ? S('No longer marked as yours', 'لم تعد مسجلة عندك') : S('Marked as yours', 'سُجّل أنك تملكها')),
    top: b => change(b, { top: !b.top }, b.top ? S('Off the Up next shelf', 'أُزيلت من رف التالية') : S('On the Up next shelf', 'على رف التالية')),
    level: (b, el) => change(b, { level: b.level === el.dataset.v ? '' : el.dataset.v }),
    kin: async (b, el) => { const k = extras.get(looking)?.kin[+el.dataset.v]; if (k) { const [made] = await save([placed(k, 'want')], S(...SAID.want)); localise([made.id]); } },
    wanttab: (b, el) => { wantFilter = el.dataset.k; wantAll = false; redraw(drawWant, 'b-want', wantFilter); },
    wantall: () => { wantAll = true; redraw(drawWant, 'b-want', wantFilter); },
    sawtab: (b, el) => { sawFilter = el.dataset.k; sawAll = false; redraw(drawPlayed, 'chips', sawFilter); },
    sawall: () => { sawAll = true; redraw(drawPlayed, 'chips', sawFilter); },
    holdtab: (b, el) => { holdFilter = el.dataset.k; redraw(drawHold, 'holdTabs', holdFilter); },
    lucky: (b, el) => draw1(el, wanted().filter(out), '.mc', S('None of these is out yet', 'لم تصدر أي منها بعد')),
    // From what is on the shelves: the platform, players and genre chosen above them count.
    tonight: (b, el) => draw1(el, shown(), '#b-played .rr-book', S('No game here to choose from', 'لا لعبة هنا للاختيار منها')),
    bulk: () => { $('bulkForm').reset(); $('bulkForm').oninput(); $('bulk').showModal(); },
    import: () => $('import').showModal(),
    details: async () => {
      const ids = list.filter(bare).map(b => b.id);
      toast(S(`Looking for ${N(ids.length, 'game')}. You can keep using the page.`, `نبحث عن ${N(ids.length, 'game')}. يمكنك متابعة استخدام الصفحة.`));
      const { got, offline } = await enrich(ids);
      toast(offline ? OFFLINE() : got ? S(`Found ${N(got, 'game')}`, `وجدنا ${N(got, 'game')}`) : S('No sure match. Open one, choose Edit, then Find details.', 'لا مطابقة مؤكدة. افتح اللعبة واختر تعديل ثم ابحث عن التفاصيل.'));
    },
    refresh: () => refresh(true),
    samples: showSamples,
    'clear-samples': () => save([], S('Samples removed', 'أُزيلت الأمثلة'), samples()),
    colours: () => { const yes = document.documentElement.classList.toggle('true-colours'); localStorage.setItem('games-colours', yes ? 'own' : 'print'); $('colours').setAttribute('aria-pressed', yes); },
    reports: () => Reports.open(), install: () => dispatchEvent(new Event('install')), backup, restore: () => $('file').click(),
  };
  document.addEventListener('click', e => {
    const lang = e.target.closest('[data-ui]:not(html)');
    if (lang) return I18N.set(lang.dataset.ui);
    const el = e.target.closest('[data-act], [data-close]');
    if (!el) return;
    if ('close' in el.dataset) return el.closest('dialog') === $('look') ? fold() : el.closest('dialog').close();
    if (el.closest('#menu')) $('menu').hidePopover();
    const b = el.dataset.id && byId(el.dataset.id);
    if (!el.dataset.id || b) ACT[el.dataset.act](b, el);
  });
  document.addEventListener('change', e => {
    const el = e.target, b = byId(el.dataset?.id);
    if (!b) return;
    if ('move' in el.dataset && el.value) move(b, el.value);
    if ('level' in el.dataset) change(b, { level: el.value });
    if ('at' in el.dataset) reach(b, el.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('[data-at]')) { e.preventDefault(); e.target.blur(); } });

  $('tonight').innerHTML = `${glyph('dice')}<span>${L('What shall we play?', 'ماذا نلعب؟')}</span>`;
  $('sort').innerHTML = Object.entries(SORT).map(([k, [en, ar]]) => `<option value="${k}">${tip(en, ar)}</option>`).join('');
  if (SORT[localStorage.getItem('games-sort')]) $('sort').value = localStorage.getItem('games-sort');
  $('sort').onchange = e => { localStorage.setItem('games-sort', e.target.value); drawPlayed(); };
  $('seats').onchange = e => { sawSeats = e.target.value; sawAll = false; drawPlayed(); };
  $('genre').onchange = e => { sawGenre = e.target.value; sawAll = false; drawPlayed(); };
  $('menu').querySelectorAll('[data-ui]').forEach(x => x.setAttribute('aria-pressed', x.dataset.ui === I18N.mode));
  if (localStorage.getItem('games-colours') !== 'print') { document.documentElement.classList.add('true-colours'); $('colours').setAttribute('aria-pressed', true); }

  // Without a mouse, the card in the middle of the screen is the one that opens up.
  if (matchMedia('(hover: none)').matches) {
    const mid = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: '-46% 0px -46%' });
    addEventListener('drawn', () => { mid.disconnect(); document.querySelectorAll('.mc, .hh').forEach(el => mid.observe(el)); });
  }
  // Cases on the shelf lean toward the pointer.
  $('b-played').addEventListener('pointermove', e => {
    const b = e.target.closest('.rr-book');
    if (!b || e.pointerType === 'touch') return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    b.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  new ResizeObserver(() => { if (rowSize && perRow() !== rowSize) drawPlayed(); }).observe($('b-played'));

  // Highlight the section on screen.
  let here = 'next';
  function spy() {
    $('tabs').querySelectorAll('a').forEach(a => a.dataset.k === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const a = $('tabs').querySelector('[aria-current]'), ind = $('tabs').querySelector('.tab-ind');
    if (!a) return;
    ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`;
    const t = $('tabs').getBoundingClientRect(), r = a.getBoundingClientRect();
    $('tabs').scrollLeft += r.left + r.width / 2 - (t.left + t.width / 2);
  }
  const eye = new IntersectionObserver(es => { es.forEach(x => { if (x.isIntersecting) here = x.target.id; }); spy(); }, { rootMargin: '-35% 0px -60% 0px' });
  SECTIONS.forEach(([k]) => eye.observe($(k)));
  addEventListener('resize', spy);
  document.fonts?.ready.then(spy);

  // Made-up lists of real games. An empty library gets them on its own once; after that they come only when asked for.
  async function showSamples() {
    const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); }, now = Date.now();
    const add = SAMPLES.map((b, i) => Store.clean({ ...b, id: 'sample-' + (b.wd || b.ios), sample: true, started: b.started ? ago(b.started) : '', finished: b.finished ? ago(b.finished) : '', log: (b.log || []).map(([d, n]) => [ago(d), n]), added: now - i }));
    localStorage.setItem('games-samples', 'shown');
    await Store.put(add);
    await load();
    toast(S('These are samples. Remove them from More.', 'هذه أمثلة. أزلها من المزيد.'));
    localise(add.map(b => b.id));
  }
  // The owner's own games (js/mygames.js) go in once per browser, batch by batch, skipping any already here.
  async function mine() {
    const had = +localStorage.getItem('games-mine') || 0, last = Math.max(0, ...MY_GAMES.map(b => b.batch || 1)), now = Date.now();
    if (had >= last) return;
    const add = MY_GAMES.filter(b => (b.batch || 1) > had && !own().some(x => Match.same(x, b))).map((b, i) => Store.clean({ ...b, added: now - i }));
    if (add.length) { const old = samples().map(b => b.id); await Store.put(add); await Store.remove(old); list = own().concat(add); render(); enrich(add.map(b => b.id)); }
    // A cover found later for one that was added without any.
    await quiet(MY_GAMES.filter(b => b.offlist && b.cover).map(b => [own().find(x => x.offlist && !x.cover && Match.same(x, b))?.id, { cover: b.cover }]).filter(x => x[0]));
    render();
    localStorage.setItem('games-mine', last);
  }
  window.App = { list: () => list, look, toast, status, table, onWhat, GROUPS, groups, genres, format, days, ymd, ACT, SORT: order };
  Store.onChange(load);
  navigator.storage?.persist?.();
  load().then(mine).then(() => list.length || localStorage.getItem('games-samples') ? null : showSamples()).then(() => {
    refresh();
    localise(list.map(b => b.id));
    const what = new URLSearchParams(location.search).get('do');
    if (what === 'quick' || what === 'reports') ACT[what](null, document.body); else if (what === 'tonight') ACT.tonight(null, $('tonight')); else if (what === 'search') $('q').focus();
  }).catch(e => { console.error(e); toast(S('Your lists couldn’t be loaded. This browser may be blocking storage for this page.', 'تعذّر تحميل قوائمك. ربما يمنع المتصفح التخزين لهذه الصفحة.')); });
})();

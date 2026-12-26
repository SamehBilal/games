// The owner's own games, for lists sent in a chat or typed by hand. Each browser gets every batch once, and what is deleted
// stays deleted. Add new ones with the next batch number:
//   { batch: 1, title: 'Hades', year: 2020, status: 'done', on: 'Nintendo Switch', own: true, score: 9, at: 60 }
//   { batch: 1, title: 'Catan', format: 'BOARD', status: 'done', own: true, at: 12 }
// status: want, playing, done, paused or dropped. at: hours played, or for a table game how many times. on: the platform.
// format: VIDEO, BOARD or CARD, needed when both exist (Catan). The rest (cover, maker, platforms, players) is found by title and
// year; add wd: <Wikidata number>, steam:, bgg: or ios: when a title could be mistaken for another. offlist: true is for what
// none of them has, so nothing else is taken for it.
window.MY_GAMES = [
];

// Characters and boxes cut out of their artwork, which step out of the card in Want to play (and out of the stage in Playing).
// Pictures are in assets/cutouts/: s<Steam number>.webp or w<Wikidata number>.webp. A game without one lifts its logo or name instead.
// w: width in % of the card. up: how far it rises, in % of its own height (15 unless given). none: there is no cut-out, only the place to crop. x: its middle on the card, in % (50).
// at: where the character stands in Steam's wide artwork, in % (0 left, 100 right), to crop the card from it.
// stage: the cut-out's place in that 1920x620 artwork, as left, top, right, bottom.
window.CUTOUTS = {
  s1174180: { w: 124, up: 29, at: 79 },    // Red Dead Redemption 2
  s1086940: { w: 100, at: 15 },    // Baldur's Gate 3
  s1593500: { w: 104, at: 46 },    // God of War
  s367520: { w: 128, up: 36, x: 66, at: 47 },     // Hollow Knight
  w531592: { w: 104, up: 27 },             // Pandemic
  w18956795: { w: 104, up: 38 },            // Exploding Kittens
  w44367843: { w: 118, up: 82 },           // Azul
  w65784798: { w: 112 },           // Wingspan
  s413150: { none: true, at: 100 },    // Stardew Valley
  s1145360: { w: 100, at: 50, stage: [780, 60, 1163, 620] },    // Hades
};

const assert = require('assert');
const { BUILDINGS } = require('./items.js');
const E = require('./engine.js');
const item = { ...BUILDINGS[0].items[0], cards: BUILDINGS[0].cards, bonus: { kind: 'none', v: {} }, start: 0 }, rules = E.defaultRules();
const C = Object.fromEntries(item.cards.map(c => [c.kind, c]));
const total = (kinds, r = rules, rng) => { const p = E.play(item, kinds.map(k => C[k]), r, rng); return p[0] + p[1]; };
const low = () => 0, high = () => 0.999;
assert.equal(total(['cut', 'cut', 'cut', 'cut'], rules, low), 10 * 13);
assert.equal(total(['cut', 'cut', 'banquet'], rules, high), 6 * 18);
assert.equal(total(['cut', 'cut', 'heat', 'cut'], rules, high), 18 * 4 + 8);
assert.equal(total(['cut', 'banquet', 'cut'], rules, high), 6 * 18);
assert.equal(total(['banquet', 'cut'], rules, high), 18);
assert.equal(total(['heat'], rules, high), 8);
const rolls = (...x) => () => x.shift(); // color, retrigger?, again?, stop, colors
assert.equal(total(['heat'], rules, rolls(0, .1, .1, .9, 0, 0)), 24); // a retrigger can retrigger again
assert.equal(total(['ferment', 'heat'], rules, high), 24);
assert.equal(total(['ferment', 'slow', 'heat'], rules, high), 24 + 3 * 8);
assert.equal(total(['heat', 'slow'], rules, high), 8);
assert.equal(total(['season', 'cut'], rules, high), 18);
assert.equal(total(['cut', 'season'], rules, high), 36);
assert.equal(total(['cut', 'heat', 'exact'], rules, high), 26);
assert.equal(total(['cut', 'cut', 'exact'], rules, high), 108);
assert.deepEqual(E.play(item, [C.cut, C.bake], rules, high), [9, 9]);
assert.deepEqual(E.play({ ...item, colors: 3 }, [C.cut, C.bake], rules, high), [6, 6, 6]);
assert.equal(BUILDINGS[0].items.length, 25);
const withBonus = (kind, kinds, rng, v = {}) => E.play({ ...item, bonus: { kind, v } }, kinds.map(k => C[k]), rules, rng);
assert.deepEqual(withBonus('extra', ['cut'], low, { chance: 25 }), [26, 0]);
assert.deepEqual(withBonus('streak', ['cut', 'cut', 'cut', 'cut'], low, { points: 20, times: 4 }), [150, 20]);
assert.deepEqual(withBonus('streak', ['cut', 'cut', 'cut'], low, { points: 20, times: 4 }), [78, 0]);
assert.deepEqual(withBonus('streak', ['cut', 'cut', 'cut', 'banquet', 'cut'], low, { points: 20, times: 4 }), [215, 20]);
assert.deepEqual(withBonus('lower', ['cut'], low), [0, 0]);
assert.deepEqual(withBonus('lower', ['cut', 'bake'], high), [9, 9]);
assert.deepEqual(withBonus('cutLowest', ['cut', 'cut'], low), [26, 13]);
assert.deepEqual(withBonus('cutMax', ['cut'], low), [18, 0]);
assert.deepEqual(withBonus('gap', ['cut', 'bake'], high, { points: 5, gap: 5 }), [14, 14]);
assert.deepEqual(withBonus('gap', ['cut'], high, { points: 5, gap: 5 }), [0, 18]);
assert.deepEqual(withBonus('heatCount', ['ferment', 'heat', 'heat', 'heat'], high, { points: 3, times: 7 }), [3, 75]);
assert.deepEqual(withBonus('heatCount', ['ferment', 'heat', 'heat'], high, { points: 3, times: 7 }), [0, 48]);
for (const i of BUILDINGS[0].items) if (i.bonus) assert.deepEqual(Object.keys(i.bonus.v), Object.keys(E.BONUSES[i.bonus.kind].v));
assert(E.allDecks(item).every(d => d.reduce((a, b) => a + b) === 7 && d.every((n, i) => n <= item.cards[i].max)));
// Forge
const forge = { name: 'f', start: 0, deckSize: 7, colors: 2, stars: [], bonus: { kind: 'none', v: {} }, cards: BUILDINGS[1].cards };
const F = Object.fromEntries(forge.cards.map(c => [c.kind, c]));
const fp = (kinds, r = {}) => E.play(forge, kinds.map(k => F[k]), { ...rules, ...r }, low);
assert.deepEqual(fp(['expert', 'expert', 'forge', 'expert']), [5 + 9 + 5 + 13, 0]);
assert.deepEqual(fp(['forge', 'heatUp', 'heatUp', 'forge']), [5 + 17, 0]);
assert.deepEqual(fp(['charge', 'forge']), [5, 5]);
assert.deepEqual(fp(['multi', 'forge', 'forge']), [20, 0]);
assert.deepEqual(fp(['multi', 'multi', 'forge', 'forge']), [30, 0]);
assert.deepEqual(fp(['multi', 'multi', 'forge']), [25, 0]);
assert.deepEqual(fp(['reforge', 'multi', 'forge']), [45, 30]);
assert.deepEqual(fp(['pyro']), [18, 0]);
assert.deepEqual(fp(['heatUp', 'pyro']), [24, 0]);
assert.deepEqual(fp(['heatUp', 'charge', 'pyro']), [72, 72]);
assert.deepEqual(fp(['heatUp', 'heatUp', 'pyro']), [30, 0]);
assert.deepEqual(fp(['reforge', 'charge', 'pyro']), [28, 28]);
assert.deepEqual(fp(['heatUp', 'soulbind', 'forge']), [11 + 11, 0]);
assert.deepEqual(fp(['multi', 'forge', 'soulbind', 'forge']), [15 + 5 + 15, 0]);
assert.deepEqual(fp(['heatUp', 'soulbind', 'soulbind', 'forge']), [10 + 23, 0]);
assert.deepEqual(fp(['multi', 'expert', 'expert']), [5 + 9 + 13 + 17, 0]);
assert.deepEqual(fp(['forge', 'sharpen', 'forge', 'forge']), [15, 0]);
assert.deepEqual(fp(['sharpen', 'forge', 'forge', 'charge']), [10 + 20, 0]);
assert.deepEqual(E.play({ ...forge, bonus: { kind: 'first', v: { cards: 3 } } }, Array(4).fill(F.forge), rules, low), [35, 0]);
const withB = (kind, v, kinds, r = {}) => E.play({ ...forge, bonus: { kind, v } }, kinds.map(k => F[k]), { ...rules, ...r }, low);
assert.deepEqual(withB('extra', { chance: 25 }, ['multi', 'forge']), [30, 0]);
assert.deepEqual(withB('extra', { chance: 25 }, ['charge', 'pyro']), [36, 36]);
assert.deepEqual(withB('enhanced', { cards: 2 }, ['heatUp', 'charge', 'forge']), [22, 22]);
assert.deepEqual(withB('enhanced', { cards: 2 }, ['heatUp', 'forge']), [11, 0]);
assert.deepEqual(withB('enhanced', { cards: 2 }, ['heatUp', 'charge', 'pyro']), [96, 96]);
assert.deepEqual(withB('forgeAll', { cards: 1 }, ['expert', 'forge', 'forge']), [15, 5]);
assert.deepEqual(withB('forgeAll', { cards: 1 }, ['expert', 'forge', 'forge'], { expertIsForge: true }), [15, 5]);
assert.deepEqual(withB('forgeAll', { cards: 2 }, ['expert', 'forge', 'forge'], { expertIsForge: true }), [15, 10]);
assert.deepEqual(withB('expertExtra', { chance: 30 }, ['expert', 'forge']), [5 + 9 + 5, 0]);
assert.deepEqual(withB('artisanCount', { points: 3, times: 6 }, ['multi', 'forge', 'multi', 'forge']), [33, 3]);
assert.deepEqual(withB('artisanCount', { points: 3, times: 6 }, ['multi', 'forge', 'forge', 'forge']), [25, 0]);
const unseen = (kinds, r = {}) => E.play({ ...forge, bonus: { kind: 'unseen', v: {} } }, kinds.map(k => F[k]), { ...rules, ...r }, low);
assert.deepEqual(unseen(['forge', 'forge']), [15, 0]);
assert.deepEqual(unseen(['heatUp', 'forge']), [34, 0]);
assert.deepEqual(fp(['forge', 'season']), [10, 0]);
// Real crafts, 2026-12-30 (Frost Dagger)
const real = kinds => E.play({ ...forge, start: 1 }, kinds.map(k => F[k]), rules, low);
assert.deepEqual(real(['pyro', 'reforge', 'reforge', 'pyro']), [57, 21]);
assert.deepEqual(real(['reforge', 'pyro', 'pyro', 'pyro', 'reforge']), [85, 31]);
assert.deepEqual(real(['pyro', 'reforge', 'pyro', 'pyro', 'charge']), [75, 21]);
assert.deepEqual(real(['charge', 'reforge', 'pyro']), [29, 29]);
assert.deepEqual(real(['charge', 'heatUp', 'heatUp', 'multi', 'charge', 'pyro', 'pyro', 'pyro']), [331, 331]); // Flameguard Plate, 109561
// Alchemy
const alch = { ...forge, cards: BUILDINGS[2].cards }, A = Object.fromEntries(alch.cards.map(c => [c.kind, c]));
const ap = (kinds, r = {}) => E.play(alch, kinds.map(k => A[k]), { ...rules, ...r }, low).sort((a, b) => b - a);
assert.deepEqual(ap(['ingredients', 'ingredients']), [30, 0]);
assert.deepEqual(ap(['grind', 'grind', 'grind']), [8, 4]);
assert.deepEqual(ap(['ingredients', 'enchant', 'ingredients']), [20 + 15 - 1, 15 - 3 - 1]);
assert.deepEqual(ap(['overload', 'enchant']), [97, 20]);
assert.deepEqual(ap(['overload', 'enchant', 'grind']), [93, 20]);
assert.deepEqual(ap(['overload', 'enchant', 'crystallize']), [93, 32]);
assert.deepEqual(ap(['overload', 'enchant', 'distill']), [186, 16]);
assert.deepEqual(ap(['overload', 'enchant', 'conflux']), [93 + 16 / 2, 16]);
assert.deepEqual(ap(['overload', 'reversal', 'enchant', 'grind']), [97 + 3 + 4, 24]);
assert.deepEqual(ap(['overload', 'harmonia', 'enchant', 'grind']), [100 - 3 - 3 - 4, 24]);
assert.deepEqual(ap(['overcharge', 'enchant', 'grind', 'overcharge']), [80 + 16 - 2, 0]);
assert.deepEqual(ap(['overcharge', 'grind', 'grind', 'grind', 'grind']), [48, 4]);
assert.deepEqual(ap(['grind', 'grind', 'fuse']), [9, 9]);
assert.deepEqual(ap(['ingredients', 'overcharge', 'crystallize']), [15 * 8, 0]); // Overcharge moves Crystallize to the highest color
assert.deepEqual(ap(['ingredients', 'fuse']), [15, 0]);
const start = kinds => E.play({ ...alch, bonus: { kind: 'startRandom', v: { points: 15 } } }, kinds.map(k => A[k]), rules, low).sort((a, b) => b - a);
assert.deepEqual(start([]), [15, 0]);
assert.deepEqual(start(['distill', 'grind']), [30, 4]);
const flip = kinds => E.play({ ...alch, bonus: { kind: 'flipLowest', v: { points: 1 } } }, kinds.map(k => A[k]), rules, low).sort((a, b) => b - a);
assert.deepEqual(flip(['reversal', 'fuse']), [6, 6]);
assert.deepEqual(flip(['overload', 'grind']), [98, 4]);
const alchBonus = (kind, v, kinds) => E.play({ ...alch, bonus: { kind, v } }, kinds.map(k => A[k]), rules, low).sort((a, b) => b - a);
assert.deepEqual(alchBonus('flipHighest', { points: 3 }, ['reversal', 'overload']), [106, 0]);
assert.deepEqual(alchBonus('ingredientsExtra', { times: 1 }, ['ingredients', 'grind']), [30, 4]);
assert.deepEqual(alchBonus('ingredientsExtra', { times: 1 }, ['enchant', 'ingredients']), [48, 0]);
assert.deepEqual(alchBonus('grindExtra', { times: 1 }, ['grind', 'ingredients']), [19, 1]);
const dbl = (kinds, r = {}) => E.play({ ...alch, bonus: { kind: 'highDouble', v: {} } }, kinds.map(k => A[k]), { ...rules, ...r }, low).sort((a, b) => b - a);
assert.deepEqual(dbl(['overload', 'enchant']), [194, 20]);
assert.deepEqual(dbl(['overload', 'enchant'], { doubleLosses: false }), [197, 20]);
assert.deepEqual(dbl(['ingredients', 'distill']), [120, 0]);
assert.deepEqual(dbl(['ingredients', 'distill'], { doubleDistill: false }), [90, 0]);
assert.deepEqual(dbl(['overload', 'reversal', 'enchant']), [200, 20]);
assert.deepEqual(dbl(['overcharge', 'enchant']), [160, 0]);
const product = (kinds, bonus) => E.play({ ...alch, bonus }, kinds.map(k => A[k]), rules, low).reduce((a, b) => a * b);
assert.equal(product(['overload', 'grind'], { kind: 'outputRatio', v: { mult: 3, ratio: 5 } }), 97 * 4 * 3);
assert.equal(product(['ingredients', 'grind'], { kind: 'outputRatio', v: { mult: 3, ratio: 5 } }), 15 * 4);
assert.deepEqual(ap(['ingredients', 'ingredients', 'reversal']), [30, 0]);
// Card levels
const base = BUILDINGS[1].cards.find(c => c.kind === 'charge'), lv = JSON.parse(JSON.stringify(base));
E.setLevel(lv, 4);
assert.deepEqual([lv.level, lv.v.points], [4, 5]);
const pyro = BUILDINGS[1].cards.find(c => c.kind === 'pyro'), soul = BUILDINGS[1].cards.find(c => c.kind === 'soulbind');
const sorted = order => E.play(forge, order, rules, low).sort((a, b) => b - a);
assert.deepEqual(sorted([lv, pyro]), [23, 18]);
assert.deepEqual(sorted([lv, soul]), [10, 5]); // Soulbind is a hit of its own
E.setLevel(lv, 3);
assert.deepEqual([lv.level, lv.v, lv.text], [3, base.v, base.text]);
const up = Object.fromEntries(BUILDINGS[2].cards.map(c => { const x = JSON.parse(JSON.stringify(c)); if (c.level < c.levels.length) E.setLevel(x, c.level + 1); return [c.kind, x]; }));
const upPlay = kinds => E.play(alch, kinds.map(k => up[k]), rules, low).sort((a, b) => b - a);
assert.deepEqual(upPlay(['ingredients', 'grind']), [18, 6]);
assert.deepEqual(upPlay(['overload', 'reversal', 'enchant']), [97 + 3 * 2, 30]); // loses 3 at Reversal, gains 6 at Enchant
// Real crafts, 2026-12-30: two Magic Arrows with Enchant 3
const arrow = kinds => E.play({ ...alch, start: 1 }, kinds.map(k => k === 'enchant' ? up.enchant : A[k]), rules, low).sort((a, b) => b - a);
assert.deepEqual(arrow(['overload', 'enchant']), [98, 31]);
assert.deepEqual(arrow(['overload', 'enchant', 'overload', 'reversal']), [187, 20]);
assert.deepEqual(arrow(['overload', 'enchant', 'overload', 'reversal', 'enchant']), [194, 50]);
assert.deepEqual(arrow(['enchant', 'enchant', 'reversal', 'overload', 'overload']), [236, 28]);
assert.deepEqual(upPlay(['ingredients', 'enchant', 'fuse']), [39, 29]);
const cook = { start: 0, deckSize: 3, colors: 2, bonus: { kind: 'none', v: {} }, stars: [], cards: BUILDINGS[0].cards };
const K9 = Object.fromEntries(cook.cards.map(c => { const x = JSON.parse(JSON.stringify(c)); if (c.level < c.levels.length) E.setLevel(x, c.level + 1); return [c.kind, x]; }));
const cookPlay = (kinds, r = {}, rng = low) => E.play(cook, kinds.map(k => K9[k]), { ...rules, ...r }, rng);
assert.deepEqual(cookPlay(['cut', 'cut', 'cut']), [(1 + 3 + 5) * 13, 0]);
assert.deepEqual(cookPlay(['bake', 'cut']), [11.5, 11.5]);
const never = () => 0.5; // picks the second color, no retrigger, no bonus
assert.deepEqual(cookPlay(['ferment', 'heat'], {}, never), [0, 40]);
// Real craft, 2026-12-30: Roasted Corn, Cut Cut Banquet Cut Cut at Cut 9 gave 194 x 200, which only fits if Banquet counts as a Cut in the streak.
const corn = (r, rng) => cookPlay(['cut', 'cut', 'banquet', 'cut', 'cut'], r, rng).reduce((x, y) => x + y) + 2;
assert.ok(corn({}, low) <= 394 && corn({}, high) >= 394);
for (const b of BUILDINGS) for (const c of b.cards) for (const n of c.levels.slice(1)) {
  const target = BUILDINGS.flatMap(x => x.items).find(i => i.name === n.need.item);
  assert.ok(n.need.spend ? n.need.count > 0 : target && n.need.stars <= target.stars.length, c.name);
}
// Low card levels
const at = (b, levels) => Object.fromEntries(BUILDINGS[b].cards.map(c => { const x = JSON.parse(JSON.stringify(c)); if (levels[c.kind]) E.setLevel(x, levels[c.kind]); return [c.kind, x]; }));
const lowK = at(0, { heat: 1, cut: 1, slow: 1 }), lowF = at(1, { charge: 1, forge: 1 }), lowA = at(2, { overload: 1, enchant: 1, ingredients: 1 });
assert.deepEqual(E.play(cook, [lowK.cut, lowK.cut], rules, low), [2, 0]); // no streak before Cut 7
assert.deepEqual(E.play(cook, [lowK.slow, lowK.heat], rules, high), [0, 3 + 4]);
assert.deepEqual(E.play(forge, [lowF.charge, lowF.forge, lowF.forge], rules, low), [2, 1]); // Charge 1 lasts for one card
assert.deepEqual(E.play(alch, [lowA.overload, lowA.ingredients], rules, low), [37 + 4, 0]);
for (const b of BUILDINGS) for (const c of b.cards) {
  assert.equal(c.max, E.copiesAt(c), c.name);
  c.levels.forEach((l, i) => assert.ok(l.level === i + 1 && (!i || l.at >= (c.levels[i - 1].at || 1)), c.name));
}
const heat = at(0, { heat: 5 }).heat;
assert.deepEqual([E.spendTo(heat, 5), E.spendTo(heat, 5, 14), E.levelAt(heat, 9), E.copiesAt(heat, 3)], [7, 6, 5, 2]);
// Odds of exactly 0 to 4 stars published in the Yaphalla Community's Homestead spreadsheet
const PUBLISHED = [
  ['Popping Candy', { heat: [8, 4], slow: [5, 2], ferment: [3, 1] }, [15.8, 21.6, 30.2, 20.7, 11.7]],
  ['Popping Candy', { heat: [8, 4], slow: [5, 1], ferment: [3, 1], exact: [2, 1] }, [11.9, 19.7, 28.7, 22.7, 17.0]],
  ['Healthy Candied Skewer', { heat: [6, 4], slow: [4, 1], ferment: [2, 1] }, [14.9, 30.5, 21.3, 22.8, 10.4]],
  ['Cool Candied Skewer', { cut: [9, 4], exact: [1, 1], banquet: [1, 1] }, [6.9, 6.3, 15.5, 17.6, 53.6]],
  ['Sweetbean Juice', { cut: [9, 4], heat: [8, 1], exact: [1, 1], banquet: [1, 1] }, [17.9, 36.2, 11.9, 21.3, 12.7]],
  ['Herb Tray', { expert: [5, 2], soulbind: [1, 1], heatUp: [5, 1], charge: [4, 1], multi: [2, 2] }, [3.5, 22.6, 14.7, 32.8, 26.3]],
  ['Herb Tray', { pyro: [1, 2], heatUp: [4, 2], charge: [4, 1], multi: [1, 1], reforge: [2, 1] }, [4.4, 29.4, 21.3, 35, 9.9]],
  ['Protective Pick Hammer', { expert: [5, 2], soulbind: [1, 1], charge: [4, 1], multi: [2, 2] }, [14.2, 17.3, 16.9, 39.4, 12.2]],
  ['Dust Brush', { expert: [6, 2], soulbind: [2, 1], charge: [4, 1], multi: [2, 2] }, [0.7, 29.3, 50.5, 9.7, 9.9]],
  ['Coldseal Gel', { grind: [8, 3], enchant: [5, 2], crystallize: [1, 1], overcharge: [2, 1] }, [8, 24.3, 23.2, 29.3, 15.2]],
  ['Storm Emblem', { grind: [8, 1], enchant: [5, 2], overload: [3, 2], distill: [1, 1], reversal: [2, 1] }, [2, 15.5, 52.5, 30, 0]],
  ['Refined Illusion Potion', { grind: [7, 1], enchant: [3, 2], overload: [1, 2], distill: [1, 1], crystallize: [1, 1] }, [2.1, 11.3, 17.5, 50.5, 18.7]],
];
for (const [name, deck, odds] of PUBLISHED) {
  const n = BUILDINGS.findIndex(b => b.items.some(i => i.name === name)), dishItem = BUILDINGS[n].items.find(i => i.name === name);
  const cards = Object.values(at(n, Object.fromEntries(Object.entries(deck).map(([k, [level]]) => [k, level])))), counts = cards.map(c => deck[c.kind]?.[1] || 0);
  const a = E.simulate({ ...dishItem, cards }, counts, rules, 40000).atLeast;
  [1, ...a].map((p, i) => 100 * (p - (a[i] || 0))).forEach((p, i) => assert.ok(Math.abs(p - odds[i]) < 1.5, `${name} ${i} stars: ${p.toFixed(1)}, published ${odds[i]}`));
}
// One-time x2 on the final quality: 2 Forge always end at 25 or 0, or 50 with the boost
const twoForge = { ...forge, deckSize: 2, stars: [50], bonus: { kind: 'none', v: {} } }, only = forge.cards.map(c => c.kind === 'forge' ? 2 : 0);
assert.equal(E.simulate(twoForge, only, rules, 500).atLeast[0], 0);
const boosted = E.simulate({ ...twoForge, boost: 2 }, only, rules, 5000).atLeast[0];
assert.ok(boosted > 0.45 && boosted < 0.55, 'boost ' + boosted);
// Energy
assert.deepEqual(['Magic Arrow', 'Frost Dagger', 'Flameguard Plate', 'Herb Tray'].map(n => BUILDINGS.flatMap(b => b.items).find(i => i.name === n).energy), [4, 10, 9, 10]); // seen in the game
{
  const step = (left, p, energy) => ({ left, p, item: { energy } }), close = (a, b) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-9, a + ' / ' + b));
  close(E.energyOdds([step(1, 0.5, 10)], 29), [0.75]);
  close(E.energyOdds([step(2, 0.5, 10)], 30), [0.5]);
  close(E.energyOdds([step(2, 1, 5), step(1, 0.5, 10)], 20), [1, 0.5]);
  close(E.energyOdds([step(0, 0.3, 10), step(1, 1, 10)], 0), [1, 0]);
}
// Setup links
{
  const mine = JSON.parse(JSON.stringify(BUILDINGS)); mine.forEach(b => { b.level = 20; b.cards.forEach(c => { c.own = c.level; c.max = E.copiesAt(c, 20); }); });
  mine[1].level = 9; mine[1].cards.forEach(c => { c.max = E.copiesAt(c, 9); }); mine[0].cards[1].own = 9; mine[0].cards[1].max = 3;
  const text = E.packSetup(mine, { 'Salted Raisin|1': 10, 'Herb Tray|4': 0 }), back = E.unpackSetup(text, BUILDINGS);
  assert.match(text, /^[\w.-]+$/); // nothing a chat app would cut or escape
  mine.forEach(b => { assert.equal(back.buildings[b.name].level, b.level); b.cards.forEach(c => assert.deepEqual(back.buildings[b.name].cards[c.kind], { own: c.own, max: c.max })); });
  assert.deepEqual(back.made, { 'Salted Raisin|1': 10 });
  for (const bad of ['', 'end', text.slice(0, -1), text.slice(0, 60), 'nonsense_end']) assert.equal(E.unpackSetup(bad, BUILDINGS), null);
  const wild = E.unpackSetup(text.replace('cut9x3', 'cut99x99').replace('kitchen20', 'kitchen0'), BUILDINGS).buildings.Kitchen;
  assert.deepEqual([wild.level, wild.cards.cut], [1, { own: 9, max: 12 }]);
  BUILDINGS.forEach(b => b.items.forEach(i => assert.equal(Object.keys(E.unpackSetup(E.packSetup(mine, { [i.name + '|4']: 3 }), BUILDINGS).made)[0], i.name + '|4')));
}
// Level up plan, with made-up odds
(async () => {
  const p = { 'Pinkroot Stew': 0.5, 'Frost Dagger': 0, 'Cool Candied Skewer': 0 };
  const has = (cards, name, level) => cards.some(c => c.name === name && c.level >= level);
  const odds = async (item, cards) => ({ counts: [], p:
    item.name === 'Frost Dagger' ? (has(cards, 'Heat Up', 3) ? 0.1 : 0) : item.name === 'Cool Candied Skewer' ? (has(cards, 'Cut', 9) ? 0.5 : 0) :
    item.name === 'Coldseal Gel' ? 0 : p[item.name] ?? 0.2 });
  const { steps, stuck } = await E.levelPlan(BUILDINGS, { 'Pinkroot Stew|3': 10 }, odds);
  const at = name => steps.findIndex(s => s.unlocks.some(u => u.name === name));
  const stew = steps[at('Heat Control')];
  assert.deepEqual(stew.unlocks.map(u => [u.name, u.to, u.then]), [['Heat Control', 5, 7], ['Enchant', 3, 3]]); // Heat Control goes on to 7 by using materials
  assert.equal(stew.crafts, 10);
  assert.ok(at('Heat Up') < at('Cut') && at('Cut') < at('Multi-Forge')); // Heat Up opens the way to Cut, Cut to Multi-Forge
  assert.ok(at('Grind') < at('Forge')); // Grind 3 is worth nothing, but leads to Grind 8
  const early = await E.levelPlan(BUILDINGS.map(b => ({ ...b, level: 9 })), {}, odds);
  assert.ok(early.steps.every(s => s.unlocks.every(u => BUILDINGS.find(b => b.name === u.building).cards.find(c => c.name === u.name).levels[u.then - 1].at <= 9)));
  assert.deepEqual(stuck.map(g => g.item.name), ['Coldseal Gel']);
  assert.equal(BUILDINGS[2].cards.find(c => c.name === 'Enchant').level, 2); // the real cards stay untouched
  assert.equal(await E.levelPlan(BUILDINGS, {}, async () => null), null);
  console.log('all tests passed');
})();

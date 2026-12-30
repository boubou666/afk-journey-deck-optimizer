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
assert.equal(total(['cut', 'banquet', 'cut'], { ...rules, banquetStreak: false }, high), 4 * 18);
assert.equal(total(['banquet', 'cut'], rules, high), 18);
assert.equal(total(['heat'], rules, high), 8);
assert.equal(total(['heat'], rules, low), 16);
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
assert.deepEqual(E.play({ ...item, bonus: { kind: 'lower', v: {} } }, [C.cut, C.bake], { ...rules, bonusFirst: true }, high), [0, 0]);
assert.deepEqual(withBonus('cutLowest', ['cut', 'cut'], low), [26, 13]);
assert.deepEqual(withBonus('cutMax', ['cut'], low), [18, 0]);
assert.deepEqual(withBonus('gap', ['cut', 'bake'], high, { points: 5, gap: 5 }), [14, 14]);
assert.deepEqual(withBonus('gap', ['cut'], high, { points: 5, gap: 5 }), [0, 18]);
assert.deepEqual(withBonus('heatCount', ['heat', 'heat', 'heat', 'heat'], low, { points: 3, times: 7 }), [67, 3]);
assert.deepEqual(withBonus('heatCount', ['heat', 'heat', 'heat'], low, { points: 3, times: 7 }), [48, 0]);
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
assert.deepEqual(fp(['multi', 'multi', 'forge', 'forge'], { multiStacks: false }), [30, 0]);
assert.deepEqual(fp(['multi', 'multi', 'forge']), [25, 0]);
assert.deepEqual(fp(['multi', 'multi', 'forge'], { multiStacks: false }), [15, 0]);
assert.deepEqual(fp(['reforge', 'multi', 'forge']), [45, 30]);
assert.deepEqual(fp(['pyro']), [18, 0]);
assert.deepEqual(fp(['heatUp', 'pyro']), [24, 0]);
assert.deepEqual(fp(['heatUp', 'charge', 'pyro']), [72, 72]);
assert.deepEqual(fp(['heatUp', 'heatUp', 'pyro']), [90, 0]);
assert.deepEqual(fp(['heatUp', 'heatUp', 'pyro'], { sameEffectCounts: false }), [30, 0]);
assert.deepEqual(fp(['reforge', 'charge', 'pyro']), [28, 28]);
assert.deepEqual(fp(['heatUp', 'soulbind', 'forge']), [5 + 17, 0]);
assert.deepEqual(fp(['multi', 'forge', 'soulbind', 'forge']), [15 + 5 + 15, 0]);
assert.deepEqual(fp(['heatUp', 'soulbind', 'soulbind', 'forge']), [10 + 23, 0]);
assert.deepEqual(fp(['multi', 'expert', 'expert']), [15 + 17, 0]);
assert.deepEqual(fp(['multi', 'expert', 'expert'], { expertPerTrigger: false }), [15 + 9, 0]);
assert.deepEqual(fp(['expert', 'soulbind', 'expert'], { expertEnhances: true }), [5 + 5 + 13, 0]);
assert.deepEqual(fp(['forge', 'sharpen', 'forge', 'forge']), [15, 0]);
assert.deepEqual(fp(['forge', 'sharpen', 'forge', 'forge'], { unseenTypes: false }), [15 + 20, 0]);
assert.deepEqual(fp(['sharpen', 'forge', 'forge', 'charge']), [10 + 20, 0]);
assert.deepEqual(E.play({ ...forge, bonus: { kind: 'first', v: { cards: 3 } } }, Array(4).fill(F.forge), rules, low), [35, 0]);
const withB = (kind, v, kinds, r = {}) => E.play({ ...forge, bonus: { kind, v } }, kinds.map(k => F[k]), { ...rules, ...r }, low);
assert.deepEqual(withB('extra', { chance: 25 }, ['multi', 'forge']), [30, 0]);
assert.deepEqual(withB('extra', { chance: 25 }, ['charge', 'pyro']), [72, 72]);
assert.deepEqual(withB('extra', { chance: 25 }, ['charge', 'pyro'], { artisanRepeatsAll: true }), [108, 108]);
assert.deepEqual(withB('enhanced', { cards: 2 }, ['heatUp', 'charge', 'forge']), [22, 22]);
assert.deepEqual(withB('enhanced', { cards: 2 }, ['heatUp', 'forge']), [11, 0]);
assert.deepEqual(withB('enhanced', { cards: 2 }, ['heatUp', 'charge', 'pyro']), [96, 96]);
assert.deepEqual(withB('forgeAll', { cards: 1 }, ['expert', 'forge', 'forge']), [15, 5]);
assert.deepEqual(withB('forgeAll', { cards: 1 }, ['expert', 'forge', 'forge'], { expertIsForge: true }), [15, 5]);
assert.deepEqual(withB('forgeAll', { cards: 2 }, ['expert', 'forge', 'forge'], { expertIsForge: true }), [15, 10]);
assert.deepEqual(withB('expertExtra', { chance: 30 }, ['expert', 'forge']), [15, 0]);
assert.deepEqual(withB('artisanCount', { points: 3, times: 6 }, ['multi', 'forge', 'multi', 'forge']), [33, 3]);
assert.deepEqual(withB('artisanCount', { points: 3, times: 6 }, ['multi', 'forge', 'forge', 'forge']), [25, 0]);
const unseen = (kinds, r = {}) => E.play({ ...forge, bonus: { kind: 'unseen', v: {} } }, kinds.map(k => F[k]), { ...rules, ...r }, low);
assert.deepEqual(unseen(['forge', 'forge']), [15, 0]);
assert.deepEqual(unseen(['forge', 'forge'], { unseenTypes: false }), [20, 0]);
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
assert.deepEqual(ap(['overload', 'harmonia', 'enchant'], { drainOnPassive: false }), [97, 20]);
assert.deepEqual(ap(['overcharge', 'enchant', 'grind', 'overcharge']), [80 + 16 - 2, 0]);
assert.deepEqual(ap(['overcharge', 'grind', 'grind', 'grind', 'grind']), [48, 4]);
assert.deepEqual(ap(['grind', 'grind', 'fuse']), [9, 9]);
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
E.setLevel(lv, base, 4);
assert.deepEqual([lv.level, lv.v.points], [4, 5]);
const pyro = BUILDINGS[1].cards.find(c => c.kind === 'pyro'), soul = BUILDINGS[1].cards.find(c => c.kind === 'soulbind');
const sorted = order => E.play(forge, order, rules, low).sort((a, b) => b - a);
assert.deepEqual(sorted([lv, pyro]), [23, 18]);
assert.deepEqual(sorted([lv, soul]), [10, 0]); // Soulbind repeats the enhancing effect, not the points
E.setLevel(lv, base, 3);
assert.deepEqual([lv.level, lv.v, lv.text], [3, base.v, base.text]);
const up = Object.fromEntries(BUILDINGS[2].cards.map(c => { const x = JSON.parse(JSON.stringify(c)); if (c.next.length) E.setLevel(x, c, c.next[0].level); return [c.kind, x]; }));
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
const K9 = Object.fromEntries(cook.cards.map(c => { const x = JSON.parse(JSON.stringify(c)); if (c.next.length) E.setLevel(x, c, c.next[0].level); return [c.kind, x]; }));
const cookPlay = (kinds, r = {}, rng = low) => E.play(cook, kinds.map(k => K9[k]), { ...rules, ...r }, rng);
assert.deepEqual(cookPlay(['cut', 'cut', 'cut']), [(1 + 3 + 5) * 13, 0]);
assert.deepEqual(cookPlay(['bake', 'cut']), [11.5, 11.5]);
const never = () => 0.5; // picks the second color, no retrigger, no bonus
assert.deepEqual(cookPlay(['ferment', 'heat'], {}, never), [0, 40]);
assert.deepEqual(cookPlay(['ferment', 'slow', 'heat'], { heatChains: true }, never), [20, 60]);
// Real craft, 2026-12-30: Roasted Corn, Cut Cut Banquet Cut Cut at Cut 9 gave 194 x 200, which only fits if Banquet counts as a Cut in the streak.
const corn = (r, rng) => cookPlay(['cut', 'cut', 'banquet', 'cut', 'cut'], r, rng).reduce((x, y) => x + y) + 2;
assert.ok(corn({}, low) <= 394 && corn({}, high) >= 394);
assert.ok(corn({ banquetStreak: false }, high) < 394);
for (const b of BUILDINGS) for (const c of b.cards) for (const n of c.next || []) {
  const target = BUILDINGS.flatMap(x => x.items).find(i => i.name === n.need.item);
  assert.ok(n.need.spend ? n.need.count > 0 : target && n.need.stars <= target.stars.length && n.level > c.level, c.name);
}
// One-time x2 on the final quality: 2 Forge always end at 25 or 0, or 50 with the boost
const twoForge = { ...forge, deckSize: 2, stars: [50], bonus: { kind: 'none', v: {} } }, only = forge.cards.map(c => c.kind === 'forge' ? 2 : 0);
assert.equal(E.simulate(twoForge, only, rules, 500).atLeast[0], 0);
const boosted = E.simulate({ ...twoForge, boost: 2 }, only, rules, 5000).atLeast[0];
assert.ok(boosted > 0.45 && boosted < 0.55, 'boost ' + boosted);
// Level up plan, with made-up odds
(async () => {
  const p = { 'Pinkroot Stew': 0.5, 'Frost Dagger': 0, 'Cool Candied Skewer': 0 };
  const has = (cards, name, level) => cards.some(c => c.name === name && c.level >= level);
  const odds = async (item, cards) => ({ counts: [], p:
    item.name === 'Frost Dagger' ? (has(cards, 'Heat Up', 3) ? 0.1 : 0) : item.name === 'Cool Candied Skewer' ? (has(cards, 'Cut', 9) ? 0.5 : 0) :
    item.name === 'Coldseal Gel' ? 0 : p[item.name] ?? 0.2 });
  const { steps, stuck } = await E.levelPlan(BUILDINGS, { 'Pinkroot Stew|3': 10 }, odds);
  const at = name => steps.findIndex(s => s.unlocks.some(u => u.name === name));
  assert.deepEqual(steps[0].unlocks.map(u => u.name), ['Heat Control', 'Enchant']);
  assert.equal(steps[0].crafts, 10);
  assert.deepEqual(steps[0].unlocks.map(u => [u.to, u.then]), [[5, 7], [3, 3]]); // Heat Control goes on to 7 for materials
  assert.ok(at('Heat Up') === 1 && at('Cut') === 2 && at('Multi-Forge') > 2); // Heat Up opens the way to Cut
  assert.deepEqual(stuck.map(g => g.item.name), ['Coldseal Gel']);
  assert.equal(BUILDINGS[2].cards.find(c => c.name === 'Enchant').level, 2); // the real cards stay untouched
  assert.equal(await E.levelPlan(BUILDINGS, {}, async () => null), null);
  console.log('all tests passed');
})();;

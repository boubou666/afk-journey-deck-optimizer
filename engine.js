// Rules the card texts leave open. Each can be switched on the page.
const RULES = {
  slowRetriggers: { in: 'Kitchen', on: true, label: 'Slow Cook also reacts to Heat Control retriggers' },
  slowPassive: { in: 'Kitchen', on: false, label: 'Slow Cook works even before it is flipped' },
  fermentStacks: { in: 'Kitchen', on: false, label: 'Two Ferments add up (at least 4 retriggers)' },
  heatChains: { in: 'Kitchen', on: false, label: 'A Heat Control retrigger can retrigger again' },
  extraRepeatsAll: { in: 'Kitchen', on: true, label: 'The deck bonus repeats the whole card, not just one hit' },
  banquetStreak: { in: 'Kitchen', on: true, label: 'Banquet continues a streak (for Cut and Exact Cook)' },
  bonusFirst: { in: 'Kitchen', on: false, label: 'End-of-production dish bonuses apply before Bake and Exact Cook' },
  bakeLast: { in: 'Kitchen', on: false, label: 'Bake always resolves after Exact Cook (otherwise flip order)' },
  artisanRepeatsAll: { in: 'Forge', on: false, label: 'The deck bonus repeats all triggers of an Artisan card (otherwise it adds just one)' },
  expertEnhances: { in: 'Forge', on: false, label: "Forge Expert's bonus counts as a card enhancing effect (for Soulbind and Pyroburst)" },
  expertPerTrigger: { in: 'Forge', on: true, label: "Extra triggers of Forge Expert also raise later Forge Experts again" },
  multiStacks: { in: 'Forge', on: true, label: 'Two Multi-Forges in a row both boost the same Artisan card (otherwise one card each)' },
  floorZero: { in: 'Alchemy Workshop', on: true, label: 'Colors cannot go below 0' },
  reversalPassive: { in: 'Alchemy Workshop', on: false, label: 'Reversal works even before it is flipped' },
  overchargeDoubles: { in: 'Alchemy Workshop', on: false, label: 'Overcharge also redirects the points gained from Crystallize' },
  drainOnPassive: { in: 'Alchemy Workshop', on: true, label: 'Flipping Fuse, Reversal, Harmonia or Overcharge counts as a card effect triggered (for Overload and Enchant)' },
  doubleLosses: { in: 'Alchemy Workshop', on: true, label: '"Effects on highest color are doubled" also doubles its losses' },
  doubleDistill: { in: 'Alchemy Workshop', on: true, label: '"Effects on highest color are doubled" turns Distill into x4 (otherwise x3)' },
  unseenTypes: { in: 'Forge', on: true, label: '"Unseen card" means a card type not flipped yet (otherwise any card not flipped yet)' },
  expertIsForge: { in: 'Forge', on: false, label: 'Item bonuses for "Forge" cards also apply to Forge Expert' },
  sameEffectCounts: { in: 'Forge', on: true, label: 'Two copies of the same card count as 2 effects for Pyroburst' },
};
const ALCHEMY = new Set(['ingredients', 'grind', 'distill', 'crystallize', 'overload', 'enchant', 'fuse', 'reversal', 'conflux', 'harmonia', 'overcharge']);
const ALCHEMY_PASSIVE = new Set(['fuse', 'reversal', 'harmonia', 'overcharge']);
const ARTISAN = new Set(['expert', 'forge', 'pyro']);
// Dish bonuses; v holds the default numbers.
const BONUSES = {
  none: { label: 'No bonus', v: {} },
  extra: { label: '{chance}% chance for all cards to trigger 1 extra time', v: { chance: 25 } },
  streak: { label: '+{points} to all colors if the same card is flipped {times} times in a row', v: { points: 20, times: 4 } },
  lower: { label: 'Lowers highest color to match lowest at the end', v: {} },
  cutLowest: { label: 'Cut always affects lowest color', v: {} },
  cutMax: { label: 'Cut always yields max points', v: {} },
  gap: { label: '+{points} to all colors if the final gap is less than {gap}', v: { points: 5, gap: 5 } },
  unseen: { label: 'Each unseen card triggers 1 extra time', v: {} },
  first: { label: 'First {cards} cards trigger 1 extra time', v: { cards: 3 } },
  enhanced: { label: 'Cards enhanced by at least {cards} other cards trigger 1 extra time', v: { cards: 2 } },
  forgeAll: { label: 'First {cards} Forge cards affect all colors', v: { cards: 3 } },
  expertExtra: { label: '{chance}% chance for Forge Expert to trigger 1 extra time', v: { chance: 30 } },
  artisanCount: { label: '+{points} to all colors at the end if Artisan cards trigger {times} times', v: { points: 3, times: 6 } },
  outputRatio: { label: 'Output x{mult} if highest color is higher than lowest color x{ratio} at the end', v: { mult: 3, ratio: 5 } },
  highDouble: { label: 'Any effects on highest color are doubled', v: {} },
  startRandom: { label: '+{points} to a random color at start of production', v: { points: 15 } },
  flipLowest: { label: '+{points} to lowest color for each card flip', v: { points: 1 } },
  flipHighest: { label: '+{points} to highest color for each card flip', v: { points: 3 } },
  ingredientsExtra: { label: 'Ingredients cards trigger {times} extra time(s)', v: { times: 1 } },
  grindExtra: { label: 'Grind cards trigger {times} extra time(s)', v: { times: 1 } },
  heatCount: { label: '+{points} to all colors at the end if Heat Control triggers {times} times', v: { points: 3, times: 7 } },
};
const defaultRules = () => Object.fromEntries(Object.entries(RULES).map(([k, r]) => [k, r.on]));

function allDecks(item) {
  const out = [];
  (function go(i, left, counts) {
    if (i === item.cards.length) { if (!left) out.push(counts); return; }
    for (let n = Math.min(left, item.cards[i].max); n >= 0; n--) go(i + 1, left - n, [...counts, n]);
  })(0, item.deckSize, []);
  return out;
}

const expand = (item, counts) => counts.flatMap((n, i) => Array(n).fill(item.cards[i]));

// Plays one production with the cards in the given order; returns the points per color.
function play(item, order, rules, rng = Math.random) {
  const bonus = item.bonus.kind, bv = item.bonus.v;
  const addAll = n => { for (let i = 0; i < pts.length; i++) pts[i] += n; };
  const pts = Array(item.colors).fill(item.start ?? 1), end = []; // the game starts every color at 1
  const color = () => Math.floor(rng() * pts.length);
  const slowTotal = order.reduce((s, c) => s + (c.kind === 'slow' ? c.v.points : 0), 0);
  let slow = rules.slowPassive ? slowTotal : 0;
  let ferment = 0, cuts = 0, last = null, prevKey = null, streak = 0, best = 0, heats = 0;

  const heatHit = (c, isRetrigger) => {
    pts[color()] += c.v.points;
    heats++;
    if (!isRetrigger || rules.slowRetriggers) addAll(slow);
  };
  const cutHit = c => {
    const target = bonus === 'cutLowest' ? pts.indexOf(Math.min(...pts)) : color();
    pts[target] += bonus === 'cutMax' ? c.v.max : c.v.min + Math.floor(rng() * (c.v.max - c.v.min + 1));
  };

  // Forge state. applied counts how often each enhancing effect is active on Artisan cards.
  let heatUp = 0, reforge = 0, expertBonus = 0, multis = [], forges = 0, artisanHits = 0;
  const seen = new Set();
  const applied = { heatUp: 0, charge: 0, expert: 0 }, enhancers = [];
  const enhance = c => {
    if (c.kind === 'heatUp') heatUp += c.v.points;
    else if (c.kind === 'reforge') { reforge += c.v.points; return; } // no enhancing effect: real crafts show it never helps Pyroburst
    else if (c.kind === 'expert') expertBonus += c.v.bonus;
    else if (c.kind === 'multi') { multis.push(c.v.times); return; }
    applied[c.kind]++;
  };
  const artisan = (c, extra) => {
    const used = rules.multiStacks ? multis.splice(0) : multis.splice(0, 1);
    const counts = [applied.heatUp, applied.charge, used.length];
    if (rules.expertEnhances && c.kind === 'expert') counts.push(applied.expert);
    const effects = counts.reduce((s, n) => s + (rules.sameEffectCounts ? n : Math.min(n, 1)), 0);
    let hits = 1 + used.reduce((a, b) => a + b, 0);
    if (c.kind === 'pyro' && effects >= c.v.effects) hits += c.v.times;
    if (extra || (bonus === 'enhanced' && effects >= bv.cards)) hits += rules.artisanRepeatsAll ? hits : 1;
    const points = c.v.points + heatUp + (c.kind === 'expert' ? expertBonus : 0);
    const isForge = c.kind === 'forge' || (rules.expertIsForge && c.kind === 'expert');
    const all = applied.charge > 0 || (bonus === 'forgeAll' && isForge && forges < bv.cards);
    if (isForge) forges++;
    artisanHits += hits;
    for (let i = 0; i < hits; i++) {
      if (all) addAll(points); else pts[color()] += points;
      addAll(reforge);
    }
    if (c.kind === 'expert') for (let i = 0; i < (rules.expertPerTrigger ? hits : 1); i++) enhance(c);
  };

  // Alchemy state. drain = points every color loses per later card effect.
  let drain = 0, harmonia = false, chargedUntil = -1, chargeMult = 1;
  // reversal = how many times over the prevented loss is added to the highest color (0 = no Reversal yet).
  const strength = c => c ? c.v.mult || 1 : 0;
  let reversal = rules.reversalPassive ? strength(order.find(c => c.kind === 'reversal')) : 0;
  // On a tie these are two different colors; which is which does not matter for the product.
  const highest = () => pts.indexOf(Math.max(...pts));
  const lowest = () => pts.lastIndexOf(Math.min(...pts));
  const lose = (i, n) => { pts[i] = rules.floorZero ? Math.max(0, pts[i] - n) : pts[i] - n; };
  const twice = bonus === 'highDouble' ? 2 : 1;
  const gain = (hi, n) => { pts[hi] += n * twice; };
  const gainLowest = (n, at) => { if (at <= chargedUntil) gain(highest(), n * chargeMult); else pts[lowest()] += n; };
  const loseAll = n => {
    if (!n) return;
    const hi = highest(), lo = lowest();
    const fromHigh = rules.doubleLosses ? n * twice : n;
    if (harmonia) { lose(hi, fromHigh); return; }
    for (let i = 0; i < pts.length; i++) if (i !== lo || !reversal) lose(i, i === hi ? fromHigh : n);
    if (reversal) gain(hi, n * reversal);
  };
  const alchemy = (c, at) => {
    const before = drain, v = c.v;
    if (c.kind === 'ingredients') { const hi = highest(), lo = lowest(); gain(hi, v.points); if (reversal) gain(hi, v.cost * reversal); else lose(lo, v.cost); }
    else if (c.kind === 'grind') { const hi = highest(); gainLowest(v.points, at); if (v.cost) lose(hi, rules.doubleLosses ? v.cost * twice : v.cost); }
    else if (c.kind === 'distill') pts[highest()] *= twice === 1 ? v.mult : rules.doubleDistill ? v.mult * 2 : 1 + (v.mult - 1) * 2;
    else if (c.kind === 'crystallize') { if (rules.overchargeDoubles) gainLowest(pts[lowest()] * (v.mult - 1), at); else pts[lowest()] *= v.mult; }
    else if (c.kind === 'overload') { gain(highest(), v.points); drain += v.cost; }
    else if (c.kind === 'enchant') { gainLowest(v.points, at); drain += v.cost; }
    else if (c.kind === 'fuse') end.push(c);
    else if (c.kind === 'reversal') reversal = strength(c);
    else if (c.kind === 'conflux') { const hi = highest(), lo = lowest(); gain(hi, pts[lo] * v.percent / 100); }
    else if (c.kind === 'harmonia') harmonia = true;
    else if (c.kind === 'overcharge') { chargedUntil = at + v.cards; chargeMult = v.mult; }
    if (rules.drainOnPassive || !ALCHEMY_PASSIVE.has(c.kind)) loseAll(before);
  };

  if (bonus === 'startRandom') pts[Math.floor(rng() * pts.length)] += bv.points;

  for (let at = 0; at < order.length; at++) {
    if (bonus === 'flipHighest') pts[highest()] += bv.points;
    if (bonus === 'flipLowest') pts[lowest()] += bv.points;
    const flipped = order[at];
    const c = flipped.kind === 'banquet' ? last : flipped;
    const key = flipped.kind === 'banquet' && !rules.banquetStreak ? 'banquet' : c && c.kind;
    streak = key && key === prevKey ? streak + 1 : 1;
    prevKey = key;
    best = Math.max(best, key ? streak : 0);
    if (!c) continue; // Banquet flipped first copies nothing
    last = c;
    if (c.kind !== 'cut') cuts = 0; // cuts = previous Cuts in the current streak

    const firstOfType = !seen.has(c.kind);
    seen.add(c.kind);
    const extra = (bonus === 'expertExtra' && c.kind === 'expert' && rng() * 100 < bv.chance) || (bonus === 'first' && at < bv.cards) || (bonus === 'extra' && rng() * 100 < bv.chance) || (bonus === 'unseen' && (firstOfType || !rules.unseenTypes));
    for (let t = 0; t < (extra ? 2 : 1); t++) {
      const single = t === 1 && !rules.extraRepeatsAll;
      if (c.kind === 'heat') {
        heatHit(c, false);
        if (single) continue;
        let re = rules.heatChains ? ferment : 0; // chained: the guaranteed retriggers come first, then the chance goes on
        while (rng() * 100 < c.v.chance && re < 50) { re++; if (!rules.heatChains) break; }
        re = Math.max(re, ferment);
        for (let i = 0; i < re; i++) heatHit(c, true);
      } else if (c.kind === 'cut') {
        for (let i = 0; i < (single ? 1 : 1 + cuts * (c.v.extra ?? 1)); i++) cutHit(c);
      } else if (c.kind === 'season') pts[color()] *= c.v.mult;
      else if (c.kind === 'slow') { if (!rules.slowPassive) slow += c.v.points; }
      else if (c.kind === 'ferment') ferment = rules.fermentStacks ? ferment + c.v.times : Math.max(ferment, c.v.times);
      else if (ARTISAN.has(c.kind)) { artisan(c, extra); break; } // handles the extra trigger itself
      else if (ALCHEMY.has(c.kind)) {
        const times = (bonus === 'ingredientsExtra' && c.kind === 'ingredients') || (bonus === 'grindExtra' && c.kind === 'grind') ? 1 + bv.times : 1;
        for (let t = 0; t < times; t++) alchemy(c, at);
      }
      else if (c.kind === 'sharpen') {
        const coming = order.slice(at + 1).map(x => x.kind);
        const unseen = rules.unseenTypes ? new Set(coming.filter(k => !seen.has(k))).size : coming.length;
        for (let i = 0; i < unseen; i++) pts[color()] += c.v.points;
      }
      else if (c.kind === 'soulbind') { pts[color()] += c.v.points; enhancers.forEach(enhance); }
      else if (c.kind === 'bake' || c.kind === 'exact') { if (c.v.points) pts[color()] += c.v.points; end.push(c); }
      else { if (c.kind === 'charge' && c.v.points) pts[color()] += c.v.points; enhance(c); }
    }
    if (['heatUp', 'charge', 'multi'].includes(c.kind) || (c.kind === 'expert' && rules.expertEnhances)) enhancers.push(c);
    if (c.kind === 'cut') cuts = key === 'banquet' ? 0 : cuts + 1;
    if (bonus === 'streak' && streak === bv.times) addAll(bv.points); // once per streak
  }
  const dishBonus = () => {
    const low = Math.min(...pts), high = Math.max(...pts);
    if (bonus === 'lower') pts.fill(low);
    if (bonus === 'gap' && high - low < bv.gap) addAll(bv.points);
    if (bonus === 'artisanCount' && artisanHits >= bv.times) addAll(bv.points);
    if (bonus === 'outputRatio' && high > low * bv.ratio) pts[0] *= bv.mult; // multiplies the final product
    if (bonus === 'heatCount' && heats >= bv.times) addAll(bv.points);
  };
  if (rules.bonusFirst) dishBonus();
  if (rules.bakeLast) end.sort((a, b) => (a.kind === 'bake') - (b.kind === 'bake'));
  for (const c of end) {
    if (c.kind === 'bake') pts.fill(pts.reduce((a, b) => a + b, 0) / pts.length);
    else if (c.kind === 'fuse') { if (Math.max(...pts) - Math.min(...pts) < c.v.gap) addAll(c.v.points); }
    else if (best >= c.v.row) pts[color()] *= c.v.mult;
  }
  if (!rules.bonusFirst) dishBonus();
  return pts;
}

function simulate(item, counts, rules, runs, rng = Math.random) {
  const order = expand(item, counts), scores = new Float64Array(runs);
  const atLeast = item.stars.map(() => 0);
  let sum = 0;
  for (let r = 0; r < runs; r++) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const p = play(item, order, rules, rng), q = p.reduce((a, b) => a * b, item.boost || 1); // boost = one-time multiplier on the final quality
    scores[r] = q; sum += q;
    item.stars.forEach((s, i) => { if (q >= s) atLeast[i]++; });
  }
  scores.sort();
  return {
    counts, mean: sum / runs, atLeast: atLeast.map(n => n / runs),
    avgStars: atLeast.reduce((a, b) => a + b, 0) / runs,
    median: scores[runs >> 1], low: scores[Math.floor(runs * 0.1)], high: scores[Math.floor(runs * 0.9)],
  };
}

// Search passes: simulate every deck a little, then only the best ones more.
const PASSES = [{ runs: 300, keep: 250 }, { runs: 2000, keep: 20 }, { runs: 40000, keep: 10 }];

// Switches a card to another of its levels; base is the untouched card from items.js.
function setLevel(card, base, level) {
  const step = (base.next || []).find(n => n.level === level) || base;
  card.level = step.level; card.text = step.text || base.text; card.v = { ...step.v };
}

// The level a card can reach from the given one by only spending materials.
function spendTo(card, level) {
  for (;;) { const n = (card.next || []).find(x => x.level > level); if (!n || !n.need.spend) return level; level = n.level; }
}

// Quick search for the best chance to reach one star level. Yields between decks, so a page can stay responsive.
const QUICK = [{ runs: 40, keep: 300 }, { runs: 300, keep: 40 }, { runs: 3000, keep: 5 }, { runs: 20000, keep: 1 }];
function* bestDeck(item, rules, goal) {
  let top = allDecks(item).map(counts => ({ counts }));
  if (!top.length) return { p: 0, counts: [] };
  for (const { runs, keep } of QUICK) {
    const res = [];
    for (const d of top) { res.push(simulate(item, d.counts, rules, runs)); yield; }
    top = res.sort(byGoal(goal)).slice(0, keep);
  }
  return { p: top[0].atLeast[goal], counts: top[0].counts };
}
// Runs a search to its end.
function finish(search) { let s; do s = search.next(); while (!s.done); return s.value; }

// Orders the recipes that unlock the next card levels: most stars gained per craft first, redone after each unlock.
// odds(item, cards, goal) resolves to { p, counts }, or null to stop. made holds crafts already done, by 'item|stars'.
const REACH = 0.001; // below this chance a recipe counts as out of reach
async function levelPlan(buildings, made, odds, onStep = () => {}) {
  const decks = buildings.map(b => ({ name: b.name, items: b.items, cards: JSON.parse(JSON.stringify(b.cards)) })), steps = [];
  for (const b of decks) for (const c of b.cards) if (c.next) { const to = spendTo(c, c.level); if (to > c.level) setLevel(c, c, to); }
  const crafts = (left, p) => !left ? 0 : p >= REACH ? left / p : Infinity;
  for (;;) {
    const groups = {};
    for (const b of decks) for (const card of b.cards) {
      const n = (card.next || []).find(x => x.level > card.level);
      if (!n) continue;
      const key = n.need.item + '|' + n.need.stars, home = decks.find(x => x.items.some(i => i.name === n.need.item));
      const g = groups[key] ??= { key, home, item: home.items.find(i => i.name === n.need.item), stars: n.need.stars, count: 0, gain: 0, unlocks: [] };
      g.count = Math.max(g.count, n.need.count); g.gain += n.gain || 0;
      g.unlocks.push({ building: b.name, name: card.name, from: card.level, to: n.level, then: spendTo(card, n.level), gain: n.gain || 0 });
    }
    const list = Object.values(groups);
    const found = await Promise.all(list.map(g => odds(g.item, g.home.cards, g.stars - 1)));
    if (found.includes(null)) return null;
    for (const [n, g] of list.entries()) {
      const r = found[n];
      g.left = Math.max(0, g.count - (made[g.key] || 0));
      g.p = r.p; g.counts = r.counts; g.crafts = crafts(g.left, r.p); g.score = g.gain / Math.max(1, g.crafts);
    }
    const open = list.filter(g => g.crafts < Infinity);
    if (!open.length) return { steps, stuck: list };
    // An upgrade that brings another recipe within reach is worth part of that one too.
    const ahead = [];
    for (const far of list.filter(g => g.crafts === Infinity)) for (const g of open) {
      const mine = g.unlocks.filter(u => u.building === far.home.name);
      if (!mine.length) continue;
      const cards = JSON.parse(JSON.stringify(far.home.cards));
      for (const u of mine) { const c = cards.find(x => x.name === u.name); setLevel(c, c, u.then); }
      ahead.push(odds(far.item, cards, far.stars - 1).then(r => ({ r, g, far })));
    }
    for (const { r, g, far } of await Promise.all(ahead)) {
      if (!r) return null;
      g.score = Math.max(g.score, (g.gain + far.gain) / Math.max(1, g.crafts + crafts(far.left, r.p)));
    }
    const best = open.sort((a, b) => b.score - a.score || a.crafts - b.crafts)[0];
    for (const u of best.unlocks) { const c = decks.find(b => b.name === u.building).cards.find(x => x.name === u.name); setLevel(c, c, u.then); }
    steps.push({ ...best, home: best.home.name });
    onStep(steps);
  }
}

// goal: 'stars', 'mean', or a star index 0..3
const metric = (r, goal) => goal === 'stars' ? r.avgStars : goal === 'mean' ? r.mean : r.atLeast[goal];
const byGoal = goal => (a, b) => metric(b, goal) - metric(a, goal) || b.mean - a.mean;

if (typeof module !== 'undefined') module.exports = { RULES, BONUSES, PASSES, defaultRules, allDecks, play, simulate, byGoal, metric, setLevel, spendTo, levelPlan, bestDeck, finish };
// The page also loads this file as a background worker for the level up plan.
if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage(finish(bestDeck(...e.data)));

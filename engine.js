// Card rules were checked against real crafts and against the odds the Yaphalla Community published for about 35 decks (see test.js).
// These are the ones still open. Each can be switched on the page.
const RULES = {
  extraRepeatsAll: { in: 'Kitchen', on: false, label: 'Midnight Tea: an extra trigger repeats the whole card, not just one hit' },
  bakeLast: { in: 'Kitchen', on: false, label: 'Bake always resolves after Exact Cook (otherwise flip order)' },
  expertIsForge: { in: 'Forge', on: false, label: 'Item bonuses for "Forge" cards also apply to Forge Expert' },
  doubleLosses: { in: 'Alchemy Workshop', on: true, label: '"Effects on highest color are doubled" also doubles its losses' },
  doubleDistill: { in: 'Alchemy Workshop', on: true, label: '"Effects on highest color are doubled" turns Distill into x4 (otherwise x3)' },
};
const ALCHEMY = new Set(['ingredients', 'grind', 'distill', 'crystallize', 'overload', 'enchant', 'fuse', 'reversal', 'conflux', 'harmonia', 'overcharge']);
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
  let slow = 0;
  const slowOnes = []; // Slow Cook 1 only affects one random color
  let ferment = 0, cuts = 0, last = null, prevKey = null, streak = 0, best = 0, heats = 0;

  const heatHit = c => {
    pts[color()] += c.v.points;
    heats++;
    addAll(slow); for (const s of slowOnes) pts[color()] += s.v.points;
  };
  const cutHit = c => {
    const target = bonus === 'cutLowest' ? pts.indexOf(Math.min(...pts)) : color();
    pts[target] += bonus === 'cutMax' ? c.v.max : c.v.min + Math.floor(rng() * (c.v.max - c.v.min + 1));
  };

  // Forge state. charges = Artisan cards left for each Charge, multis = Multi-Forges waiting for the next Artisan card, allMultis = extra triggers of all flipped so far.
  let heatUp = 0, reforge = 0, expertBonus = 0, multis = [], allMultis = 0, charges = [], forges = 0, artisanHits = 0;
  const seen = new Set();
  const enhance = c => {
    if (c.kind === 'heatUp') heatUp += c.v.points;
    else if (c.kind === 'reforge') reforge += c.v.points;
    else if (c.kind === 'multi') { multis.push(c.v.times); allMultis += c.v.times; }
    else if (c.kind === 'charge') charges.push(c.v.cards ?? Infinity); // Charge 1 and 2 only last for a few Artisan cards
  };
  const artisan = (c, extra) => {
    const used = multis.splice(0);
    // Two copies of a card count as one effect. Real crafts: Reforge is no enhancing effect.
    const effects = (heatUp > 0) + (charges.length > 0) + (used.length > 0);
    let hits = 1 + used.reduce((a, b) => a + b, 0);
    if (c.kind === 'pyro' && effects >= c.v.effects) hits += c.v.times;
    if (extra || (bonus === 'enhanced' && effects >= bv.cards)) hits++;
    const points = c.v.points + heatUp;
    const isForge = c.kind === 'forge' || (rules.expertIsForge && c.kind === 'expert');
    const all = charges.length > 0 || (bonus === 'forgeAll' && isForge && forges < bv.cards);
    charges = charges.map(n => n - 1).filter(n => n > 0);
    if (isForge) forges++;
    artisanHits += hits;
    for (let i = 0; i < hits; i++) {
      const p = points + (c.kind === 'expert' ? expertBonus : 0);
      if (all) addAll(p); else pts[color()] += p;
      addAll(reforge);
      if (c.kind === 'expert') expertBonus += c.v.bonus; // every hit raises the next one, extra hits included
    }
  };

  // Soulbind is a hit of its own: it gets Heat Up, Forge Expert's bonus and Charge, and repeats every Multi-Forge flipped so far without using it up.
  const soulbind = (c, extra) => {
    const p = c.v.points + heatUp + expertBonus;
    for (let i = 0; i < 1 + allMultis + (extra ? 1 : 0); i++) if (charges.length) addAll(p); else pts[color()] += p;
  };

  // Alchemy state. drain = points every color loses per later card effect.
  const strays = []; // the same, but for one random color (Overload 1, Enchant 1)
  let drain = 0, harmonia = false, chargedUntil = -1, chargeMult = 1;
  // reversal = how many times over the prevented loss is added to the highest color (0 = no Reversal yet).
  const strength = c => c ? c.v.mult || 1 : 0;
  let reversal = 0;
  // On a tie these are two different colors; which is which does not matter for the product.
  const highest = () => pts.indexOf(Math.max(...pts));
  const lowest = () => pts.lastIndexOf(Math.min(...pts));
  const floor = item.start ?? 1; // real crafts: a color never drops below its starting 1
  const lose = (i, n) => { pts[i] = Math.max(floor, pts[i] - n); };
  const twice = bonus === 'highDouble' ? 2 : 1;
  const gain = (hi, n) => { pts[hi] += n * twice; };
  const gainLowest = (n, at) => { if (at <= chargedUntil) gain(highest(), n * chargeMult); else pts[lowest()] += n; };
  const loseAll = n => {
    if (!n) return;
    const hi = highest(), lo = lowest();
    const fromHigh = rules.doubleLosses ? n * twice : n;
    if (harmonia) { lose(hi, fromHigh); return; }
    // Real crafts: with Reversal the lowest color keeps its points and the highest only gains, it loses nothing.
    for (let i = 0; i < pts.length; i++) if (!reversal || (i !== lo && i !== hi)) lose(i, i === hi ? fromHigh : n);
    if (reversal) gain(hi, n * reversal);
  };
  const loseOne = n => {
    const lo = lowest(), i = harmonia ? highest() : color();
    if (reversal && !harmonia && i === lo) gain(highest(), n * reversal);
    else lose(i, rules.doubleLosses && i === highest() ? n * twice : n);
  };
  const drains = c => { if (c.v.single) strays.push(c.v.cost); else drain += c.v.cost; };
  const alchemy = (c, at) => {
    const v = c.v;
    loseAll(drain); strays.forEach(loseOne); // losses come before the card's own effect
    if (c.kind === 'ingredients') { const hi = highest(), lo = lowest(); gain(hi, v.points); if (reversal) gain(hi, v.cost * reversal); else lose(lo, v.cost); }
    else if (c.kind === 'grind') { const hi = highest(); gainLowest(v.points, at); if (v.cost) lose(hi, rules.doubleLosses ? v.cost * twice : v.cost); }
    else if (c.kind === 'distill') pts[highest()] *= twice === 1 ? v.mult : rules.doubleDistill ? v.mult * 2 : 1 + (v.mult - 1) * 2;
    else if (c.kind === 'crystallize') { if (at <= chargedUntil) pts[highest()] *= v.mult * chargeMult; else pts[lowest()] *= v.mult; } // with Overcharge it multiplies the highest instead, x8 at level 2
    else if (c.kind === 'overload') { gain(highest(), v.points); drains(c); }
    else if (c.kind === 'enchant') { gainLowest(v.points, at); drains(c); }
    else if (c.kind === 'fuse') end.push(c);
    else if (c.kind === 'reversal') reversal = strength(c);
    else if (c.kind === 'conflux') { const hi = highest(), lo = lowest(); gain(hi, pts[lo] * v.percent / 100); }
    else if (c.kind === 'harmonia') harmonia = true;
    else if (c.kind === 'overcharge') { chargedUntil = at + v.cards; chargeMult = v.mult; }
  };

  if (bonus === 'startRandom') pts[Math.floor(rng() * pts.length)] += bv.points;

  for (let at = 0; at < order.length; at++) {
    if (bonus === 'flipHighest') pts[highest()] += bv.points;
    if (bonus === 'flipLowest') pts[lowest()] += bv.points;
    const flipped = order[at];
    const c = flipped.kind === 'banquet' ? last : flipped;
    const key = c && c.kind; // Banquet continues a streak
    streak = key && key === prevKey ? streak + 1 : 1;
    prevKey = key;
    best = Math.max(best, key ? streak : 0);
    if (!c) continue; // Banquet flipped first copies nothing
    last = c;
    if (c.kind !== 'cut') cuts = 0; // cuts = previous Cuts in the current streak

    const firstOfType = !seen.has(c.kind);
    seen.add(c.kind);
    const extra = (bonus === 'expertExtra' && c.kind === 'expert' && rng() * 100 < bv.chance) || (bonus === 'first' && at < bv.cards) || (bonus === 'extra' && rng() * 100 < bv.chance) || (bonus === 'unseen' && firstOfType);
    for (let t = 0; t < (extra ? 2 : 1); t++) {
      const single = t === 1 && !rules.extraRepeatsAll;
      if (c.kind === 'heat') {
        heatHit(c);
        if (single) continue;
        let re = ferment; // the guaranteed retriggers come first, then every retrigger can lead to another
        while (rng() * 100 < c.v.chance && re < 50) re++;
        for (let i = 0; i < re; i++) heatHit(c);
      } else if (c.kind === 'cut') {
        for (let i = 0; i < (single ? 1 : 1 + cuts * (c.v.extra ?? 1)); i++) cutHit(c);
      } else if (c.kind === 'season') pts[color()] *= c.v.mult;
      else if (c.kind === 'slow') { if (c.v.single) slowOnes.push(c); else slow += c.v.points; }
      else if (c.kind === 'ferment') ferment = Math.max(ferment, c.v.times);
      else if (ARTISAN.has(c.kind)) { artisan(c, extra); break; } // handles the extra trigger itself
      else if (ALCHEMY.has(c.kind)) {
        const times = (bonus === 'ingredientsExtra' && c.kind === 'ingredients') || (bonus === 'grindExtra' && c.kind === 'grind') ? 1 + bv.times : 1;
        for (let t = 0; t < times; t++) alchemy(c, at);
      }
      else if (c.kind === 'sharpen') {
        const unseen = new Set(order.slice(at + 1).map(x => x.kind).filter(k => !seen.has(k))).size; // card types not flipped yet
        for (let i = 0; i < unseen; i++) pts[color()] += c.v.points;
      }
      else if (c.kind === 'soulbind') { soulbind(c, extra); break; }
      else if (c.kind === 'bake' || c.kind === 'exact') { if (c.v.points) pts[color()] += c.v.points; end.push(c); }
      else { if (c.kind === 'charge' && c.v.points) pts[color()] += c.v.points; enhance(c); }
    }
    if (c.kind === 'cut') cuts++;
  }
  const dishBonus = () => {
    const low = Math.min(...pts), high = Math.max(...pts);
    if (bonus === 'lower') pts.fill(low);
    if (bonus === 'streak' && best >= bv.times) addAll(bv.points);
    if (bonus === 'gap' && high - low < bv.gap) addAll(bv.points);
    if (bonus === 'artisanCount' && artisanHits >= bv.times) addAll(bv.points);
    if (bonus === 'outputRatio' && high > low * bv.ratio) pts[0] *= bv.mult; // multiplies the final product
    if (bonus === 'heatCount' && heats >= bv.times) addAll(bv.points);
  };
  if (rules.bakeLast) end.sort((a, b) => (a.kind === 'bake') - (b.kind === 'bake'));
  for (const c of end) {
    if (c.kind === 'bake') pts.fill(pts.reduce((a, b) => a + b, 0) / pts.length);
    else if (c.kind === 'fuse') { if (Math.max(...pts) - Math.min(...pts) < c.v.gap) addAll(c.v.points); }
    else if (best >= c.v.row) pts[color()] *= c.v.mult;
  }
  dishBonus();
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

// Switches a card to another of its levels.
function setLevel(card, level) {
  const step = card.levels[level - 1];
  card.level = level; card.text = step.text || card.base; card.v = { ...step.v };
}

// A building starts at level 1 and ends at 20. Its level decides how many copies of a card you have and how far you can level it.
const TOP = 20;
const copiesAt = (card, lab = TOP) => { let n = 0; for (const [at, c] of Object.entries(card.copies)) if (lab >= at) n = c; return n; };
const levelAt = (card, lab = TOP) => card.levels.filter(l => !l.at || l.at <= lab).at(-1).level;
const nextLevel = (card, lab = TOP) => card.level < levelAt(card, lab) ? card.levels[card.level] : undefined;

// The level a card can reach from the given one by only using up materials.
function spendTo(card, level, lab = TOP) {
  while (level < levelAt(card, lab) && card.levels[level].need.spend) level++;
  return level;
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

// Orders the recipes that unlock the next card levels: most stars gained per energy first, redone after each unlock.
// odds(item, cards, goal) resolves to { p, counts }, or null to stop. made holds crafts already done, by 'item|stars'.
const REACH = 0.001; // below this chance a recipe counts as out of reach
async function levelPlan(buildings, made, odds, onStep = () => {}) {
  const decks = buildings.map(b => ({ name: b.name, level: b.level ?? TOP, items: b.items, cards: JSON.parse(JSON.stringify(b.cards)) })), steps = [];
  for (const b of decks) for (const c of b.cards) { const to = spendTo(c, c.level, b.level); if (to > c.level) setLevel(c, to); }
  const crafts = (left, p) => !left ? 0 : p >= REACH ? left / p : Infinity, worth = (gain, energy) => gain / Math.max(1, energy);
  for (;;) {
    const groups = {};
    for (const b of decks) for (const card of b.cards) {
      const n = nextLevel(card, b.level);
      if (!n) continue;
      const key = n.need.item + '|' + n.need.stars, home = decks.find(x => x.items.some(i => i.name === n.need.item));
      const g = groups[key] ??= { key, home, item: home.items.find(i => i.name === n.need.item), stars: n.need.stars, count: 0, gain: 0, unlocks: [] };
      const then = spendTo(card, n.level, b.level), gain = card.levels.slice(card.level, then).reduce((s, l) => s + (l.gain || 0), 0);
      g.count = Math.max(g.count, n.need.count); g.gain += gain;
      g.unlocks.push({ building: b.name, name: card.name, from: card.level, to: n.level, then, gain });
    }
    const list = Object.values(groups);
    const found = await Promise.all(list.map(g => odds(g.item, g.home.cards, g.stars - 1)));
    if (found.includes(null)) return null;
    for (const [n, g] of list.entries()) {
      const r = found[n];
      g.left = Math.max(0, g.count - (made[g.key] || 0));
      g.p = r.p; g.counts = r.counts; g.crafts = crafts(g.left, r.p); g.energy = g.crafts * g.item.energy; g.score = worth(g.gain, g.energy);
    }
    const open = list.filter(g => g.crafts < Infinity);
    if (!open.length) return { steps, stuck: list };
    // An upgrade that brings another recipe within reach is worth part of that one too.
    const ahead = [];
    // Some cards only pay off a few levels later (Grind 8), so a step also counts for the best stretch of levels it starts.
    const chains = await Promise.all(open.flatMap(g => g.unlocks.map(async u => {
      const b = decks.find(x => x.name === u.building), card = b.cards.find(c => c.name === u.name);
      const later = await Promise.all(card.levels.slice(u.then, levelAt(card, b.level)).map(async l => {
        if (l.need.spend) return { energy: 0, gain: l.gain || 0 };
        const home = decks.find(x => x.items.some(i => i.name === l.need.item)), item = home.items.find(i => i.name === l.need.item), r = await odds(item, home.cards, l.need.stars - 1);
        return r && { energy: item.energy * crafts(Math.max(0, l.need.count - (made[l.need.item + '|' + l.need.stars] || 0)), r.p), gain: l.gain || 0 };
      }));
      return { g, later };
    })));
    if (chains.some(c => c.later.includes(null))) return null;
    for (const { g, later } of chains) {
      let gain = g.gain, cost = g.energy;
      for (const l of later) { gain += l.gain; cost += l.energy; g.score = Math.max(g.score, worth(gain, cost)); }
    }
    for (const far of list.filter(g => g.crafts === Infinity)) for (const g of open) {
      const mine = g.unlocks.filter(u => u.building === far.home.name);
      if (!mine.length) continue;
      const cards = JSON.parse(JSON.stringify(far.home.cards));
      for (const u of mine) { const c = cards.find(x => x.name === u.name); setLevel(c, u.then); }
      ahead.push(odds(far.item, cards, far.stars - 1).then(r => ({ r, g, far })));
    }
    for (const { r, g, far } of await Promise.all(ahead)) {
      if (!r) return null;
      g.score = Math.max(g.score, worth(g.gain + far.gain, g.energy + far.item.energy * crafts(far.left, r.p)));
    }
    const best = open.sort((a, b) => b.score - a.score || a.energy - b.energy)[0];
    for (const u of best.unlocks) { const c = decks.find(b => b.name === u.building).cards.find(x => x.name === u.name); setLevel(c, u.then); }
    steps.push({ ...best, home: best.home.name });
    onStep(steps);
  }
}

// The chance to have finished each step, all earlier ones included, with this much energy. Crafts are made one at a time.
function energyOdds(steps, energy) {
  let spent = new Float64Array(energy + 1); spent[0] = 1; // spent[x] = chance that the steps so far took exactly x energy
  return steps.map(({ left, p, item }) => {
    for (let n = 0; n < left; n++) { // one more success: try until it works
      const next = new Float64Array(energy + 1);
      for (let x = item.energy; x <= energy; x++) next[x] = p * spent[x - item.energy] + (1 - p) * next[x - item.energy];
      spent = next;
    }
    return Math.min(1, spent.reduce((a, b) => a + b, 0));
  });
}

// goal: 'stars', 'mean', or a star index 0..3
const metric = (r, goal) => goal === 'stars' ? r.avgStars : goal === 'mean' ? r.mean : r.atLeast[goal];
const byGoal = goal => (a, b) => metric(b, goal) - metric(a, goal) || b.mean - a.mean;

// A setup as short text for a link: building levels, card levels, changed copies and crafts already made.
// Example: kitchen20.heat7.cut9x3_forge20.heatUp4_made.salted-raisin-1-10_end. The last word shows the link was not cut short.
const slug = name => name.toLowerCase().replace(/[^a-z]+/g, '-');
function packSetup(buildings, made = {}) {
  const parts = buildings.map(b => [slug(b.name) + b.level, ...b.cards.map(c => c.kind + (c.own ?? c.level) + (c.max === copiesAt(c, b.level) ? '' : 'x' + c.max))].join('.'));
  const done = Object.entries(made).filter(([, n]) => n > 0).map(([k, n]) => [slug(k.split('|')[0]), k.split('|')[1], n].join('-'));
  return [...parts, ...(done.length ? ['made.' + done.join('.')] : []), 'end'].join('_');
}
// Reads such text, or gives null when it is cut short or wrong. Numbers are kept within what the game allows.
function unpackSetup(text, buildings) {
  const parts = String(text).split('_'), within = (n, min, max) => Math.min(max, Math.max(min, Number(n))), out = { buildings: {}, made: {} };
  if (parts.pop() !== 'end') return null;
  for (const part of parts) {
    const [head, ...rest] = part.split('.');
    if (head === 'made') {
      for (const r of rest) {
        const [, name, stars, n] = r.match(/^([a-z-]+)-(\d)-(\d{1,4})$/) || [], item = buildings.flatMap(b => b.items).find(i => slug(i.name) === name);
        if (item) out.made[`${item.name}|${stars}`] = Number(n);
      }
      continue;
    }
    const [, name, level] = head.match(/^([a-z-]+?)(\d{1,2})$/) || [], b = buildings.find(x => slug(x.name) === name);
    if (!b) return null;
    const lab = within(level, 1, TOP), cards = {};
    for (const r of rest) {
      const [, kind, own, max] = r.match(/^([a-zA-Z]+)(\d{1,2})(?:x(\d{1,2}))?$/) || [], c = b.cards.find(x => x.kind === kind);
      if (c) cards[kind] = { own: within(own, 1, c.levels.length), max: max == null ? copiesAt(c, lab) : within(max, 0, 12) };
    }
    out.buildings[b.name] = { level: lab, cards };
  }
  return Object.keys(out.buildings).length === buildings.length ? out : null;
}

if (typeof module !== 'undefined') module.exports = { energyOdds, packSetup, unpackSetup, RULES, BONUSES, PASSES, defaultRules, allDecks, play, simulate, byGoal, metric, setLevel, copiesAt, levelAt, nextLevel, spendTo, levelPlan, bestDeck, finish };
// The page also loads this file as a background worker for the level up plan.
if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage(finish(bestDeck(...e.data)));

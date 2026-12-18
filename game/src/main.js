// Lantern Ferry — a three-lane card duel for the last crossing.
// Every rival reads your last round and telegraphs their intent lane by
// lane; the PLAN line prices your commitment exactly before you reveal.
import { SUITS, CARDS, LANES, RIVALS, BOONS, ABILITIES, TOTALS } from './data.js';
import { rr, wrap, drawScene, drawCard, drawCardBack, drawPortrait, drawLantern, chip } from './paint.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

let seed = (parseInt(params.get('seed') || '7', 10) >>> 0) || 7;
function rnd() { // mulberry32 — deterministic for screenshots and replays
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (n) => Math.floor(rnd() * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const cardById = (id) => CARDS[id];
let uidSeq = 1;
const inst = (id) => ({ uid: uidSeq++, card: cardById(id) });

const G = {
  screen: 'title', // title | duel | boon | win | loss
  rivalIdx: 0, stamps: 0, boons: [],
  life: 24, maxLife: 24, rivalLife: 20,
  round: 1, deck: [], discard: [], hand: [], placed: [[], [], []],
  oppPlaced: [[], [], []], oppDeck: [], selected: -1,
  lastSuits: [], intent: null, phase: 'commit', // commit | reveal | settled
  revealAt: 0, log: [], hintText: '', codex: false,
  stats: { rounds: 0, lanesWon: 0, tollDealt: 0, tollTaken: 0, counters: 0 },
  boonChoices: [], message: '',
};
let regions = []; // {x,y,w,h,act,data} rebuilt every frame
const rival = () => RIVALS[G.rivalIdx];
const hasBoon = (id) => G.boons.includes(id);
const handSize = () => (hasBoon('lantern') ? 8 : 7);
const budget = () => 8 + (hasBoon('purse') ? 1 : 0);
const placedCost = () => G.placed.flat().reduce((s, p) => s + p.card.cost, 0);
const placedCount = () => G.placed.flat().length;

export function laneFavour(lane, round = G.round) {
  // One lane swings to Sting each round, in turn.
  return lane === (round - 1) % 3 ? 3 : LANES[lane].baseFavour;
}

function scoreLane(cards, oppCards, lane, side) {
  const favour = laneFavour(lane);
  let total = 0, shield = 0, mend = 0, toll = 0;
  const per = cards.map((p) => {
    const c = p.card;
    let s = c.value; const parts = [String(c.value)];
    if (c.suit === favour) { s += 2; parts.push('lane+2'); }
    const counters = oppCards.some((o) => SUITS[c.suit].beats === o.card.suit);
    if (counters) {
      let bonus = 2;
      if (side === 'you' && hasBoon('predator')) bonus += 1;
      if (side === 'rival' && G.rivalIdx === 3) bonus = 3; // Thorn Read
      s += bonus; parts.push('counter+' + bonus);
      if (c.ability === 'counter') { s += 2; parts.push('predator+2'); }
    }
    if (c.ability === 'pair' && cards.some((o) => o !== p && o.card.suit === c.suit)) { s += 2; parts.push('kindred+2'); }
    if (c.ability === 'anchor' && cards.length === 1) {
      const b = 3 + (side === 'you' && hasBoon('anchor') ? 2 : 0);
      s += b; parts.push('anchor+' + b);
    }
    if (c.ability === 'surge') { const b = cards.length - 1; if (b > 0) { s += b; parts.push('surge+' + b); } }
    if (side === 'you' && hasBoon(SUITS[c.suit].id)) { s += 1; parts.push('charm+1'); }
    if (side === 'rival' && G.rivalIdx === 0 && c.suit === 0) { s += 1; parts.push('clover toll+1'); }
    if (c.ability === 'shield') shield += 2;
    if (c.ability === 'mend') mend += 2;
    if (c.ability === 'toll') toll += 1;
    total += s;
    return { p, score: s, parts, counters };
  });
  if (side === 'rival' && G.rivalIdx === 4 && cards.length) {
    // Last Ferry: +1 in her heaviest lane (the lane holding her best card)
    const best = Math.max(...G.oppPlaced.flat().map((p) => p.card.value), 0);
    if (cards.some((p) => p.card.value === best)) total += 1;
  }
  return { total, per, shield, mend, toll };
}

// Exact forecast: opponent cards are committed and known to the engine,
// so every number here is the number reveal will use. No estimates.
function forecast(placed = G.placed) {
  const lanes = [0, 1, 2].map((lane) => {
    const you = scoreLane(placed[lane], G.oppPlaced[lane], lane, 'you');
    const foe = scoreLane(G.oppPlaced[lane], placed[lane], lane, 'rival');
    const diff = you.total - foe.total;
    let dealt = 0, taken = 0;
    if (diff > 0) {
      dealt = Math.min(6, diff) + you.toll + (hasBoon('tollbell') ? 1 : 0);
    } else if (diff < 0) {
      taken = Math.max(0, Math.min(6, -diff) + foe.toll - you.shield - (hasBoon('bulwark') ? 1 : 0));
      if (G.rivalIdx === 2 && G.oppPlaced[lane].some((p) => p.card.suit === 2)) taken += 1; // Kiln Heat
    }
    const healYou = diff > 0 ? you.mend : 0;
    const healFoe = diff < 0 ? foe.mend + (G.rivalIdx === 1 && G.oppPlaced[lane].some((p) => p.card.suit === 1) ? 1 : 0) : 0;
    return { lane, you, foe, diff, dealt, taken, healYou, healFoe };
  });
  const dealt = lanes.reduce((s, l) => s + l.dealt, 0);
  const taken = lanes.reduce((s, l) => s + l.taken, 0);
  const healYou = lanes.reduce((s, l) => s + l.healYou, 0);
  const healFoe = lanes.reduce((s, l) => s + l.healFoe, 0);
  return {
    lanes, dealt, taken, healYou, healFoe,
    lifeAfter: Math.min(G.maxLife, G.life - taken + healYou),
    rivalAfter: Math.min(rival().life, G.rivalLife - dealt + healFoe),
    lanesWon: lanes.filter((l) => l.diff > 0).length,
  };
}

function planLine(f = forecast()) {
  const parts = f.lanes.map((l) => {
    const verdict = l.diff > 0 ? 'WIN +' + l.dealt : l.diff < 0 ? 'LOSE −' + l.taken : 'HOLD';
    return LANES[l.lane].name + ' ' + l.you.total + '–' + l.foe.total + ' ' + verdict;
  });
  return 'PLAN: ' + parts.join('  ·  ') + '   →   LIFE you ' + f.lifeAfter + ' · ' + rival().name.split(' ')[0] + ' ' + f.rivalAfter;
}

// Search every legal commitment (hand ≤ 8, four placements) for the best
// exact outcome. 4^8 = 65,536 forecasts — instant, and provably best.
function bestCommitment() {
  const hand = G.hand;
  let best = null;
  const assign = new Array(hand.length).fill(-1);
  const total = Math.pow(4, hand.length);
  for (let mask = 0; mask < total; mask++) {
    let m = mask, cost = 0, count = 0;
    const placed = [[], [], []];
    for (let i = 0; i < hand.length; i++) {
      const a = m % 4; m = Math.floor(m / 4);
      assign[i] = a - 1;
      if (a > 0) { placed[a - 1].push(hand[i]); cost += hand[i].card.cost; count++; }
    }
    if (count > 4 || cost > budget()) continue;
    const f = forecast(placed);
    const score = f.dealt * 3 - f.taken * 3 + f.lanesWon * 2 + f.healYou - f.healFoe
      + (f.rivalAfter <= 0 ? 100 : 0) - (f.lifeAfter <= 0 ? 100 : 0) - count * 0.01;
    if (!best || score > best.score) best = { score, placed, assign: assign.slice(), f };
  }
  return best;
}

// ---- campaign flow -----------------------------------------------------
function buildPlayerDeck() {
  return shuffle(CARDS.map((c) => inst(c.id)));
}
function buildRivalDeck() {
  const r = rival();
  const pool = [];
  for (const c of CARDS) {
    let copies = 0;
    if (r.suit >= 0 && c.suit === r.suit) copies = 2;
    else if (r.suit >= 0 && SUITS[c.suit].beats === r.suit) copies = 0;
    else copies = 1;
    if (r.suit < 0) copies = 1;
    for (let i = 0; i < copies; i++) pool.push(inst(c.id));
  }
  return shuffle(pool);
}

function newCampaign() {
  G.rivalIdx = 0; G.stamps = 0; G.boons = [];
  G.maxLife = 24; G.life = 24;
  G.stats = { rounds: 0, lanesWon: 0, tollDealt: 0, tollTaken: 0, counters: 0 };
  startDuel(0);
}

function startDuel(idx) {
  G.rivalIdx = idx;
  G.rivalLife = rival().life;
  G.life = G.maxLife;
  G.round = 1; G.lastSuits = []; G.log = [];
  G.deck = buildPlayerDeck(); G.discard = []; G.hand = [];
  G.oppDeck = buildRivalDeck();
  G.screen = 'duel';
  startRound();
}

function drawTo(n) {
  while (G.hand.length < n) {
    if (!G.deck.length) { G.deck = shuffle(G.discard); G.discard = []; }
    if (!G.deck.length) break;
    G.hand.push(G.deck.pop());
  }
}

// The rival reads your last round: the suit you leaned on most is the
// suit they bring the counter for. Captain Nocturne reads two suits.
function rivalCommit() {
  const r = rival();
  const counts = [0, 0, 0, 0];
  for (const s of G.lastSuits) counts[s]++;
  const ranked = [0, 1, 2, 3].sort((a, b) => counts[b] - counts[a]);
  const readSuits = G.lastSuits.length ? ranked.filter((s) => counts[s] > 0).slice(0, r.readStyle === 'oracle' ? 2 : 1) : [];
  const counterSuits = readSuits.map((s) => SUITS.findIndex((x) => x.beats === s));
  const draw = [];
  for (let i = 0; i < 9 && G.oppDeck.length; i++) draw.push(G.oppDeck.pop());
  const weight = (p) => {
    let w = p.card.value;
    if (counterSuits.includes(p.card.suit)) w += r.readStyle === 'reader' || r.readStyle === 'oracle' ? 4 : 2.5;
    if (p.card.suit === r.suit) w += 1.5;
    if (r.readStyle === 'aggressive') w += p.card.value * 0.3;
    return w + rnd() * 1.5;
  };
  draw.sort((a, b) => weight(b) - weight(a));
  const chosen = draw.slice(0, r.commit);
  // Unchosen cards go back under the rival deck.
  G.oppDeck.unshift(...draw.slice(r.commit));
  // Heaviest card anchors the lane that favours its suit, if any.
  chosen.sort((a, b) => b.card.value - a.card.value);
  const placed = [[], [], []];
  const laneFor = (p) => {
    for (let lane = 0; lane < 3; lane++) if (laneFavour(lane) === p.card.suit) return lane;
    return ri(3);
  };
  placed[laneFor(chosen[0])].push(chosen[0]);
  for (let i = 1; i < chosen.length; i++) {
    // Spread, but stack the second card behind the heaviest lane half the time.
    const home = placed.findIndex((l) => l.length && l[0] === chosen[0]);
    const lane = i === 1 && rnd() < 0.55 ? home : (home + i) % 3;
    placed[lane].push(chosen[i]);
  }
  G.oppPlaced = placed;
  const laneInfo = placed.map((cards, lane) => {
    if (!cards.length) return { lane, count: 0 };
    const heavy = cards.slice().sort((a, b) => b.card.value - a.card.value)[0];
    return { lane, count: cards.length, heavySuit: heavy.card.suit, heavyValue: heavy.card.value };
  });
  const heaviest = laneInfo.filter((l) => l.count).sort((a, b) => b.heavyValue - a.heavyValue)[0];
  G.intent = { readSuits, counterSuits, counts, laneInfo, heaviest, total: chosen.length };
}

function intentLine() {
  const r = rival(); const it = G.intent;
  if (!it) return '';
  const shortLane = ['Clover', 'Salt', 'Kiln'];
  const laneBits = it.laneInfo.map((l) => l.count
    ? shortLane[l.lane] + ' ' + l.count + ' card' + (l.count > 1 ? 's' : '') + ' · heaviest ' + SUITS[l.heavySuit].name + ' ' + l.heavyValue
    : shortLane[l.lane] + ' empty').join('  ·  ');
  let read = 'First crossing — no read on you yet.';
  if (it.readSuits.length) {
    read = 'READS YOU: ' + it.readSuits.map((s) => it.counts[s] + '× ' + SUITS[s].name).join(' + ')
      + ' last round → brings ' + it.counterSuits.map((s) => SUITS[s].name).join(' + ');
  }
  return r.name.split(' ')[0].toUpperCase() + ' WILL PLAY ' + it.total + ' — ' + laneBits + '   |   ' + read;
}

function startRound() {
  G.placed = [[], [], []];
  G.selected = -1; G.phase = 'commit'; G.hintText = '';
  drawTo(handSize());
  rivalCommit();
  G.message = rival().taunt;
}

function reveal() {
  if (G.phase !== 'commit') return;
  const f = forecast();
  G.phase = 'reveal'; G.revealAt = performance.now();
  sfx.reveal();
  G.stats.rounds++;
  G.stats.lanesWon += f.lanesWon;
  G.stats.tollDealt += f.dealt; G.stats.tollTaken += f.taken;
  G.stats.counters += f.lanes.reduce((s, l) => s + l.you.per.filter((p) => p.counters).length, 0);
  G.lastSuits = G.placed.flat().map((p) => p.card.suit);
  G.life = f.lifeAfter; G.rivalLife = f.rivalAfter;
  G.log = f.lanes.map((l) => LANES[l.lane].name + ' ' + l.you.total + '–' + l.foe.total
    + (l.diff > 0 ? ' won, toll ' + l.dealt : l.diff < 0 ? ' lost, hurt ' + l.taken : ' held'));
  if (f.dealt) setTimeout(() => sfx.bell(), 350);
  if (f.taken) setTimeout(() => sfx.hurt(), 550);
  setStatus('Reveal. ' + G.log.join('. ') + '. Life you ' + G.life + ', rival ' + G.rivalLife + '.');
}

function settleRound() {
  // Discard everything committed; unplayed hand cards stay.
  for (const lane of G.placed) G.discard.push(...lane);
  if (hasBoon('mending') && G.life > 0) G.life = Math.min(G.maxLife, G.life + 1);
  if (G.rivalLife <= 0) return winDuel();
  if (G.life <= 0) return loseDuel('Your lantern went out on the planks.');
  if (G.round >= 6) {
    if (G.life > G.rivalLife) return winDuel();
    return loseDuel('Six rounds gone and the toll is still unpaid — the ferry stays.');
  }
  G.round++;
  startRound();
}

function winDuel() {
  G.stamps = Math.max(G.stamps, G.rivalIdx + 1);
  try {
    const best = parseInt(localStorage.getItem('lantern-ferry-stamps') || '0', 10);
    if (G.stamps > best) localStorage.setItem('lantern-ferry-stamps', String(G.stamps));
  } catch { /* private mode */ }
  if (G.rivalIdx >= RIVALS.length - 1) {
    G.screen = 'win'; sfx.fanfare();
    setStatus('You beat Captain Nocturne and take the last ferry.');
    return;
  }
  const pool = BOONS.filter((b) => !G.boons.includes(b.id));
  G.boonChoices = shuffle(pool.slice()).slice(0, 3);
  G.screen = 'boon'; sfx.fanfare();
}

function loseDuel(why) {
  G.screen = 'loss'; G.message = why; sfx.dirge();
  setStatus('You lost to ' + rival().name + '. ' + why);
}

function applyBoon(id) {
  G.boons.push(id);
  if (id === 'hull') { G.maxLife += 5; }
  sfx.bell();
  startDuel(G.rivalIdx + 1);
}

function setStatus(text) {
  const el = document.getElementById('status');
  if (el) el.textContent = text;
}

// ---- drawing -----------------------------------------------------------
function button(x, y, w, h, label, act, opts = {}) {
  const fill = opts.primary ? '#c94f1e' : opts.disabled ? 'rgba(70,55,40,0.75)' : 'rgba(36,52,71,0.92)';
  ctx.fillStyle = 'rgba(30,18,8,0.4)'; rr(ctx, x + 2, y + 3, w, h, 12); ctx.fill();
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffd977' : 'rgba(255,233,184,0.7)';
  ctx.lineWidth = opts.primary ? 3 : 1.5; rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = '#fff6d8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 ' + (opts.font || 16) + 'px system-ui,sans-serif';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (!opts.disabled) regions.push({ x, y, w, h, act, data: opts.data });
}

function parchment(x, y, w, h, alpha = 0.94) {
  ctx.fillStyle = 'rgba(30,18,8,0.35)'; rr(ctx, x + 3, y + 4, w, h, 12); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,222,' + alpha + ')'; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(122,78,42,0.8)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 12); ctx.stroke();
}

function totalsStrip(y) {
  const items = [
    [TOTALS.cards, 'ILLUSTRATED CARDS'], [TOTALS.rivals, 'NAMED RIVALS'],
    [TOTALS.lanes, 'LANES'], [TOTALS.suits, 'SUITS · COUNTER WHEEL'],
    [TOTALS.boons, 'BOONS'], [TOTALS.abilities, 'ABILITIES'],
  ];
  const w = 118, gap = 8, totalW = items.length * w + (items.length - 1) * gap;
  let x = (W - totalW) / 2;
  for (const [n, label] of items) {
    ctx.fillStyle = 'rgba(28,40,52,0.88)'; rr(ctx, x, y, w, 44, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,119,0.65)'; ctx.lineWidth = 1.5; rr(ctx, x, y, w, 44, 9); ctx.stroke();
    ctx.fillStyle = '#ffd977'; ctx.font = '900 20px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), x + w / 2, y + 15);
    ctx.fillStyle = '#fff6d8'; ctx.font = '700 8.5px system-ui,sans-serif';
    ctx.fillText(label, x + w / 2, y + 34);
    x += w + gap;
  }
}

function lifeBox(x, y, label, life, max, color) {
  ctx.fillStyle = 'rgba(28,40,52,0.9)'; rr(ctx, x, y, 150, 52, 10); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; rr(ctx, x, y, 150, 52, 10); ctx.stroke();
  ctx.fillStyle = '#ffe9b8'; ctx.font = '700 10px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 75, y + 12);
  ctx.fillStyle = '#fffaf0'; ctx.font = '900 26px system-ui,sans-serif';
  ctx.fillText('♥ ' + life, x + 75, y + 34);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(ctx, x + 10, y + 45, 130, 4, 2); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x + 10, y + 45, Math.max(0, 130 * life / max), 4, 2); ctx.fill();
}

function drawDuel(t) {
  drawScene(ctx, W, H, t);
  const r = rival();
  const f = forecast();
  // Top strip: title/stamps | rival identity + rule | lives
  ctx.fillStyle = 'rgba(24,36,48,0.88)'; ctx.fillRect(0, 0, W, 66);
  ctx.fillStyle = '#ffd977'; ctx.font = '900 19px Georgia,serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('LANTERN FERRY', 18, 20);
  ctx.fillStyle = '#fff6d8'; ctx.font = '700 11px system-ui,sans-serif';
  const stamps = 'CROSSING STAMPS ' + '✦'.repeat(G.stamps) + '☆'.repeat(5 - G.stamps)
    + '  ·  ROUND ' + G.round + ' / 6  ·  DECK ' + G.deck.length;
  ctx.fillText(stamps, 18, 44);
  if (G.boons.length) {
    ctx.fillStyle = '#9fe0c0'; ctx.font = '700 10px system-ui,sans-serif';
    ctx.fillText('BOONS: ' + G.boons.map((id) => BOONS.find((b) => b.id === id).name).join(' · '), 18, 59);
  }
  drawPortrait(ctx, r, 468, 33, 29);
  ctx.fillStyle = '#fffaf0'; ctx.font = '900 19px Georgia,serif'; ctx.textAlign = 'left';
  ctx.fillText(r.name, 506, 20);
  ctx.fillStyle = '#ffd977'; ctx.font = '700 11px system-ui,sans-serif';
  ctx.fillText(r.title + '  ·  ' + r.rule, 506, 42);
  lifeBox(918, 7, 'YOU', G.life, G.maxLife, '#7dd87d');
  lifeBox(1078, 7, r.name.split(' ')[0].toUpperCase(), G.rivalLife, r.life, '#ff9a7a');

  // Intent banner — the rival's whole plan, telegraphed
  parchment(84, 72, 1112, 30, 0.95);
  ctx.fillStyle = '#4c2c14'; ctx.font = '800 11.5px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(intentLine(), W / 2, 88);

  // Three lanes on woven mats over the deck
  const laneX = [140, 490, 840], laneW = 300, laneY = 108, laneH = 296;
  for (let lane = 0; lane < 3; lane++) {
    const x = laneX[lane]; const favour = SUITS[laneFavour(lane)];
    const l = f.lanes[lane];
    ctx.fillStyle = 'rgba(30,18,8,0.35)'; rr(ctx, x + 3, laneY + 4, laneW, laneH, 16); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,222,0.82)'; rr(ctx, x, laneY, laneW, laneH, 16); ctx.fill();
    ctx.strokeStyle = favour.color; ctx.lineWidth = 3; rr(ctx, x, laneY, laneW, laneH, 16); ctx.stroke();
    // woven stripes
    ctx.save(); rr(ctx, x, laneY, laneW, laneH, 16); ctx.clip();
    ctx.fillStyle = favour.color + '22';
    for (let i = 0; i < laneW; i += 24) ctx.fillRect(x + i, laneY, 12, laneH);
    ctx.restore();
    ctx.fillStyle = '#2b2118'; ctx.font = '900 16px Georgia,serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(LANES[lane].name, x + 14, laneY + 17);
    chip(ctx, x + laneW - 118, laneY + 6, favour.icon + ' ' + favour.name + ' +2', favour.deep, '#fff', '800 11px system-ui,sans-serif');
    // relation line: who threatens whom in this lane
    const threat = G.oppPlaced[lane].length && G.placed[lane].length
      ? (l.diff > 0 ? '▲ you take this lane' : l.diff < 0 ? '▼ ' + r.name.split(' ')[0] + ' takes this lane' : '= lane held')
      : G.oppPlaced[lane].length ? '▼ unopposed — commit or concede' : '— open water —';
    ctx.fillStyle = l.diff > 0 ? '#1f7a3d' : l.diff < 0 ? '#b23a1e' : '#6b5a44';
    ctx.font = '800 11px system-ui,sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(threat, x + laneW - 12, laneY + 38);
    ctx.textAlign = 'left'; ctx.fillStyle = '#6b5a44'; ctx.font = '700 10px system-ui,sans-serif';
    ctx.fillText(LANES[lane].place, x + 14, laneY + 38);

    // Rival cards (face down until reveal; heaviest wears its suit seal)
    const opp = G.oppPlaced[lane];
    const cw = 82, ch = 104;
    opp.forEach((p, i) => {
      const cx = x + laneW / 2 - (opp.length * (cw + 8) - 8) / 2 + i * (cw + 8);
      const cy = laneY + 46;
      const heavy = G.intent && G.intent.laneInfo[lane].heavyValue === p.card.value
        && G.intent.laneInfo[lane].heavySuit === p.card.suit;
      if (G.phase === 'commit') drawCardBack(ctx, cx, cy, cw, ch, heavy ? p.card.suit : -1);
      else drawCard(ctx, cx, cy, cw, ch, p.card, { bonus: l.foe.per[i].score - p.card.value || 0 });
    });
    if (!opp.length) {
      ctx.strokeStyle = 'rgba(107,90,68,0.6)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 2;
      rr(ctx, x + laneW / 2 - 41, laneY + 46, 82, 104, 10); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#6b5a44'; ctx.font = '700 11px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('no rival', x + laneW / 2, laneY + 92);
      ctx.fillText('card here', x + laneW / 2, laneY + 108);
    }
    // Score medallion between the rows
    const my = laneY + 163;
    ctx.fillStyle = l.diff > 0 ? '#1f7a3d' : l.diff < 0 ? '#b23a1e' : '#6b5a44';
    rr(ctx, x + laneW / 2 - 78, my - 13, 156, 26, 13); ctx.fill();
    ctx.fillStyle = '#fffaf0'; ctx.font = '900 14px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('YOU ' + l.you.total + ' — ' + l.foe.total + ' ' + r.name.split(' ')[0].toUpperCase(), x + laneW / 2, my + 1);
    // Your committed cards
    const mine = G.placed[lane];
    mine.forEach((p, i) => {
      const cx = x + laneW / 2 - (mine.length * (cw + 8) - 8) / 2 + i * (cw + 8);
      const cy = laneY + 180;
      drawCard(ctx, cx, cy, cw, ch, p.card, { bonus: l.you.per[i].score - p.card.value || 0 });
      if (G.phase === 'commit') regions.push({ x: cx, y: cy, w: cw, h: ch, act: 'lift', data: { lane, uid: p.uid } });
    });
    if (!mine.length && G.phase === 'commit') {
      ctx.strokeStyle = G.selected >= 0 ? '#ffd23e' : 'rgba(107,90,68,0.6)';
      ctx.setLineDash([6, 5]); ctx.lineWidth = G.selected >= 0 ? 3 : 2;
      rr(ctx, x + laneW / 2 - 41, laneY + 180, 82, 104, 10); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#6b5a44'; ctx.font = '700 11px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(G.selected >= 0 ? 'click to' : 'commit a', x + laneW / 2, laneY + 224);
      ctx.fillText(G.selected >= 0 ? 'commit here' : 'card here', x + laneW / 2, laneY + 240);
    }
    if (G.phase === 'commit') regions.push({ x, y: laneY + 180, w: laneW, h: laneH - 180, act: 'lane', data: lane });
  }

  // PLAN banner — exact settlement, plus the searched hint when asked
  parchment(120, 412, 1040, G.hintText ? 52 : 34, 0.97);
  ctx.fillStyle = '#243447'; ctx.font = '900 14.5px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(G.phase === 'commit' ? planLine(f) : 'REVEAL — ' + G.log.join('  ·  '), W / 2, 412 + 18);
  if (G.hintText) {
    ctx.fillStyle = '#1f7a3d'; ctx.font = '800 12.5px system-ui,sans-serif';
    ctx.fillText(G.hintText, W / 2, 412 + 40);
  }

  // Your hand, big along the bottom of the table
  const handY = G.hintText ? 472 : 456;
  const hw = 116, hh = 160, gap = 10;
  const totalW = G.hand.length * hw + Math.max(0, G.hand.length - 1) * gap;
  let hx = (W - totalW) / 2;
  G.hand.forEach((p, i) => {
    const afford = placedCost() + p.card.cost <= budget() && placedCount() < 4;
    drawCard(ctx, hx, handY, hw, hh, p.card, {
      selected: G.selected === i, lift: G.selected === i ? 14 : 0,
    });
    if (!afford && G.phase === 'commit') {
      ctx.fillStyle = 'rgba(40,30,20,0.45)'; rr(ctx, hx, handY, hw, hh, 10); ctx.fill();
    }
    ctx.fillStyle = 'rgba(28,40,52,0.9)'; ctx.beginPath(); ctx.arc(hx + hw / 2, handY + hh + 2, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd977'; ctx.font = '800 11px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), hx + hw / 2, handY + hh + 3);
    if (G.phase === 'commit') regions.push({ x: hx, y: handY - 16, w: hw, h: hh + 16, act: 'hand', data: i });
    hx += hw + gap;
  });

  // Bottom control strip
  ctx.fillStyle = 'rgba(24,36,48,0.92)'; ctx.fillRect(0, 646, W, 74);
  ctx.fillStyle = '#ffe9b8'; ctx.font = '800 13px system-ui,sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TOLL BUDGET', 20, 664);
  for (let i = 0; i < budget(); i++) {
    ctx.fillStyle = i < placedCost() ? '#ffd23e' : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(32 + i * 24, 692, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b4a00'; ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('●', 32 + i * 24, 693);
  }
  ctx.fillStyle = '#fff6d8'; ctx.font = '700 11px system-ui,sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(placedCost() + ' / ' + budget() + ' spent · ' + placedCount() + ' / 4 committed', 20 + budget() * 24 + 14, 692);
  if (G.message && G.message !== rival().taunt) {
    ctx.fillStyle = '#ffb84d'; ctx.font = '800 11.5px system-ui,sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(G.message, 20, 712);
  }
  if (G.phase === 'commit') {
    button(486, 650, 308, 50, '✦  REVEAL  ✦', 'reveal', { primary: true, font: 22 });
    button(812, 650, 128, 50, 'HINT (H)', 'hint', { font: 15 });
  } else {
    button(486, 650, 308, 50, G.rivalLife <= 0 || G.life <= 0 || G.round >= 6 ? 'SETTLE THE CROSSING →' : 'NEXT ROUND →', 'settle', { primary: true, font: 18 });
    button(812, 650, 128, 50, 'HINT (H)', 'hint', { font: 15, disabled: true });
  }
  button(954, 650, 128, 50, 'CODEX (C)', 'codex', { font: 15 });
  button(1096, 650, 128, 50, isMuted() ? 'SOUND OFF' : 'SOUND ON', 'mute', { font: 14 });
  ctx.fillStyle = 'rgba(255,246,216,0.75)'; ctx.font = '700 10px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('click a card, then a lane · keys 1–8 + Q/W/E · Enter reveals · click a placed card to lift it', W / 2, 710);
}

function drawWheel(cx, cy, r) {
  // The counter wheel, drawn as a ring of four suit medallions.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,243,208,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff6d8'; ctx.font = '800 11px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('COUNTER', cx, cy - 8); ctx.fillText('+2', cx, cy + 9);
  SUITS.forEach((s, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui,sans-serif';
    ctx.fillText(s.icon, x, y - 7);
    ctx.font = '800 10px system-ui,sans-serif';
    ctx.fillText(s.name.toUpperCase(), x, y + 12);
    // arrow to the suit it beats
    const a2 = -Math.PI / 2 + s.beats * Math.PI / 2;
    const mx = cx + Math.cos((a + a2) / 2) * r, my = cy + Math.sin((a + a2) / 2) * r;
    ctx.fillStyle = '#ffd977'; ctx.font = '900 16px system-ui,sans-serif';
    ctx.fillText('➤', mx, my);
  });
  ctx.restore();
}

function drawTitle(t) {
  drawScene(ctx, W, H, t);
  ctx.fillStyle = 'rgba(20,32,44,0.45)'; ctx.fillRect(0, 0, W, H);
  // Hanging sign
  ctx.strokeStyle = 'rgba(60,40,20,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(430, 0); ctx.lineTo(470, 54); ctx.moveTo(850, 0); ctx.lineTo(810, 54); ctx.stroke();
  parchment(330, 52, 620, 118, 0.97);
  ctx.fillStyle = '#243447'; ctx.font = '900 58px Georgia,serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('LANTERN FERRY', W / 2, 102);
  ctx.fillStyle = '#b23a1e'; ctx.font = 'italic 800 19px Georgia,serif';
  ctx.fillText('Every rival reads your last crossing.', W / 2, 146);
  drawLantern(ctx, 356, 78, 15, '#ffb84d');
  drawLantern(ctx, 924, 78, 15, '#ff8a5c');

  drawWheel(232, 282, 72);

  // How it plays — three steps on parchment
  parchment(430, 196, 560, 196, 0.95);
  ctx.fillStyle = '#243447'; ctx.font = '900 19px Georgia,serif'; ctx.textAlign = 'left';
  ctx.fillText('Win the toll, take the ferry', 458, 224);
  ctx.font = '700 14.5px system-ui,sans-serif'; ctx.fillStyle = '#4c3a26';
  const steps = [
    '1 · READ — each rival telegraphs every lane: how many cards,',
    '      the heaviest suit, and the counter they brought for you.',
    '2 · COMMIT — spend your toll budget across three lanes.',
    '      Lane favour +2, counters +2, abilities stack. The PLAN',
    '      line prices the whole round exactly before you reveal.',
    '3 · REVEAL — lane winners deal toll damage. Six rounds,',
    '      five ferrymen, one boon after every crossing you win.',
  ];
  steps.forEach((s, i) => ctx.fillText(s, 458, 252 + i * 19));

  // The five rivals in a row, each owning a suit and a rule
  RIVALS.forEach((r, i) => {
    const x = 150 + i * 196, y = 448;
    ctx.fillStyle = 'rgba(28,40,52,0.88)'; rr(ctx, x - 88, y - 62, 176, 160, 12); ctx.fill();
    ctx.strokeStyle = r.suit >= 0 ? SUITS[r.suit].color : '#ffd977'; ctx.lineWidth = 2.5;
    rr(ctx, x - 88, y - 62, 176, 160, 12); ctx.stroke();
    drawPortrait(ctx, r, x, y - 16, 38);
    ctx.fillStyle = '#fffaf0'; ctx.font = '900 14.5px Georgia,serif'; ctx.textAlign = 'center';
    ctx.fillText(r.name, x, y + 40);
    ctx.fillStyle = '#ffd977'; ctx.font = '800 10.5px system-ui,sans-serif';
    ctx.fillText(r.suit >= 0 ? SUITS[r.suit].icon + ' ' + SUITS[r.suit].name.toUpperCase() + ' · ♥ ' + r.life : 'ALL SUITS · ♥ ' + r.life, x, y + 58);
    ctx.fillStyle = 'rgba(255,246,216,0.85)'; ctx.font = '700 9px system-ui,sans-serif';
    wrap(ctx, r.rule, x, y + 70, 164, 11, 3);
  });

  button(490, 556, 300, 58, '⚓  BOARD THE FERRY', 'start', { primary: true, font: 21 });
  totalsStrip(634);
}

function statBricks(y) {
  const items = [
    [G.stamps + ' / 5', 'CROSSING STAMPS'], [G.stats.rounds, 'ROUNDS PLAYED'],
    [G.stats.lanesWon, 'LANES WON'], [G.stats.counters, 'COUNTERS LANDED'],
    [G.stats.tollDealt, 'TOLL DEALT'], [G.stats.tollTaken, 'TOLL TAKEN'],
  ];
  const w = 150, gap = 10, totalW = items.length * w + (items.length - 1) * gap;
  let x = (W - totalW) / 2;
  for (const [n, label] of items) {
    ctx.fillStyle = 'rgba(28,40,52,0.9)'; rr(ctx, x, y, w, 58, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,119,0.7)'; ctx.lineWidth = 1.5; rr(ctx, x, y, w, 58, 10); ctx.stroke();
    ctx.fillStyle = '#ffd977'; ctx.font = '900 24px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), x + w / 2, y + 20);
    ctx.fillStyle = '#fff6d8'; ctx.font = '700 9.5px system-ui,sans-serif';
    ctx.fillText(label, x + w / 2, y + 43);
    x += w + gap;
  }
}

function drawWin(t) {
  drawScene(ctx, W, H, t);
  ctx.fillStyle = 'rgba(20,32,44,0.35)'; ctx.fillRect(0, 0, W, H);
  parchment(290, 84, 700, 150, 0.97);
  ctx.fillStyle = '#1f7a3d'; ctx.font = '900 54px Georgia,serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('THE FERRY IS YOURS', W / 2, 140);
  ctx.fillStyle = '#4c3a26'; ctx.font = 'italic 800 18px Georgia,serif';
  ctx.fillText('Captain Nocturne hands you the lantern. “Everyone crosses. You arrived.”', W / 2, 192);
  drawPortrait(ctx, RIVALS[4], W / 2 - 190, 330, 62);
  // Your lantern, lit, beside her
  drawLantern(ctx, W / 2 + 40, 268, 34, '#ffb84d');
  ctx.fillStyle = '#fff6d8'; ctx.font = '900 20px Georgia,serif';
  ctx.fillText('✦ ✦ ✦ ✦ ✦', W / 2 + 190, 318);
  ctx.font = '700 13px system-ui,sans-serif';
  ctx.fillText('all five crossing stamps', W / 2 + 190, 344);
  if (G.boons.length) {
    ctx.fillStyle = '#9fe0c0'; ctx.font = '800 13px system-ui,sans-serif';
    ctx.fillText('BOONS CARRIED: ' + G.boons.map((id) => BOONS.find((b) => b.id === id).name).join(' · '), W / 2, 424);
  }
  statBricks(452);
  button(490, 544, 300, 56, 'CROSS AGAIN ↺', 'start', { primary: true, font: 20 });
  totalsStrip(632);
}

function drawLoss(t) {
  drawScene(ctx, W, H, t);
  ctx.fillStyle = 'rgba(24,20,36,0.55)'; ctx.fillRect(0, 0, W, H);
  const r = rival();
  parchment(290, 84, 700, 150, 0.97);
  ctx.fillStyle = '#b23a1e'; ctx.font = '900 54px Georgia,serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('THE RIVER KEEPS YOU', W / 2, 140);
  ctx.fillStyle = '#4c3a26'; ctx.font = 'italic 800 17px Georgia,serif';
  wrap(ctx, G.message, W / 2, 186, 640, 22, 2);
  drawPortrait(ctx, r, W / 2 - 190, 330, 62);
  ctx.fillStyle = '#fff6d8'; ctx.font = '900 20px Georgia,serif';
  ctx.fillText(r.name + ' still holds the toll', W / 2 + 120, 306);
  ctx.font = '700 14px system-ui,sans-serif';
  ctx.fillText('♥ you ' + Math.max(0, G.life) + '  ·  ' + r.name.split(' ')[0] + ' ' + G.rivalLife
    + '  ·  stamps ' + G.stamps + ' / 5 — your boons stay with you', W / 2 + 120, 336);
  ctx.fillStyle = '#ffd977'; ctx.font = 'italic 700 14px Georgia,serif';
  ctx.fillText(r.taunt, W / 2 + 120, 366);
  statBricks(452);
  button(360, 544, 280, 56, 'RETRY THIS RIVAL ↺', 'retry', { primary: true, font: 19 });
  button(664, 544, 280, 56, 'NEW CROSSING', 'start', { font: 19 });
  totalsStrip(632);
}

function drawBoon(t) {
  drawScene(ctx, W, H, t);
  ctx.fillStyle = 'rgba(20,32,44,0.55)'; ctx.fillRect(0, 0, W, H);
  parchment(340, 70, 600, 104, 0.97);
  ctx.fillStyle = '#243447'; ctx.font = '900 38px Georgia,serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CROSSING WON ✦ ' + G.stamps + ' / 5', W / 2, 108);
  ctx.fillStyle = '#4c3a26'; ctx.font = 'italic 800 16px Georgia,serif';
  ctx.fillText(rival().name + ' stamps your ticket. Choose one boon for the next crossing:', W / 2, 146);
  G.boonChoices.forEach((b, i) => {
    const x = 250 + i * 270, y = 220, w = 240, h = 280;
    ctx.fillStyle = 'rgba(30,18,8,0.4)'; rr(ctx, x + 3, y + 5, w, h, 16); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,222,0.97)'; rr(ctx, x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 16); ctx.stroke();
    ctx.fillStyle = '#243447'; ctx.beginPath(); ctx.arc(x + w / 2, y + 78, 44, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd977'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd977'; ctx.font = '900 42px system-ui,sans-serif';
    ctx.fillText(b.icon, x + w / 2, y + 80);
    ctx.fillStyle = '#243447'; ctx.font = '900 21px Georgia,serif';
    wrap(ctx, b.name, x + w / 2, y + 152, w - 30, 24, 2);
    ctx.fillStyle = '#4c3a26'; ctx.font = '700 15px system-ui,sans-serif';
    wrap(ctx, b.text, x + w / 2, y + 206, w - 36, 20, 3);
    ctx.fillStyle = '#b23a1e'; ctx.font = '900 13px system-ui,sans-serif';
    ctx.fillText('CHOOSE ' + (i + 1), x + w / 2, y + h - 24);
    regions.push({ x, y, w, h, act: 'boon', data: b.id });
  });
  ctx.fillStyle = '#fff6d8'; ctx.font = '700 13px system-ui,sans-serif';
  ctx.fillText('Next: ' + RIVALS[G.rivalIdx + 1].name + ' — ' + RIVALS[G.rivalIdx + 1].rule, W / 2, 548);
  totalsStrip(600);
}

function drawCodex() {
  ctx.fillStyle = 'rgba(16,24,34,0.78)'; ctx.fillRect(0, 0, W, H);
  parchment(150, 46, 980, 628, 0.98);
  ctx.fillStyle = '#243447'; ctx.font = '900 34px Georgia,serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('FERRYMAN’S CODEX', W / 2, 88);
  drawWheel(330, 270, 96);
  ctx.textAlign = 'left'; ctx.fillStyle = '#4c3a26'; ctx.font = '700 14px system-ui,sans-serif';
  const lines = [
    'Counter wheel: a card whose suit beats any rival card in its',
    'lane scores +2 (Predator cards +2 more; Vesper Thorn +3).',
    '',
    'Lane favour +2 · Kindred pairs +2 · Anchors alone +3 ·',
    'Surge +1 per ally · Bulwarks soften a lost lane by 2 ·',
    'Menders heal 2 on a won lane · Toll-takers deal +1.',
    '',
    'Lane damage is the score gap, capped at 6, plus tolls.',
    'Six rounds per rival; most life left takes the crossing.',
    'Rivals read your most-played suit and bring its counter —',
    'vary your suits, or bait the read and counter the counter.',
  ];
  lines.forEach((s, i) => ctx.fillText(s, 520, 168 + i * 21));
  // Ability + rival tables
  ctx.fillStyle = '#243447'; ctx.font = '900 17px Georgia,serif';
  ctx.fillText('Abilities (' + TOTALS.abilities + ')', 200, 452);
  ctx.font = '700 12.5px system-ui,sans-serif'; ctx.fillStyle = '#4c3a26';
  Object.values(ABILITIES).forEach((a, i) => {
    ctx.fillText('· ' + a.label + ' — ' + a.text, 200, 478 + i * 19);
  });
  ctx.fillStyle = '#243447'; ctx.font = '900 17px Georgia,serif';
  ctx.fillText('Rivals (' + TOTALS.rivals + ')', 660, 452);
  ctx.font = '700 12.5px system-ui,sans-serif'; ctx.fillStyle = '#4c3a26';
  RIVALS.forEach((r, i) => {
    ctx.fillText('· ' + r.name + ' ♥' + r.life + ' — ' + r.rule, 660, 478 + i * 19);
  });
  ctx.fillStyle = '#b23a1e'; ctx.font = '800 13px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(TOTALS.cards + ' illustrated cards · ' + TOTALS.boons + ' boons · press C or Esc to close', W / 2, 646);
  regions.push({ x: 0, y: 0, w: W, h: H, act: 'codex' });
}

// ---- input -------------------------------------------------------------
function doAction(act, data) {
  if (act === 'start') { sfx.bell(); newCampaign(); }
  else if (act === 'retry') { sfx.bell(); startDuel(G.rivalIdx); }
  else if (act === 'boon') applyBoon(data);
  else if (act === 'codex') { G.codex = !G.codex; sfx.pick(); }
  else if (act === 'mute') { toggleMute(); }
  else if (act === 'reveal') reveal();
  else if (act === 'settle') settleRound();
  else if (act === 'hint') {
    if (G.phase !== 'commit') return;
    const best = bestCommitment();
    if (!best) return;
    // Apply the searched-best commitment and state its exact outcome.
    G.hand.push(...G.placed.flat());
    G.placed = [[], [], []];
    for (let lane = 0; lane < 3; lane++) {
      for (const p of best.placed[lane]) {
        const i = G.hand.findIndex((h) => h.uid === p.uid);
        if (i >= 0) { G.hand.splice(i, 1); G.placed[lane].push(p); }
      }
    }
    G.selected = -1;
    const f = forecast();
    G.hintText = 'HINT — best of every legal commitment searched: toll dealt ' + f.dealt
      + ', taken ' + f.taken + ', lanes won ' + f.lanesWon + ' / 3 → life you ' + f.lifeAfter
      + ' · ' + rival().name.split(' ')[0] + ' ' + f.rivalAfter;
    sfx.winLane();
  } else if (act === 'hand') {
    G.selected = G.selected === data ? -1 : data;
    sfx.pick();
  } else if (act === 'lane') {
    if (G.phase !== 'commit' || G.selected < 0) return;
    const p = G.hand[G.selected];
    if (!p) return;
    if (placedCount() >= 4) { G.message = 'Four cards committed — that is the ferry’s limit.'; sfx.denied(); return; }
    if (placedCost() + p.card.cost > budget()) { G.message = 'Not enough toll budget for ' + p.card.name + ' (cost ' + p.card.cost + ').'; sfx.denied(); return; }
    G.hand.splice(G.selected, 1);
    G.placed[data].push(p);
    G.selected = -1; G.hintText = '';
    sfx.place();
  } else if (act === 'lift') {
    const lane = G.placed[data.lane];
    const i = lane.findIndex((p) => p.uid === data.uid);
    if (i >= 0) { G.hand.push(lane.splice(i, 1)[0]); G.hintText = ''; sfx.lift(); }
  }
}

canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * W / rect.width;
  const y = (ev.clientY - rect.top) * H / rect.height;
  // Later regions are on top (codex overlay, placed cards over lanes).
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { doAction(r.act, r.data); return; }
  }
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'c') return doAction('codex');
  if (k === 'escape') { if (G.codex) G.codex = false; else if (G.screen === 'duel') G.screen = 'title'; return; }
  if (k === 'm') return doAction('mute');
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) return doAction('start');
  if (G.screen === 'boon' && ['1', '2', '3'].includes(k)) {
    const b = G.boonChoices[parseInt(k, 10) - 1];
    if (b) return doAction('boon', b.id);
    return;
  }
  if ((G.screen === 'win' || G.screen === 'loss') && k === 'enter') {
    return doAction(G.screen === 'loss' ? 'retry' : 'start');
  }
  if (G.screen !== 'duel') return;
  if (k === 'h') return doAction('hint');
  if (k === 'enter' || k === ' ') {
    ev.preventDefault();
    return doAction(G.phase === 'commit' ? 'reveal' : 'settle');
  }
  const num = parseInt(k, 10);
  if (num >= 1 && num <= G.hand.length) return doAction('hand', num - 1);
  const laneKeys = { q: 0, w: 1, e: 2 };
  if (k in laneKeys) return doAction('lane', laneKeys[k]);
});

// ---- screenshot states (real game states, seeded) ----------------------
function findCard(suit, name) {
  return inst(CARDS.find((c) => c.suit === suit && c.name === name).id);
}
function setupShot() {
  if (SHOT === 'title') { G.screen = 'title'; return; }
  if (SHOT === 'cover') {
    // Mid-crossing against Asha Kiln: round 4, two stamps banked, three
    // cards committed against a telegraphed four, PLAN priced exactly.
    G.rivalIdx = 2; G.stamps = 2; G.boons = ['predator', 'ember'];
    G.maxLife = 24; G.life = 17; G.rivalLife = 13; G.round = 4;
    G.screen = 'duel'; G.phase = 'commit';
    G.deck = buildPlayerDeck().slice(0, 29); G.discard = [];
    G.oppPlaced = [
      [findCard(2, 'Smelter Boar')],
      [findCard(1, 'Moon Jelly'), findCard(1, 'Kelp Nurse')],
      [findCard(2, 'Wildfire Mare')],
    ];
    G.placed = [
      [findCard(3, 'Glass Scorpion')],
      [findCard(0, 'Sunflower Giant')],
      [findCard(1, 'Drowned Bell')],
    ];
    G.hand = [
      findCard(0, 'Bee Keeper'), findCard(1, 'Channel Eel'),
      findCard(2, 'Last Coal King'), findCard(3, 'Vesper Moth'),
    ];
    G.lastSuits = [3, 3, 0];
    G.intent = {
      readSuits: [3], counterSuits: [2], counts: [1, 0, 0, 2],
      laneInfo: [
        { lane: 0, count: 1, heavySuit: 2, heavyValue: 6 },
        { lane: 1, count: 2, heavySuit: 1, heavyValue: 6 },
        { lane: 2, count: 1, heavySuit: 2, heavyValue: 7 },
      ],
      total: 4,
    };
    G.message = rival().taunt;
    G.stats = { rounds: 9, lanesWon: 14, tollDealt: 31, tollTaken: 18, counters: 7 };
    return;
  }
  if (SHOT === 'win') {
    G.rivalIdx = 4; G.stamps = 5; G.boons = ['predator', 'ember', 'lantern', 'tollbell'];
    G.life = 11; G.rivalLife = 0; G.screen = 'win';
    G.stats = { rounds: 23, lanesWon: 38, tollDealt: 96, tollTaken: 61, counters: 19 };
    return;
  }
  if (SHOT === 'loss') {
    G.rivalIdx = 3; G.stamps = 3; G.boons = ['predator', 'ember', 'lantern'];
    G.life = 0; G.rivalLife = 9; G.screen = 'loss';
    G.message = 'Vesper Thorn read every suit you leaned on. Your lantern went out on the planks.';
    G.stats = { rounds: 17, lanesWon: 24, tollDealt: 58, tollTaken: 52, counters: 11 };
    return;
  }
  G.screen = 'title';
}

let startTime = performance.now();
function frame(now) {
  const t = (now - startTime) / 1000;
  regions = [];
  if (G.screen === 'title') drawTitle(t);
  else if (G.screen === 'duel') drawDuel(t);
  else if (G.screen === 'boon') drawBoon(t);
  else if (G.screen === 'win') drawWin(t);
  else if (G.screen === 'loss') drawLoss(t);
  if (G.codex) drawCodex();
  if (SHOT) window.__shotReady = true;
  requestAnimationFrame(frame);
}

setupShot();
setStatus('Lantern Ferry. Board the ferry, read each rival’s intent, commit cards to three lanes, then reveal.');
requestAnimationFrame(frame);

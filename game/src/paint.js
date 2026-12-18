// Lantern Ferry painting: one place, painted densely — a ferry deck at
// dusk with lantern strings, a river, a far shore of lit houses, crates,
// barrels and rope. Cards are illustrated scenes, not flat tiles.
import { SUITS, ABILITIES } from './data.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function wrap(ctx, text, x, y, maxW, lh, maxLines = 3) {
  const words = String(text).split(' ');
  let line = ''; let lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lh); lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lh); lines++; }
  return lines;
}

function hash(n) { let x = (n * 2654435761) >>> 0; x ^= x >> 13; return ((x * 1274126177) >>> 0) / 4294967295; }

export function drawScene(ctx, W, H, t = 0) {
  // Dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.55);
  sky.addColorStop(0, '#2e5f6e'); sky.addColorStop(0.45, '#7fb0a4');
  sky.addColorStop(0.78, '#f2c98a'); sky.addColorStop(1, '#f7dfae');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.56);
  // Low sun with halo
  const sunX = W * 0.82, sunY = H * 0.30;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255,236,180,0.95)'); halo.addColorStop(0.25, 'rgba(255,205,120,0.55)');
  halo.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  // Clouds
  ctx.fillStyle = 'rgba(255,244,220,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = hash(i * 7 + 1) * W, cy = 26 + hash(i * 13 + 2) * 110, s = 26 + hash(i * 3) * 40;
    for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.ellipse(cx + j * s * 0.55, cy + Math.sin(j * 2 + i) * 5, s, s * 0.34, 0, 0, 7); ctx.fill(); }
  }
  // Gulls
  ctx.strokeStyle = 'rgba(40,60,70,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const gx = 90 + i * 190 + Math.sin(t * 0.7 + i) * 8, gy = 58 + (i % 3) * 26;
    ctx.beginPath(); ctx.arc(gx - 8, gy, 8, 3.4, 5.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx + 8, gy, 8, 3.5, 6.0); ctx.stroke();
  }
  // Far hills + shore village
  ctx.fillStyle = '#4a7a68';
  ctx.beginPath(); ctx.moveTo(0, H * 0.40);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H * 0.40 - Math.sin(x * 0.006) * 34 - hash(x) * 12);
  ctx.lineTo(W, H * 0.47); ctx.lineTo(0, H * 0.47); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#35604f';
  ctx.beginPath(); ctx.moveTo(0, H * 0.45);
  for (let x = 0; x <= W; x += 48) ctx.lineTo(x, H * 0.45 - Math.sin(x * 0.009 + 2) * 16);
  ctx.lineTo(W, H * 0.50); ctx.lineTo(0, H * 0.50); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) { // lit houses + pines on the far shore
    const hx = 18 + hash(i * 31) * (W - 36), hy = H * 0.435 + hash(i * 17) * 26;
    if (i % 3 === 0) {
      ctx.fillStyle = '#274d3d';
      ctx.beginPath(); ctx.moveTo(hx, hy - 30); ctx.lineTo(hx - 9, hy); ctx.lineTo(hx + 9, hy); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = ['#e8d9b8', '#d9b98a', '#cfe0d4'][i % 3]; ctx.fillRect(hx - 9, hy - 13, 18, 13);
      ctx.fillStyle = '#7a4632';
      ctx.beginPath(); ctx.moveTo(hx - 11, hy - 13); ctx.lineTo(hx, hy - 22); ctx.lineTo(hx + 11, hy - 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd977'; ctx.fillRect(hx - 3, hy - 9, 6, 6);
    }
  }
  // River band with sun glitter
  const river = ctx.createLinearGradient(0, H * 0.48, 0, H * 0.62);
  river.addColorStop(0, '#5f9aa8'); river.addColorStop(1, '#2f6b7d');
  ctx.fillStyle = river; ctx.fillRect(0, H * 0.48, W, H * 0.15);
  ctx.strokeStyle = 'rgba(255,230,170,0.65)'; ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const rx = hash(i * 41) * W, ry = H * 0.49 + hash(i * 23) * H * 0.12;
    const len = 10 + hash(i * 7) * 30 * (1 - Math.abs(rx - sunX) / W);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + len, ry); ctx.stroke();
  }
  // Ferry deck: perspective planks
  const deck = ctx.createLinearGradient(0, H * 0.60, 0, H);
  deck.addColorStop(0, '#a9764a'); deck.addColorStop(1, '#6e4526');
  ctx.fillStyle = deck; ctx.fillRect(0, H * 0.60, W, H * 0.40);
  ctx.strokeStyle = 'rgba(60,35,18,0.55)'; ctx.lineWidth = 2;
  for (let i = -8; i <= 16; i++) {
    ctx.beginPath(); ctx.moveTo(W / 2 + i * 46, H * 0.60); ctx.lineTo(W / 2 + i * 128, H); ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const y = H * 0.60 + (i * i * 9 + i * 26);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // Rail + posts
  ctx.fillStyle = '#5d3a20'; ctx.fillRect(0, H * 0.585, W, 8);
  for (let x = 24; x < W; x += 118) ctx.fillRect(x, H * 0.545, 9, H * 0.055);
  // Masts at both edges with rigging
  for (const mx of [36, W - 36]) {
    ctx.fillStyle = '#4c3018'; ctx.fillRect(mx - 6, 30, 12, H * 0.62);
    ctx.strokeStyle = 'rgba(50,35,20,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx, 40); ctx.lineTo(mx + (mx < W / 2 ? 210 : -210), H * 0.58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, 40); ctx.lineTo(W / 2, 96); ctx.stroke();
  }
  // Lantern strings (two swags)
  for (const [y0, sag] of [[64, 54], [118, 40]]) {
    ctx.strokeStyle = 'rgba(60,40,20,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(30, y0);
    ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W - 30, y0); ctx.stroke();
    for (let i = 1; i < 13; i++) {
      const u = i / 13;
      const lx = (1 - u) * (1 - u) * 30 + 2 * (1 - u) * u * (W / 2) + u * u * (W - 30);
      const ly = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + sag * 2) + u * u * y0;
      const sway = Math.sin(t * 1.6 + i * 1.7 + y0) * 2;
      drawLantern(ctx, lx + sway, ly + 4, 9, ['#ffb84d', '#ff8a5c', '#ffe08a', '#9fe0c0'][i % 4]);
    }
  }
  // Crates, barrels, rope coils at the deck edges
  drawCrate(ctx, 58, H - 92, 64); drawCrate(ctx, 96, H - 140, 52);
  drawBarrel(ctx, W - 118, H - 96); drawBarrel(ctx, W - 70, H - 82);
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
  for (const [rx, ry] of [[168, H - 44], [W - 190, H - 40]]) {
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(rx, ry - i * 5, 30 - i * 6, 10 - i * 2, 0, 0, 7); ctx.stroke(); }
  }
  // Warm vignette so the table centre carries the eye
  const vig = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.34, W / 2, H * 0.52, W * 0.72);
  vig.addColorStop(0, 'rgba(60,30,10,0)');
  vig.addColorStop(1, 'rgba(60,30,10,0.28)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

export function drawLantern(ctx, x, y, r, color) {
  const glow = ctx.createRadialGradient(x, y + r, 1, x, y + r, r * 3.2);
  glow.addColorStop(0, 'rgba(255,210,130,0.55)'); glow.addColorStop(1, 'rgba(255,210,130,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - r * 3.2, y - r * 2.2, r * 6.4, r * 6.4);
  ctx.strokeStyle = 'rgba(60,40,20,0.9)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 5); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y + 5 + r, r * 0.78, r, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,20,0.65)';
  for (const s of [-0.45, 0, 0.45]) {
    ctx.beginPath(); ctx.ellipse(x, y + 5 + r, Math.abs(s) * r + 1.5, r, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(x, y + 5 + r, r * 0.3, 0, 7); ctx.fill();
}

function drawCrate(ctx, x, y, s) {
  ctx.fillStyle = '#8a5f36'; ctx.fillRect(x, y, s, s * 0.82);
  ctx.strokeStyle = '#5d3a20'; ctx.lineWidth = 3; ctx.strokeRect(x, y, s, s * 0.82);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s * 0.82);
  ctx.moveTo(x + s, y); ctx.lineTo(x, y + s * 0.82); ctx.stroke();
}
function drawBarrel(ctx, x, y) {
  ctx.fillStyle = '#7a4e2a';
  ctx.beginPath(); ctx.ellipse(x, y, 26, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#96683c'; ctx.beginPath(); ctx.ellipse(x, y - 32, 24, 8, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4c3018'; ctx.lineWidth = 3;
  for (const dy of [-16, 4, 22]) { ctx.beginPath(); ctx.ellipse(x, y + dy, 26, 7, 0, 0.15, Math.PI - 0.15); ctx.stroke(); }
}

export function drawPortrait(ctx, rival, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
  const bg = ctx.createLinearGradient(x, y - r, x, y + r);
  bg.addColorStop(0, '#f7dfae'); bg.addColorStop(1, '#b7d8c8');
  ctx.fillStyle = bg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(x + r * 0.45, y - r * 0.5, r * 0.32, 0, 7); ctx.fill();
  // coat / shoulders
  ctx.fillStyle = rival.coat;
  ctx.beginPath(); ctx.ellipse(x, y + r * 1.05, r * 0.78, r * 0.72, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  ctx.beginPath(); ctx.moveTo(x - r * 0.2, y + r * 0.42); ctx.lineTo(x + r * 0.2, y + r * 0.42);
  ctx.lineTo(x, y + r * 0.95); ctx.closePath(); ctx.fill();
  // neck + face
  ctx.fillStyle = rival.skin; ctx.fillRect(x - r * 0.14, y + r * 0.22, r * 0.28, r * 0.3);
  ctx.beginPath(); ctx.ellipse(x, y - r * 0.05, r * 0.42, r * 0.5, 0, 0, 7); ctx.fill();
  // hair sides
  ctx.fillStyle = rival.hair;
  ctx.beginPath(); ctx.ellipse(x - r * 0.42, y + r * 0.05, r * 0.16, r * 0.5, 0.15, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + r * 0.42, y + r * 0.05, r * 0.16, r * 0.5, -0.15, 0, 7); ctx.fill();
  // eyes, brows, nose, mouth
  ctx.fillStyle = '#2b2118';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.17, y - r * 0.08, r * 0.045, 0, 7); ctx.fill(); }
  ctx.strokeStyle = rival.hair; ctx.lineWidth = Math.max(2, r * 0.05); ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x + s * r * 0.26, y - r * 0.22);
    ctx.lineTo(x + s * r * 0.09, y - r * 0.19); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120,70,40,0.8)'; ctx.lineWidth = Math.max(1.5, r * 0.035);
  ctx.beginPath(); ctx.moveTo(x, y - r * 0.02); ctx.lineTo(x - r * 0.05, y + r * 0.13); ctx.stroke();
  ctx.strokeStyle = '#8a4632';
  ctx.beginPath(); ctx.arc(x, y + r * 0.18, r * 0.16, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,110,0.45)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.3, y + r * 0.1, r * 0.09, 0, 7); ctx.fill(); }
  // hats
  ctx.fillStyle = rival.hair;
  if (rival.hat === 'straw') {
    ctx.fillStyle = '#e8c97a'; ctx.beginPath(); ctx.ellipse(x, y - r * 0.42, r * 0.72, r * 0.16, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.52, r * 0.4, r * 0.26, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = rival.coat; ctx.fillRect(x - r * 0.4, y - r * 0.5, r * 0.8, r * 0.1);
  } else if (rival.hat === 'cap') {
    ctx.fillStyle = rival.coat; ctx.beginPath(); ctx.ellipse(x, y - r * 0.4, r * 0.46, r * 0.3, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.3, y - r * 0.38, r * 0.42, r * 0.1, 0.1, 0, 7); ctx.fill();
  } else if (rival.hat === 'band') {
    ctx.fillStyle = '#ffd977'; ctx.fillRect(x - r * 0.44, y - r * 0.48, r * 0.88, r * 0.18);
    ctx.fillStyle = rival.hair; ctx.beginPath(); ctx.ellipse(x, y - r * 0.55, r * 0.4, r * 0.24, 0, Math.PI, 0); ctx.fill();
  } else if (rival.hat === 'hood') {
    ctx.strokeStyle = rival.coat; ctx.lineWidth = r * 0.24;
    ctx.beginPath(); ctx.arc(x, y - r * 0.05, r * 0.52, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  } else { // captain
    ctx.fillStyle = '#243447'; ctx.beginPath(); ctx.ellipse(x, y - r * 0.42, r * 0.5, r * 0.3, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.4, r * 0.68, r * 0.13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd977'; ctx.beginPath(); ctx.arc(x, y - r * 0.55, r * 0.09, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,35,18,0.7)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, r + 2.5, 0, 7); ctx.stroke();
}

// ---- illustrated cards -------------------------------------------------
const QUAD = new Set(['hare','boar','ox','mule','mare','hedgehog','cat','fox','mouse','scorpion','crab','seal','tortoise']);
const BIRD = new Set(['sparrow','heron','wasp','hornet','moth','bee','frog']);
const FOLK = new Set(['keeper','warden','gardener','knight','queen','king','dancer','medic','imp','sprite','twins','herald','stinger']);

function drawMotif(ctx, card, cx, cy, s) {
  const suit = SUITS[card.suit];
  const dark = suit.deep, mid = suit.color;
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = dark; ctx.strokeStyle = dark; ctx.lineCap = 'round';
  const m = card.motif;
  if (QUAD.has(m)) {
    // body, head, legs, tail — ears/horns/spikes vary by motif
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.52, s * 0.34, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.52, -s * 0.22, s * 0.26, 0, 7); ctx.fill();
    ctx.lineWidth = s * 0.13;
    for (const lx of [-0.36, -0.14, 0.22, 0.42]) {
      ctx.beginPath(); ctx.moveTo(s * lx, s * 0.24); ctx.lineTo(s * lx, s * 0.58); ctx.stroke();
    }
    ctx.lineWidth = s * 0.09;
    ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.1);
    ctx.quadraticCurveTo(-s * 0.78, -s * 0.42, -s * 0.66, s * 0.12); ctx.stroke();
    if (m === 'hare' || m === 'cat' || m === 'fox' || m === 'mouse') {
      for (const e of [0.4, 0.62]) {
        ctx.beginPath(); ctx.ellipse(s * e, -s * 0.62, s * 0.09, s * (m === 'hare' ? 0.34 : 0.2), e - 0.5, 0, 7); ctx.fill();
      }
    }
    if (m === 'ox' || m === 'boar') {
      ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = s * 0.08;
      ctx.beginPath(); ctx.arc(s * 0.5, -s * 0.34, s * 0.3, 3.6, 5.6); ctx.stroke();
    }
    if (m === 'hedgehog' || m === 'scorpion') {
      ctx.strokeStyle = mid; ctx.lineWidth = s * 0.07;
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + i * 0.32;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.28);
        ctx.lineTo(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.48); ctx.stroke();
      }
    }
    if (m === 'tortoise') {
      ctx.fillStyle = mid; ctx.beginPath(); ctx.ellipse(-s * 0.05, -s * 0.14, s * 0.44, s * 0.3, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-s * 0.05, -s * 0.16, s * 0.2, Math.PI, 0); ctx.stroke();
    }
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(s * 0.6, -s * 0.28, s * 0.055, 0, 7); ctx.fill();
  } else if (BIRD.has(m) || m === 'frog') {
    if (m === 'frog') {
      ctx.beginPath(); ctx.ellipse(0, s * 0.16, s * 0.5, s * 0.36, 0, 0, 7); ctx.fill();
      for (const e of [-0.26, 0.26]) {
        ctx.beginPath(); ctx.arc(s * e, -s * 0.24, s * 0.16, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(s * e, -s * 0.26, s * 0.08, 0, 7); ctx.fill();
        ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(s * e, -s * 0.26, s * 0.04, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.3, 0.4, Math.PI - 0.4); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(0, s * 0.05, s * 0.34, s * 0.46, 0.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.34, -s * 0.36, s * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = mid; // wing
      ctx.beginPath(); ctx.ellipse(-s * 0.34, -s * 0.28, s * 0.42, s * 0.18, -0.7, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 0.3, -s * 0.5, s * 0.36, s * 0.15, 0.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd977'; // beak / sting
      ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.4); ctx.lineTo(s * 0.78, -s * 0.3); ctx.lineTo(s * 0.5, -s * 0.22); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = s * 0.06;
      ctx.beginPath(); ctx.moveTo(-s * 0.1, s * 0.44); ctx.lineTo(-s * 0.34, s * 0.72); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.08, s * 0.46); ctx.lineTo(s * 0.02, s * 0.74); ctx.stroke();
      if (m === 'wasp' || m === 'hornet') {
        ctx.strokeStyle = '#ffd977'; ctx.lineWidth = s * 0.1;
        for (const d of [-0.12, 0.1, 0.3]) { ctx.beginPath(); ctx.moveTo(s * (d - 0.18), s * (d + 0.22)); ctx.lineTo(s * (d + 0.2), s * (d - 0.14)); ctx.stroke(); }
      }
    }
  } else if (FOLK.has(m) || m === 'twins') {
    const folk = (ox, sc, flip) => {
      ctx.save(); ctx.translate(ox, 0); ctx.scale(flip * sc, sc);
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.66); ctx.lineTo(0, -s * 0.18); ctx.lineTo(s * 0.3, s * 0.66); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -s * 0.36, s * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = mid; ctx.beginPath(); ctx.ellipse(0, -s * 0.52, s * 0.34, s * 0.1, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -s * 0.6, s * 0.2, s * 0.16, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.05); ctx.lineTo(s * 0.52, s * 0.24); ctx.stroke();
      ctx.strokeStyle = '#8a5f36'; ctx.lineWidth = s * 0.06;
      ctx.beginPath(); ctx.moveTo(s * 0.52, -s * 0.3); ctx.lineTo(s * 0.52, s * 0.6); ctx.stroke();
      drawLantern(ctx, s * 0.52, -s * 0.42, s * 0.13, '#ffb84d');
      ctx.restore();
    };
    if (m === 'twins') { folk(-s * 0.34, 0.82, 1); folk(s * 0.34, 0.82, -1); }
    else folk(0, 1.05, 1);
  } else {
    // Plants, bells, hearts, currents: a bold suit emblem scene
    ctx.strokeStyle = dark; ctx.lineWidth = s * 0.09;
    if (card.suit === 0) { // stem + petals
      ctx.beginPath(); ctx.moveTo(0, s * 0.66); ctx.quadraticCurveTo(s * 0.1, 0, 0, -s * 0.2); ctx.stroke();
      ctx.fillStyle = mid;
      ctx.beginPath(); ctx.ellipse(-s * 0.3, s * 0.3, s * 0.3, s * 0.13, -0.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 0.3, s * 0.42, s * 0.3, s * 0.13, 0.6, 0, 7); ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ctx.fillStyle = i % 2 ? '#ff9fb0' : '#ffd977';
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * 0.3, -s * 0.34 + Math.sin(a) * s * 0.3, s * 0.22, s * 0.13, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#fff3d0'; ctx.beginPath(); ctx.arc(0, -s * 0.34, s * 0.16, 0, 7); ctx.fill();
    } else if (card.suit === 1) { // wave curl + bell / jelly
      ctx.strokeStyle = mid; ctx.lineWidth = s * 0.16;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        for (let x = -0.7; x <= 0.7; x += 0.1) {
          const y = s * (0.05 + r * 0.26) + Math.sin(x * 7 + r * 2) * s * 0.09;
          x === -0.7 ? ctx.moveTo(s * x, y) : ctx.lineTo(s * x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(0, -s * 0.34, s * 0.34, s * 0.28, 0, Math.PI, 0); ctx.fill();
      ctx.fillRect(-s * 0.38, -s * 0.36, s * 0.76, s * 0.1);
      ctx.beginPath(); ctx.arc(0, -s * 0.16, s * 0.1, 0, 7); ctx.fill();
    } else if (card.suit === 2) { // flame heart
      for (const [sc, col] of [[1, '#e06426'], [0.68, '#ffb84d'], [0.4, '#fff3d0']]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.72 * sc);
        ctx.quadraticCurveTo(s * 0.55 * sc, -s * 0.1 * sc, s * 0.34 * sc, s * 0.34 * sc);
        ctx.quadraticCurveTo(s * 0.2 * sc, s * 0.62 * sc, 0, s * 0.62 * sc);
        ctx.quadraticCurveTo(-s * 0.2 * sc, s * 0.62 * sc, -s * 0.34 * sc, s * 0.34 * sc);
        ctx.quadraticCurveTo(-s * 0.55 * sc, -s * 0.1 * sc, 0, -s * 0.72 * sc);
        ctx.fill();
      }
      ctx.strokeStyle = '#5d3a20'; ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(-s * 0.44, s * 0.66); ctx.lineTo(s * 0.44, s * 0.52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.44, s * 0.52); ctx.lineTo(s * 0.44, s * 0.66); ctx.stroke();
    } else { // thorn branch
      ctx.strokeStyle = dark; ctx.lineWidth = s * 0.11;
      ctx.beginPath(); ctx.moveTo(-s * 0.55, s * 0.66);
      ctx.quadraticCurveTo(0, 0, s * 0.45, -s * 0.66); ctx.stroke();
      ctx.fillStyle = mid;
      for (let i = 0; i < 6; i++) {
        const u = i / 5, x = -s * 0.55 + u * s, y = s * 0.66 - u * s * 1.32 + Math.sin(u * 3) * s * 0.12;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.34, y - s * 0.06); ctx.lineTo(x + s * 0.05, y + s * 0.18); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x - s * 0.18, y - s * 0.16, s * 0.2, s * 0.09, -0.7, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ff9fb0'; ctx.beginPath(); ctx.arc(s * 0.45, -s * 0.66, s * 0.14, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.lift) { ctx.translate(0, -opts.lift); }
  // shadow + body
  ctx.fillStyle = 'rgba(30,18,8,0.4)'; rr(ctx, x + 3, y + 5, w, h, 10); ctx.fill();
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fffaf0'); body.addColorStop(1, suit.pale);
  ctx.fillStyle = body; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffd23e' : suit.deep;
  ctx.lineWidth = opts.selected ? 4 : 2.5; rr(ctx, x, y, w, h, 10); ctx.stroke();
  if (opts.ghost) { ctx.strokeStyle = 'rgba(255,210,62,0.9)'; ctx.setLineDash([6, 4]); ctx.lineWidth = 2.5; rr(ctx, x - 4, y - 4, w + 8, h + 8, 12); ctx.stroke(); ctx.setLineDash([]); }
  // art window
  const ax = x + 6, ay = y + 24, aw = w - 12, ah = h * (h < 120 ? 0.38 : 0.46);
  ctx.save(); rr(ctx, ax, ay, aw, ah, 7); ctx.clip();
  const art = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  art.addColorStop(0, suit.pale); art.addColorStop(0.62, suit.color); art.addColorStop(1, suit.deep);
  ctx.fillStyle = art; ctx.fillRect(ax, ay, aw, ah);
  ctx.fillStyle = 'rgba(255,246,216,0.9)';
  ctx.beginPath(); ctx.arc(ax + aw * 0.78, ay + ah * 0.24, aw * 0.13, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(ax + aw * 0.3, ay + ah * 0.2, aw * 0.22, ah * 0.09, 0, 0, 7); ctx.fill();
  ctx.fillStyle = suit.deep;
  ctx.beginPath(); ctx.moveTo(ax, ay + ah);
  ctx.quadraticCurveTo(ax + aw * 0.3, ay + ah * 0.72, ax + aw * 0.55, ay + ah * 0.88);
  ctx.quadraticCurveTo(ax + aw * 0.8, ay + ah * 0.74, ax + aw, ay + ah * 0.9);
  ctx.lineTo(ax + aw, ay + ah); ctx.closePath(); ctx.fill();
  drawMotif(ctx, card, ax + aw / 2, ay + ah * 0.52, Math.min(aw, ah) * 0.52);
  ctx.restore();
  ctx.strokeStyle = 'rgba(60,35,18,0.5)'; ctx.lineWidth = 1.5; rr(ctx, ax, ay, aw, ah, 7); ctx.stroke();
  // value medallion + cost + suit
  ctx.fillStyle = suit.deep; ctx.beginPath(); ctx.arc(x + 15, y + 15, 12, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fffaf0'; ctx.font = '800 15px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(card.value), x + 15, y + 16);
  ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.arc(x + w - 14, y + 15, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff3d0'; ctx.stroke();
  ctx.fillStyle = '#fffaf0'; ctx.font = '800 12px system-ui,sans-serif';
  ctx.fillText(String(card.cost), x + w - 14, y + 16);
  ctx.fillStyle = suit.deep; ctx.font = '700 10px system-ui,sans-serif';
  ctx.fillText(suit.icon + ' ' + suit.name.toUpperCase(), x + w / 2, y + 15);
  // name + ability
  ctx.fillStyle = '#2b2118'; ctx.font = '800 ' + Math.max(10, w * 0.105) + 'px system-ui,sans-serif';
  const nameY = ay + ah + 13;
  const used = wrap(ctx, card.name, x + w / 2, nameY, w - 12, Math.max(11, w * 0.11), 2);
  const ab = ABILITIES[card.ability];
  ctx.fillStyle = suit.deep; ctx.font = '800 9px system-ui,sans-serif';
  ctx.fillText(ab.label.toUpperCase(), x + w / 2, nameY + used * Math.max(11, w * 0.11) + 3);
  if (h >= 120) {
    ctx.fillStyle = '#5a4a38'; ctx.font = '600 8.5px system-ui,sans-serif';
    wrap(ctx, ab.text, x + w / 2, nameY + used * Math.max(11, w * 0.11) + 14, w - 10, 10, 2);
  }
  if (opts.bonus) {
    ctx.fillStyle = '#1f7a3d'; rr(ctx, x + w - 36, ay + ah - 19, 30, 16, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 11px system-ui,sans-serif';
    ctx.fillText('+' + opts.bonus, x + w - 21, ay + ah - 10);
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, suitIdx = -1) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,18,8,0.4)'; rr(ctx, x + 3, y + 5, w, h, 10); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#31556b'); g.addColorStop(1, '#1c3444');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#ffd977'; ctx.lineWidth = 2.5; rr(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,119,0.5)'; ctx.lineWidth = 1.5; rr(ctx, x + 7, y + 7, w - 14, h - 14, 7); ctx.stroke();
  drawLantern(ctx, x + w / 2, y + h * 0.3, Math.min(w, h) * 0.2, '#ffb84d');
  ctx.fillStyle = '#ffe9b8'; ctx.font = '800 10px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('LANTERN', x + w / 2, y + h * 0.74);
  ctx.fillText('FERRY', x + w / 2, y + h * 0.74 + 13);
  if (suitIdx >= 0) {
    const suit = SUITS[suitIdx];
    ctx.fillStyle = suit.color; ctx.beginPath(); ctx.arc(x + w - 13, y + 13, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 11px system-ui,sans-serif';
    ctx.fillText(suit.icon, x + w - 13, y + 14);
  }
  ctx.restore();
}

export function chip(ctx, x, y, text, fill, fg = '#fffaf0', font = '700 12px system-ui,sans-serif') {
  ctx.save(); ctx.font = font;
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = fill; rr(ctx, x, y, w, 22, 11); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 12);
  ctx.restore();
  return w;
}

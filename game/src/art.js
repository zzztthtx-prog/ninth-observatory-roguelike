// Hand-drawn canvas art: the observatory, its keepers, the cartographer,
// and every card's constellation. One palette throughout — deep indigo
// night, brass trim, teal starlight, ember accents.

import { makeRng, hashString } from './rng.js';
import { cardDef, cardName, cardText, RARITY } from './cards.js';

export const PALETTE = {
  ink: '#0b0e22', deep: '#12162f', panel: '#1a1f3d', panelSoft: '#232a4d',
  brass: '#d4af69', brassBright: '#f2d492', parchment: '#e9dfc8',
  teal: '#4fd8c4', ember: '#ff9a5c', rose: '#ff6b81', violet: '#9a7bff',
  text: '#eef0ff', dim: '#a7add6',
};

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function glow(ctx, x, y, radius, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

export function starfield(ctx, seed, x, y, w, h, count = 140, t = 0) {
  const rng = makeRng(seed);
  for (let i = 0; i < count; i++) {
    const sx = x + rng.next() * w;
    const sy = y + rng.next() * h;
    const r = rng.range(0.6, 2.1);
    const tw = 0.55 + 0.45 * Math.sin(t * 0.0016 + i * 1.7);
    ctx.save();
    ctx.globalAlpha = (0.35 + rng.next() * 0.6) * tw;
    ctx.fillStyle = rng.chance(0.18) ? '#ffe9b8' : '#dfe6ff';
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    if (r > 1.7) {
      ctx.strokeStyle = 'rgba(223,230,255,.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - r * 3, sy); ctx.lineTo(sx + r * 3, sy);
      ctx.moveTo(sx, sy - r * 3); ctx.lineTo(sx, sy + r * 3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// The battle hall: arched windows onto the night, a great moon, pillars,
// hanging lanterns and a polished floor that mirrors the starlight.
export function drawObservatory(ctx, W, H, t, seed = 7) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a0d26');
  sky.addColorStop(0.55, '#141a3d');
  sky.addColorStop(1, '#1d2148');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Moon and its halo, high right.
  glow(ctx, W * 0.78, 128, 190, 'rgba(190,205,255,.8)', 0.35);
  const moon = ctx.createRadialGradient(W * 0.78 - 14, 112, 8, W * 0.78, 128, 52);
  moon.addColorStop(0, '#fdf6dd');
  moon.addColorStop(0.8, '#e8ddba');
  moon.addColorStop(1, '#cbbd93');
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(W * 0.78, 128, 50, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180,165,125,.35)';
  for (const [dx, dy, r] of [[-16, -8, 9], [14, 16, 7], [22, -20, 5], [-4, 26, 6]]) {
    ctx.beginPath(); ctx.arc(W * 0.78 + dx, 128 + dy, r, 0, Math.PI * 2); ctx.fill();
  }
  starfield(ctx, seed, 0, 0, W, 520, 170, t);

  // Distant rooftops and a broken dome silhouette.
  ctx.fillStyle = '#0d1029';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  const rng = makeRng(seed + 3);
  let x = 0;
  while (x < W) {
    const w = rng.range(70, 150);
    const h = rng.range(330, 450);
    ctx.lineTo(x, h); ctx.lineTo(x + w, h);
    if (rng.chance(0.4)) { ctx.lineTo(x + w / 2, h - rng.range(26, 60)); ctx.lineTo(x + w, h); }
    x += w;
  }
  ctx.lineTo(W, 470); ctx.closePath(); ctx.fill();
  // Lit windows in the silhouette.
  const wrng = makeRng(seed + 9);
  ctx.fillStyle = 'rgba(255,196,110,.75)';
  for (let i = 0; i < 42; i++) {
    const wx = wrng.next() * W, wy = wrng.range(370, 455);
    ctx.fillRect(wx, wy, 4, 6);
  }

  // Arched window frames in the foreground wall.
  ctx.fillStyle = 'rgba(8,10,24,.88)';
  ctx.fillRect(0, 0, 54, H); ctx.fillRect(W - 54, 0, 54, H);
  ctx.fillRect(0, 0, W, 40);
  for (const px of [54, W - 74]) {
    const grad = ctx.createLinearGradient(px, 0, px + 20, 0);
    grad.addColorStop(0, '#232a52'); grad.addColorStop(1, '#11152f');
    ctx.fillStyle = grad;
    ctx.fillRect(px, 40, 20, 520);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(px, 40, 20, 6); ctx.fillRect(px, 512, 20, 6);
  }

  // Hanging lanterns, swaying gently.
  for (const [lx, len, phase] of [[150, 120, 0], [W - 170, 150, 2.1], [W / 2, 84, 4.2]]) {
    const sway = Math.sin(t * 0.0009 + phase) * 7;
    const ly = 40 + len;
    ctx.strokeStyle = 'rgba(212,175,105,.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(lx, 40); ctx.lineTo(lx + sway, ly); ctx.stroke();
    glow(ctx, lx + sway, ly + 14, 62, 'rgba(255,176,92,.9)', 0.5);
    ctx.fillStyle = '#2a2140';
    rr(ctx, lx + sway - 11, ly, 22, 30, 5); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffc46e';
    ctx.beginPath(); ctx.arc(lx + sway, ly + 15, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(lx + sway, ly + 15, 3, 0, Math.PI * 2); ctx.fill();
  }

  // Floor: dark stone with a brass astrolabe inlay and soft reflections.
  const floor = ctx.createLinearGradient(0, 540, 0, H);
  floor.addColorStop(0, '#1b2044');
  floor.addColorStop(0.25, '#141836');
  floor.addColorStop(1, '#0a0c20');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 540, W, H - 540);
  ctx.strokeStyle = 'rgba(212,175,105,.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 540); ctx.lineTo(W, 540); ctx.stroke();
  ctx.save();
  ctx.translate(W / 2, 618);
  ctx.scale(1, 0.32);
  for (const r of [330, 262, 180]) {
    ctx.strokeStyle = `rgba(212,175,105,${r === 330 ? 0.34 : 0.2})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(79,216,196,.22)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.00002;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 180, Math.sin(a) * 180);
    ctx.lineTo(Math.cos(a) * 330, Math.sin(a) * 330);
    ctx.stroke();
  }
  ctx.restore();
  const sheen = ctx.createLinearGradient(0, 540, 0, 700);
  sheen.addColorStop(0, 'rgba(160,180,255,.10)');
  sheen.addColorStop(1, 'rgba(160,180,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 540, W, 170);
}

// Parchment-dark chart backdrop for the map.
export function drawChartBackdrop(ctx, W, H, t) {
  const g = ctx.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H / 2, W * 0.72);
  g.addColorStop(0, '#1d2347');
  g.addColorStop(0.6, '#12162f');
  g.addColorStop(1, '#090b1d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  starfield(ctx, 41, 0, 0, W, H, 200, t);
  // Faint orbit rings behind the chart.
  ctx.save();
  ctx.translate(W / 2, H / 2 + 30);
  for (const r of [190, 300, 415]) {
    ctx.strokeStyle = 'rgba(212,175,105,.13)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  // Brass corner flourishes.
  ctx.strokeStyle = 'rgba(212,175,105,.65)';
  ctx.lineWidth = 2;
  for (const [cx, cy, sx, sy] of [[26, 26, 1, 1], [W - 26, 26, -1, 1], [26, H - 26, 1, -1], [W - 26, H - 26, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + 64 * sx, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + 64 * sy);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 10 * sx, cy + 10 * sy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brass; ctx.fill();
  }
}

// Small line icons drawn from paths: map glyphs, intents, relics, HUD.
export function drawIcon(ctx, kind, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.6, s * 0.11);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = s / 2;
  switch (kind) {
    case 'sword':
      // Blade running bottom-left to top-right, with guard and pommel.
      ctx.beginPath();
      ctx.moveTo(-u * 0.28, u * 0.28);
      ctx.lineTo(u * 0.52, -u * 0.52);
      ctx.lineTo(u * 0.95, -u * 0.95);
      ctx.lineTo(u * 0.72, -u * 0.28);
      ctx.lineTo(u * 0.05, u * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.lineWidth = Math.max(2.2, s * 0.15);
      ctx.beginPath();
      ctx.moveTo(-u * 0.52, u * 0.05); ctx.lineTo(u * 0.02, u * 0.58);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-u * 0.3, u * 0.3); ctx.lineTo(-u * 0.72, u * 0.72);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(-u * 0.8, u * 0.8, u * 0.17, 0, Math.PI * 2); ctx.fill();
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -u);
      ctx.quadraticCurveTo(u * 0.85, -u * 0.75, u * 0.8, -u * 0.1);
      ctx.quadraticCurveTo(u * 0.75, u * 0.6, 0, u);
      ctx.quadraticCurveTo(-u * 0.75, u * 0.6, -u * 0.8, -u * 0.1);
      ctx.quadraticCurveTo(-u * 0.85, -u * 0.75, 0, -u);
      ctx.closePath(); ctx.fill();
      break;
    case 'skull':
      ctx.beginPath(); ctx.arc(0, -u * 0.22, u * 0.72, 0, Math.PI * 2); ctx.fill();
      rr(ctx, -u * 0.42, u * 0.28, u * 0.84, u * 0.62, u * 0.18); ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath(); ctx.ellipse(-u * 0.3, -u * 0.18, u * 0.21, u * 0.27, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(u * 0.3, -u * 0.18, u * 0.21, u * 0.27, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, u * 0.08); ctx.lineTo(u * 0.14, u * 0.34); ctx.lineTo(-u * 0.14, u * 0.34);
      ctx.closePath(); ctx.fill();
      for (const tx of [-0.24, 0, 0.24]) ctx.fillRect(u * tx - 1.2, u * 0.58, 2.4, u * 0.3);
      break;
    case 'moon':
      ctx.beginPath();
      ctx.arc(0, 0, u * 0.9, Math.PI * 0.35, Math.PI * 1.65);
      ctx.quadraticCurveTo(u * 0.15, 0, u * 0.62, u * 0.78);
      ctx.closePath(); ctx.fill();
      break;
    case 'coin':
      ctx.beginPath(); ctx.arc(0, 0, u * 0.88, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.55, 0, Math.PI * 2); ctx.stroke();
      star4(ctx, 0, 0, u * 0.34);
      break;
    case 'star': star4(ctx, 0, 0, u); break;
    case 'eye':
      ctx.beginPath();
      ctx.moveTo(-u, 0);
      ctx.quadraticCurveTo(0, -u * 0.95, u, 0);
      ctx.quadraticCurveTo(0, u * 0.95, -u, 0);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.38, 0, Math.PI * 2); ctx.fill();
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, u * 0.85);
      ctx.bezierCurveTo(-u * 1.25, -u * 0.1, -u * 0.55, -u, 0, -u * 0.35);
      ctx.bezierCurveTo(u * 0.55, -u, u * 1.25, -u * 0.1, 0, u * 0.85);
      ctx.fill();
      break;
    case 'drop':
      ctx.beginPath();
      ctx.moveTo(0, -u);
      ctx.bezierCurveTo(u * 0.75, u * 0.1, u * 0.6, u * 0.85, 0, u * 0.9);
      ctx.bezierCurveTo(-u * 0.6, u * 0.85, -u * 0.75, u * 0.1, 0, -u);
      ctx.fill();
      break;
    case 'buff': // upward chevrons
      for (const dy of [-0.35, 0.35]) {
        ctx.beginPath();
        ctx.moveTo(-u * 0.7, u * dy + u * 0.3);
        ctx.lineTo(0, u * dy - u * 0.35);
        ctx.lineTo(u * 0.7, u * dy + u * 0.3);
        ctx.stroke();
      }
      break;
    case 'debuff':
      for (const dy of [-0.35, 0.35]) {
        ctx.beginPath();
        ctx.moveTo(-u * 0.7, u * dy - u * 0.3);
        ctx.lineTo(0, u * dy + u * 0.35);
        ctx.lineTo(u * 0.7, u * dy - u * 0.3);
        ctx.stroke();
      }
      break;
    case 'astrolabe': case 'orrery': case 'lens':
      ctx.beginPath(); ctx.arc(0, 0, u * 0.9, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(0.6); ctx.scale(1, 0.42);
      ctx.beginPath(); ctx.arc(0, 0, u * 0.9, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.22, 0, Math.PI * 2); ctx.fill();
      break;
    case 'lantern':
      rr(ctx, -u * 0.55, -u * 0.7, u * 1.1, u * 1.5, u * 0.25); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, u * 0.05, u * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.7); ctx.lineTo(0, -u); ctx.stroke();
      break;
    case 'shard':
      ctx.beginPath();
      ctx.moveTo(0, -u); ctx.lineTo(u * 0.55, u * 0.2); ctx.lineTo(u * 0.1, u);
      ctx.lineTo(-u * 0.6, u * 0.35); ctx.closePath(); ctx.fill();
      break;
    case 'chart': case 'bookmark':
      rr(ctx, -u * 0.7, -u * 0.9, u * 1.4, u * 1.8, u * 0.15); ctx.stroke();
      star4(ctx, -u * 0.25, -u * 0.3, u * 0.3);
      ctx.beginPath(); ctx.moveTo(-u * 0.4, u * 0.35); ctx.lineTo(u * 0.4, u * 0.35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.4, u * 0.62); ctx.lineTo(u * 0.15, u * 0.62); ctx.stroke();
      break;
    case 'fruit':
      ctx.beginPath(); ctx.arc(0, u * 0.2, u * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.45); ctx.quadraticCurveTo(u * 0.5, -u, u * 0.85, -u * 0.8);
      ctx.quadraticCurveTo(u * 0.4, -u * 0.3, 0, -u * 0.45); ctx.fill();
      break;
    case 'veil':
      ctx.beginPath();
      ctx.moveTo(0, -u);
      ctx.quadraticCurveTo(u, -u * 0.2, u * 0.7, u);
      ctx.quadraticCurveTo(0, u * 0.55, -u * 0.7, u);
      ctx.quadraticCurveTo(-u, -u * 0.2, 0, -u);
      ctx.fill();
      break;
    case 'deck':
      rr(ctx, -u * 0.62, -u * 0.88, u * 1.24, u * 1.76, u * 0.18); ctx.stroke();
      star4(ctx, 0, 0, u * 0.42);
      break;
    default: star4(ctx, 0, 0, u * 0.8);
  }
  ctx.restore();
}

export function star4(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

// Soft ellipse shadow under a standing figure.
export function groundShadow(ctx, x, y, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.42)';
  ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The cartographer: hooded cloak, brass astrolabe on her back, a lantern
// in her left hand and a chart-staff in her right. Faces right.
export function drawPlayer(ctx, x, y, s, t, flash = 0) {
  const bob = Math.sin(t * 0.0022) * 3;
  groundShadow(ctx, x, y + 6, 62 * s);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);

  // Astrolabe rings behind the shoulders, slowly turning.
  ctx.save();
  ctx.translate(-16, -148);
  ctx.strokeStyle = 'rgba(212,175,105,.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.rotate(t * 0.00025);
  ctx.scale(1, 0.4);
  ctx.strokeStyle = 'rgba(79,216,196,.8)';
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.rotate(-t * 0.00018 + 1.1);
  ctx.scale(0.42, 1);
  ctx.strokeStyle = 'rgba(212,175,105,.6)';
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Cloak: layered indigo with a teal lining and brass clasp.
  const cloak = ctx.createLinearGradient(-40, -190, 45, 0);
  cloak.addColorStop(0, '#55619c');
  cloak.addColorStop(0.55, '#39426e');
  cloak.addColorStop(1, '#232a4d');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-6, -196);
  ctx.bezierCurveTo(-44, -180, -52, -96, -58, -6);
  ctx.quadraticCurveTo(-30, 4, -12, -4);
  ctx.quadraticCurveTo(2, 6, 16, -4);
  ctx.quadraticCurveTo(38, 4, 46, -8);
  ctx.bezierCurveTo(40, -90, 34, -168, 14, -194);
  ctx.quadraticCurveTo(4, -204, -6, -196);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(79,216,196,.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-52, -20);
  ctx.quadraticCurveTo(0, 2, 42, -20);
  ctx.stroke();
  // Star stitches on the cloak.
  const rng = makeRng(99);
  ctx.fillStyle = 'rgba(233,223,200,.8)';
  for (let i = 0; i < 14; i++) {
    const sx = rng.range(-42, 34), sy = rng.range(-150, -26);
    star4(ctx, sx, sy, rng.range(2.4, 4.6));
  }
  // Sash and belt.
  ctx.strokeStyle = '#8a5a3b';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-30, -96); ctx.lineTo(34, -78); ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(2, -87, 6, 0, Math.PI * 2); ctx.fill();

  // Hood and face in shadow, two calm eyes.
  ctx.fillStyle = '#2e3565';
  ctx.beginPath();
  ctx.moveTo(-26, -168);
  ctx.bezierCurveTo(-30, -214, 30, -218, 32, -172);
  ctx.bezierCurveTo(32, -148, 18, -140, 2, -140);
  ctx.bezierCurveTo(-16, -140, -24, -150, -26, -168);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#10142e';
  ctx.beginPath(); ctx.ellipse(6, -176, 17, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(0, -178, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(13, -178, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(3, -176, 24, Math.PI * 1.15, Math.PI * 1.95); ctx.stroke();
  // Scarf tails in the draught.
  ctx.fillStyle = '#b8526b';
  const wave = Math.sin(t * 0.003) * 5;
  ctx.beginPath();
  ctx.moveTo(-14, -150);
  ctx.quadraticCurveTo(-52, -138 + wave, -70, -104 + wave * 1.6);
  ctx.quadraticCurveTo(-44, -108, -22, -128);
  ctx.closePath(); ctx.fill();

  // Staff arm (right) with a glowing chart-orb.
  ctx.strokeStyle = '#272e57';
  ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -150); ctx.quadraticCurveTo(52, -128, 58, -96); ctx.stroke();
  ctx.strokeStyle = '#6e4f30';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(60, -196); ctx.lineTo(54, -6); ctx.stroke();
  glow(ctx, 61, -206, 44, 'rgba(79,216,196,.95)', 0.75);
  const orb = ctx.createRadialGradient(57, -210, 2, 61, -206, 15);
  orb.addColorStop(0, '#eafffb'); orb.addColorStop(0.6, '#4fd8c4'); orb.addColorStop(1, '#1d7a6e');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(61, -206, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(61, -206, 18, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();

  // Lantern arm (left).
  ctx.strokeStyle = '#272e57';
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(-26, -146); ctx.quadraticCurveTo(-54, -122, -56, -92); ctx.stroke();
  const lx = -58, ly = -78 + Math.sin(t * 0.0026) * 2.5;
  glow(ctx, lx, ly + 12, 56, 'rgba(255,176,92,.95)', 0.65);
  ctx.fillStyle = '#2a2140';
  rr(ctx, lx - 13, ly, 26, 36, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffc46e';
  ctx.beginPath(); ctx.arc(lx, ly + 18, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(lx, ly + 18, 3.6, 0, Math.PI * 2); ctx.fill();

  if (flash > 0) {
    ctx.globalAlpha = flash * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -104, 58, 108, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// The keepers. Each is drawn facing left, toward the cartographer,
// with its own silhouette and one glowing signature detail.
export function drawEnemy(ctx, art, x, y, s, t, flash = 0, phase = 0) {
  const bob = Math.sin(t * 0.002 + phase * 2.3) * 4;
  groundShadow(ctx, x, y + 6, 56 * s);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  const draw = ENEMY_ART[art] || ENEMY_ART.imp;
  draw(ctx, t, phase);
  if (flash > 0) {
    ctx.globalAlpha = flash * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -92, 62, 100, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function eye(ctx, x, y, r, color = '#ffd76e') {
  glow(ctx, x, y, r * 4.2, color, 0.55);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1206';
  ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fill();
}

const ENEMY_ART = {
  imp(ctx, t) {
    glow(ctx, 0, -70, 90, 'rgba(255,122,60,.8)', 0.4);
    // Horns and ears.
    ctx.fillStyle = '#5a2c1e';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 20, -138);
      ctx.quadraticCurveTo(dir * 52, -168, dir * 40, -196);
      ctx.quadraticCurveTo(dir * 26, -172, dir * 8, -150);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(dir * 30, -118);
      ctx.lineTo(dir * 66, -104);
      ctx.lineTo(dir * 30, -92);
      ctx.closePath(); ctx.fill();
    }
    // Body: a hunched ember-bellied imp.
    const body = ctx.createLinearGradient(0, -160, 0, 0);
    body.addColorStop(0, '#a34a2e'); body.addColorStop(1, '#5f2718');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-38, -8);
    ctx.bezierCurveTo(-52, -80, -40, -140, 0, -152);
    ctx.bezierCurveTo(40, -140, 52, -80, 38, -8);
    ctx.quadraticCurveTo(0, 4, -38, -8);
    ctx.closePath(); ctx.fill();
    const belly = ctx.createRadialGradient(0, -62, 4, 0, -62, 42);
    belly.addColorStop(0, '#ffd76e'); belly.addColorStop(0.55, '#ff8a3c'); belly.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(0, -62, 30, 40, 0, 0, Math.PI * 2); ctx.fill();
    // Arms with claws.
    ctx.strokeStyle = '#7c3620'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-36, -104); ctx.quadraticCurveTo(-66, -76, -62, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -104); ctx.quadraticCurveTo(66, -82, 70, -48); ctx.stroke();
    ctx.strokeStyle = '#e9dfc8'; ctx.lineWidth = 3.4;
    for (const [cx, cy] of [[-62, -38], [70, -48]]) {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * 7, cy); ctx.lineTo(cx + i * 10, cy + 15); ctx.stroke();
      }
    }
    // Grinning face.
    eye(ctx, -15, -122, 5.5); eye(ctx, 15, -122, 5.5);
    ctx.strokeStyle = '#2c130b'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, -104, 17, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    for (const tx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.moveTo(tx - 4, -96); ctx.lineTo(tx + 4, -96); ctx.lineTo(tx, -84);
      ctx.closePath(); ctx.fill();
    }
    // Tail with a flame tip.
    ctx.strokeStyle = '#7c3620'; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(34, -18);
    ctx.quadraticCurveTo(84, -26, 88, -70 + Math.sin(t * 0.004) * 6);
    ctx.stroke();
    glow(ctx, 88, -82 + Math.sin(t * 0.004) * 6, 30, 'rgba(255,150,60,.95)', 0.8);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.ellipse(88, -82 + Math.sin(t * 0.004) * 6, 8, 14, 0.3, 0, Math.PI * 2); ctx.fill();
  },

  moth(ctx, t) {
    const flap = Math.sin(t * 0.012) * 0.32;
    // Great dusty wings with eye-spots.
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 8, -108);
      ctx.rotate(dir * (0.5 + flap));
      const wing = ctx.createLinearGradient(0, 0, dir * 118, 60);
      wing.addColorStop(0, '#cfc3a5'); wing.addColorStop(0.6, '#8d8272'); wing.addColorStop(1, '#5d5648');
      ctx.fillStyle = wing;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(dir * 70, -58, dir * 128, -34, dir * 120, 18);
      ctx.bezierCurveTo(dir * 112, 62, dir * 40, 66, 0, 34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,52,40,.5)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#3a3350';
      ctx.beginPath(); ctx.ellipse(dir * 82, -2, 17, 22, dir * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e9dfc8';
      ctx.beginPath(); ctx.ellipse(dir * 82, -2, 9, 13, dir * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14102a';
      ctx.beginPath(); ctx.arc(dir * 82, -2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // Lower wing.
      ctx.save();
      ctx.translate(dir * 6, -72);
      ctx.rotate(dir * (0.9 + flap * 0.7));
      ctx.fillStyle = '#a89a7e';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(dir * 58, -20, dir * 92, 12, dir * 74, 44);
      ctx.bezierCurveTo(dir * 56, 68, dir * 14, 46, 0, 22);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Furry body and skull-marked head.
    const body = ctx.createLinearGradient(0, -150, 0, -10);
    body.addColorStop(0, '#6b5f4c'); body.addColorStop(1, '#3e372c');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, -78, 27, 66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9dfc8';
    ctx.beginPath(); ctx.ellipse(0, -138, 21, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241f16';
    ctx.beginPath(); ctx.arc(-8, -142, 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -142, 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-3, -128); ctx.lineTo(3, -128); ctx.lineTo(0, -120);
    ctx.closePath(); ctx.fill();
    // Feathered antennae.
    ctx.strokeStyle = '#cfc3a5'; ctx.lineWidth = 3;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 8, -158);
      ctx.quadraticCurveTo(dir * 34, -188, dir * 56, -184);
      ctx.stroke();
      for (let i = 1; i <= 4; i++) {
        const px = dir * (8 + i * 11), py = -158 - i * 7;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + dir * 9, py - 9); ctx.stroke();
      }
    }
  },

  sentinel(ctx, t) {
    // Brass automaton knight with a key in its back and a halberd.
    ctx.save();
    ctx.translate(38, -128);
    ctx.rotate(t * 0.0012);
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(40, 0, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    const brass = ctx.createLinearGradient(-46, 0, 46, 0);
    brass.addColorStop(0, '#8a6a34'); brass.addColorStop(0.45, '#d9b26a');
    brass.addColorStop(0.7, '#b08b45'); brass.addColorStop(1, '#6e5326');
    // Legs and skirt of plates.
    ctx.fillStyle = '#5d4722';
    ctx.fillRect(-30, -52, 20, 50); ctx.fillRect(12, -52, 20, 50);
    ctx.fillStyle = brass;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-44 + i * 23, -78);
      ctx.lineTo(-24 + i * 23, -78);
      ctx.lineTo(-28 + i * 23, -44);
      ctx.lineTo(-48 + i * 23, -44);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(70,52,20,.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    // Torso with a furnace heart.
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(-42, -78);
    ctx.bezierCurveTo(-48, -140, -34, -168, 0, -170);
    ctx.bezierCurveTo(34, -168, 48, -140, 42, -78);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,52,20,.55)'; ctx.lineWidth = 2; ctx.stroke();
    glow(ctx, 0, -122, 40, 'rgba(255,150,60,.9)', 0.7);
    ctx.fillStyle = '#3a2a12';
    ctx.beginPath(); ctx.arc(0, -122, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(0, -122, 9 + Math.sin(t * 0.005) * 1.6, 0, Math.PI * 2); ctx.fill();
    // Pauldrons and arms.
    for (const dir of [-1, 1]) {
      ctx.fillStyle = brass;
      ctx.beginPath(); ctx.ellipse(dir * 48, -156, 24, 19, dir * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(70,52,20,.55)'; ctx.stroke();
      ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 16; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dir * 50, -146);
      ctx.quadraticCurveTo(dir * 66, -104, dir * 58, -66);
      ctx.stroke();
    }
    // Halberd in the left hand.
    ctx.strokeStyle = '#5d4722'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-58, -222); ctx.lineTo(-52, -4); ctx.stroke();
    ctx.fillStyle = '#dfe6f2';
    ctx.beginPath();
    ctx.moveTo(-58, -238);
    ctx.quadraticCurveTo(-30, -214, -40, -182);
    ctx.quadraticCurveTo(-54, -196, -57, -206);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,140,170,.8)'; ctx.lineWidth = 1.6; ctx.stroke();
    // Helm with a plume and slit visor.
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(-26, -168);
    ctx.bezierCurveTo(-28, -214, 28, -214, 26, -168);
    ctx.lineTo(20, -156); ctx.lineTo(-20, -156);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,52,20,.55)'; ctx.stroke();
    ctx.fillStyle = '#14102a';
    rr(ctx, -19, -190, 38, 8, 4); ctx.fill();
    eye(ctx, -9, -186, 3, '#ff9a5c'); eye(ctx, 9, -186, 3, '#ff9a5c');
    ctx.fillStyle = '#b8526b';
    ctx.beginPath();
    ctx.moveTo(0, -212);
    ctx.quadraticCurveTo(38, -226, 52, -196 + Math.sin(t * 0.003) * 4);
    ctx.quadraticCurveTo(24, -200, 4, -198);
    ctx.closePath(); ctx.fill();
  },

  jelly(ctx, t) {
    const pulse = 1 + Math.sin(t * 0.0032) * 0.05;
    glow(ctx, 0, -120, 110, 'rgba(154,123,255,.8)', 0.45);
    // Tendrils.
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const tx = -42 + i * 14;
      const sway = Math.sin(t * 0.0024 + i * 1.3) * 12;
      ctx.strokeStyle = `rgba(154,123,255,${0.5 + (i % 3) * 0.14})`;
      ctx.lineWidth = 5.5 - Math.abs(i - 3) * 0.5;
      ctx.beginPath();
      ctx.moveTo(tx, -84);
      ctx.bezierCurveTo(tx + sway, -52, tx - sway, -30, tx + sway * 1.4, -4 - (i % 3) * 9);
      ctx.stroke();
    }
    // Bell dome, translucent with inner stars.
    ctx.save();
    ctx.translate(0, -128); ctx.scale(pulse, 1 / pulse);
    const dome = ctx.createRadialGradient(-16, -34, 8, 0, 0, 74);
    dome.addColorStop(0, 'rgba(216,200,255,.95)');
    dome.addColorStop(0.55, 'rgba(154,123,255,.75)');
    dome.addColorStop(1, 'rgba(96,64,190,.55)');
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.moveTo(-58, 44);
    ctx.bezierCurveTo(-62, -30, -34, -66, 0, -66);
    ctx.bezierCurveTo(34, -66, 62, -30, 58, 44);
    ctx.quadraticCurveTo(30, 30, 0, 44);
    ctx.quadraticCurveTo(-30, 30, -58, 44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(230,220,255,.8)'; ctx.lineWidth = 2; ctx.stroke();
    const rng = makeRng(7);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 16; i++) {
      star4(ctx, rng.range(-44, 44), rng.range(-52, 26), rng.range(2.4, 5));
    }
    ctx.restore();
    // A single watching eye in the bell.
    eye(ctx, 0, -140, 9, '#b8f4ff');
    ctx.fillStyle = 'rgba(20,16,42,.85)';
    ctx.beginPath(); ctx.ellipse(0, -140, 3.4, 7, 0, 0, Math.PI * 2); ctx.fill();
  },
};

Object.assign(ENEMY_ART, {
  revenant(ctx, t) {
    // A hooded figure grown through with briars, antlers of black thorn.
    ctx.strokeStyle = '#241a20'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 12, -196);
      ctx.quadraticCurveTo(dir * 44, -226, dir * 66, -212);
      ctx.stroke();
      for (const [bx, by, ex, ey] of [[30, -212, 40, -238], [48, -220, 66, -238], [58, -216, 82, -222]]) {
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(dir * bx, by);
        ctx.quadraticCurveTo(dir * (bx + 8), by - 14, dir * ex, ey);
        ctx.stroke();
      }
    }
    const robe = ctx.createLinearGradient(0, -210, 0, 0);
    robe.addColorStop(0, '#3d3049'); robe.addColorStop(1, '#1c1626');
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.moveTo(-4, -208);
    ctx.bezierCurveTo(-46, -196, -54, -90, -62, -4);
    ctx.quadraticCurveTo(-34, 6, -18, -6);
    ctx.quadraticCurveTo(0, 8, 18, -6);
    ctx.quadraticCurveTo(40, 6, 52, -4);
    ctx.bezierCurveTo(46, -96, 38, -188, 12, -206);
    ctx.closePath(); ctx.fill();
    // Briar vines crawling the robe, with pale roses.
    ctx.strokeStyle = '#2e4a34'; ctx.lineWidth = 3.4;
    const rng = makeRng(31);
    for (let v = 0; v < 3; v++) {
      ctx.beginPath();
      let px = rng.range(-40, 40);
      ctx.moveTo(px, -8);
      for (let i = 0; i < 4; i++) {
        px += rng.range(-24, 24);
        ctx.quadraticCurveTo(px + rng.range(-14, 14), -40 - i * 36, px, -58 - i * 36);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const rx = rng.range(-44, 44), ry = rng.range(-168, -30);
      ctx.fillStyle = '#e8b7c8';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(rx + Math.cos(a) * 4.4, ry + Math.sin(a) * 4.4, 4.4, 3.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#b8526b';
      ctx.beginPath(); ctx.arc(rx, ry, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    // Hood shadow, two ember eyes, thorn claws.
    ctx.fillStyle = '#120d18';
    ctx.beginPath(); ctx.ellipse(2, -182, 19, 23, 0, 0, Math.PI * 2); ctx.fill();
    eye(ctx, -6, -186, 3.6, '#ff8a5c'); eye(ctx, 11, -186, 3.6, '#ff8a5c');
    ctx.strokeStyle = '#2c2233'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(-34, -148); ctx.quadraticCurveTo(-64, -112, -66, -72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -148); ctx.quadraticCurveTo(64, -118, 68, -84); ctx.stroke();
    ctx.strokeStyle = '#d8cfc0'; ctx.lineWidth = 3.2;
    for (const [cx, cy] of [[-66, -72], [68, -84]]) {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 7, cy);
        ctx.quadraticCurveTo(cx + i * 12, cy + 14, cx + i * 8, cy + 26);
        ctx.stroke();
      }
    }
  },

  oracle(ctx, t) {
    // A starved seer in layered veils, holding a bone astrolabe.
    const veil = ctx.createLinearGradient(0, -210, 0, 0);
    veil.addColorStop(0, '#7a6a8f'); veil.addColorStop(1, '#3a2f4d');
    ctx.fillStyle = veil;
    ctx.beginPath();
    ctx.moveTo(0, -212);
    ctx.bezierCurveTo(-48, -198, -56, -88, -60, -4);
    ctx.quadraticCurveTo(0, 8, 56, -4);
    ctx.bezierCurveTo(50, -96, 42, -192, 0, -212);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(233,223,200,.16)';
    ctx.beginPath();
    ctx.moveTo(0, -212);
    ctx.bezierCurveTo(-30, -200, -36, -100, -34, -10);
    ctx.quadraticCurveTo(0, 0, 30, -10);
    ctx.bezierCurveTo(30, -110, 26, -196, 0, -212);
    ctx.closePath(); ctx.fill();
    // Pale mask with three eyes.
    ctx.fillStyle = '#e9dfc8';
    ctx.beginPath(); ctx.ellipse(0, -184, 21, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,100,70,.6)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#241f16';
    ctx.beginPath(); ctx.ellipse(-9, -188, 3.4, 5.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, -188, 3.4, 5.4, 0, 0, Math.PI * 2); ctx.fill();
    eye(ctx, 0, -202, 4.6, '#9a7bff');
    ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -168, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    // Veil fringe and hanging charms.
    ctx.strokeStyle = 'rgba(212,175,105,.75)'; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      const fx = i * 15;
      ctx.beginPath();
      ctx.moveTo(fx, -150);
      ctx.lineTo(fx + Math.sin(t * 0.002 + i) * 3, -122 - Math.abs(i) * 4);
      ctx.stroke();
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath(); ctx.arc(fx + Math.sin(t * 0.002 + i) * 3, -118 - Math.abs(i) * 4, 3, 0, Math.PI * 2); ctx.fill();
    }
    // Arms raised around the astrolabe.
    ctx.strokeStyle = '#4a3d63'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-36, -140); ctx.quadraticCurveTo(-70, -128, -74, -96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -140); ctx.quadraticCurveTo(66, -132, 72, -104); ctx.stroke();
    ctx.save();
    ctx.translate(-76, -88);
    ctx.strokeStyle = '#e9dfc8'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.rotate(t * 0.0006); ctx.scale(1, 0.42);
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    glow(ctx, 0, 0, 34, 'rgba(154,123,255,.9)', 0.7);
    ctx.fillStyle = '#c9b8ff';
    ctx.beginPath(); ctx.arc(0, 0, 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  warden(ctx, t) {
    // A knight whose shield and helm are polished mirrors.
    const steel = ctx.createLinearGradient(-50, 0, 50, 0);
    steel.addColorStop(0, '#5a6a8f'); steel.addColorStop(0.4, '#c9d6ee');
    steel.addColorStop(0.65, '#8494b8'); steel.addColorStop(1, '#46536e');
    ctx.fillStyle = '#333d59';
    ctx.fillRect(-32, -56, 22, 54); ctx.fillRect(12, -56, 22, 54);
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.moveTo(-44, -62);
    ctx.bezierCurveTo(-50, -140, -34, -172, 0, -174);
    ctx.bezierCurveTo(34, -172, 50, -140, 44, -62);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,38,60,.6)'; ctx.lineWidth = 2; ctx.stroke();
    // Mirror tower shield on the left arm, catching the moon.
    const mirror = ctx.createLinearGradient(-96, -190, -40, -30);
    mirror.addColorStop(0, '#eef4ff'); mirror.addColorStop(0.45, '#a9bde0');
    mirror.addColorStop(0.55, '#dfe9fb'); mirror.addColorStop(1, '#7d90b8');
    ctx.fillStyle = mirror;
    ctx.beginPath();
    ctx.moveTo(-98, -188);
    ctx.lineTo(-38, -188);
    ctx.lineTo(-38, -84);
    ctx.quadraticCurveTo(-68, -38, -98, -84);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 4; ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-98, -188); ctx.lineTo(-38, -188); ctx.lineTo(-38, -84);
    ctx.quadraticCurveTo(-68, -38, -98, -84); ctx.closePath(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath();
    ctx.moveTo(-96, -188); ctx.lineTo(-66, -188); ctx.lineTo(-92, -60); ctx.lineTo(-98, -84);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fdf6dd';
    ctx.beginPath(); ctx.arc(-56, -160, 11, 0, Math.PI * 2); ctx.fill();
    starfield(ctx, 5, -98, -188, 60, 110, 14, t);
    ctx.restore();
    drawIcon(ctx, 'eye', -68, -112, 30, 'rgba(36,42,70,.85)');
    // Sword arm.
    ctx.strokeStyle = '#8494b8'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(46, -150); ctx.quadraticCurveTo(76, -120, 80, -84); ctx.stroke();
    ctx.strokeStyle = '#e9dfc8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(80, -84); ctx.lineTo(104, -168); ctx.stroke();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(66, -92); ctx.lineTo(92, -78); ctx.stroke();
    // Mirror helm: a smooth oval with one dark slit.
    ctx.fillStyle = steel;
    ctx.beginPath(); ctx.ellipse(0, -196, 27, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,38,60,.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(-11, -210, 7, 15, 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14102a';
    rr(ctx, -18, -200, 36, 7, 3.5); ctx.fill();
    eye(ctx, 0, -196.5, 3, '#b8f4ff');
    // Cape.
    ctx.fillStyle = 'rgba(70,52,110,.85)';
    ctx.beginPath();
    ctx.moveTo(30, -168);
    ctx.quadraticCurveTo(78, -110, 70, -8);
    ctx.quadraticCurveTo(48, 2, 36, -30);
    ctx.quadraticCurveTo(40, -110, 30, -168);
    ctx.closePath(); ctx.fill();
  },

  chimera(ctx, t) {
    // Gilded beast: lion body, goat head, serpent tail, feathered wing.
    // Serpent tail.
    ctx.strokeStyle = '#7a9a4e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    const sway = Math.sin(t * 0.0026) * 8;
    ctx.beginPath();
    ctx.moveTo(64, -84);
    ctx.bezierCurveTo(116, -96, 124, -150, 104 + sway, -186);
    ctx.stroke();
    ctx.fillStyle = '#93b45e';
    ctx.beginPath(); ctx.ellipse(102 + sway, -192, 15, 11, -0.5, 0, Math.PI * 2); ctx.fill();
    eye(ctx, 96 + sway, -196, 3.4, '#ff6b81');
    ctx.strokeStyle = '#ff6b81'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(90 + sway, -186); ctx.lineTo(76 + sway, -180);
    ctx.moveTo(76 + sway, -180); ctx.lineTo(68 + sway, -186);
    ctx.moveTo(76 + sway, -180); ctx.lineTo(68 + sway, -174);
    ctx.stroke();
    // Wing.
    ctx.save();
    ctx.translate(16, -132);
    ctx.rotate(-0.25 + Math.sin(t * 0.002) * 0.06);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#c9a24e' : '#e3c06a';
      ctx.beginPath();
      ctx.ellipse(38 + i * 17, -34 - i * 13, 46 - i * 4, 13, -0.55 - i * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(110,82,30,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
    // Lion body and legs.
    const gold = ctx.createLinearGradient(0, -170, 0, 0);
    gold.addColorStop(0, '#e3c06a'); gold.addColorStop(1, '#9a742f');
    ctx.fillStyle = '#8a6628';
    for (const lx of [-52, -24, 34, 60]) ctx.fillRect(lx, -58, 17, 56);
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.ellipse(4, -96, 82, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(110,82,30,.5)'; ctx.lineWidth = 2; ctx.stroke();
    // Mane.
    ctx.fillStyle = '#b8522e';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(-74 + Math.cos(a) * 34, -138 + Math.sin(a) * 38, 17, 12, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lion head facing left, mid-roar.
    ctx.fillStyle = '#e8c87a';
    ctx.beginPath(); ctx.ellipse(-76, -138, 32, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7c2e1e';
    ctx.beginPath(); ctx.ellipse(-98, -122, 15, 11, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e0';
    for (const [tx, ty] of [[-108, -130], [-96, -132], [-106, -112], [-94, -110]]) {
      ctx.beginPath();
      ctx.moveTo(tx - 3.4, ty); ctx.lineTo(tx + 3.4, ty); ctx.lineTo(tx, ty + (ty < -120 ? 9 : -9));
      ctx.closePath(); ctx.fill();
    }
    eye(ctx, -84, -150, 4.6, '#ff9a5c');
    ctx.strokeStyle = '#7c4a1e'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-96, -160); ctx.lineTo(-76, -154); ctx.stroke();
    // Goat head rising from the back.
    ctx.strokeStyle = '#c9b489';
    ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(-6, -140); ctx.quadraticCurveTo(-16, -188, -8, -212); ctx.stroke();
    ctx.fillStyle = '#e6d9bd';
    ctx.beginPath(); ctx.ellipse(-10, -222, 17, 21, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 4.4;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(-10 + dir * 15, -240, 11, Math.PI * 0.9, Math.PI * 2.3);
      ctx.stroke();
    }
    eye(ctx, -18, -226, 3.4, '#4fd8c4');
    ctx.fillStyle = '#c9b489';
    ctx.beginPath();
    ctx.moveTo(-22, -206); ctx.lineTo(-8, -206); ctx.lineTo(-16, -186);
    ctx.closePath(); ctx.fill();
  },
});

Object.assign(ENEMY_ART, {
  sentry(ctx, t) {
    // A small brass orrery drone: ringed sphere with a watching lens.
    glow(ctx, 0, -96, 74, 'rgba(79,216,196,.8)', 0.4);
    ctx.save();
    ctx.translate(0, -96 + Math.sin(t * 0.003) * 5);
    for (const [tilt, speed, color] of [[0.42, 0.0007, 'rgba(212,175,105,.9)'], [-0.5, -0.0005, 'rgba(79,216,196,.75)']]) {
      ctx.save();
      ctx.rotate(t * speed);
      ctx.scale(1, Math.abs(tilt));
      ctx.strokeStyle = color; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.beginPath(); ctx.arc(52, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const orb = ctx.createRadialGradient(-14, -18, 6, 0, 0, 42);
    orb.addColorStop(0, '#e8d9ae'); orb.addColorStop(0.55, '#b08b45'); orb.addColorStop(1, '#6e5326');
    ctx.fillStyle = orb;
    ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,52,20,.65)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(70,52,20,.4)';
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 40, 0, 0, Math.PI * 2); ctx.stroke();
    eye(ctx, -8, -4, 8.5, '#b8f4ff');
    ctx.restore();
    // Little dangling legs.
    ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const lx of [-18, 0, 18]) {
      ctx.beginPath();
      ctx.moveTo(lx, -58);
      ctx.quadraticCurveTo(lx * 1.5, -30, lx * 1.7, -8);
      ctx.stroke();
    }
  },

  astronomer(ctx, t) {
    // The boss: a towering robed figure inside a turning orrery,
    // telescope-staff in hand, face a chart of nine stars.
    glow(ctx, 0, -150, 190, 'rgba(154,123,255,.75)', 0.4);
    // Orrery rings around the whole figure.
    ctx.save();
    ctx.translate(0, -138);
    for (const [r, squash, speed, color] of [
      [118, 0.36, 0.00022, 'rgba(212,175,105,.85)'],
      [140, 0.3, -0.00016, 'rgba(79,216,196,.6)'],
      [96, 0.44, 0.0003, 'rgba(242,193,78,.55)'],
    ]) {
      ctx.save();
      ctx.rotate(t * speed);
      ctx.scale(1, squash);
      ctx.strokeStyle = color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.beginPath(); ctx.arc(r, 0, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4fd8c4';
      ctx.beginPath(); ctx.arc(-r, 0, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Robe: deep violet-black, hem dissolving into stars.
    const robe = ctx.createLinearGradient(0, -260, 0, 0);
    robe.addColorStop(0, '#6a529e');
    robe.addColorStop(0.55, '#46356e');
    robe.addColorStop(1, '#2c2149');
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.moveTo(-8, -252);
    ctx.bezierCurveTo(-58, -238, -70, -110, -80, -6);
    ctx.quadraticCurveTo(-44, 6, -24, -8);
    ctx.quadraticCurveTo(0, 8, 24, -8);
    ctx.quadraticCurveTo(52, 6, 68, -6);
    ctx.bezierCurveTo(60, -118, 50, -228, 16, -250);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,105,.5)'; ctx.lineWidth = 2.2; ctx.stroke();
    const rng = makeRng(123);
    ctx.fillStyle = 'rgba(233,223,200,.9)';
    for (let i = 0; i < 26; i++) {
      star4(ctx, rng.range(-58, 52), rng.range(-220, -24), rng.range(2.6, 5.6));
    }
    // Brass chest astrolabe.
    ctx.save();
    ctx.translate(0, -176);
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.rotate(t * 0.0004); ctx.scale(1, 0.42);
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    glow(ctx, 0, 0, 40, 'rgba(242,193,78,.9)', 0.75);
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Sash of nine coins.
    for (let i = 0; i < 9; i++) {
      const cx = -44 + i * 11, cy = -128 + Math.sin(i * 0.7) * 5;
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(70,52,20,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    }

    // Tall hat, wide brim, face of nine lit stars.
    ctx.fillStyle = '#241a42';
    ctx.beginPath(); ctx.ellipse(2, -262, 52, 13, -0.06, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,105,.7)'; ctx.lineWidth = 2; ctx.stroke();
    const hat = ctx.createLinearGradient(-30, 0, 36, 0);
    hat.addColorStop(0, '#33255c'); hat.addColorStop(1, '#1d1438');
    ctx.fillStyle = hat;
    ctx.beginPath();
    ctx.moveTo(-28, -262);
    ctx.quadraticCurveTo(-24, -330, 6, -348);
    ctx.quadraticCurveTo(20, -312, 30, -262);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,105,.55)'; ctx.stroke();
    ctx.fillStyle = PALETTE.brassBright;
    star4(ctx, 2, -312, 8);
    ctx.fillStyle = '#0d0a20';
    ctx.beginPath(); ctx.ellipse(2, -238, 22, 26, 0, 0, Math.PI * 2); ctx.fill();
    const faceStars = [[-11, -246], [0, -252], [12, -245], [-7, -236], [8, -235], [0, -226]];
    for (const [sx, sy] of faceStars) {
      glow(ctx, sx, sy, 17, 'rgba(255,233,184,.95)', 0.9);
      ctx.fillStyle = '#fff3d6';
      star4(ctx, sx, sy, 6.2);
    }
    // Beard of nebula.
    const beard = ctx.createLinearGradient(0, -222, 0, -150);
    beard.addColorStop(0, 'rgba(201,184,255,.9)');
    beard.addColorStop(1, 'rgba(120,95,210,0)');
    ctx.fillStyle = beard;
    ctx.beginPath();
    ctx.moveTo(-18, -224);
    ctx.quadraticCurveTo(-12, -168, 2, -146 + Math.sin(t * 0.002) * 4);
    ctx.quadraticCurveTo(18, -170, 20, -224);
    ctx.quadraticCurveTo(2, -212, -18, -224);
    ctx.closePath(); ctx.fill();

    // Telescope staff.
    ctx.strokeStyle = '#2c2149'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-44, -208); ctx.quadraticCurveTo(-78, -176, -82, -132); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, -208); ctx.quadraticCurveTo(72, -182, 78, -146); ctx.stroke();
    ctx.save();
    ctx.translate(-86, -150);
    ctx.rotate(0.5);
    const tube = ctx.createLinearGradient(-14, 0, 14, 0);
    tube.addColorStop(0, '#8a6a34'); tube.addColorStop(0.5, '#e3c06a'); tube.addColorStop(1, '#6e5326');
    ctx.fillStyle = tube;
    rr(ctx, -13, -128, 26, 190, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(70,52,20,.7)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#b8f4ff';
    ctx.beginPath(); ctx.ellipse(0, -128, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    glow(ctx, 0, -132, 36, 'rgba(184,244,255,.9)', 0.7);
    for (const ry of [-92, -40, 22]) {
      ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-13, ry); ctx.lineTo(13, ry); ctx.stroke();
    }
    ctx.restore();
    // Free hand trailing starlight.
    glow(ctx, 80, -140, 40, 'rgba(154,123,255,.9)', 0.7);
    ctx.fillStyle = '#e6dcff';
    star4(ctx, 80, -140, 10);
  },
});

// A card: dark lacquered frame in its rarity colour, a window onto the
// night where its constellation burns in its own hue, name, type and
// rules. Drawn centred on (x, y) at w×h, optionally rotated by the fan.
export function drawCard(ctx, entry, x, y, w, h, opts = {}) {
  const def = cardDef(entry);
  const rarity = RARITY[def.rarity];
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.lift) ctx.translate(0, -opts.lift);
  const hw = w / 2, hh = h / 2;

  // Shadow and rarity glow.
  ctx.save();
  ctx.shadowColor = opts.glow ? rarity.glow : 'rgba(0,0,0,.55)';
  ctx.shadowBlur = opts.glow ? 26 : 14;
  ctx.shadowOffsetY = opts.glow ? 0 : 7;
  const frame = ctx.createLinearGradient(-hw, -hh, hw, hh);
  frame.addColorStop(0, '#2c3358');
  frame.addColorStop(0.5, '#1d2347');
  frame.addColorStop(1, '#141836');
  ctx.fillStyle = frame;
  rr(ctx, -hw, -hh, w, h, 13);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = rarity.frame;
  ctx.lineWidth = opts.glow ? 3.2 : 2.2;
  rr(ctx, -hw, -hh, w, h, 13);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(212,175,105,.4)';
  ctx.lineWidth = 1;
  rr(ctx, -hw + 5, -hh + 5, w - 10, h - 10, 10);
  ctx.stroke();

  // Constellation window.
  const artX = -hw + 11, artY = -hh + 34, artW = w - 22, artH = h * 0.38;
  ctx.save();
  rr(ctx, artX, artY, artW, artH, 8);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, artY, 0, artY + artH);
  sky.addColorStop(0, `hsl(${def.hue} 55% 13%)`);
  sky.addColorStop(1, `hsl(${def.hue} 65% 26%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(artX, artY, artW, artH);
  drawConstellation(ctx, entry.id, def.hue, artX, artY, artW, artH);
  // A horizon silhouette so the window feels like a place.
  ctx.fillStyle = 'rgba(6,8,20,.75)';
  ctx.beginPath();
  ctx.moveTo(artX, artY + artH);
  const hrng = makeRng(hashString(entry.id) + 5);
  for (let i = 0; i <= 5; i++) {
    ctx.lineTo(artX + (artW / 5) * i, artY + artH - 6 - hrng.next() * 17);
  }
  ctx.lineTo(artX + artW, artY + artH);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(212,175,105,.55)';
  ctx.lineWidth = 1.2;
  rr(ctx, artX, artY, artW, artH, 8);
  ctx.stroke();

  // Name plate.
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(12.5, w * 0.098)}px Georgia, 'Times New Roman', serif`;
  fitText(ctx, cardName(entry), w - 34);
  ctx.fillText(cardName(entry), 4, -hh + 18);

  // Type ribbon.
  const typeY = artY + artH + 13;
  ctx.fillStyle = def.type === 'attack' ? '#8a3b4d'
    : def.type === 'power' ? '#5c4a8a' : '#2e6a63';
  const ribbonW = w * 0.52;
  rr(ctx, -ribbonW / 2, typeY - 10, ribbonW, 20, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,223,200,.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#f4ecd8';
  ctx.font = `700 ${Math.max(10, w * 0.072)}px Georgia, serif`;
  ctx.fillText(def.type.toUpperCase(), 0, typeY + 0.5);

  // Rules text, wrapped to the card.
  ctx.fillStyle = '#dfe3ff';
  ctx.font = `${Math.max(11, w * 0.082)}px Georgia, serif`;
  wrapText(ctx, cardText(def), 0, typeY + 30, w - 24, Math.max(14.5, w * 0.108), 5);

  // Cost orb, top-left, overlapping the frame.
  const cx = -hw + 4, cy = -hh + 4, cr = w * 0.115;
  const affordable = opts.affordable !== false;
  glow(ctx, cx, cy, cr * 2.1, affordable ? 'rgba(79,216,196,.9)' : 'rgba(120,120,150,.6)', 0.7);
  const orb = ctx.createRadialGradient(cx - cr * 0.35, cy - cr * 0.4, 2, cx, cy, cr);
  if (affordable) {
    orb.addColorStop(0, '#eafffb'); orb.addColorStop(0.55, '#4fd8c4'); orb.addColorStop(1, '#1d7a6e');
  } else {
    orb.addColorStop(0, '#c9cede'); orb.addColorStop(0.55, '#6a7090'); orb.addColorStop(1, '#3c4160');
  }
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0b2a26';
  ctx.font = `800 ${cr * 1.25}px Georgia, serif`;
  ctx.fillText(String(def.cost), cx, cy + 1);

  // Rarity gem, bottom centre.
  ctx.fillStyle = rarity.frame;
  ctx.save();
  ctx.translate(0, hh - 11);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.4, -4.4, 8.8, 8.8);
  ctx.restore();

  if (opts.dim) {
    ctx.fillStyle = 'rgba(8,10,24,.45)';
    rr(ctx, -hw, -hh, w, h, 13);
    ctx.fill();
  }
  ctx.restore();
}

// The card's own star pattern: points seeded by its id, joined in order,
// with one great star at its heart.
function drawConstellation(ctx, id, hue, x, y, w, h) {
  const rng = makeRng(hashString(id));
  starfield(ctx, hashString(id) + 11, x, y, w, h, 26, 0);
  const count = rng.int(5, 8);
  const points = [];
  for (let i = 0; i < count; i++) {
    points.push([
      x + w * (0.14 + 0.72 * (i / (count - 1))) + rng.range(-9, 9),
      y + h * rng.range(0.18, 0.78),
    ]);
  }
  ctx.strokeStyle = `hsla(${hue} 90% 78% / .75)`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  points.forEach(([px, py], i) => {
    const big = i === Math.floor(count / 2);
    glow(ctx, px, py, big ? 30 : 15, `hsla(${hue} 95% 72% / .95)`, 0.85);
    ctx.fillStyle = '#fff8e6';
    star4(ctx, px, py, big ? 9.5 : 5.2);
  });
  // A crescent moon keeping watch in the corner.
  ctx.fillStyle = 'rgba(253,246,221,.92)';
  ctx.beginPath(); ctx.arc(x + w - 17, y + 16, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `hsl(${hue} 55% 15%)`;
  ctx.beginPath(); ctx.arc(x + w - 12.5, y + 13, 7.6, 0, Math.PI * 2); ctx.fill();
}

export function fitText(ctx, text, maxWidth) {
  let size = parseFloat(ctx.font.match(/([\d.]+)px/)[1]);
  while (ctx.measureText(text).width > maxWidth && size > 9) {
    size -= 0.7;
    ctx.font = ctx.font.replace(/[\d.]+px/, `${size}px`);
  }
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return Math.min(lines.length, maxLines);
}

// EMBER CLASH — render.js
// Draws everything, every frame, from the world object. No external assets,
// no DOM, no Math.random — all sway/glow is driven by `now` (seconds), so
// the picture is deterministic for a given moment. Route B depth pass:
// every object has a lit side (toward the giant lantern, top-right) and a
// dark side. Readable at 300px: big shapes, high contrast, huge banners
// with dark outlines on all text.
// Contract (config.js): VIEW, PALETTE, MAX_HP, MAX_METER, ROUNDS_TO_WIN,
// TIMER_SECONDS. World: phase, phaseT, round, timer, fighters, particles,
// floats, projectiles, shake, winner, roundWinner, drawRound. Fighter:
// def, x, y (feet), facing, hp, meter, roundsWon, state, t, move, walkPhase.
import { VIEW, PALETTE, MAX_HP, MAX_METER, ROUNDS_TO_WIN, TIMER_SECONDS } from './config.js';

// Named light source: the giant paper lantern (lampion raksasa), top-right.
const LANTERN_X = 1095, LANTERN_Y = 118, HORIZON = '#3a1f3d';

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function shade(hex, f) { // f<1 darkens, f>1 lightens a #rrggbb colour
  const n = parseInt(hex.slice(1), 16);
  const c = (k) => clamp(Math.round(((n >> k) & 255) * f), 0, 255);
  return 'rgb(' + c(16) + ',' + c(8) + ',' + c(0) + ')';
}
function rr(ctx, x, y, w, h, r) { // rounded-rect path
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q); ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q); ctx.arcTo(x, y, x + w, y, q); ctx.closePath();
}
function text(ctx, s, x, y, font, fill, align, ow) { // bold text, dark outline
  ctx.font = font; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = ow || 6;
  ctx.strokeStyle = 'rgba(12,10,26,0.9)'; ctx.strokeText(s, x, y);
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function limb(ctx, x1, y1, x2, y2, x3, y3, color, w) { // thick (bent) limb
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  if (x3 !== undefined) ctx.lineTo(x3, y3); ctx.stroke();
}
function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export function draw(ctx, world, now) {
  const fighters = world.fighters || [], shake = world.shake || 0;
  ctx.save(); // world layer, deterministic shake (sin-based, no Math.random)
  if (shake > 0.01) ctx.translate(Math.sin(now * 97.13) * shake * 10, Math.cos(now * 83.7) * shake * 8);
  drawStage(ctx, now);
  drawShadows(ctx, fighters);
  for (const f of fighters) drawFighter(ctx, f, now);
  drawProjectiles(ctx, world.projectiles || [], now);
  drawParticles(ctx, world.particles || []);
  drawFloats(ctx, world.floats || []);
  ctx.restore();
  // HUD + banners are never shaken, so they stay readable at 300px.
  if (world.phase !== 'title') drawHud(ctx, world);
  drawBanner(ctx, world, now);
}
// ------------------------------------------------------------------ stage
function drawStage(ctx, now) {
  const W = VIEW.w, gy = VIEW.ground;
  // Sky: deep indigo top, warm dusk horizon at the ground.
  const sky = ctx.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, PALETTE.sky); sky.addColorStop(0.55, '#241b40'); sky.addColorStop(1, HORIZON);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, gy + 2);
  // Stars: fixed positions, gentle twinkle from `now`.
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = (0.25 + 0.55 * Math.abs(Math.sin(now * 1.4 + i * 1.7))) * 0.8;
    disc(ctx, (i * 137.5 + 31) % W, (i * 89.3 + 17) % 210, i % 5 === 0 ? 2.4 : 1.4, PALETTE.cream);
  }
  ctx.globalAlpha = 1;
  // Big low moon, left of centre — cool counterweight to the lantern.
  const mg = ctx.createRadialGradient(285, 138, 20, 285, 138, 150);
  mg.addColorStop(0, 'rgba(255,243,214,0.35)'); mg.addColorStop(1, 'rgba(255,243,214,0)');
  ctx.fillStyle = mg; ctx.fillRect(120, -20, 330, 320);
  disc(ctx, 285, 138, 62, '#f7ead0'); disc(ctx, 265, 122, 12, '#e8d5ae');
  disc(ctx, 305, 152, 9, '#e8d5ae'); disc(ctx, 292, 112, 6, '#e8d5ae');
  // Far plane: rooftop silhouettes (dark indigo) + chimneys + warm windows.
  ctx.fillStyle = PALETTE.far;
  ctx.beginPath(); ctx.moveTo(0, 470);
  for (const [px, ph] of [[0, 120], [150, 90], [330, 130], [520, 80], [700, 125], [880, 85], [1060, 120], [1280, 95]]) {
    ctx.lineTo(px, 470 - ph); ctx.lineTo(px + 46, 444 - ph); ctx.lineTo(px + 92, 470 - ph);
  }
  ctx.lineTo(1280, 470); ctx.closePath(); ctx.fill();
  ctx.fillRect(210, 392, 18, 60); ctx.fillRect(760, 398, 22, 66); ctx.fillRect(1020, 380, 26, 84);
  for (let i = 0; i < 14; i++) {
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(now * 2 + i);
    ctx.fillStyle = PALETTE.gold; ctx.fillRect(60 + i * 88, 452 + ((i * 37) % 22), 10, 14);
  }
  ctx.globalAlpha = 1;
  // Mid plane: market stalls with striped awnings (teal / ember).
  drawStall(ctx, 60, 500, 210, PALETTE.teal, now, 0);
  drawStall(ctx, 330, 512, 190, PALETTE.ember, now, 1);
  drawStall(ctx, 800, 505, 200, PALETTE.teal, now, 2);
  drawStall(ctx, 1030, 515, 185, PALETTE.ember, now, 3);
  // The giant lantern (lampion raksasa) — the NAMED light source.
  const glow = ctx.createRadialGradient(LANTERN_X, LANTERN_Y, 10, LANTERN_X, LANTERN_Y, 260);
  glow.addColorStop(0, 'rgba(255,197,61,0.55)'); glow.addColorStop(0.5, 'rgba(255,122,26,0.18)');
  glow.addColorStop(1, 'rgba(255,122,26,0)');
  ctx.fillStyle = glow; ctx.fillRect(LANTERN_X - 260, LANTERN_Y - 260, 520, 520);
  drawPaperLantern(ctx, LANTERN_X, LANTERN_Y, 74, 92, now * 0.4);
  // Hanging paper lanterns, swaying gently with `now`.
  for (const [hx, hy, hr, len, i] of [[170, 150, 26, 120, 0], [500, 120, 22, 96, 1], [700, 140, 24, 112, 2], [880, 110, 20, 88, 3]]) {
    const sway = Math.sin(now * 0.9 + i * 1.6) * 7;
    ctx.strokeStyle = '#0d1024'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx, 0); ctx.lineTo(hx + sway, hy - hr); ctx.stroke();
    drawPaperLantern(ctx, hx + sway, hy, hr, hr * 1.25, now + i);
  }
  // Ground: wooden plank floor + warm light pool at centre.
  const gnd = ctx.createLinearGradient(0, gy, 0, 720);
  gnd.addColorStop(0, PALETTE.groundTop); gnd.addColorStop(1, PALETTE.ground);
  ctx.fillStyle = gnd; ctx.fillRect(0, gy, W, 720 - gy);
  ctx.strokeStyle = 'rgba(16,20,42,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { const py = gy + 8 + i * 30; ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(16,20,42,0.35)';
  for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(640 + i * 46, gy); ctx.lineTo(640 + i * 170, 720); ctx.stroke(); }
  const pool = ctx.createRadialGradient(640, 640, 10, 640, 640, 420);
  pool.addColorStop(0, 'rgba(255,197,61,0.28)'); pool.addColorStop(1, 'rgba(255,197,61,0)');
  ctx.fillStyle = pool; ctx.fillRect(220, gy, 840, 120);
  ctx.fillStyle = 'rgba(10,12,26,0.55)'; ctx.fillRect(0, 694, W, 26); // dark foreground strip
  // Near plane: dark foreground posts at the frame edges + small lanterns.
  ctx.fillStyle = PALETTE.dark; ctx.fillRect(0, 330, 34, 390); ctx.fillRect(W - 34, 330, 34, 390);
  ctx.fillStyle = shade(PALETTE.dark, 1.6); ctx.fillRect(0, 330, 6, 390); ctx.fillRect(W - 6, 330, 6, 390);
  drawPaperLantern(ctx, 17, 372, 15, 19, now + 2); drawPaperLantern(ctx, W - 17, 372, 15, 19, now + 3);
}

// One market stall: counter, striped awning, warm goods, dark base.
function drawStall(ctx, x, y, w, awnColor, now, seed) {
  const h = 96;
  ctx.fillStyle = shade(PALETTE.mid, 0.75); ctx.fillRect(x, y, w, h); // dark side
  ctx.fillStyle = shade(PALETTE.mid, 1.25); ctx.fillRect(x + w * 0.62, y, w * 0.38, h); // lit side
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 6, y + 62, w + 12, 12); // counter
  for (let i = 0; i < 5; i++) disc(ctx, x + 22 + i * (w - 44) / 4, y + 56, 7, i % 2 ? PALETTE.gold : PALETTE.ember);
  const n = 6; // striped awning
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 ? PALETTE.cream : awnColor;
    const sx = x - 8 + (i * (w + 16)) / n;
    ctx.beginPath(); ctx.moveTo(sx, y - 26); ctx.lineTo(sx + (w + 16) / n, y - 26);
    ctx.lineTo(sx + (w + 16) / n - 4, y); ctx.lineTo(sx + 4, y); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(16,20,42,0.4)'; ctx.fillRect(x - 8, y - 4, w + 16, 5);
  const sway = Math.sin(now * 1.3 + seed * 2.1) * 4; // swaying tassel
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w / 2 + sway, y); ctx.lineTo(x + w / 2 + sway, y + 16); ctx.stroke();
  disc(ctx, x + w / 2 + sway, y + 20, 4, PALETTE.gold);
}

// Round paper lantern with ribs, caps, warm glow and a tassel.
function drawPaperLantern(ctx, cx, cy, rx, ry, phase) {
  const flick = 0.85 + 0.15 * Math.sin(phase * 2.2);
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx * 2.1);
  g.addColorStop(0, 'rgba(255,197,61,' + (0.5 * flick).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,197,61,0)');
  ctx.fillStyle = g; ctx.fillRect(cx - rx * 2.1, cy - ry * 2.1, rx * 4.2, ry * 4.2);
  ctx.fillStyle = PALETTE.red; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.62, ry * 0.94, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.ellipse(cx - rx * 0.12, cy, rx * 0.3, ry * 0.88, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,20,20,0.5)'; ctx.lineWidth = 1.5; // ribs
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.ellipse(cx, cy, Math.abs(i) * rx * 0.3 + rx * 0.08, ry * 0.97, 0, -Math.PI / 2.2, Math.PI / 2.2); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(cx - rx * 0.28, cy - ry - 6, rx * 0.56, 8);
  ctx.fillRect(cx - rx * 0.28, cy + ry - 2, rx * 0.56, 8);
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, cy + ry + 6); ctx.lineTo(cx, cy + ry + 18); ctx.stroke();
  disc(ctx, cx, cy + ry + 21, 3, PALETTE.gold);
}

// Soft ellipse shadows under each fighter.
function drawShadows(ctx, fighters) {
  for (const f of fighters) {
    const air = clamp((VIEW.ground - f.y) / 240, 0, 1);
    ctx.globalAlpha = 0.42 * (1 - air * 0.6);
    ctx.fillStyle = '#0a0c1e';
    ctx.beginPath(); ctx.ellipse(f.x, VIEW.ground + 12, (f.def.width || 84) * (1 - air * 0.45), 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
// ---------------------------------------------------------------- fighters
function moveActive(f) { // true during a move's hit window
  if (!f.move) return false;
  const s = f.move.startup || 0, a = f.move.active || 0;
  return f.t >= s && f.t < s + a;
}

function drawFighter(ctx, f, now) {
  const def = f.def, dir = f.facing >= 0 ? 1 : -1;
  const s = (def.height || 200) / 200; // ~200px tall on screen
  const state = f.state || 'idle';
  if (state === 'down' || state === 'ko') { drawLying(ctx, f, now, s); return; }

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir * s, s);
  // Pose parameters per state.
  let bob = Math.sin(now * 3 + (f.x || 0)) * 3, lean = 0, crouch = 0;
  let legSwing = Math.sin(f.walkPhase || 0) * 16;
  if (state === 'walk') { bob = Math.abs(Math.sin(f.walkPhase || 0)) * -4; }
  if (state === 'jump') { bob = 0; legSwing = 0; }
  if (state === 'hit') { lean = -0.22; bob = -2; }
  if (state === 'block') { lean = -0.06; crouch = 6; }
  if (state === 'win' || state === 'intro') bob = Math.sin(now * 2.4) * 2;
  if (state === 'attack' && f.move) lean = f.move.key === 'heavy' ? 0.16 : f.move.key === 'special' ? 0.1 : 0.22;

  // Special aura: pulsing glow in the fighter's colour behind the body.
  if (state === 'attack' && f.move && f.move.key === 'special') {
    const a = ctx.createRadialGradient(0, -100, 8, 0, -100, 130);
    a.addColorStop(0, def.color); a.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now * 14);
    ctx.fillStyle = a; ctx.fillRect(-130, -230, 260, 260); ctx.globalAlpha = 1;
  }
  ctx.rotate(lean); ctx.translate(0, bob + crouch);
  // Lit side: toward the giant lantern in world space, mapped to local space.
  const litLocal = (LANTERN_X > f.x ? 1 : -1) * dir;
  const dark = def.dark || shade(def.color, 0.55), pants = shade(def.color, 0.45), skin = def.skin;

  // ---- legs, posed by state + walkPhase.
  const hipY = -102;
  if (state === 'jump') { // tucked legs
    limb(ctx, -6, hipY, -22, -58, -8, -34, pants, 15); limb(ctx, 6, hipY, 24, -60, 34, -30, shade(pants, 1.25), 15);
    disc(ctx, -8, -32, 8, dark); disc(ctx, 34, -28, 8, dark);
  } else if (state === 'attack' && f.move && f.move.key === 'heavy') { // wide lunge
    limb(ctx, -6, hipY, -34, -6, -52, 0, pants, 15); limb(ctx, 6, hipY, 30, -22, 46, 0, shade(pants, 1.25), 15);
  } else {
    const fwd = state === 'walk' ? legSwing : (state === 'idle' ? 6 : 10);
    const back = state === 'walk' ? -legSwing : -12;
    limb(ctx, -6, hipY, back - 6, -52, back, 0, pants, 15);
    limb(ctx, 6, hipY, fwd + 4, -52, fwd + 10, 0, shade(pants, 1.25), 15);
    disc(ctx, back, -2, 9, dark); disc(ctx, fwd + 10, -2, 9, dark);
  }

  // ---- torso: tunic, dark shaded side + lit side (Route B), sash, rim light.
  ctx.beginPath(); ctx.moveTo(-30, -118); ctx.lineTo(30, -118); ctx.lineTo(24, -44); ctx.lineTo(-24, -44); ctx.closePath();
  ctx.fillStyle = def.color; ctx.fill();
  ctx.beginPath(); // dark half, away from the lantern
  if (litLocal > 0) { ctx.moveTo(-30, -118); ctx.lineTo(0, -118); ctx.lineTo(0, -44); ctx.lineTo(-24, -44); }
  else { ctx.moveTo(0, -118); ctx.lineTo(30, -118); ctx.lineTo(24, -44); ctx.lineTo(0, -44); }
  ctx.closePath(); ctx.fillStyle = shade(def.color, 0.55); ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
  ctx.beginPath(); // pale warm wash on the lantern side
  if (litLocal > 0) { ctx.moveTo(8, -118); ctx.lineTo(30, -118); ctx.lineTo(24, -44); ctx.lineTo(8, -44); }
  else { ctx.moveTo(-30, -118); ctx.lineTo(-8, -118); ctx.lineTo(-8, -44); ctx.lineTo(-24, -44); }
  ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 1;
  disc(ctx, 0, -92, 7, def.accent); // chest emblem
  ctx.fillStyle = def.accent; ctx.fillRect(-26, -52, 52, 12); // belt / sash
  disc(ctx, 14, -46, 7, shade(def.accent, 0.7));
  ctx.strokeStyle = def.accent; ctx.lineWidth = 3; // rim light, lantern-facing edge
  ctx.beginPath(); ctx.moveTo(litLocal > 0 ? 29 : -29, -116); ctx.lineTo(litLocal > 0 ? 23 : -23, -46); ctx.stroke();

  // ---- head: skin, headband, hair. Bara: ember band + topknot. Tirta: teal band + long hair.
  const hx = 8, hy = -146;
  if (def.id === 'tirta') {
    ctx.fillStyle = '#12233a';
    ctx.beginPath(); ctx.moveTo(hx - 12, hy - 8);
    ctx.quadraticCurveTo(hx - 34, hy - 40, hx - 30, hy + 6);
    ctx.quadraticCurveTo(hx - 22, hy + 34, hx - 12, hy + 30);
    ctx.quadraticCurveTo(hx - 16, hy, hx - 12, hy - 8); ctx.closePath(); ctx.fill();
    disc(ctx, hx - 18, hy - 6, 4, PALETTE.teal); // hair tie
  }
  disc(ctx, hx, hy, 21, skin);
  ctx.strokeStyle = def.id === 'bara' ? '#e63946' : PALETTE.teal; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(hx - 19, hy - 8); ctx.lineTo(hx + 19, hy - 8); ctx.stroke();
  const flut = Math.sin(now * 5 + f.x) * 4; // fluttering headband tails
  limb(ctx, hx - 18, hy - 6, hx - 32, hy - 2 + flut, hx - 40, hy + 6 + flut, def.id === 'bara' ? '#e63946' : PALETTE.teal, 5);
  if (def.id === 'bara') { disc(ctx, hx + 2, hy - 24, 8, '#2b1a12'); disc(ctx, hx + 2, hy - 24, 3, PALETTE.gold); } // topknot + pin
  disc(ctx, hx + 10, hy - 2, 2.6, '#14121e'); // eye + brow
  ctx.strokeStyle = '#14121e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(hx + 4, hy - 9); ctx.lineTo(hx + 15, hy - 7); ctx.stroke();
  ctx.strokeStyle = def.accent; ctx.lineWidth = 2.5; // rim light on the head
  ctx.beginPath(); ctx.arc(hx, hy, 21, litLocal > 0 ? -1.1 : Math.PI - 1.9, litLocal > 0 ? 1.1 : Math.PI + 0.4); ctx.stroke();

  // ---- arms, posed by state. Front arm = facing side.
  const shF = [16, -108], shB = [-14, -108];
  if (state === 'attack' && f.move) drawAttackArms(ctx, f, shF, shB, skin, now);
  else if (state === 'block') { // forearms crossed + translucent shield arc
    limb(ctx, shF[0], shF[1], 34, -84, 22, -118, skin, 12);
    limb(ctx, shB[0], shB[1], 30, -92, 14, -124, shade(skin, 0.8), 12);
    disc(ctx, 22, -118, 8, skin); disc(ctx, 14, -124, 8, shade(skin, 0.8));
    ctx.strokeStyle = 'rgba(127,231,220,0.75)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(34, -100, 34, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = 'rgba(127,231,220,0.12)';
    ctx.beginPath(); ctx.arc(34, -100, 34, -1.2, 1.2); ctx.closePath(); ctx.fill();
  } else if (state === 'hit') { // arms flung back
    limb(ctx, shF[0], shF[1], -6, -128, -22, -138, skin, 12);
    limb(ctx, shB[0], shB[1], -28, -118, -40, -104, shade(skin, 0.8), 12);
  } else if (state === 'win') { // one arm raised, other on hip
    limb(ctx, shF[0], shF[1], 26, -140, 30, -172, skin, 12); disc(ctx, 30, -174, 9, skin);
    limb(ctx, shB[0], shB[1], -4, -84, -20, -58, shade(skin, 0.8), 12); disc(ctx, -20, -56, 8, shade(skin, 0.8));
  } else if (state === 'jump') {
    limb(ctx, shF[0], shF[1], 34, -96, 44, -76, skin, 12);
    limb(ctx, shB[0], shB[1], -30, -100, -40, -78, shade(skin, 0.8), 12);
  } else { // idle guard (bobbing) / walk swing (arms opposite legs)
    const swing = state === 'walk' ? Math.sin(f.walkPhase || 0) * 12 : 0;
    const gb = state === 'idle' ? Math.sin(now * 3 + f.x) * 2 : 0;
    limb(ctx, shF[0], shF[1], 30, -88 + swing, 24, -108 + gb, skin, 12); disc(ctx, 24, -108 + gb, 8, skin);
    limb(ctx, shB[0], shB[1], -2, -86 - swing, -12, -104 + gb, shade(skin, 0.8), 12); disc(ctx, -12, -104 + gb, 8, shade(skin, 0.8));
  }

  if (def.id === 'tirta') drawSpear(ctx, f, now); // long spear, angled at rest
  if (def.id === 'bara' && state === 'attack' && f.move) { // ember-glowing fists
    const g = ctx.createRadialGradient(52, -102, 2, 52, -102, 30);
    g.addColorStop(0, 'rgba(255,150,40,0.85)'); g.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = g; ctx.fillRect(22, -132, 60, 60);
  }
  if (state === 'attack' && moveActive(f)) { // motion streak arc
    ctx.strokeStyle = f.move.key === 'special' ? 'rgba(255,197,61,0.7)' : 'rgba(255,243,214,0.55)';
    ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(30, -100, 62, -1.4, 0.9); ctx.stroke();
  }
  ctx.restore();
}

// Attack arms: light = lead arm extended, heavy = both arms up in an arc,
// special = both arms thrust forward. Bara's fists glow ember when extended.
function drawAttackArms(ctx, f, shF, shB, skin, now) {
  const key = f.move.key, active = moveActive(f), reach = active ? 66 : 52;
  const glowAt = (x, y, r) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,170,60,0.9)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  if (key === 'light') {
    limb(ctx, shF[0], shF[1], 40, -104, reach, -100, skin, 13); disc(ctx, reach, -100, 10, skin);
    limb(ctx, shB[0], shB[1], 6, -86, -8, -100, shade(skin, 0.8), 12); disc(ctx, -8, -100, 8, shade(skin, 0.8));
    if (f.def.id === 'bara') glowAt(reach, -100, 26);
  } else if (key === 'heavy') {
    limb(ctx, shF[0], shF[1], 30, -138, 22, -176, skin, 13); disc(ctx, 22, -178, 10, skin);
    limb(ctx, shB[0], shB[1], 2, -136, -12, -168, shade(skin, 0.8), 13); disc(ctx, -12, -170, 10, shade(skin, 0.8));
    if (f.def.id === 'bara') glowAt(22, -178, 28);
  } else { // special: both arms forward, palms out, glowing hands
    limb(ctx, shF[0], shF[1], 44, -108, 62, -104, skin, 13);
    limb(ctx, shB[0], shB[1], 40, -96, 58, -88, shade(skin, 0.8), 13);
    disc(ctx, 64, -104, 9, skin); disc(ctx, 60, -88, 9, shade(skin, 0.8));
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now * 16);
    disc(ctx, 74, -96, 14, f.def.accent); ctx.globalAlpha = 1;
  }
}

// Tirta's spear: angled at rest, level thrust (light), low sweep (heavy).
function drawSpear(ctx, f, now) {
  const state = f.state || 'idle', key = f.move ? f.move.key : null;
  const head = (x, y, dx, dy) => { // spear head: pale blade + teal socket
    ctx.fillStyle = '#dfe9f5';
    ctx.beginPath(); ctx.moveTo(x + dx * 26, y + dy * 26);
    ctx.lineTo(x - dy * 9, y + dx * 9); ctx.lineTo(x + dy * 9, y - dx * 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath(); ctx.moveTo(x + dx * 12, y + dy * 12);
    ctx.lineTo(x - dy * 5, y + dx * 5); ctx.lineTo(x + dy * 5, y - dx * 5); ctx.closePath(); ctx.fill();
  };
  ctx.lineCap = 'round';
  if (state === 'attack' && key === 'light') {
    limb(ctx, 20, -100, 90, -100, 128, -100, '#8a6a3f', 5); head(128, -100, 1, 0);
  } else if (state === 'attack' && key === 'heavy') {
    limb(ctx, 10, -70, 80, -46, 118, -30, '#8a6a3f', 5); head(118, -30, 0.9, 0.45);
  } else if (state === 'attack' && key === 'special') {
    limb(ctx, 20, -100, 84, -104, 112, -104, '#8a6a3f', 5); head(112, -104, 1, 0);
  } else { // at rest: butt near the hip, head up-forward, gentle sway
    const sway = Math.sin(now * 1.8 + f.x) * 3;
    limb(ctx, 6, -40, 34, -110, 56 + sway, -168, '#8a6a3f', 5); head(56 + sway, -168, 0.45, -0.9);
    disc(ctx, 30, -100, 7, f.def.skin); // grip hand on the shaft
  }
}

// Lying figure for 'down' / 'ko', with circling stars when KO'd.
function drawLying(ctx, f, now, s) {
  const def = f.def, dir = f.facing >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(f.x, f.y - 14 * s); ctx.scale(dir * s, s);
  ctx.fillStyle = shade(def.color, 0.45); ctx.fillRect(-78, -14, 62, 26); // legs
  ctx.fillStyle = def.color; ctx.fillRect(-18, -20, 62, 34); // torso
  ctx.fillStyle = shade(def.color, 0.55); ctx.fillRect(-18, -20, 16, 34); // dark side
  ctx.fillStyle = def.accent; ctx.fillRect(2, -20, 10, 34); // sash
  disc(ctx, 58, -4, 19, def.skin); // head
  ctx.strokeStyle = def.id === 'bara' ? '#e63946' : PALETTE.teal; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(42, -12); ctx.lineTo(72, -12); ctx.stroke(); // headband
  ctx.strokeStyle = '#14121e'; ctx.lineWidth = 2; // closed eye
  ctx.beginPath(); ctx.moveTo(56, -6); ctx.lineTo(64, -6); ctx.stroke();
  limb(ctx, 10, -6, -18, -26, -34, -30, def.skin, 11); // sprawled arms
  limb(ctx, 16, 6, -6, 26, -20, 30, shade(def.skin, 0.8), 11);
  if (f.state === 'ko') for (let i = 0; i < 3; i++) { // circling stars
    const a = now * 3 + (i * Math.PI * 2) / 3;
    drawStar(ctx, 58 + Math.cos(a) * 32, -18 + Math.sin(a) * 16, 7, PALETTE.gold);
  }
  ctx.restore();
}
function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5, b = a + Math.PI / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(b) * r * 0.45, y + Math.sin(b) * r * 0.45);
  }
  ctx.closePath(); ctx.fill();
}
// ------------------------------------------------------------- projectiles
function drawProjectiles(ctx, projectiles, now) {
  for (const p of projectiles) {
    if (!p.active) continue;
    const dir = p.vx >= 0 ? 1 : -1;
    for (let k = 1; k <= 3; k++) { // trailing wisps behind the wave
      ctx.globalAlpha = 0.35 - k * 0.09;
      disc(ctx, p.x - dir * k * 26, p.y + Math.sin(now * 9 + k) * 6, 14 - k * 3, PALETTE.teal);
    }
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 56);
    g.addColorStop(0, 'rgba(46,196,182,0.7)'); g.addColorStop(1, 'rgba(46,196,182,0)');
    ctx.fillStyle = g; ctx.fillRect(p.x - 56, p.y - 56, 112, 112);
    ctx.fillStyle = PALETTE.teal; // teal glowing crescent
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 34, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8fff6';
    ctx.beginPath(); ctx.ellipse(p.x + dir * 8, p.y - 2, 24, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath(); ctx.ellipse(p.x - dir * 12, p.y + 4, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
    disc(ctx, p.x - dir * 20, p.y - 16, 4, '#eafffb'); // crest foam
    disc(ctx, p.x + dir * 6, p.y + 16, 3, '#eafffb');
  }
  ctx.globalAlpha = 1;
}
// ------------------------------------------------------- particles + floats
function drawParticles(ctx, particles) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; // additive-ish glow
  for (const p of particles) {
    const age = clamp((p.t || 0) / (p.life || 1), 0, 1);
    ctx.globalAlpha = (1 - age) * 0.9;
    disc(ctx, p.x, p.y, (p.size || 4) * (1 - age * 0.5), p.color || PALETTE.gold);
  }
  ctx.restore();
}
function drawFloats(ctx, floats) {
  for (const fl of floats) {
    const age = clamp((fl.t || 0) / (fl.life || 1), 0, 1);
    ctx.globalAlpha = 1 - age;
    text(ctx, fl.text, fl.x, fl.y - (fl.t || 0) * 46, 'bold 26px Arial, sans-serif', fl.color || PALETTE.cream, 'center', 5);
  }
  ctx.globalAlpha = 1;
}
// ---------------------------------------------------------------------- HUD
function drawHud(ctx, world) {
  const fighters = world.fighters || [];
  if (fighters.length < 2) return;
  const [f1, f2] = fighters, barY = 26, barH = 26, barW = 500;
  // Names above the bars, 28px bold; round-win pips under each name.
  text(ctx, f1.def.name, 44, barY - 2, 'bold 28px Arial, sans-serif', PALETTE.cream, 'left', 6);
  text(ctx, f2.def.name, 1236, barY - 2, 'bold 28px Arial, sans-serif', PALETTE.cream, 'right', 6);
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    disc(ctx, 58 + i * 26, barY + barH + 16, 8, i < f1.roundsWon ? PALETTE.gold : 'rgba(255,243,214,0.25)');
    disc(ctx, 1222 - i * 26, barY + barH + 16, 8, i < f2.roundsWon ? PALETTE.gold : 'rgba(255,243,214,0.25)');
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(58 + i * 26, barY + barH + 16, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(1222 - i * 26, barY + barH + 16, 8, 0, Math.PI * 2); ctx.stroke();
  }
  // Health bars: ember (left) / teal (right), angled ends, dark backing, white border.
  drawHealthBar(ctx, 44, barY + 30, barW, barH, f1.hp / MAX_HP, PALETTE.ember, PALETTE.gold, 1);
  drawHealthBar(ctx, 1236 - barW, barY + 30, barW, barH, f2.hp / MAX_HP, PALETTE.teal, '#7fe7dc', -1);
  // Timer plaque, centre top: 64px cream, red under 10s.
  const secs = Math.max(0, Math.ceil(world.timer != null ? world.timer : TIMER_SECONDS));
  const low = secs <= 10;
  ctx.fillStyle = 'rgba(10,12,26,0.85)'; rr(ctx, 590, 14, 100, 78, 10); ctx.fill();
  ctx.strokeStyle = low ? PALETTE.red : PALETTE.gold; ctx.lineWidth = 3;
  rr(ctx, 590, 14, 100, 78, 10); ctx.stroke();
  text(ctx, String(secs), 640, 54, 'bold 64px Arial, sans-serif', low ? PALETTE.red : PALETTE.cream, 'center', 7);
  text(ctx, 'RONDE ' + (world.round || 1), 640, 108, 'bold 20px Arial, sans-serif', PALETTE.gold, 'center', 5);
  // Spirit meters, bottom corners, labelled SEMANGAT.
  drawMeter(ctx, 44, 664, f1, PALETTE.ember);
  drawMeter(ctx, 1236 - 280, 664, f2, PALETTE.teal);
}

// One health bar. dir=1 drains from the right (left player), -1 from the left.
function drawHealthBar(ctx, x, y, w, h, frac, c1, c2, dir) {
  const f = clamp(frac, 0, 1), slant = 14;
  const path = () => {
    ctx.beginPath();
    if (dir === 1) { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - slant, y + h); ctx.lineTo(x, y + h); }
    else { ctx.moveTo(x + slant, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); }
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(10,12,26,0.85)'; path(); ctx.fill(); // backing
  ctx.save(); path(); ctx.clip(); // fill, clipped to the backing shape
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (dir === 1) { grad.addColorStop(0, c1); grad.addColorStop(1, c2); }
  else { grad.addColorStop(0, c2); grad.addColorStop(1, c1); }
  ctx.fillStyle = grad;
  if (dir === 1) ctx.fillRect(x, y, w * f, h); else ctx.fillRect(x + w * (1 - f), y, w * f, h);
  if (f < 0.25) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y, w, 3); } // low-HP pulse
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,243,214,0.9)'; ctx.lineWidth = 2.5; path(); ctx.stroke(); // white border
}

function drawMeter(ctx, x, y, f, color) {
  const w = 280, h = 16, frac = clamp((f.meter || 0) / MAX_METER, 0, 1), ready = (f.meter || 0) >= 50;
  text(ctx, 'SEMANGAT', x, y - 12, 'bold 18px Arial, sans-serif', PALETTE.cream, 'left', 4);
  if (ready) text(ctx, 'SIAP!', x + w, y - 12, 'bold 20px Arial, sans-serif', PALETTE.gold, 'right', 5);
  ctx.fillStyle = 'rgba(10,12,26,0.85)'; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,0.7)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 8); ctx.stroke();
  if (frac > 0) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, ready ? PALETTE.gold : color);
    grad.addColorStop(1, ready ? '#ffe9a8' : shade(color, 1.4));
    ctx.fillStyle = grad; ctx.save();
    rr(ctx, x + 2, y + 2, Math.max(0, (w - 4) * frac), h - 4, 6); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,243,214,0.8)'; ctx.fillRect(x + w / 2 - 1, y - 2, 2, h + 4); // "50" tick
}
// ------------------------------------------------------------------ banners
function fighterName(world, ref) { // ref may be a fighter object or an id string
  if (!ref) return '';
  if (typeof ref === 'string') {
    const found = (world.fighters || []).find((f) => f.def && f.def.id === ref);
    return found ? found.def.name : ref.toUpperCase();
  }
  return ref.def && ref.def.name ? ref.def.name : '';
}

function drawBanner(ctx, world, now) {
  const phase = world.phase, blink = Math.sin(now * 4) > -0.2;
  if (phase === 'title') {
    ctx.fillStyle = 'rgba(10,12,30,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h); // veil over the demo fight
    text(ctx, 'EMBER CLASH', 640, 210, 'bold 110px Arial, sans-serif', PALETTE.cream, 'center', 10);
    text(ctx, 'DUEL OF THE LANTERN SMITHS', 640, 300, 'bold 30px Arial, sans-serif', PALETTE.gold, 'center', 6);
    text(ctx, '2 PEMAIN  ·  3 RONDE  ·  60 DETIK', 640, 340, 'bold 26px Arial, sans-serif', PALETTE.cream, 'center', 5);
    if (blink) text(ctx, 'TEKAN ENTER UNTUK BERTARUNG', 640, 420, 'bold 26px Arial, sans-serif', PALETTE.cream, 'center', 6);
    text(ctx, 'P1: A/D gerak  ·  W lompat  ·  S blok  ·  F/G/H serang', 640, 500, 'bold 20px Arial, sans-serif', PALETTE.cream, 'center', 4);
    text(ctx, 'P2: ←/→ gerak  ·  ↑ lompat  ·  ↓ blok  ·  , . / serang', 640, 532, 'bold 20px Arial, sans-serif', PALETTE.cream, 'center', 4);
    text(ctx, 'MODE DEMO: AI vs AI', 640, 600, 'bold 20px Arial, sans-serif', PALETTE.teal, 'center', 4);
    return;
  }
  if (phase === 'intro') {
    text(ctx, 'RONDE ' + (world.round || 1), 640, 280, 'bold 96px Arial, sans-serif', PALETTE.cream, 'center', 9);
    const names = (world.fighters || []).map((f) => f.def.name).join('  VS  ');
    if (names) text(ctx, names, 640, 370, 'bold 36px Arial, sans-serif', PALETTE.gold, 'center', 6);
    const epithets = (world.fighters || []).map((f) => f.def.epithet || '').filter(Boolean).join('  ·  ');
    if (epithets) text(ctx, epithets, 640, 412, 'bold 22px Arial, sans-serif', PALETTE.cream, 'center', 4);
    return;
  }
  if (phase === 'roundEnd') {
    if (world.drawRound) text(ctx, 'SERI!', 640, 280, 'bold 110px Arial, sans-serif', PALETTE.cream, 'center', 9);
    else if (world.roundWinner || world.winner) text(ctx, 'K.O.!', 640, 280, 'bold 120px Arial, sans-serif', PALETTE.red, 'center', 10);
    else text(ctx, 'WAKTU HABIS!', 640, 280, 'bold 80px Arial, sans-serif', PALETTE.gold, 'center', 9);
    const wName = fighterName(world, world.roundWinner || world.winner);
    if (world.drawRound) text(ctx, 'TIDAK ADA YANG MENANG', 640, 380, 'bold 32px Arial, sans-serif', PALETTE.cream, 'center', 6);
    else if (wName) text(ctx, wName + ' MEMENANGKAN RONDE', 640, 380, 'bold 32px Arial, sans-serif', PALETTE.cream, 'center', 6);
    return;
  }
  if (phase === 'matchEnd') {
    const wName = fighterName(world, world.winner);
    text(ctx, wName ? wName + ' MENANG!' : 'PERTARUNGAN SELESAI!', 640, 300, 'bold 100px Arial, sans-serif', PALETTE.gold, 'center', 10);
    if (blink) text(ctx, 'TEKAN R UNTUK TANDING ULANG', 640, 400, 'bold 28px Arial, sans-serif', PALETTE.cream, 'center', 6);
    return;
  }
  // phase 'fight': no banner — the fight itself is the picture.
}

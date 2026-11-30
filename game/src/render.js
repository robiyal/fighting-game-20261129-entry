// EMBER CLASH — render.js (V3 "DUEL SINEMATIK")
// Draws everything, every frame, from the world object. No external assets,
// no DOM, no Math.random — all sway/glow is driven by `now` (seconds), so
// the picture is deterministic for a given moment. Route B depth pass:
// every object has a lit side (toward the giant lantern, top-right) and a
// dark side. Readable at 300px: big shapes, high contrast, huge banners
// with dark outlines on all text.
//
// V3 — the fighters ARE silhouettes: solid near-black bodies + a
// fighter-coloured backlight glow + rim light on the lantern-facing edge,
// headband, sash and weapon glint as the only colour on the body. One
// rendering path for live play and for every staged shot — the game is a
// sequence of poster frames, and every frame still reads as a fighting
// game being played (HUD, timer, meters, real poses, real hit reactions).
// V2's poster-only cover (fixed silhouettes, no hit landing) is GONE:
// the cover is now a real impact frame frozen in hitstop, and every clean
// hit raises an impact frame of its own — speed lines + burst + one
// onomatopoeia word ("BRAK!" / "DUAR!" / "KRAK!" / "PERFECT!") at the real
// impact point (world.impactFx, set in world.js resolveAttack).
// Contract (config.js): VIEW, PALETTE, MAX_HP, MAX_METER, ROUNDS_TO_WIN,
// TIMER_SECONDS. World: phase, phaseT, round, timer, fighters, particles,
// floats, projectiles, shake, winner, roundWinner, drawRound, impactFx.
// Fighter: def, x, y (feet), facing, hp, meter, roundsWon, state, t, move,
// walkPhase.
import { VIEW, PALETTE, MAX_HP, MAX_METER, ROUNDS_TO_WIN, TIMER_SECONDS } from './config.js';

// Named light source: the giant paper lantern (lampion raksasa), top-right.
const LANTERN_X = 1095, LANTERN_Y = 118, HORIZON = '#3a1f3d';
// V3 silhouette ink: near-black, never pure black (keeps the rim + glow
// readable against the dark stage).
const SIL = '#0b0e1f';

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
  // V3 impact frame: speed lines live BEHIND the fighters (like the V2
  // poster), the burst + onomatopoeia live IN FRONT of them, over the
  // gap the hit opened between the two silhouettes.
  if (world.impactFx) drawImpactLines(ctx, world.impactFx);
  drawShadows(ctx, fighters);
  for (const f of fighters) drawFighter(ctx, f, now, world);
  drawProjectiles(ctx, world.projectiles || [], now);
  drawParticles(ctx, world.particles || []);
  if (world.impactFx) drawImpactBurst(ctx, world.impactFx);
  // PAKET R3: big callouts ("SEMANGAT MEMBARA") are suppressed while an
  // impact frame is live — the impact word owns the text band (BRAK! at
  // y~300), and the big float spawns at y~265, so the two stack into one
  // text block (found in the comeback cover, pass 1). The comeback is
  // still proven without it: burning aura behind both bodies + MEMBARA!
  // on both meters + near-empty HP bars. Small damage floats still draw.
  drawFloats(ctx, world.floats || [], world.impactFx);
  ctx.restore();
  // HUD + banners are never shaken, so they stay readable at 300px.
  if (world.phase !== 'title') drawHud(ctx, world, now);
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

// V3 — one silhouette body per fighter. The pose code is V2's, the ink is
// new: every body part is SIL, the only colour on the body is the rim
// light (fighter colour on the lantern-facing edge), the headband, the
// sash, and the weapon glint. A fighter-coloured backlight glow sits
// behind the body so the dark shape never melts into the dark stage —
// the glow is the edge that separates the two fighters at 300px, even
// when they stand close in a strike window.
function drawFighter(ctx, f, now, world) {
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

  // Backlight glow: the fighter's own colour haloing the silhouette.
  const bg = ctx.createRadialGradient(0, -100, 8, 0, -100, 160);
  bg.addColorStop(0, def.color); bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.30;
  ctx.fillStyle = bg; ctx.fillRect(-160, -260, 320, 320); ctx.globalAlpha = 1;
  // V3-fix — win light pool: a warm pool of light behind the WINNER so
  // the dark silhouette reads instantly at 300px in the win shot (V3's
  // winner was dark-on-dark in the middle). Render-only, 'win' state only.
  if (state === 'win') {
    const w = ctx.createRadialGradient(0, -110, 10, 0, -110, 230);
    w.addColorStop(0, 'rgba(255,214,90,0.55)');
    w.addColorStop(0.5, 'rgba(255,122,26,0.22)');
    w.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = w; ctx.fillRect(-230, -340, 460, 460);
  }
  // Special aura: pulsing glow in the fighter's colour behind the body.
  if (state === 'attack' && f.move && f.move.key === 'special') {
    const a = ctx.createRadialGradient(0, -100, 8, 0, -100, 130);
    a.addColorStop(0, def.color); a.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now * 14);
    ctx.fillStyle = a; ctx.fillRect(-130, -230, 260, 260); ctx.globalAlpha = 1;
  }
  // Comeback aura (V2): a burning fighter glows ember-red behind the
  // body, pulsing with `now` — the state change reads frozen in a still.
  if (f.isComeback && f.isComeback()) {
    const c = ctx.createRadialGradient(0, -100, 8, 0, -100, 150);
    c.addColorStop(0, 'rgba(255,90,20,0.75)');
    c.addColorStop(0.55, 'rgba(255,122,26,0.35)');
    c.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now * 11);
    ctx.fillStyle = c; ctx.fillRect(-150, -250, 300, 300); ctx.globalAlpha = 1;
  }
  ctx.rotate(lean); ctx.translate(0, bob + crouch);
  // Lit side: toward the giant lantern in world space, mapped to local space.
  const litLocal = (LANTERN_X > f.x ? 1 : -1) * dir;

  // ---- legs, posed by state + walkPhase (silhouette ink).
  const hipY = -102;
  if (state === 'jump') { // tucked legs
    limb(ctx, -6, hipY, -22, -58, -8, -34, SIL, 15); limb(ctx, 6, hipY, 24, -60, 34, -30, SIL, 15);
    disc(ctx, -8, -32, 8, SIL); disc(ctx, 34, -28, 8, SIL);
  } else if (state === 'attack' && f.move && f.move.key === 'heavy') { // wide lunge
    limb(ctx, -6, hipY, -34, -6, -52, 0, SIL, 15); limb(ctx, 6, hipY, 30, -22, 46, 0, SIL, 15);
  } else {
    const fwd = state === 'walk' ? legSwing : (state === 'idle' ? 6 : 10);
    const back = state === 'walk' ? -legSwing : -12;
    limb(ctx, -6, hipY, back - 6, -52, back, 0, SIL, 15);
    limb(ctx, 6, hipY, fwd + 4, -52, fwd + 10, 0, SIL, 15);
    disc(ctx, back, -2, 9, SIL); disc(ctx, fwd + 10, -2, 9, SIL);
  }

  // ---- torso: silhouette tunic, accent sash, chest emblem, rim light.
  ctx.beginPath(); ctx.moveTo(-30, -118); ctx.lineTo(30, -118); ctx.lineTo(24, -44); ctx.lineTo(-24, -44); ctx.closePath();
  ctx.fillStyle = SIL; ctx.fill();
  disc(ctx, 0, -92, 7, def.accent); // chest emblem
  ctx.fillStyle = def.accent; ctx.fillRect(-26, -52, 52, 12); // belt / sash
  disc(ctx, 14, -46, 7, shade(def.accent, 0.7));
  ctx.strokeStyle = def.accent; ctx.lineWidth = 3; // rim light, lantern-facing edge
  ctx.beginPath(); ctx.moveTo(litLocal > 0 ? 29 : -29, -116); ctx.lineTo(litLocal > 0 ? 23 : -23, -46); ctx.stroke();

  // ---- head: silhouette, headband, hair. Bara: ember band + topknot. Tirta: teal band + long hair.
  const hx = 8, hy = -146;
  if (def.id === 'tirta') {
    ctx.fillStyle = SIL;
    ctx.beginPath(); ctx.moveTo(hx - 12, hy - 8);
    ctx.quadraticCurveTo(hx - 34, hy - 40, hx - 30, hy + 6);
    ctx.quadraticCurveTo(hx - 22, hy + 34, hx - 12, hy + 30);
    ctx.quadraticCurveTo(hx - 16, hy, hx - 12, hy - 8); ctx.closePath(); ctx.fill();
    disc(ctx, hx - 18, hy - 6, 4, PALETTE.teal); // hair tie
  }
  disc(ctx, hx, hy, 21, SIL);
  ctx.strokeStyle = def.id === 'bara' ? '#e63946' : PALETTE.teal; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(hx - 19, hy - 8); ctx.lineTo(hx + 19, hy - 8); ctx.stroke();
  const flut = Math.sin(now * 5 + f.x) * 4; // fluttering headband tails
  limb(ctx, hx - 18, hy - 6, hx - 32, hy - 2 + flut, hx - 40, hy + 6 + flut, def.id === 'bara' ? '#e63946' : PALETTE.teal, 5);
  if (def.id === 'bara') { disc(ctx, hx + 2, hy - 24, 8, SIL); disc(ctx, hx + 2, hy - 24, 3, PALETTE.gold); } // topknot + pin
  ctx.strokeStyle = def.accent; ctx.lineWidth = 2.5; // rim light on the head
  ctx.beginPath(); ctx.arc(hx, hy, 21, litLocal > 0 ? -1.1 : Math.PI - 1.9, litLocal > 0 ? 1.1 : Math.PI + 0.4); ctx.stroke();

  // ---- arms, posed by state. Front arm = facing side.
  const shF = [16, -108], shB = [-14, -108];
  if (state === 'attack' && f.move) drawAttackArms(ctx, f, shF, shB, now);
  else if (state === 'block') { // forearms crossed + translucent shield arc
    limb(ctx, shF[0], shF[1], 34, -84, 22, -118, SIL, 12);
    limb(ctx, shB[0], shB[1], 30, -92, 14, -124, SIL, 12);
    disc(ctx, 22, -118, 8, SIL); disc(ctx, 14, -124, 8, SIL);
    ctx.strokeStyle = 'rgba(127,231,220,0.75)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(34, -100, 34, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = 'rgba(127,231,220,0.12)';
    ctx.beginPath(); ctx.arc(34, -100, 34, -1.2, 1.2); ctx.closePath(); ctx.fill();
  } else if (state === 'hit') { // arms flung back
    limb(ctx, shF[0], shF[1], -6, -128, -22, -138, SIL, 12);
    limb(ctx, shB[0], shB[1], -28, -118, -40, -104, SIL, 12);
  } else if (state === 'win') { // one arm raised, other on hip
    limb(ctx, shF[0], shF[1], 26, -140, 30, -172, SIL, 12); disc(ctx, 30, -174, 9, SIL);
    limb(ctx, shB[0], shB[1], -4, -84, -20, -58, SIL, 12); disc(ctx, -20, -56, 8, SIL);
  } else if (state === 'jump') {
    limb(ctx, shF[0], shF[1], 34, -96, 44, -76, SIL, 12);
    limb(ctx, shB[0], shB[1], -30, -100, -40, -78, SIL, 12);
  } else { // idle guard (bobbing) / walk swing (arms opposite legs)
    const swing = state === 'walk' ? Math.sin(f.walkPhase || 0) * 12 : 0;
    const gb = state === 'idle' ? Math.sin(now * 3 + f.x) * 2 : 0;
    limb(ctx, shF[0], shF[1], 30, -88 + swing, 24, -108 + gb, SIL, 12); disc(ctx, 24, -108 + gb, 8, SIL);
    limb(ctx, shB[0], shB[1], -2, -86 - swing, -12, -104 + gb, SIL, 12); disc(ctx, -12, -104 + gb, 8, SIL);
  }

  if (def.id === 'tirta') drawSpear(ctx, f, now, world); // long spear, angled at rest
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

// Attack arms (silhouette): light = lead arm extended, heavy = both arms
// up in an arc, special = both arms thrust forward. Bara's fists glow
// ember when extended.
function drawAttackArms(ctx, f, shF, shB, now) {
  const key = f.move.key, active = moveActive(f), reach = active ? 66 : 52;
  const glowAt = (x, y, r) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,170,60,0.9)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  if (key === 'light') {
    limb(ctx, shF[0], shF[1], 40, -104, reach, -100, SIL, 13); disc(ctx, reach, -100, 10, SIL);
    limb(ctx, shB[0], shB[1], 6, -86, -8, -100, SIL, 12); disc(ctx, -8, -100, 8, SIL);
    if (f.def.id === 'bara') glowAt(reach, -100, 26);
  } else if (key === 'heavy') {
    limb(ctx, shF[0], shF[1], 30, -138, 22, -176, SIL, 13); disc(ctx, 22, -178, 10, SIL);
    limb(ctx, shB[0], shB[1], 2, -136, -12, -168, SIL, 13); disc(ctx, -12, -170, 10, SIL);
    if (f.def.id === 'bara') glowAt(22, -178, 28);
  } else { // special: both arms forward, palms out, glowing hands
    limb(ctx, shF[0], shF[1], 44, -108, 62, -104, SIL, 13);
    limb(ctx, shB[0], shB[1], 40, -96, 58, -88, SIL, 13);
    disc(ctx, 64, -104, 9, SIL); disc(ctx, 60, -88, 9, SIL);
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now * 16);
    disc(ctx, 74, -96, 14, f.def.accent); ctx.globalAlpha = 1;
  }
}

// Tirta's spear — BOLD R3 FIX (iyal, 30 Nov 11:55 WIB): the shaft kept
// vanishing at 300px (dark ink on dark night) through shaft 5 -> 8 ->
// 12 + gold rim + glints — only the blade read. Root cause is VALUE, not
// width: a black shaft on a black-blue night has ~zero separation at any
// width. Fix: the spear STOPS being silhouette-black. It is the one
// object that catches the lantern light — warm bronze body (#c98a2e,
// 14px) + bright gold core (#ffd166, 5px) + soft spirit halo (gold,
// 26px, alpha 0.16) along its whole length. The FIGHTERS stay black
// silhouettes; only the weapon is lit, like the lanterns themselves —
// so this extends the scene's light logic instead of breaking the
// bible. At 300px the shaft now reads as a warm glowing diagonal
// (body ~3.3px + halo ~6px), and the blade + glints anchor the tip.
// thrust is dynamic: its tip lands exactly on the real impact point
// (world.impactFx, owner = this fighter) when a hit of hers is live —
// the spear visibly spans the whole gap to the defender. No live impact
// of hers → the tip sits at the mechanical reach (local 115). The tip
// local coordinates are computed from the world impact point (dir +
// scale); lean/bob shift them by a few px, far less than the burst.
function drawSpear(ctx, f, now, world) {
  const state = f.state || 'idle', key = f.move ? f.move.key : null;
  const dir = f.facing >= 0 ? 1 : -1;
  // Lit side in local coords (same formula as drawFighter): the giant
  // lantern is top-right, so the rim sits on the lantern-facing edge.
  const litLocal = (LANTERN_X > f.x ? 1 : -1) * dir;
  // PAKET R3 — gold rim on the lantern side of the shaft: the dark shaft
  // vanishes at 300px (dark ink on dark night), but a warm 2.5px gold
  // line reads as the weapon's line. Same rim language as the torso/head.
  const shaftRim = (x1, y1, x2, y2) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len; // one perpendicular
    if (nx * litLocal < 0) { nx = -nx; ny = -ny; } // face the lantern
    if (nx === 0 && ny > 0) ny = -ny; // horizontal shaft: rim on top
    const ox = nx * 6, oy = ny * 6;
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1 + dx * 0.12 + ox, y1 + dy * 0.12 + oy);
    ctx.lineTo(x1 + dx * 0.88 + ox, y1 + dy * 0.88 + oy);
    ctx.stroke();
  };
  // PAKET R3 — second sparkle at 70% along the shaft: two bright points
  // (mid glint + tip glint) read as a LONG weapon at 300px.
  const midGlint = (x1, y1, x2, y2) => {
    const gx = x1 + (x2 - x1) * 0.7, gy = y1 + (y2 - y1) * 0.7;
    ctx.globalAlpha = 0.3; disc(ctx, gx, gy, 8, '#ffffff'); ctx.globalAlpha = 1;
    drawStar(ctx, gx, gy, 5, '#ffffff');
  };
  // BOLD R3 FIX — the shaft stack: halo + warm body + gold core, drawn
  // in that order so the glow sits behind the wood and the core sits on
  // top. Follows the same bent path as the old single SIL limb.
  const shaft = (x1, y1, x2, y2, x3, y3) => {
    limb(ctx, x1, y1, x2, y2, x3, y3, 'rgba(255,179,71,0.16)', 26);
    limb(ctx, x1, y1, x2, y2, x3, y3, '#c98a2e', 14);
    limb(ctx, x1, y1, x2, y2, x3, y3, '#ffd166', 5);
  };
  const head = (x, y, dx, dy) => { // spear head: near-white blade + teal socket
    ctx.fillStyle = '#f4faff';
    ctx.beginPath(); ctx.moveTo(x + dx * 52, y + dy * 52);
    ctx.lineTo(x - dy * 12, y + dx * 12); ctx.lineTo(x + dy * 12, y - dx * 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath(); ctx.moveTo(x + dx * 14, y + dy * 14);
    ctx.lineTo(x - dy * 6, y + dx * 6); ctx.lineTo(x + dy * 6, y - dx * 6); ctx.closePath(); ctx.fill();
  };
  ctx.lineCap = 'round';
  if (state === 'attack' && key === 'light') {
    let tipX = 128, tipY = -100;
    const fx = world && world.impactFx;
    if (fx && fx.owner === f) {
      const dir = f.facing >= 0 ? 1 : -1;
      const s = (f.def.height || 200) / 200;
      tipX = ((fx.x - f.x) * dir) / s;
      tipY = (fx.y - f.y) / s;
      tipX = Math.max(90, Math.min(190, tipX));
      tipY = Math.max(-170, Math.min(-40, tipY));
    }
    const len = Math.hypot(tipX - 20, tipY + 100) || 1;
    shaft(20, -100, (20 + tipX) / 2, (-100 + tipY) / 2, tipX, tipY);
    shaftRim(20, -100, tipX, tipY);
    head(tipX, tipY, (tipX - 20) / len, (tipY + 100) / len);
    midGlint(20, -100, tipX, tipY);
    ctx.globalAlpha = 0.35; disc(ctx, tipX + ((tipX - 20) / len) * 36, tipY + ((tipY + 100) / len) * 36, 16, '#ffffff'); ctx.globalAlpha = 1;
    drawStar(ctx, tipX + ((tipX - 20) / len) * 36, tipY + ((tipY + 100) / len) * 36, 10, '#ffffff');
  } else if (state === 'attack' && key === 'heavy') {
    shaft(10, -70, 80, -46, 118, -30); shaftRim(10, -70, 118, -30); head(118, -30, 0.9, 0.45); midGlint(10, -70, 118, -30);
  } else if (state === 'attack' && key === 'special') {
    shaft(20, -100, 84, -104, 112, -104); shaftRim(20, -100, 112, -104); head(112, -104, 1, 0); midGlint(20, -100, 112, -104);
  } else { // at rest: butt near the hip, head up-forward, gentle sway
    const sway = Math.sin(now * 1.8 + f.x) * 3;
    shaft(6, -40, 34, -110, 56 + sway, -168); shaftRim(6, -40, 56 + sway, -168); head(56 + sway, -168, 0.45, -0.9); midGlint(6, -40, 56 + sway, -168);
    disc(ctx, 30, -100, 7, SIL); // grip hand on the shaft
  }
}

// Lying figure for 'down' / 'ko' — a BODY, not a box (V2): two bent legs
// with feet, a tapered torso with a sash, two sprawled arms, a head with a
// headband and (when KO'd) circling stars. V3: the same body in silhouette
// ink + a rim stroke along the torso's top edge + a backlight glow, so the
// downed fighter still reads as a person at 300px, not a dark slab.
function drawLying(ctx, f, now, s) {
  const def = f.def, dir = f.facing >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(f.x, f.y - 14 * s); ctx.scale(dir * s, s);
  // Backlight glow behind the body.
  const bg = ctx.createRadialGradient(0, -6, 8, 0, -6, 120);
  bg.addColorStop(0, def.color); bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = bg; ctx.fillRect(-120, -126, 240, 240); ctx.globalAlpha = 1;
  // Legs: bent at the knee, feet apart — two legs, not one slab.
  limb(ctx, -12, -4, -46, -24, -74, -10, SIL, 16); // top leg
  limb(ctx, -8, 8, -38, 28, -66, 22, SIL, 16); // bottom leg
  disc(ctx, -78, -8, 9, SIL); // feet / shoes
  disc(ctx, -70, 24, 9, SIL);
  // Torso: tapered, chest high, waist low — with sash and rim light.
  ctx.beginPath();
  ctx.moveTo(-24, -22); ctx.lineTo(38, -26); ctx.lineTo(46, 6); ctx.lineTo(-18, 10);
  ctx.closePath(); ctx.fillStyle = SIL; ctx.fill();
  ctx.strokeStyle = def.accent; ctx.lineWidth = 3; // rim on the top edge
  ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(36, -26); ctx.stroke();
  ctx.fillStyle = def.accent; ctx.fillRect(6, -24, 9, 32); // sash
  disc(ctx, 30, -14, 6, def.accent); // chest emblem, visible on the body
  // Arms: one draped across the chest, one sprawled on the floor.
  limb(ctx, 30, -12, 8, -24, -10, -28, SIL, 11);
  disc(ctx, -12, -28, 8, SIL);
  limb(ctx, 28, 2, 4, 22, -16, 30, SIL, 11);
  disc(ctx, -18, 30, 8, SIL);
  // Head: clear of the torso, headband + topknot.
  if (def.id === 'tirta') { // long hair pooled on the floor behind the head
    ctx.fillStyle = SIL;
    ctx.beginPath(); ctx.ellipse(78, 2, 16, 9, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  disc(ctx, 60, -6, 20, SIL);
  ctx.strokeStyle = def.id === 'bara' ? '#e63946' : PALETTE.teal; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(44, -14); ctx.lineTo(74, -14); ctx.stroke();
  if (def.id === 'bara') { disc(ctx, 62, -28, 7, SIL); disc(ctx, 62, -28, 3, PALETTE.gold); }
  if (f.state === 'ko') for (let i = 0; i < 3; i++) { // circling stars
    const a = now * 3 + (i * Math.PI * 2) / 3;
    drawStar(ctx, 60 + Math.cos(a) * 32, -20 + Math.sin(a) * 16, 7, PALETTE.gold);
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
function drawFloats(ctx, floats, impactFx) {
  for (const fl of floats) {
    if (fl.big && impactFx) continue; // impact word owns the text band
    const age = clamp((fl.t || 0) / (fl.life || 1), 0, 1);
    ctx.globalAlpha = 1 - age;
    if (fl.big) {
      // Giant banner-style callout (V2): white type, thick dark outline,
      // gold glow behind — readable at 300px, never dark-on-dark. Long
      // text ("SEMANGAT MEMBARA") steps down a size so it keeps air at
      // the frame edges even with the x-clamp.
      const bx = clamp(fl.x, 340, 940), by = fl.y - (fl.t || 0) * 18;
      const size = fl.text.length > 10 ? 52 : 64;
      const g = ctx.createRadialGradient(bx, by, 8, bx, by, 160);
      g.addColorStop(0, 'rgba(255,197,61,0.5)'); g.addColorStop(1, 'rgba(255,197,61,0)');
      ctx.fillStyle = g; ctx.fillRect(bx - 160, by - 160, 320, 320);
      text(ctx, fl.text, bx, by, 'bold ' + size + 'px Arial, sans-serif', '#ffffff', 'center', 12);
    } else {
      text(ctx, fl.text, fl.x, fl.y - (fl.t || 0) * 46, 'bold 26px Arial, sans-serif', fl.color || PALETTE.cream, 'center', 5);
    }
  }
  ctx.globalAlpha = 1;
}
// ------------------------------------------------------------ impact frame
// V3 — the cinematic impact frame, drawn from world.impactFx (set by
// world.js on every clean hit / perfect block / KO). Speed lines radiate
// from the REAL impact point; the burst + star + onomatopoeia sit over the
// gap the hit opened. The word names the move (BRAK! light, DUAR! heavy,
// KRAK! special, KLANG! perfect block) — typography that PROVES a hit
// landed on a body, never typography instead of one. The text is pinned
// near the impact point (y 300..440), clear of the big-float band
// (PERFECT! lives at y<=250) and of the K.O.! banner (y~250).
function drawImpactLines(ctx, fx) {
  const age = clamp((fx.t || 0) / (fx.life || 1), 0, 1);
  const alpha = 1 - age;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const len = 100 + ((i * 61) % 150);
    const r0 = 90, r1 = r0 + len;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,197,61,' + (0.8 * alpha).toFixed(3) + ')' : 'rgba(255,243,214,' + (0.55 * alpha).toFixed(3) + ')';
    ctx.lineWidth = i % 3 === 0 ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(fx.x + Math.cos(a) * r0, fx.y + Math.sin(a) * r0 * 0.72);
    ctx.lineTo(fx.x + Math.cos(a) * r1, fx.y + Math.sin(a) * r1 * 0.72);
    ctx.stroke();
  }
  ctx.restore();
}
function drawImpactBurst(ctx, fx) {
  const age = clamp((fx.t || 0) / (fx.life || 1), 0, 1);
  const alpha = 1 - age;
  const g = ctx.createRadialGradient(fx.x, fx.y, 8, fx.x, fx.y, 170);
  g.addColorStop(0, 'rgba(255,214,90,' + (0.85 * alpha).toFixed(3) + ')');
  g.addColorStop(0.45, 'rgba(255,122,26,' + (0.4 * alpha).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(255,122,26,0)');
  ctx.fillStyle = g; ctx.fillRect(fx.x - 170, fx.y - 170, 340, 340);
  ctx.save(); ctx.globalAlpha = alpha;
  drawStar(ctx, fx.x, fx.y, 34, '#ffe9a8');
  drawStar(ctx, fx.x, fx.y, 20, '#ffffff');
  // The KO echo carries lines + burst only: the K.O.! banner already owns
  // the words in the win shot, and a third text layer (DUAR! + winner
  // line) stacked in the first 300px check.
  if (fx.kind !== 'ko') {
    const tx = clamp(fx.x, 220, 1060);
    const ty = clamp(fx.y - 110, 300, 440);
    text(ctx, fx.text, tx, ty, 'bold 84px Arial, sans-serif', fx.color || PALETTE.gold, 'center', 12);
  }
  ctx.restore();
}
// ---------------------------------------------------------------------- HUD
function drawHud(ctx, world, now) {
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
  drawMeter(ctx, 44, 664, f1, PALETTE.ember, now);
  drawMeter(ctx, 1236 - 280, 664, f2, PALETTE.teal, now);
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

function drawMeter(ctx, x, y, f, color, now) {
  const w = 280, h = 16, frac = clamp((f.meter || 0) / MAX_METER, 0, 1), ready = (f.meter || 0) >= 50;
  const burning = f.isComeback && f.isComeback();
  // V2: a burning fighter's meter is labelled MEMBARA! in red with a
  // pulsing red border — the comeback reads in the HUD, not just in the aura.
  text(ctx, burning ? 'MEMBARA!' : 'SEMANGAT', x, y - 12, 'bold 18px Arial, sans-serif', burning ? PALETTE.red : PALETTE.cream, 'left', 4);
  if (ready) text(ctx, 'SIAP!', x + w, y - 12, 'bold 20px Arial, sans-serif', PALETTE.gold, 'right', 5);
  ctx.fillStyle = 'rgba(10,12,26,0.85)'; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = burning ? PALETTE.red : 'rgba(255,243,214,0.7)';
  ctx.lineWidth = burning ? 3 : 2;
  if (burning) ctx.globalAlpha = 0.65 + 0.35 * Math.sin((now || 0) * 9);
  rr(ctx, x, y, w, h, 8); ctx.stroke(); ctx.globalAlpha = 1;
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
    text(ctx, 'P2: ←/→ gerak  ·  ↑ lompat  ·  ↓ blok  ·  , . / serang', 640, 532, 'bold 26px Arial, sans-serif', PALETTE.cream, 'center', 4);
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
    // V2: the banner and the winner line are 150px apart (was 100px) —
    // R1's win shot had the winner line crowding the "K.O.!" and a ghost
    // "K.O." float behind it (the float is gone too, see world.js).
    if (world.drawRound) text(ctx, 'SERI!', 640, 250, 'bold 110px Arial, sans-serif', PALETTE.cream, 'center', 9);
    else if (world.roundWinner || world.winner) text(ctx, 'K.O.!', 640, 250, 'bold 120px Arial, sans-serif', PALETTE.red, 'center', 10);
    else text(ctx, 'WAKTU HABIS!', 640, 250, 'bold 80px Arial, sans-serif', PALETTE.gold, 'center', 9);
    const wName = fighterName(world, world.roundWinner || world.winner);
    if (world.drawRound) text(ctx, 'TIDAK ADA YANG MENANG', 640, 400, 'bold 32px Arial, sans-serif', PALETTE.cream, 'center', 6);
    else if (wName) text(ctx, wName + ' MEMENANGKAN RONDE', 640, 400, 'bold 32px Arial, sans-serif', PALETTE.cream, 'center', 6);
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

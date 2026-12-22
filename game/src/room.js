// room.js — draws the whole vault in one frame: back wall, side walls,
// floor, and every object the player can touch. Canvas 1280x720; the HUD
// (title, three locks, timer, hint) rides on top, inventory and the
// message line along the bottom, so a screenshot shows the complete game.

import { ITEM_NAMES, locksOpen } from "./state.js";

export const W = 1280;
export const H = 720;

export const HOTSPOTS = [
  { id: "window", label: "Rain window", x: 228, y: 92, w: 186, h: 246 },
  { id: "books", label: "Keeper's books", x: 66, y: 176, w: 118, h: 196 },
  { id: "plant", label: "Fern", x: 74, y: 398, w: 84, h: 118 },
  { id: "painting", label: "Star painting", x: 498, y: 88, w: 292, h: 184 },
  { id: "clock", label: "Stopped clock", x: 842, y: 82, w: 108, h: 108 },
  { id: "telescope", label: "Telescope", x: 352, y: 348, w: 176, h: 148 },
  { id: "desk", label: "Dial-lock drawer", x: 128, y: 478, w: 322, h: 122 },
  { id: "orrery", label: "Brass orrery", x: 548, y: 402, w: 236, h: 186 },
  { id: "rug", label: "Worn rug", x: 452, y: 592, w: 376, h: 46 },
  { id: "cabinet", label: "Padlocked cabinet", x: 852, y: 298, w: 158, h: 262 },
  { id: "keypad", label: "Door keypad", x: 1026, y: 296, w: 56, h: 108 },
  { id: "door", label: "Vault door", x: 1096, y: 118, w: 148, h: 482 },
];

export const HINT_RECT = { x: 1128, y: 10, w: 136, h: 36 };
export const SLOT = { x: 150, y: 652, size: 56, gap: 10, count: 4 };

const INK = "#e8e2d0";
const BRASS = "#c9a45c";
const TEAL = "#17333d";

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function text(ctx, str, x, y, size, color = INK, align = "left", weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

// Deterministic pseudo-random for stars, rain and dust (stable per frame).
function seeded(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function drawRoom(ctx, s, t, hoverId, focusId) {
  drawShell(ctx, t);
  drawWindow(ctx, t);
  drawBooks(ctx);
  drawPlant(ctx, t);
  drawPainting(ctx, t);
  drawClock(ctx);
  drawTelescope(ctx);
  drawDesk(ctx, s);
  drawOrrery(ctx, s, t);
  drawRug(ctx);
  drawCabinet(ctx, s);
  drawDoor(ctx, s, t);
  drawLampGlow(ctx, t);
  drawDust(ctx, t);
  for (const spot of HOTSPOTS) {
    if (spot.id === hoverId || spot.id === focusId) drawHotspotGlow(ctx, spot, spot.id === focusId);
  }
  if (hoverId || focusId) {
    const spot = HOTSPOTS.find((h) => h.id === (hoverId || focusId));
    if (spot) drawTooltip(ctx, spot);
  }
  drawHud(ctx, s, t);
  drawBottomBar(ctx, s);
}

function drawShell(ctx, t) {
  // Back wall
  ctx.fillStyle = grad(ctx, 0, 54, 0, 520, [[0, "#22424e"], [0.7, "#18313c"], [1, "#12252e"]]);
  ctx.fillRect(180, 54, 920, 466);
  // Wall panels and rivets
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  for (let x = 180; x <= 1100; x += 184) {
    ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x, 520); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(180, 300); ctx.lineTo(1100, 300); ctx.stroke();
  ctx.fillStyle = "rgba(201,164,92,0.5)";
  for (let x = 196; x < 1100; x += 46) {
    for (const y of [70, 284, 504]) {
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Side walls
  ctx.fillStyle = grad(ctx, 0, 0, 180, 0, [[0, "#0d1c24"], [1, "#1a3541"]]);
  ctx.beginPath();
  ctx.moveTo(0, 54); ctx.lineTo(180, 54); ctx.lineTo(180, 520); ctx.lineTo(0, 640);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = grad(ctx, 1280, 0, 1100, 0, [[0, "#0b1820"], [1, "#17303c"]]);
  ctx.beginPath();
  ctx.moveTo(1280, 54); ctx.lineTo(1100, 54); ctx.lineTo(1100, 520); ctx.lineTo(1280, 640);
  ctx.closePath(); ctx.fill();
  // Floorboards in perspective
  ctx.fillStyle = grad(ctx, 0, 520, 0, 640, [[0, "#2c2118"], [1, "#17100b"]]);
  ctx.beginPath();
  ctx.moveTo(180, 520); ctx.lineTo(1100, 520); ctx.lineTo(1280, 640); ctx.lineTo(0, 640);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 76, 520);
    ctx.lineTo(640 + i * 150, 640);
    ctx.stroke();
  }
  for (const [y, a] of [[548, 0.25], [584, 0.35], [618, 0.45]]) {
    ctx.strokeStyle = `rgba(0,0,0,${a})`;
    ctx.beginPath(); ctx.moveTo(0, y + 14); ctx.lineTo(1280, y + 14); ctx.stroke();
  }
  // Skirting shadow where wall meets floor
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(180, 508, 920, 12);
  void t;
}

function drawWindow(ctx, t) {
  const x = 228, y = 92, w = 186, h = 246;
  // Night harbour outside
  ctx.fillStyle = grad(ctx, 0, y, 0, y + h, [[0, "#0a1626"], [0.62, "#10263c"], [1, "#0d2c3a"]]);
  rr(ctx, x, y, w, h, 6); ctx.fill();
  // Moon and its harbour glitter
  ctx.fillStyle = "#e9e4cf";
  ctx.beginPath(); ctx.arc(x + 138, y + 46, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(10,22,38,0.85)";
  ctx.beginPath(); ctx.arc(x + 130, y + 40, 15, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const sx = x + 8 + seeded(i) * (w - 16);
    const sy = y + 10 + seeded(i + 40) * 110;
    ctx.fillStyle = `rgba(232,226,208,${0.25 + 0.55 * Math.abs(Math.sin(t * 0.8 + i))})`;
    ctx.fillRect(sx, sy, 1.8, 1.8);
  }
  ctx.fillStyle = "rgba(233,228,207,0.20)";
  for (let i = 0; i < 9; i++) {
    const gy = y + 168 + i * 8;
    const gw = 16 + seeded(i + 80) * 40 + Math.sin(t * 2 + i) * 4;
    ctx.fillRect(x + 122 - gw / 2, gy, gw, 2);
  }
  // Tide-bell buoy, blinking
  const blink = (t % 2.4) < 0.35;
  ctx.fillStyle = blink ? "#ffb84d" : "#5c4420";
  ctx.beginPath(); ctx.arc(x + 42, y + 196, blink ? 5 : 3.4, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.fillStyle = "rgba(255,184,77,0.18)";
    ctx.beginPath(); ctx.arc(x + 42, y + 196, 16, 0, Math.PI * 2); ctx.fill();
  }
  // Rain streaks on the glass
  ctx.strokeStyle = "rgba(190,220,235,0.35)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 34; i++) {
    const rx = x + 6 + seeded(i + 120) * (w - 12);
    const ry = y + ((seeded(i + 160) * h + t * (46 + seeded(i) * 60)) % h);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 2, ry + 11); ctx.stroke();
  }
  // Frame and mullions
  ctx.strokeStyle = "#3d2c1c";
  ctx.lineWidth = 10;
  rr(ctx, x, y, w, h, 6); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.fillStyle = "#4a3620";
  ctx.fillRect(x - 8, y + h + 4, w + 16, 10);
}

function drawBooks(ctx) {
  const x = 66, y = 176;
  ctx.fillStyle = "#2e2015";
  ctx.fillRect(x - 6, y + 92, 130, 10);
  ctx.fillRect(x - 6, y + 188, 130, 10);
  const palette = ["#6d2f2a", "#274b5c", "#71551f", "#33513a", "#4a2f52", "#7a4a24", "#22384f"];
  for (let shelf = 0; shelf < 2; shelf++) {
    let bx = x;
    for (let i = 0; i < 7; i++) {
      const bw = 13 + seeded(shelf * 10 + i) * 6;
      const bh = 62 + seeded(shelf * 20 + i + 3) * 22;
      const by = y + shelf * 96 + 92 - bh;
      ctx.fillStyle = palette[(i + shelf * 3) % palette.length];
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = "rgba(201,164,92,0.75)";
      ctx.fillRect(bx + 2, by + 8, bw - 4, 2);
      ctx.fillRect(bx + 2, by + bh - 12, bw - 4, 2);
      bx += bw + 2.5;
    }
  }
}

function drawPlant(ctx, t) {
  const x = 116, y = 492;
  ctx.fillStyle = "#5c3a26";
  ctx.beginPath();
  ctx.moveTo(x - 26, y); ctx.lineTo(x + 26, y); ctx.lineTo(x + 18, y + 34); ctx.lineTo(x - 18, y + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6e472c";
  ctx.fillRect(x - 29, y - 8, 58, 10);
  for (let i = 0; i < 11; i++) {
    const ang = -Math.PI / 2 + (i - 5) * 0.24 + Math.sin(t * 0.7 + i) * 0.02;
    const len = 52 + seeded(i + 7) * 38;
    const ex = x + Math.cos(ang) * len;
    const ey = y - 6 + Math.sin(ang) * len;
    ctx.strokeStyle = i % 2 ? "#2e5c3e" : "#3a7350";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.quadraticCurveTo(x + Math.cos(ang) * len * 0.5, y - 6 + Math.sin(ang) * len * 0.75, ex, ey + 12);
    ctx.stroke();
  }
  ctx.lineCap = "butt";
}

// The clue in plain sight: three constellations whose BRIGHT stars count
// 3, 1 and 4. Dim stars are set dressing; bright ones carry a halo.
export const CONSTELLATIONS = [
  { cx: 0.22, bright: [[0, 0], [34, -26], [66, 6]], dim: [[18, 22], [52, -8], [84, -20]] },
  { cx: 0.52, bright: [[30, -14]], dim: [[0, 8], [58, 14], [24, 30], [70, -30]] },
  { cx: 0.82, bright: [[0, -20], [30, 8], [58, -24], [84, 10]], dim: [[16, 26], [70, 28]] },
];

export function drawStarField(ctx, x, y, w, h, t, big = false) {
  ctx.fillStyle = grad(ctx, 0, y, 0, y + h, [[0, "#0b1a2e"], [1, "#132c42"]]);
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(200,215,235,${0.12 + seeded(i + 300) * 0.3})`;
    ctx.fillRect(x + seeded(i + 310) * w, y + seeded(i + 320) * h, 1.6, 1.6);
  }
  // A painted sea at the bottom of the canvas
  ctx.fillStyle = "rgba(16,52,66,0.9)";
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.86);
  for (let px = 0; px <= w; px += 24) {
    ctx.lineTo(x + px, y + h * 0.86 + Math.sin(px * 0.05) * 3);
  }
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h);
  ctx.closePath(); ctx.fill();
  for (const c of CONSTELLATIONS) {
    const ox = x + c.cx * w - 46;
    const oy = y + h * 0.46;
    const scale = big ? 1.5 : 0.92;
    ctx.strokeStyle = "rgba(160,190,220,0.4)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    c.bright.forEach(([dx, dy], i) => {
      const px = ox + dx * scale, py = oy + dy * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    for (const [dx, dy] of c.dim) {
      ctx.fillStyle = "rgba(190,205,225,0.55)";
      ctx.beginPath(); ctx.arc(ox + dx * scale, oy + dy * scale, big ? 3 : 2.2, 0, Math.PI * 2); ctx.fill();
    }
    c.bright.forEach(([dx, dy], i) => {
      const px = ox + dx * scale, py = oy + dy * scale;
      const tw = 0.75 + 0.25 * Math.sin(t * 2.2 + i * 1.7 + c.cx * 9);
      ctx.fillStyle = `rgba(255,214,120,${0.22 * tw})`;
      ctx.beginPath(); ctx.arc(px, py, (big ? 15 : 10) * tw, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd678";
      ctx.beginPath(); ctx.arc(px, py, big ? 5.4 : 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,214,120,0.85)";
      ctx.lineWidth = 1.6;
      const r = (big ? 13 : 9) * tw;
      ctx.beginPath();
      ctx.moveTo(px - r, py); ctx.lineTo(px + r, py);
      ctx.moveTo(px, py - r); ctx.lineTo(px, py + r);
      ctx.stroke();
    });
  }
}

function drawPainting(ctx, t) {
  const x = 498, y = 88, w = 292, h = 184;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(x + 6, y + 8, w, h);
  drawStarField(ctx, x + 12, y + 12, w - 24, h - 24, t);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 7;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.strokeStyle = "#6e5626";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 11, y + 11, w - 22, h - 22);
  // Brass plaque
  ctx.fillStyle = "#8a6d33";
  rr(ctx, x + w / 2 - 62, y + h - 4, 124, 18, 3); ctx.fill();
  text(ctx, "THE BRIGHT ONES", x + w / 2, y + h + 5, 11, "#1d1608", "center", 700);
}

export function drawClockFace(ctx, cx, cy, r) {
  ctx.fillStyle = "#e6dcc2";
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a6d33";
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#2b2118";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const big = i % 3 === 0;
    ctx.save();
    ctx.translate(cx + Math.sin(a) * r * 0.84, cy - Math.cos(a) * r * 0.84);
    ctx.rotate(a);
    ctx.fillRect(-(big ? 2.4 : 1.3), -(big ? 7 : 4.5), big ? 4.8 : 2.6, big ? 14 : 9);
    ctx.restore();
  }
  // Stopped at 7:19 — the keeper's hour.
  const hourA = ((7 + 19 / 60) / 12) * Math.PI * 2;
  const minA = (19 / 60) * Math.PI * 2;
  ctx.strokeStyle = "#1d1608";
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(4, r * 0.1);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(hourA) * r * 0.52, cy - Math.cos(hourA) * r * 0.52);
  ctx.stroke();
  ctx.lineWidth = Math.max(3, r * 0.07);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(minA) * r * 0.78, cy - Math.cos(minA) * r * 0.78);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.fillStyle = BRASS;
  ctx.beginPath(); ctx.arc(cx, cy, Math.max(3.5, r * 0.09), 0, Math.PI * 2); ctx.fill();
}

function drawClock(ctx) {
  const cx = 896, cy = 136;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.arc(cx + 5, cy + 7, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3d2c1c";
  ctx.beginPath(); ctx.arc(cx, cy, 54, 0, Math.PI * 2); ctx.fill();
  drawClockFace(ctx, cx, cy, 46);
  // Pendulum case below, still
  ctx.fillStyle = "#33251a";
  rr(ctx, cx - 20, cy + 48, 40, 74, 6); ctx.fill();
  ctx.strokeStyle = "rgba(201,164,92,0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, cy + 52); ctx.lineTo(cx + 7, cy + 104); ctx.stroke();
  ctx.fillStyle = BRASS;
  ctx.beginPath(); ctx.arc(cx + 8, cy + 108, 9, 0, Math.PI * 2); ctx.fill();
}

function drawTelescope(ctx) {
  const x = 440, y = 392;
  ctx.strokeStyle = BRASS;
  ctx.lineCap = "round";
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(x - 62, y + 26); ctx.lineTo(x + 34, y - 40); ctx.stroke();
  ctx.strokeStyle = "#a37f3e";
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + 30, y - 37); ctx.lineTo(x + 62, y - 58); ctx.stroke();
  ctx.strokeStyle = "#5c4420";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 8); ctx.lineTo(x - 44, y + 104);
  ctx.moveTo(x - 8, y + 8); ctx.lineTo(x + 30, y + 104);
  ctx.moveTo(x - 8, y + 8); ctx.lineTo(x - 6, y + 104);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.fillStyle = "#8a6d33";
  ctx.beginPath(); ctx.arc(x - 8, y + 8, 10, 0, Math.PI * 2); ctx.fill();
}

function drawDesk(ctx, s) {
  const x = 128, y = 478, w = 322, h = 122;
  // Desk body and top
  ctx.fillStyle = grad(ctx, 0, y, 0, y + h, [[0, "#4a3421"], [1, "#2c1e12"]]);
  ctx.fillRect(x, y + 16, w, h - 16);
  ctx.fillStyle = "#5c422a";
  ctx.fillRect(x - 10, y, w + 20, 18);
  ctx.fillStyle = "rgba(255,214,150,0.13)";
  ctx.fillRect(x - 10, y, w + 20, 4);
  // Papers and lamp on top
  ctx.fillStyle = "#ddd3b8";
  ctx.save();
  ctx.translate(x + 52, y - 4); ctx.rotate(-0.08);
  ctx.fillRect(-34, -8, 68, 12);
  ctx.restore();
  ctx.fillStyle = "#cfc3a4";
  ctx.save();
  ctx.translate(x + 66, y - 8); ctx.rotate(0.12);
  ctx.fillRect(-30, -7, 60, 11);
  ctx.restore();
  drawDeskLamp(ctx, x + 282, y);
  // Drawer front
  const dx = x + 26, dy = y + 34, dw = w - 52, dh = 66;
  ctx.fillStyle = s.drawerOpen ? "#1c120a" : "#3a2817";
  rr(ctx, dx, dy, dw, dh, 5); ctx.fill();
  ctx.strokeStyle = "#6e4f2c";
  ctx.lineWidth = 3;
  rr(ctx, dx, dy, dw, dh, 5); ctx.stroke();
  if (s.drawerOpen) {
    // Open drawer box sliding toward the viewer, note inside
    ctx.fillStyle = "#54391f";
    ctx.beginPath();
    ctx.moveTo(dx, dy + dh); ctx.lineTo(dx + 22, dy + dh + 20);
    ctx.lineTo(dx + dw - 22, dy + dh + 20); ctx.lineTo(dx + dw, dy + dh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e6dcc2";
    ctx.save();
    ctx.translate(dx + dw / 2, dy + dh / 2 + 9); ctx.rotate(-0.04);
    ctx.fillRect(-72, -20, 144, 42);
    ctx.strokeStyle = "rgba(90,70,40,0.7)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-58, -8 + i * 11);
      ctx.lineTo(58 - (i === 2 ? 34 : 0), -8 + i * 11);
      ctx.stroke();
    }
    ctx.restore();
    text(ctx, "OPEN", dx + dw / 2, dy + 14, 13, "#9fd8a8", "center", 700);
  } else {
    // Three dial wheels on the drawer face
    text(ctx, "DIAL LOCK", dx + dw / 2, dy + 15, 13, BRASS, "center", 700);
    s.dial.forEach((d, i) => {
      const cx = dx + dw / 2 + (i - 1) * 62;
      const cy = dy + 44;
      ctx.fillStyle = "#14100b";
      rr(ctx, cx - 23, cy - 17, 46, 34, 6); ctx.fill();
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = 2.4;
      rr(ctx, cx - 23, cy - 17, 46, 34, 6); ctx.stroke();
      text(ctx, String(d), cx, cy + 1, 26, "#ffd678", "center", 700);
    });
  }
  // Legs
  ctx.fillStyle = "#241708";
  ctx.fillRect(x + 12, y + h - 6, 14, 16);
  ctx.fillRect(x + w - 26, y + h - 6, 14, 16);
}

function drawDeskLamp(ctx, x, y) {
  ctx.strokeStyle = "#8a6d33";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 44); ctx.lineTo(x - 30, y - 66);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.fillStyle = "#1f4d3a";
  ctx.beginPath();
  ctx.moveTo(x - 52, y - 58); ctx.lineTo(x - 8, y - 58); ctx.lineTo(x - 20, y - 82); ctx.lineTo(x - 40, y - 82);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,205,110,0.9)";
  ctx.beginPath(); ctx.ellipse(x - 30, y - 57, 20, 4.5, 0, 0, Math.PI * 2); ctx.fill();
}

function drawOrrery(ctx, s, t) {
  const cx = 666, tableY = 548;
  // Round table
  ctx.fillStyle = "#241708";
  ctx.fillRect(cx - 9, tableY, 18, 66);
  ctx.beginPath(); ctx.ellipse(cx, tableY + 68, 58, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = grad(ctx, 0, tableY - 16, 0, tableY + 8, [[0, "#5c422a"], [1, "#3a2817"]]);
  ctx.beginPath(); ctx.ellipse(cx, tableY - 6, 124, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(201,164,92,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, tableY - 8, 124, 20, 0, 0, Math.PI * 2); ctx.stroke();
  // Pedestal and sun
  const sunY = 452;
  ctx.fillStyle = "#6e5626";
  ctx.fillRect(cx - 7, sunY + 16, 14, tableY - sunY - 26);
  ctx.beginPath(); ctx.ellipse(cx, tableY - 12, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
  const sunGlow = ctx.createRadialGradient(cx, sunY, 4, cx, sunY, 62);
  sunGlow.addColorStop(0, "rgba(255,205,110,0.55)");
  sunGlow.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath(); ctx.arc(cx, sunY, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = grad(ctx, cx - 16, sunY - 16, cx + 16, sunY + 16, [[0, "#ffe3a1"], [1, "#d99a35"]]);
  ctx.beginPath(); ctx.arc(cx, sunY, 19, 0, Math.PI * 2); ctx.fill();
  // Orbit rings (tilted ellipses)
  const moonAngle = -Math.PI / 2 + (s.moonTurns - 3) * (Math.PI / 4);
  const orbits = [
    { r: 44, planet: "#7fb2c9", size: 6, phase: 0.7 },
    { r: 72, planet: "#c97f5c", size: 8, phase: 2.6 },
    { r: 100, planet: "#8fae7a", size: 7, phase: 4.4 },
  ];
  for (const o of orbits) {
    ctx.strokeStyle = "rgba(201,164,92,0.55)";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(cx, sunY, o.r, o.r * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
    const a = o.phase + s.moonTurns * 0.45;
    const px = cx + Math.cos(a) * o.r;
    const py = sunY + Math.sin(a) * o.r * 0.36;
    ctx.strokeStyle = "rgba(201,164,92,0.8)";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, sunY + 8); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = o.planet;
    ctx.beginPath(); ctx.arc(px, py, o.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath(); ctx.arc(px - o.size * 0.35, py - o.size * 0.35, o.size * 0.32, 0, Math.PI * 2); ctx.fill();
  }
  // The moon on its own arm — over the sun when aligned
  const mx = cx + Math.cos(moonAngle) * 58;
  const my = sunY + Math.sin(moonAngle) * 58 * 0.36 - (s.orreryOpen ? 6 : 0);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, sunY + 10); ctx.lineTo(mx, my); ctx.stroke();
  if (s.orreryOpen) {
    ctx.fillStyle = `rgba(255,214,120,${0.35 + 0.2 * Math.sin(t * 3)})`;
    ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#e9e4cf";
  ctx.beginPath(); ctx.arc(mx, my, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(120,125,140,0.5)";
  ctx.beginPath(); ctx.arc(mx - 3, my - 2, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 4, my + 4, 2, 0, Math.PI * 2); ctx.fill();
  // Sun marker the moon must kiss (top of the orbit)
  ctx.strokeStyle = "rgba(255,214,120,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, sunY - 58 * 0.36, 15, 0, Math.PI * 2); ctx.stroke();
  // Crank, once fitted
  if (s.crankFitted) {
    const kx = cx + 104, ky = tableY - 34;
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    const a = s.moonTurns * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(kx - 26, ky);
    ctx.lineTo(kx, ky);
    ctx.lineTo(kx + Math.cos(a) * 20, ky + Math.sin(a) * 20);
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = "#7a4a24";
    ctx.beginPath(); ctx.arc(kx + Math.cos(a) * 20, ky + Math.sin(a) * 20, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    text(ctx, "crank missing", cx, tableY + 30, 14, "rgba(232,226,208,0.55)", "center", 600);
  }
  if (s.orreryOpen) {
    text(ctx, "moon over sun ✓", cx, sunY - 58, 15, "#9fd8a8", "center", 700);
  }
}

function drawRug(ctx) {
  const x = 452, y = 592, w = 376, h = 46;
  ctx.fillStyle = "#4d2430";
  ctx.beginPath();
  ctx.moveTo(x + 26, y); ctx.lineTo(x + w - 26, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c9a45c";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 40, y + 7); ctx.lineTo(x + w - 40, y + 7);
  ctx.lineTo(x + w - 18, y + h - 7); ctx.lineTo(x + 18, y + h - 7);
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = "rgba(201,164,92,0.65)";
  for (let i = 0; i < 7; i++) {
    const cx = x + 62 + i * 42;
    ctx.save();
    ctx.translate(cx, y + h / 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }
}

function drawCabinet(ctx, s) {
  const x = 852, y = 298, w = 158, h = 262;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(x + 6, y + 8, w, h);
  ctx.fillStyle = grad(ctx, x, 0, x + w, 0, [[0, "#2c3e46"], [0.5, "#3a505c"], [1, "#24363f"]]);
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = "#141f26";
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 6); ctx.stroke();
  if (s.cabinetOpen) {
    // Open door swung aside, shelves inside
    ctx.fillStyle = "#101a20";
    ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
    for (let i = 0; i < 3; i++) {
      const sy = y + 84 + i * 76;
      ctx.fillStyle = "#3a505c";
      ctx.fillRect(x + 12, sy, w - 24, 7);
    }
    // Charts and lamp oil on the shelves; the fuse is gone (taken)
    ctx.fillStyle = "#ddd3b8";
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 24 + i * 16, y + 46, 11, 38);
    ctx.fillStyle = "#7a4a24";
    rr(ctx, x + 104, y + 118, 22, 42, 5); ctx.fill();
    ctx.fillStyle = "#274b5c";
    rr(ctx, x + 34, y + 196, 30, 48, 5); ctx.fill();
    ctx.fillStyle = "#6d2f2a";
    rr(ctx, x + 78, y + 206, 24, 38, 5); ctx.fill();
    ctx.fillStyle = "#465f6b";
    ctx.beginPath();
    ctx.moveTo(x + w, y + 6); ctx.lineTo(x + w + 34, y + 26);
    ctx.lineTo(x + w + 34, y + h - 16); ctx.lineTo(x + w, y + h - 6);
    ctx.closePath(); ctx.fill();
    text(ctx, "OPEN", x + w / 2, y + 28, 14, "#9fd8a8", "center", 700);
  } else {
    // Vents, handle and the padlock
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 26, y + 34 + i * 13);
      ctx.lineTo(x + w - 26, y + 34 + i * 13);
      ctx.stroke();
    }
    ctx.strokeStyle = "#141f26";
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 14, y + 104, w - 28, h - 128);
    drawPadlock(ctx, x + w / 2, y + 168, 30, false);
    text(ctx, "PADLOCKED", x + w / 2, y + 222, 14, BRASS, "center", 700);
  }
}

export function drawPadlock(ctx, cx, cy, r, open) {
  ctx.strokeStyle = open ? "#9fd8a8" : "#b9c4cc";
  ctx.lineWidth = r * 0.22;
  ctx.beginPath();
  if (open) ctx.arc(cx - r * 0.28, cy - r * 0.52, r * 0.52, Math.PI * 0.95, Math.PI * 2.05);
  else ctx.arc(cx, cy - r * 0.42, r * 0.52, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = open ? "#2e5c3e" : "#8a6d33";
  rr(ctx, cx - r * 0.78, cy - r * 0.42, r * 1.56, r * 1.3, r * 0.22); ctx.fill();
  ctx.fillStyle = "#14100b";
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.08, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(cx - r * 0.09, cy + r * 0.08, r * 0.18, r * 0.42);
}

function drawDoor(ctx, s, t) {
  const x = 1096, y = 118, w = 148, h = 482;
  // Keypad beside the door
  drawKeypadUnit(ctx, s, t);
  if (s.doorOpen) {
    // Light spilling from the open vault
    const spill = ctx.createLinearGradient(x, 0, x - 190, 0);
    spill.addColorStop(0, "rgba(255,224,160,0.5)");
    spill.addColorStop(1, "rgba(255,224,160,0)");
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.moveTo(x, y + 20); ctx.lineTo(x - 190, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = grad(ctx, 0, y, 0, y + h, [[0, "#ffe9bb"], [1, "#f2c979"]]);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(120,80,30,0.55)";
    ctx.beginPath(); ctx.arc(x + w / 2, y + 150, 34, 0, Math.PI * 2); ctx.fill();
    text(ctx, "OUT", x + w / 2, y + 150, 26, "#5c3a10", "center", 700);
    // The swung door leaf
    ctx.fillStyle = "#31454f";
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 52, y + 34);
    ctx.lineTo(x - 52, y + h - 20); ctx.lineTo(x, y + h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x - 26, y + h / 2, 20, 0, Math.PI * 2); ctx.stroke();
    return;
  }
  ctx.fillStyle = grad(ctx, x, 0, x + w, 0, [[0, "#31454f"], [0.55, "#3f5a68"], [1, "#263842"]]);
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = "#101a20";
  ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, 8); ctx.stroke();
  // Rivets and porthole
  ctx.fillStyle = "rgba(201,164,92,0.75)";
  for (let ry = y + 22; ry < y + h - 10; ry += 44) {
    for (const rx of [x + 16, x + w - 16]) {
      ctx.beginPath(); ctx.arc(rx, ry, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = "#0d2233";
  ctx.beginPath(); ctx.arc(x + w / 2, y + 92, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x + w / 2, y + 92, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgba(190,220,235,0.5)";
  ctx.beginPath(); ctx.ellipse(x + w / 2 - 10, y + 80, 11, 6, -0.6, 0, Math.PI * 2); ctx.fill();
  // Wheel handle
  const wx = x + w / 2, wy = y + 268;
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(wx, wy, 42, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + Math.cos(a) * 42, wy + Math.sin(a) * 42);
    ctx.stroke();
  }
  ctx.fillStyle = "#8a6d33";
  ctx.beginPath(); ctx.arc(wx, wy, 11, 0, Math.PI * 2); ctx.fill();
  // Three bolt lights: drawer, cabinet, door
  const states = [s.drawerOpen, s.cabinetOpen, s.doorOpen];
  states.forEach((open, i) => {
    const lx = wx + (i - 1) * 38;
    const ly = y + 356;
    ctx.fillStyle = open ? "#7ee2a0" : "#e2604d";
    ctx.beginPath(); ctx.arc(lx, ly, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = open ? "rgba(126,226,160,0.25)" : "rgba(226,96,77,0.22)";
    ctx.beginPath(); ctx.arc(lx, ly, 15, 0, Math.PI * 2); ctx.fill();
  });
  text(ctx, "VAULT", wx, y + 404, 19, BRASS, "center", 700);
  text(ctx, "three locks", wx, y + 428, 14, "rgba(232,226,208,0.7)", "center", 600);
}

function drawKeypadUnit(ctx, s, t) {
  const x = 1026, y = 296, w = 56, h = 108;
  ctx.fillStyle = "#141f26";
  rr(ctx, x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = s.fuseFitted ? "#7ee2a0" : "#3a505c";
  ctx.lineWidth = 2.6;
  rr(ctx, x, y, w, h, 7); ctx.stroke();
  // Display
  ctx.fillStyle = s.fuseFitted ? "#0d2c1c" : "#0a0f13";
  rr(ctx, x + 7, y + 8, w - 14, 22, 4); ctx.fill();
  if (s.fuseFitted) {
    const shown = (s.keypadEntry + "····").slice(0, 4);
    text(ctx, shown, x + w / 2, y + 20, 15, "#7ee2a0", "center", 700);
  } else {
    text(ctx, "no fuse", x + w / 2, y + 20, 11, "#7d8b94", "center", 700);
  }
  // Buttons
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const bx = x + 9 + c * 15;
      const by = y + 40 + r * 16;
      ctx.fillStyle = s.fuseFitted ? "#2c4234" : "#22313a";
      rr(ctx, bx, by, 11, 12, 3); ctx.fill();
      if (s.fuseFitted && (r * 3 + c + Math.floor(t * 2)) % 11 === 0) {
        ctx.fillStyle = "rgba(126,226,160,0.5)";
        rr(ctx, bx, by, 11, 12, 3); ctx.fill();
      }
    }
  }
}

function drawLampGlow(ctx, t) {
  const flicker = 0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 3.7);
  const g = ctx.createRadialGradient(380, 420, 30, 380, 420, 430);
  g.addColorStop(0, `rgba(255,205,110,${0.20 * flicker})`);
  g.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 54, 900, 586);
  // Vignette for unease
  const v = ctx.createRadialGradient(640, 350, 380, 640, 350, 820);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 54, 1280, 586);
}

function drawDust(ctx, t) {
  ctx.fillStyle = "rgba(255,230,180,0.35)";
  for (let i = 0; i < 26; i++) {
    const dx = 200 + seeded(i + 500) * 760 + Math.sin(t * 0.24 + i) * 14;
    const dy = 110 + ((seeded(i + 520) * 440 + t * 7) % 440);
    ctx.beginPath(); ctx.arc(dx, dy, 1.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHotspotGlow(ctx, spot, focused) {
  ctx.save();
  ctx.strokeStyle = focused ? "rgba(126,226,160,0.95)" : "rgba(255,214,120,0.9)";
  ctx.lineWidth = focused ? 3.4 : 2.6;
  ctx.setLineDash([9, 7]);
  rr(ctx, spot.x - 4, spot.y - 4, spot.w + 8, spot.h + 8, 10);
  ctx.stroke();
  ctx.restore();
}

function drawTooltip(ctx, spot) {
  const label = spot.label;
  ctx.font = "700 17px Georgia, serif";
  const w = ctx.measureText(label).width + 26;
  const x = Math.min(Math.max(spot.x + spot.w / 2 - w / 2, 8), W - w - 8);
  const y = Math.max(spot.y - 40, 60);
  ctx.fillStyle = "rgba(10,16,22,0.92)";
  rr(ctx, x, y, w, 30, 7); ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, 30, 7); ctx.stroke();
  text(ctx, label, x + w / 2, y + 16, 17, "#ffd678", "center", 700);
}

function drawHud(ctx, s, t) {
  ctx.fillStyle = "rgba(8,13,19,0.96)";
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, 54, W, 2);
  text(ctx, "THE CLOCKMAKER'S VAULT", 18, 28, 23, "#ffd678", "left", 700);
  text(ctx, "an escape room in one frame", 356, 29, 14, "rgba(232,226,208,0.65)", "left", 600);
  // Three locks, centre
  const names = ["Drawer dial", "Cabinet", "Door keypad"];
  const states = [s.drawerOpen, s.cabinetOpen, s.doorOpen];
  names.forEach((name, i) => {
    const cx = 618 + i * 128;
    drawPadlock(ctx, cx - 34, 24, 13, states[i]);
    text(ctx, name, cx - 14, 20, 15, states[i] ? "#9fd8a8" : INK, "left", 700);
    text(ctx, states[i] ? "open" : "locked", cx - 14, 39, 12.5, states[i] ? "#9fd8a8" : "#e28a7a", "left", 600);
  });
  // Timer
  const elapsed = Math.max(0, Math.floor(((s.wonAt ?? t * 1000) - s.startedAt) / 1000));
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  text(ctx, `${mm}:${ss}`, 1096, 28, 21, INK, "right", 700);
  // Hint button (main.js enables it only after a stall)
  const ready = hintReady(s, t * 1000);
  ctx.fillStyle = ready ? "#2e5c3e" : "#1c2831";
  rr(ctx, HINT_RECT.x, HINT_RECT.y, HINT_RECT.w, HINT_RECT.h, 8); ctx.fill();
  ctx.strokeStyle = ready ? "#7ee2a0" : "#3a505c";
  ctx.lineWidth = 2;
  rr(ctx, HINT_RECT.x, HINT_RECT.y, HINT_RECT.w, HINT_RECT.h, 8); ctx.stroke();
  text(ctx, ready ? "💡 Hint" : "Hint…", HINT_RECT.x + HINT_RECT.w / 2, 29, 17,
    ready ? "#d8f5e0" : "rgba(232,226,208,0.45)", "center", 700);
  void locksOpen;
}

export const HINT_STALL_MS = 25000;
export function hintReady(s, nowMs) {
  return !s.won && nowMs - s.lastProgressAt >= HINT_STALL_MS;
}

function drawBottomBar(ctx, s) {
  ctx.fillStyle = "rgba(8,13,19,0.97)";
  ctx.fillRect(0, 640, W, 80);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, 640, W, 2);
  text(ctx, "INVENTORY", 18, 664, 15, BRASS, "left", 700);
  text(ctx, "what you have found", 18, 688, 12.5, "rgba(232,226,208,0.6)", "left", 600);
  for (let i = 0; i < SLOT.count; i++) {
    const x = SLOT.x + i * (SLOT.size + SLOT.gap);
    const item = s.inventory[i];
    ctx.fillStyle = item ? "#1d2f3a" : "#121c24";
    rr(ctx, x, SLOT.y, SLOT.size, SLOT.size, 9); ctx.fill();
    ctx.strokeStyle = item && s.selected === item ? "#7ee2a0" : item ? BRASS : "#2c3e46";
    ctx.lineWidth = item ? 2.6 : 1.8;
    rr(ctx, x, SLOT.y, SLOT.size, SLOT.size, 9); ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, x + SLOT.size / 2, SLOT.y + 24, 30);
      text(ctx, ITEM_NAMES[item].split(" ").pop(), x + SLOT.size / 2, SLOT.y + 47, 11.5, INK, "center", 700);
    } else {
      text(ctx, "·", x + SLOT.size / 2, SLOT.y + SLOT.size / 2, 22, "rgba(232,226,208,0.25)", "center", 700);
    }
  }
  // Message line, wrapped to two lines
  const mx = 452;
  wrapText(ctx, s.message, mx, 668, W - mx - 22, 21, 18, INK);
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = str.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, "left", 600));
}

export function drawItemIcon(ctx, item, cx, cy, size) {
  const u = size / 30;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(u, u);
  if (item === "crank") {
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-13, 8); ctx.lineTo(2, 8); ctx.lineTo(2, -8); ctx.lineTo(13, -8);
    ctx.stroke();
    ctx.fillStyle = "#7a4a24";
    ctx.beginPath(); ctx.arc(13, -8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8a6d33";
    ctx.beginPath(); ctx.arc(-13, 8, 5, 0, Math.PI * 2); ctx.fill();
  } else if (item === "iron-key") {
    ctx.strokeStyle = "#c8d2da";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-8, -6, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-3, -1); ctx.lineTo(12, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, 7); ctx.lineTo(13, 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, 11); ctx.lineTo(16, 7); ctx.stroke();
  } else if (item === "fuse") {
    ctx.fillStyle = "rgba(170,220,235,0.35)";
    rr(ctx, -6, -14, 12, 28, 5); ctx.fill();
    ctx.strokeStyle = "#aadcEB";
    ctx.lineWidth = 2;
    rr(ctx, -6, -14, 12, 28, 5); ctx.stroke();
    ctx.strokeStyle = "#ffd678";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(-3, -2); ctx.lineTo(3, 3); ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.fillStyle = BRASS;
    ctx.fillRect(-6, -16, 12, 5);
    ctx.fillRect(-6, 11, 12, 5);
  }
  ctx.restore();
}

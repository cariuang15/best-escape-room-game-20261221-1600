// panels.js — close-up overlays: the painting, the stopped clock, the
// dial lock, the keeper's note, the door keypad and the escape screen.
// Each panel exports its button rectangles so main.js can route clicks
// and keys to state.js without knowing how anything is drawn.

import { W, H, rr, drawStarField, drawClockFace, drawPadlock, wrapText } from "./room.js";

const INK = "#e8e2d0";
const BRASS = "#c9a45c";

function text(ctx, str, x, y, size, color = INK, align = "center", weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function card(ctx, w, h) {
  ctx.fillStyle = "rgba(4,8,12,0.72)";
  ctx.fillRect(0, 54, W, H - 134);
  const x = (W - w) / 2;
  const y = 54 + (H - 134 - h) / 2;
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  rr(ctx, x + 8, y + 10, w, h, 16); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#1d323e");
  g.addColorStop(1, "#12222c");
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2.6;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  return { x, y, w, h };
}

export function closeRect() {
  return { x: W / 2 - 84, y: 528, w: 168, h: 42 };
}

function drawCloseButton(ctx, label = "Step back  (Esc)") {
  const r = closeRect();
  ctx.fillStyle = "#2c4234";
  rr(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
  ctx.strokeStyle = "#7ee2a0";
  ctx.lineWidth = 2;
  rr(ctx, r.x, r.y, r.w, r.h, 9); ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 17, "#d8f5e0", "center", 700);
}

export function drawPanel(ctx, s, t) {
  if (!s.panel) return;
  if (s.panel === "painting") drawPaintingPanel(ctx, t);
  else if (s.panel === "clock") drawClockPanel(ctx);
  else if (s.panel === "dial") drawDialPanel(ctx, s);
  else if (s.panel === "note") drawNotePanel(ctx);
  else if (s.panel === "keypad") drawKeypadPanel(ctx, s);
  else if (s.panel === "win") drawWinPanel(ctx, s, t);
}

function drawPaintingPanel(ctx, t) {
  const c = card(ctx, 760, 452);
  text(ctx, "“The Bright Ones” — the keeper's painting", W / 2, c.y + 34, 24, "#ffd678", "center", 700);
  drawStarField(ctx, c.x + 36, c.y + 58, c.w - 72, 300, t, true);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 5;
  ctx.strokeRect(c.x + 36, c.y + 58, c.w - 72, 300);
  text(ctx, "Three constellations. The bright stars burn gold; the rest are only dust.",
    W / 2, c.y + 388, 19, INK);
  text(ctx, "Count only the bright ones — left to right.",
    W / 2, c.y + 416, 19, "#ffd678", "center", 700);
  drawCloseButton(ctx);
}

function drawClockPanel(ctx) {
  const c = card(ctx, 560, 452);
  text(ctx, "The stopped clock", W / 2, c.y + 36, 26, "#ffd678", "center", 700);
  drawClockFace(ctx, W / 2, c.y + 196, 118);
  text(ctx, "Nineteen past seven. The pendulum hangs still,",
    W / 2, c.y + 356, 20, INK);
  text(ctx, "as if the room itself held its breath at 07:19.",
    W / 2, c.y + 384, 20, INK);
  drawCloseButton(ctx);
}

// Dial buttons: for each of the three dials an up and a down chevron.
export function dialButtons() {
  const buttons = [];
  for (let i = 0; i < 3; i++) {
    const cx = W / 2 + (i - 1) * 150;
    buttons.push({ dial: i, delta: 1, x: cx - 44, y: 218, w: 88, h: 52 });
    buttons.push({ dial: i, delta: -1, x: cx - 44, y: 392, w: 88, h: 52 });
  }
  return buttons;
}

function drawDialPanel(ctx, s) {
  const c = card(ctx, 640, 452);
  text(ctx, "The desk drawer's dial lock", W / 2, c.y + 36, 26, "#ffd678", "center", 700);
  drawPadlock(ctx, W / 2 - 238, c.y + 34, 17, s.drawerOpen);
  text(ctx, "Click ▲ ▼ or use ← → and ↑ ↓. Three digits, keeper's order.",
    W / 2, c.y + 74, 17.5, "rgba(232,226,208,0.8)");
  for (const b of dialButtons()) {
    ctx.fillStyle = "#24363f";
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2.2;
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    text(ctx, b.delta > 0 ? "▲" : "▼", b.x + b.w / 2, b.y + b.h / 2 + 1, 26, "#ffd678", "center", 700);
  }
  s.dial.forEach((d, i) => {
    const cx = W / 2 + (i - 1) * 150;
    ctx.fillStyle = "#0d141b";
    rr(ctx, cx - 52, 282, 104, 98, 12); ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 3;
    rr(ctx, cx - 52, 282, 104, 98, 12); ctx.stroke();
    // Neighbour digits ghosted above and below, like a real wheel
    text(ctx, String((d + 1) % 10), cx, 300, 24, "rgba(255,214,120,0.35)", "center", 700);
    text(ctx, String(d), cx, 332, 58, "#ffd678", "center", 700);
    text(ctx, String((d + 9) % 10), cx, 364, 24, "rgba(255,214,120,0.35)", "center", 700);
  });
  drawCloseButton(ctx);
}

function drawNotePanel(ctx) {
  const c = card(ctx, 640, 452);
  text(ctx, "From the drawer", W / 2, c.y + 36, 26, "#ffd678", "center", 700);
  // The note itself
  ctx.save();
  ctx.translate(W / 2, c.y + 238);
  ctx.rotate(-0.015);
  ctx.fillStyle = "#e9dfc6";
  rr(ctx, -250, -140, 500, 280, 6); ctx.fill();
  ctx.fillStyle = "rgba(120,90,40,0.18)";
  ctx.fillRect(-250, -140, 500, 26);
  const lines = [
    "Wind the little sky until",
    "the moon kisses the sun.",
    "",
    "What it keeps, the cabinet wants.",
    "What the cabinet keeps,",
    "the door is hungry for.",
    "",
    "And the door's number is the hour",
    "this room stopped. — K.",
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 0, -104 + i * 27, 21, "#3a2c18", "center", i === 8 ? 700 : 600);
  });
  ctx.restore();
  text(ctx, "A crank handle was tucked under the note. It is in your inventory.",
    W / 2, c.y + 404, 18, "#9fd8a8", "center", 700);
  drawCloseButton(ctx);
}

export function keypadButtons() {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];
  return keys.map((key, i) => ({
    key,
    x: W / 2 - 132 + (i % 3) * 92,
    y: 284 + Math.floor(i / 3) * 60,
    w: 80,
    h: 50,
  }));
}

function drawKeypadPanel(ctx, s) {
  const c = card(ctx, 520, 452);
  text(ctx, "The vault door keypad", W / 2, c.y + 36, 26, "#ffd678", "center", 700);
  // Display
  ctx.fillStyle = "#0d2c1c";
  rr(ctx, W / 2 - 132, c.y + 66, 264, 58, 10); ctx.fill();
  ctx.strokeStyle = "#7ee2a0";
  ctx.lineWidth = 2.6;
  rr(ctx, W / 2 - 132, c.y + 66, 264, 58, 10); ctx.stroke();
  const shown = s.keypadEntry.padEnd(4, "·").split("").join("  ");
  text(ctx, shown, W / 2, c.y + 96, 36, "#7ee2a0", "center", 700);
  text(ctx, "Four digits — the keeper's hour. Type them, or click.",
    W / 2, c.y + 144, 17.5, "rgba(232,226,208,0.8)");
  for (const b of keypadButtons()) {
    const danger = b.key === "C" || b.key === "⌫";
    ctx.fillStyle = danger ? "#3a2a24" : "#24363f";
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = danger ? "#e28a7a" : BRASS;
    ctx.lineWidth = 2.2;
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    text(ctx, b.key, b.x + b.w / 2, b.y + b.h / 2 + 1, 26,
      danger ? "#f0b8aa" : "#ffd678", "center", 700);
  }
  drawCloseButton(ctx);
}

export function againRect() {
  return { x: W / 2 - 110, y: 472, w: 220, h: 50 };
}

function drawWinPanel(ctx, s, t) {
  // Harbour light behind the card
  const g = ctx.createRadialGradient(W / 2, 330, 60, W / 2, 330, 640);
  g.addColorStop(0, "rgba(255,224,160,0.4)");
  g.addColorStop(1, "rgba(255,224,160,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 54, W, H - 134);
  const c = card(ctx, 640, 452);
  text(ctx, "YOU ARE OUT", W / 2, c.y + 62, 52, "#ffd678", "center", 700);
  text(ctx, "The tide bell rings over the harbour. Behind you,",
    W / 2, c.y + 116, 20, INK);
  text(ctx, "the vault clicks shut — three locks, all answered.",
    W / 2, c.y + 144, 20, INK);
  const secs = Math.max(0, Math.round(((s.wonAt ?? 0) - s.startedAt) / 1000));
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  const stats = [
    ["Time in the vault", `${mm}:${ss}`],
    ["Things examined", String(s.clicks)],
    ["Hints taken", String(s.hintsUsed)],
    ["Locks opened", "3 of 3"],
  ];
  stats.forEach(([label, value], i) => {
    const y = c.y + 202 + i * 40;
    text(ctx, label, W / 2 - 190, y, 19, "rgba(232,226,208,0.75)", "left", 600);
    text(ctx, value, W / 2 + 190, y, 21, "#9fd8a8", "right", 700);
  });
  const r = againRect();
  ctx.fillStyle = "#2e5c3e";
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
  ctx.strokeStyle = "#7ee2a0";
  ctx.lineWidth = 2.4;
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
  text(ctx, "Escape again  (R)", W / 2, r.y + r.h / 2 + 1, 20, "#d8f5e0", "center", 700);
  void t;
  void wrapText;
}

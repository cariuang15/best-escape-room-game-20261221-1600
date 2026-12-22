// main.js — bootstrap and input: mouse, touch and keyboard all drive the
// same puzzle logic in state.js; room.js and panels.js only draw.

import {
  newGame, interact, turnDial, pressKey, closePanel, hint,
} from "./state.js";
import {
  W, H, HOTSPOTS, HINT_RECT, SLOT, drawRoom, hintReady,
} from "./room.js";
import { drawPanel, dialButtons, keypadButtons, closeRect, againRect } from "./panels.js";
import { wakeAudio, playSound } from "./audio.js";
import { SHOTS } from "./shots.js";

const canvas = document.getElementById("game");
const status = document.getElementById("status");
const ctx = canvas.getContext("2d");

let state = newGame(performance.now());
let hoverId = null;
let focusIndex = -1;
let dialFocus = 0;
let view = { scale: 1, ox: 0, oy: 0 };

// Screenshot states (?shot=cover|dial|keypad|win), played through the
// real logic so the render is a moment any player can reach.
const shotName = new URLSearchParams(location.search).get("shot");
if (shotName && SHOTS[shotName]) {
  const focusId = SHOTS[shotName](state, performance.now());
  if (focusId) focusIndex = HOTSPOTS.findIndex((h) => h.id === focusId);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  view = {
    scale,
    ox: (canvas.width - W * scale) / 2,
    oy: (canvas.height - H * scale) / 2,
  };
}
addEventListener("resize", resize);
resize();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}

const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function announce() {
  status.textContent = state.message;
}

function act(sound) {
  playSound(sound);
  announce();
}

function restart() {
  state = newGame(performance.now());
  focusIndex = -1;
  announce();
}

canvas.addEventListener("pointermove", (event) => {
  const p = toGame(event);
  hoverId = null;
  if (!state.panel) {
    const spot = HOTSPOTS.find((h) => inside(p, h));
    hoverId = spot ? spot.id : null;
  }
  canvas.style.cursor = hoverId || state.panel ? "pointer" : "default";
});

canvas.addEventListener("pointerdown", (event) => {
  wakeAudio();
  const p = toGame(event);
  const now = performance.now();

  if (state.panel === "win") {
    if (inside(p, againRect())) { restart(); act("click"); }
    return;
  }
  if (state.panel) {
    if (state.panel === "dial") {
      const b = dialButtons().find((btn) => inside(p, btn));
      if (b) { dialFocus = b.dial; act(turnDial(state, b.dial, b.delta, now)); return; }
    }
    if (state.panel === "keypad") {
      const b = keypadButtons().find((btn) => inside(p, btn));
      if (b) { act(pressKey(state, b.key === "⌫" ? "C" : b.key, now)); return; }
    }
    if (inside(p, closeRect())) { closePanel(state); act("click"); }
    return;
  }

  if (inside(p, HINT_RECT)) {
    if (hintReady(state, now)) act(hint(state, now));
    else {
      state.message = "No hint yet — the room gives one only once you have truly stalled. Keep looking.";
      act("click");
    }
    return;
  }
  // Inventory slots select an item (using it is automatic at the right lock)
  for (let i = 0; i < SLOT.count; i++) {
    const slot = { x: SLOT.x + i * (SLOT.size + SLOT.gap), y: SLOT.y, w: SLOT.size, h: SLOT.size };
    if (inside(p, slot) && state.inventory[i]) {
      state.selected = state.selected === state.inventory[i] ? null : state.inventory[i];
      act("click");
      return;
    }
  }
  const spot = HOTSPOTS.find((h) => inside(p, h));
  if (spot) {
    focusIndex = HOTSPOTS.indexOf(spot);
    act(interact(state, spot.id, now));
  }
});

addEventListener("keydown", (event) => {
  wakeAudio();
  const now = performance.now();
  const key = event.key;

  if (state.panel === "win") {
    if (key === "r" || key === "R" || key === "Enter") { restart(); act("click"); }
    return;
  }
  if (key === "Escape" && state.panel) {
    closePanel(state);
    act("click");
    return;
  }
  if (state.panel === "dial") {
    if (key === "ArrowLeft") dialFocus = (dialFocus + 2) % 3;
    else if (key === "ArrowRight") dialFocus = (dialFocus + 1) % 3;
    else if (key === "ArrowUp") act(turnDial(state, dialFocus, 1, now));
    else if (key === "ArrowDown") act(turnDial(state, dialFocus, -1, now));
    else if (/^[0-9]$/.test(key)) {
      // Type a digit straight onto the focused dial
      const target = Number(key);
      while (state.dial[dialFocus] !== target && !state.drawerOpen) {
        const sound = turnDial(state, dialFocus, 1, now);
        if (state.drawerOpen) { act(sound); break; }
      }
      if (!state.drawerOpen) act("ratchet");
      dialFocus = Math.min(2, dialFocus + 1);
    }
    if (key.startsWith("Arrow")) event.preventDefault();
    return;
  }
  if (state.panel === "keypad") {
    if (/^[0-9]$/.test(key)) act(pressKey(state, key, now));
    else if (key === "Backspace" || key === "c" || key === "C") act(pressKey(state, "C", now));
    return;
  }
  if (state.panel) {
    if (key === "Enter" || key === " ") { closePanel(state); act("click"); }
    return;
  }

  if (key === "Tab" || key === "ArrowRight" || key === "ArrowDown") {
    focusIndex = (focusIndex + 1) % HOTSPOTS.length;
    event.preventDefault();
  } else if (key === "ArrowLeft" || key === "ArrowUp") {
    focusIndex = (focusIndex + HOTSPOTS.length - 1) % HOTSPOTS.length;
    event.preventDefault();
  } else if ((key === "Enter" || key === " ") && focusIndex >= 0) {
    act(interact(state, HOTSPOTS[focusIndex].id, now));
    event.preventDefault();
  } else if (key === "h" || key === "H") {
    if (hintReady(state, now)) act(hint(state, now));
  } else if (key === "r" || key === "R") {
    restart();
    act("click");
  }
});

function frame(nowMs) {
  const t = nowMs / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0a0f16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  const focusId = focusIndex >= 0 ? HOTSPOTS[focusIndex].id : null;
  drawRoom(ctx, state, t, hoverId, focusId);
  drawPanel(ctx, state, t);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);

// A handle for automated play-testing in a headless browser.
window.__vault = {
  get state() { return state; },
  interact: (id) => interact(state, id, performance.now()),
  turnDial: (i, d) => turnDial(state, i, d, performance.now()),
  pressKey: (k) => pressKey(state, k, performance.now()),
};

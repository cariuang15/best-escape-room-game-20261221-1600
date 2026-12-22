// shots.js — deterministic states for the maker's screenshots (?shot=…).
// Each state is reached by playing the real puzzle logic in state.js, so
// every screenshot is an honest render of a moment a player can reach.

import { interact, turnDial, pressKey } from "./state.js";

// Cover: mid-escape. Drawer open, crank and iron key found, cabinet and
// door still locked — the whole room, its locks and the inventory in frame.
export function shotCover(s, now) {
  solveDrawer(s, now);
  s.panel = null;
  interact(s, "orrery", now); // fit the crank
  interact(s, "orrery", now); // wind…
  interact(s, "orrery", now); // …the moon swings close
  interact(s, "orrery", now); // moon over sun: iron key
  s.message = "The moon kissed the sun and the orrery gave up an iron key. The padlocked cabinet is next.";
  s.startedAt = now - 154000;
  s.lastProgressAt = now;
  return null;
}

// The dial lock close-up, two digits already right.
export function shotDial(s, now) {
  interact(s, "painting", now);
  s.panel = null;
  interact(s, "desk", now);
  turnDial(s, 0, 1, now); turnDial(s, 0, 1, now); turnDial(s, 0, 1, now); // 3
  turnDial(s, 1, 1, now); // 1
  s.message = "Three bright stars, then one… the painting is the combination.";
  s.startedAt = now - 68000;
  s.lastProgressAt = now;
  return null;
}

// The keypad awake, fuse fitted, half the keeper's hour entered.
export function shotKeypad(s, now) {
  solveToFuse(s, now);
  interact(s, "keypad", now); // fit the fuse, open the panel
  pressKey(s, "0", now);
  pressKey(s, "7", now);
  s.message = "The fuse wakes the keypad. 07… and the clock died at nineteen past.";
  s.startedAt = now - 241000;
  s.lastProgressAt = now;
  return null;
}

// Out — the win screen over the open door.
export function shotWin(s, now) {
  solveToFuse(s, now);
  interact(s, "keypad", now);
  for (const k of "0719") pressKey(s, k, now);
  s.startedAt = now - 312000;
  s.wonAt = now;
  s.clicks = 23;
  return null;
}

function solveDrawer(s, now) {
  interact(s, "desk", now);
  for (let i = 0; i < 3; i++) turnDial(s, 0, 1, now);
  turnDial(s, 1, 1, now);
  for (let i = 0; i < 4; i++) turnDial(s, 2, 1, now);
}

function solveToFuse(s, now) {
  solveDrawer(s, now);
  s.panel = null;
  interact(s, "orrery", now); // fit crank
  interact(s, "orrery", now);
  interact(s, "orrery", now);
  interact(s, "orrery", now); // iron key
  interact(s, "cabinet", now); // fuse
}

export const SHOTS = {
  cover: shotCover,
  dial: shotDial,
  keypad: shotKeypad,
  win: shotWin,
};

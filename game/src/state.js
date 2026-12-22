// state.js — the vault's puzzle logic: three chained locks, no DOM, no drawing.
// Lock 1: a three-dial desk drawer. The painting's bright stars count 3-1-4.
// Lock 2: a padlocked cabinet. Its iron key hides in the orrery, wound with
//         the crank from the drawer until the moon kisses the sun.
// Lock 3: the door keypad. It needs the fuse from the cabinet, and the code
//         is the hour the wall clock died: 07:19.

export const DIAL_CODE = [3, 1, 4];
export const KEYPAD_CODE = "0719";
export const MOON_TARGET = 3; // crank turns that align the moon over the sun

export function newGame(now = 0) {
  return {
    startedAt: now,
    lastProgressAt: now,
    clicks: 0,
    hintsUsed: 0,
    message: "The vault door sealed behind you. Three locks. One room. Everything you need is already here.",
    panel: null, // 'painting' | 'clock' | 'dial' | 'note' | 'keypad' | 'win' | null
    dial: [0, 0, 0],
    drawerOpen: false,
    inventory: [], // 'crank' | 'iron-key' | 'fuse'
    selected: null,
    crankFitted: false,
    moonTurns: 0,
    orreryOpen: false,
    cabinetOpen: false,
    fuseFitted: false,
    keypadEntry: "",
    doorOpen: false,
    won: false,
    wonAt: null,
  };
}

export function locksOpen(s) {
  return (s.drawerOpen ? 1 : 0) + (s.cabinetOpen ? 1 : 0) + (s.doorOpen ? 1 : 0);
}

function progress(s, now) {
  s.lastProgressAt = now;
}

function say(s, text, sound = "click") {
  s.message = text;
  return sound;
}

function take(s, item, now) {
  if (!s.inventory.includes(item)) s.inventory.push(item);
  progress(s, now);
}

// Clicking a thing in the room. Returns a sound name for audio.js.
export function interact(s, id, now = 0) {
  if (s.won) return "click";
  s.clicks += 1;
  switch (id) {
    case "painting":
      s.panel = "painting";
      return say(s, "Three constellations. Only the bright stars were ever counted.", "paper");
    case "clock":
      s.panel = "clock";
      return say(s, "The clock died at nineteen past seven. Its hands have not moved since.", "tick");
    case "window":
      return say(s, "Rain over the harbour. The tide bell buoy blinks, far below. No way out that way.", "rain");
    case "telescope":
      return say(s, "The telescope is bolted down, aimed at a patch of cloud. The keeper trusted charts more.", "click");
    case "books":
      return say(s, "Tide tables, star atlases, a cookbook. One spine is lettered in gold: 'Count only the bright ones.'", "paper");
    case "rug":
      return say(s, "Under the rug: chalk dust and a keeper's tally marks. Nothing hidden, this time.", "click");
    case "plant":
      return say(s, "A fern, thriving on neglect. A brass tag reads: 'Water when the moon is full.'", "click");
    case "desk":
      if (!s.drawerOpen) {
        s.panel = "dial";
        return say(s, "A desk drawer with a three-dial lock. Each dial turns 0 to 9.", "click");
      }
      s.panel = "note";
      return say(s, "The drawer's note, again: 'Wind the little sky until the moon kisses the sun.'", "paper");
    case "orrery":
      return turnOrrery(s, now);
    case "cabinet":
      return openCabinet(s, now);
    case "keypad":
      if (!s.fuseFitted) {
        if (s.inventory.includes("fuse")) {
          s.fuseFitted = true;
          s.inventory = s.inventory.filter((i) => i !== "fuse");
          s.selected = null;
          progress(s, now);
          s.panel = "keypad";
          return say(s, "The fuse seats with a click. The keypad wakes, green and patient.", "power");
        }
        return say(s, "The door keypad is dark. Its fuse slot is empty — something in this room must feed it.", "buzz");
      }
      s.panel = "keypad";
      return say(s, "Four digits. The keeper would have chosen an hour that mattered.", "beep");
    case "door":
      if (s.doorOpen) return say(s, "Open. The harbour air has never smelled better.", "win");
      return say(s, "A vault door, three locks deep. The keypad beside it is the last word.", "thud");
    default:
      return "click";
  }
}

function turnOrrery(s, now) {
  if (s.orreryOpen) {
    return say(s, "The little sky rests, moon over sun. Its compartment stands empty.", "click");
  }
  if (!s.crankFitted) {
    if (s.inventory.includes("crank")) {
      s.crankFitted = true;
      s.inventory = s.inventory.filter((i) => i !== "crank");
      s.selected = null;
      progress(s, now);
      return say(s, "The crank fits the orrery's axle. Now wind the little sky.", "fit");
    }
    return say(s, "A brass orrery — sun, moon and three small planets. Its crank is missing.", "click");
  }
  s.moonTurns = (s.moonTurns + 1) % 8;
  if (s.moonTurns === MOON_TARGET) {
    s.orreryOpen = true;
    take(s, "iron-key", now);
    return say(s, "The moon kisses the sun. A compartment springs open — an iron key!", "unlock");
  }
  const away = Math.min(
    Math.abs(s.moonTurns - MOON_TARGET),
    8 - Math.abs(s.moonTurns - MOON_TARGET),
  );
  return say(
    s,
    away === 1
      ? "The moon swings close to the sun… nearly touching. One more turn?"
      : "The planets wheel around. The moon is not over the sun yet.",
    "ratchet",
  );
}

function openCabinet(s, now) {
  if (s.cabinetOpen) {
    return say(s, "The cabinet holds charts, lamp oil, and the ghost of a fuse.", "click");
  }
  if (s.inventory.includes("iron-key")) {
    s.cabinetOpen = true;
    s.inventory = s.inventory.filter((i) => i !== "iron-key");
    s.selected = null;
    take(s, "fuse", now);
    return say(s, "The iron key turns. Inside: charts, lamp oil — and a fat glass fuse. Taken.", "unlock");
  }
  return say(s, "A steel cabinet, padlocked. The padlock wants a heavy iron key.", "thud");
}

// One dial of the drawer lock, turned by +1 or -1.
export function turnDial(s, index, delta, now = 0) {
  if (s.drawerOpen) return "click";
  s.dial[index] = (s.dial[index] + delta + 10) % 10;
  if (s.dial.every((d, i) => d === DIAL_CODE[i])) {
    s.drawerOpen = true;
    take(s, "crank", now);
    s.panel = "note";
    return say(
      s,
      "3-1-4. The drawer sighs open: a crank handle, and a note in the keeper's hand.",
      "unlock",
    );
  }
  return "ratchet";
}

// One keypad press. Digits append; 'C' clears; four digits are judged at once.
export function pressKey(s, key, now = 0) {
  if (!s.fuseFitted || s.doorOpen) return "buzz";
  if (key === "C") {
    s.keypadEntry = "";
    return "beep";
  }
  if (!/^[0-9]$/.test(key) || s.keypadEntry.length >= 4) return "buzz";
  s.keypadEntry += key;
  if (s.keypadEntry.length < 4) return "beep";
  if (s.keypadEntry === KEYPAD_CODE) {
    s.doorOpen = true;
    s.won = true;
    s.wonAt = now;
    s.panel = "win";
    progress(s, now);
    return say(s, "07:19 — the hour the clock died. Bolts draw back. You are out!", "win");
  }
  s.keypadEntry = "";
  return say(s, "The keypad flashes red and forgets. That was not the keeper's hour.", "buzz");
}

export function closePanel(s) {
  if (s.panel !== "win") s.panel = null;
}

// A hint is offered only once the room has stalled (see main.js for the
// timer); each hint points at the next link of the chain, never the answer
// outright until the last one for that lock.
export function hint(s, now = 0) {
  s.hintsUsed += 1;
  s.lastProgressAt = now;
  if (!s.drawerOpen) {
    return say(
      s,
      s.hintsUsed < 2
        ? "Hint: the painting is not decoration. Count something in it, left to right."
        : "Hint: count only the bright stars in each constellation: three, then one, then four.",
      "paper",
    );
  }
  if (!s.orreryOpen) {
    return say(
      s,
      "Hint: the drawer's crank belongs to the orrery. Wind until the moon sits over the sun.",
      "paper",
    );
  }
  if (!s.cabinetOpen) {
    return say(s, "Hint: the iron key is heavy for a reason. Try the padlocked cabinet.", "paper");
  }
  if (!s.fuseFitted) {
    return say(s, "Hint: the fuse belongs in the dark slot beside the door keypad.", "paper");
  }
  return say(
    s,
    "Hint: the keeper's code is an hour. Which hour in this room stopped mattering — and stopped?",
    "paper",
  );
}

export const ITEM_NAMES = {
  crank: "Crank handle",
  "iron-key": "Iron key",
  fuse: "Glass fuse",
};

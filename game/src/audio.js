// audio.js — every sound synthesised with WebAudio; no audio files.
// Sounds start on the first click (browser autoplay rules) and stay quiet
// and mechanical: ratchets, bolts, a tide-bell chime for the win.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startRoomTone();
  } catch {
    ctx = null; // silent play is fine
  }
}

// A low harbour hum under everything, barely there.
function startRoomTone() {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = 58;
  gain.gain.value = 0.012;
  osc.connect(gain).connect(master);
  osc.start();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.006;
  lfo.connect(lfoGain).connect(gain.gain);
  lfo.start();
}

function tone(freq, dur, type = "sine", vol = 0.2, when = 0, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.15, when = 0, freq = 1200) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export function playSound(name) {
  if (!ctx) return;
  switch (name) {
    case "click":
      noise(0.05, 0.12, 0, 2000);
      break;
    case "paper":
      noise(0.22, 0.08, 0, 3200);
      break;
    case "rain":
      noise(0.7, 0.05, 0, 900);
      break;
    case "tick":
      tone(1400, 0.04, "square", 0.05);
      tone(1100, 0.04, "square", 0.05, 0.16);
      break;
    case "ratchet":
      for (let i = 0; i < 4; i++) noise(0.03, 0.14, i * 0.055, 2600);
      break;
    case "fit":
      noise(0.08, 0.18, 0, 700);
      tone(220, 0.12, "triangle", 0.15, 0.05);
      break;
    case "thud":
      tone(82, 0.22, "sine", 0.35, 0, 48);
      noise(0.1, 0.1, 0, 300);
      break;
    case "buzz":
      tone(146, 0.28, "sawtooth", 0.12);
      tone(139, 0.28, "sawtooth", 0.12);
      break;
    case "beep":
      tone(1046, 0.09, "sine", 0.16);
      break;
    case "power":
      tone(196, 0.3, "triangle", 0.16, 0, 392);
      tone(784, 0.18, "sine", 0.12, 0.18);
      break;
    case "unlock":
      noise(0.06, 0.2, 0, 1800);
      tone(523, 0.16, "triangle", 0.18, 0.07);
      tone(784, 0.24, "triangle", 0.18, 0.16);
      break;
    case "win":
      // The tide bell, then bolts, then harbour air.
      tone(659, 0.9, "sine", 0.22);
      tone(988, 0.9, "sine", 0.1);
      tone(82, 0.5, "sine", 0.3, 0.35, 55);
      noise(0.5, 0.06, 0.5, 600);
      tone(880, 1.1, "sine", 0.16, 0.8);
      tone(1318, 1.1, "sine", 0.08, 0.8);
      break;
    default:
      break;
  }
}

// Tiny WebAudio synth: every sound is an oscillator, created lazily on the
// first user gesture and wrapped so a silent browser never breaks the game.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, start, dur, type = "sine", gain = 0.16) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const t0 = ac.currentTime + start;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Audio is decoration; never let it interrupt play.
  }
}

export function playFound(combo) {
  const base = 660 + Math.min(combo, 6) * 70;
  tone(base, 0, 0.16, "triangle", 0.2);
  tone(base * 1.5, 0.07, 0.22, "triangle", 0.18);
}

export function playWrong() {
  tone(180, 0, 0.22, "sawtooth", 0.1);
  tone(140, 0.08, 0.26, "sawtooth", 0.09);
}

export function playHint() {
  tone(880, 0, 0.14, "sine", 0.14);
  tone(1174, 0.1, 0.2, "sine", 0.12);
}

export function playTick() {
  tone(1050, 0, 0.06, "square", 0.05);
}

export function playClear() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, "triangle", 0.18));
}

export function playLose() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.34, "triangle", 0.16));
}

export function playClick() {
  tone(520, 0, 0.07, "triangle", 0.1);
}

export function playPower() {
  tone(740, 0, 0.14, "triangle", 0.18);
  tone(1108, 0.08, 0.2, "triangle", 0.16);
}

export function playFever() {
  [880, 1108, 1318, 1760].forEach((f, i) => tone(f, i * 0.07, 0.24, "square", 0.09));
}

export function playShield() {
  tone(440, 0, 0.18, "sine", 0.18);
  tone(660, 0.09, 0.22, "sine", 0.14);
}

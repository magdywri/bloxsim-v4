/**
 * Clean audio helper: ONLY plays a crisp subtle confirmation sound when Send / Send Gift is pressed.
 * All UI click, typing, purchase, and error sounds are intentionally disabled per user preference.
 */

let audioCtx: AudioContext | null = null;
let soundsEnabled = true;

export function setSoundsEnabled(enabled: boolean) {
  soundsEnabled = enabled;
}

function getAudioContext(): AudioContext | null {
  if (!soundsEnabled || typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Clean, gentle Roblox-style confirmation pop/chime played ONLY when pressing Send / Send Gift.
 */
export function playSendRobuxSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [
    { freq: 659.25, start: 0, dur: 0.14, gain: 0.11 }, // E5
    { freq: 987.77, start: 0.065, dur: 0.24, gain: 0.13 }, // B5
  ];

  for (const n of notes) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, now + n.start);

    g.gain.setValueAtTime(0.0001, now + n.start);
    g.gain.linearRampToValueAtTime(n.gain, now + n.start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.02);
  }
}

/**
 * Disabled per user request: only Send plays sound.
 */
export function playPurchaseSound() {
  // Intentionally silent
}

export function playClickSound() {
  // Intentionally silent
}

export function playTypingTick() {
  // Intentionally silent
}

export function playErrorSound() {
  // Intentionally silent
}

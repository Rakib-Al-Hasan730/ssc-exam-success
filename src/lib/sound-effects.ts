type SoundKind = "tap" | "tick" | "navigate" | "toggle" | "select" | "action" | "success" | "upload" | "celebrate" | "warning" | "live";

let audioContext: AudioContext | null = null;
let lastPlayedAt = 0;

function unlockAudioFromGesture() {
  try {
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    audioContext ??= new AudioContextClass();
    if (audioContext.state === "suspended") void audioContext.resume().catch(() => undefined);
    window.removeEventListener("pointerdown", unlockAudioFromGesture);
    window.removeEventListener("keydown", unlockAudioFromGesture);
    window.removeEventListener("touchstart", unlockAudioFromGesture);
  } catch {
    // Sound remains optional if the browser does not support Web Audio.
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", unlockAudioFromGesture, { once: true, passive: true });
  window.addEventListener("keydown", unlockAudioFromGesture, { once: true });
  window.addEventListener("touchstart", unlockAudioFromGesture, { once: true, passive: true });
}

const patterns: Record<SoundKind, { notes: number[]; duration: number; volume: number; wave: OscillatorType }> = {
  tap: { notes: [660], duration: 0.065, volume: 0.035, wave: "sine" },
  tick: { notes: [880, 1175], duration: 0.085, volume: 0.026, wave: "sine" },
  navigate: { notes: [587, 784], duration: 0.095, volume: 0.032, wave: "sine" },
  toggle: { notes: [740, 988], duration: 0.075, volume: 0.03, wave: "sine" },
  select: { notes: [523, 659], duration: 0.085, volume: 0.03, wave: "sine" },
  action: { notes: [659, 880], duration: 0.085, volume: 0.034, wave: "triangle" },
  success: { notes: [659, 784, 988], duration: 0.12, volume: 0.055, wave: "sine" },
  upload: { notes: [523, 659, 784, 1047], duration: 0.105, volume: 0.042, wave: "triangle" },
  celebrate: { notes: [523, 659, 784, 988, 1175], duration: 0.13, volume: 0.06, wave: "sine" },
  warning: { notes: [880, 660, 880], duration: 0.12, volume: 0.05, wave: "triangle" },
  live: { notes: [659, 784, 1047], duration: 0.14, volume: 0.055, wave: "sine" },
};

/**
 * Small synthesized UI sounds: no external audio files, network requests or autoplay.
 * The AudioContext is created lazily from a user interaction and silently respects
 * browser autoplay policies. Calls are throttled to avoid noisy repeated feedback.
 */
export function playUiSound(kind: SoundKind) {
  if (typeof window === "undefined" || document.visibilityState === "hidden") return;
  const now = Date.now();
  if (now - lastPlayedAt < 55) return;
  lastPlayedAt = now;

  try {
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    audioContext ??= new AudioContextClass();
    const context = audioContext;
    if (context.state === "suspended") void context.resume().catch(() => undefined);

    const pattern = patterns[kind];
    pattern.notes.forEach((frequency, index) => {
      const start = context.currentTime + index * pattern.duration * 0.92;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const overtone = context.createOscillator();
      const overtoneGain = context.createGain();
      oscillator.type = pattern.wave;
      overtone.type = "sine";
      overtone.frequency.setValueAtTime(frequency * 2.01, start);
      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.exponentialRampToValueAtTime(pattern.volume * 0.16, start + 0.014);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + pattern.duration * 0.78);
      overtone.connect(overtoneGain);
      overtoneGain.connect(context.destination);
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(pattern.volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + pattern.duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + pattern.duration + 0.015);
      overtone.start(start);
      overtone.stop(start + pattern.duration * 0.8);
    });
  } catch {
    // Audio is an optional enhancement; never interrupt an exam flow.
  }
}

/**
 * Warm, premium Live Exam announcement.
 * A mellow marimba/piano-like phrase with a soft resolving chord.
 * Used only for the homepage Live Exam alert.
 */
export function playLiveExamAnnouncement(): boolean {
  if (typeof window === "undefined" || document.visibilityState === "hidden") return false;
  try {
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return false;
    audioContext ??= new AudioContextClass();
    const context = audioContext;
    if (context.state !== "running") {
      if (context.state === "suspended") void context.resume().catch(() => undefined);
      return false;
    }

    const startAt = context.currentTime + 0.045;
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, startAt);
    master.gain.exponentialRampToValueAtTime(0.42, startAt + 0.16);
    master.gain.setValueAtTime(0.42, startAt + 3.05);
    master.gain.exponentialRampToValueAtTime(0.0001, startAt + 4.65);
    master.connect(context.destination);

    // Rounded, mid-range mallet notes: deliberately avoid piercing high beeps.
    const phrase = [
      { at: 0.08, hz: 392.00, level: 0.22, decay: 0.82 },
      { at: 0.52, hz: 493.88, level: 0.20, decay: 0.88 },
      { at: 0.98, hz: 587.33, level: 0.19, decay: 0.96 },
      { at: 1.52, hz: 659.25, level: 0.18, decay: 1.08 },
      { at: 2.12, hz: 587.33, level: 0.16, decay: 1.10 },
    ];

    const playMalletNote = (frequency: number, at: number, level: number, decay: number) => {
      const when = startAt + at;
      // Fundamental gives a soft wooden/mallet body.
      const fundamental = context.createOscillator();
      const fundamentalGain = context.createGain();
      fundamental.type = "sine";
      fundamental.frequency.setValueAtTime(frequency, when);
      fundamentalGain.gain.setValueAtTime(0.0001, when);
      fundamentalGain.gain.exponentialRampToValueAtTime(level, when + 0.014);
      fundamentalGain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
      fundamental.connect(fundamentalGain);
      fundamentalGain.connect(master);
      fundamental.start(when);
      fundamental.stop(when + decay + 0.025);

      // A quiet second partial adds a natural chime shimmer without a squeaky edge.
      const partial = context.createOscillator();
      const partialGain = context.createGain();
      partial.type = "sine";
      partial.frequency.setValueAtTime(frequency * 2, when);
      partialGain.gain.setValueAtTime(0.0001, when);
      partialGain.gain.exponentialRampToValueAtTime(level * 0.075, when + 0.01);
      partialGain.gain.exponentialRampToValueAtTime(0.0001, when + decay * 0.42);
      partial.connect(partialGain);
      partialGain.connect(master);
      partial.start(when);
      partial.stop(when + decay * 0.45);
    };

    phrase.forEach(note => playMalletNote(note.hz, note.at, note.level, note.decay));

    // Soft major chord at the end, like a gentle musical sign-off.
    [
      { hz: 392.00, level: 0.105, delay: 2.78 },
      { hz: 493.88, level: 0.095, delay: 2.82 },
      { hz: 587.33, level: 0.085, delay: 2.86 },
      { hz: 783.99, level: 0.055, delay: 2.92 },
    ].forEach(note => playMalletNote(note.hz, note.delay, note.level, 1.55));

    // A quiet lower harmonic bed gives the ending warmth and body.
    [196.00, 246.94, 293.66].forEach((frequency, index) => {
      const when = startAt + 2.72;
      const pad = context.createOscillator();
      const padGain = context.createGain();
      const lowPass = context.createBiquadFilter();
      pad.type = "sine";
      pad.frequency.setValueAtTime(frequency, when);
      lowPass.type = "lowpass";
      lowPass.frequency.setValueAtTime(680, when);
      padGain.gain.setValueAtTime(0.0001, when);
      padGain.gain.exponentialRampToValueAtTime(0.018 - index * 0.003, when + 0.35);
      padGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 4.55 + index * 0.04);
      pad.connect(lowPass);
      lowPass.connect(padGain);
      padGain.connect(master);
      pad.start(when);
      pad.stop(startAt + 4.62 + index * 0.04);
    });

    return true;
  } catch {
    return false;
  }
}

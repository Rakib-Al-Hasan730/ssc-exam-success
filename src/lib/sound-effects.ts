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
 * Distinctive, gentle Live Exam announcement.
 * A six-second rising musical chime with warm harmony and a clear bell finish.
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

    const startAt = context.currentTime + 0.06;
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, startAt);
    master.gain.exponentialRampToValueAtTime(0.58, startAt + 0.28);
    master.gain.setValueAtTime(0.58, startAt + 4.25);
    master.gain.exponentialRampToValueAtTime(0.0001, startAt + 5.65);
    master.connect(context.destination);

    // Soft, rounded bell tones in a gentle major-key phrase: alerting but never harsh.
    const notes = [
      { at: 0.12, hz: 659.25, gain: 0.105, decay: 0.95 },
      { at: 0.62, hz: 783.99, gain: 0.115, decay: 1.05 },
      { at: 1.20, hz: 987.77, gain: 0.12, decay: 1.15 },
      { at: 1.92, hz: 880.00, gain: 0.105, decay: 1.10 },
      { at: 2.52, hz: 1046.50, gain: 0.12, decay: 1.2 },
      { at: 3.18, hz: 1174.66, gain: 0.13, decay: 1.3 },
      { at: 3.92, hz: 1318.51, gain: 0.12, decay: 1.45 },
    ];
    for (const note of notes) {
      const bell = context.createOscillator();
      const overtone = context.createOscillator();
      const bodyGain = context.createGain();
      const overtoneGain = context.createGain();
      bell.type = "sine";
      bell.frequency.setValueAtTime(note.hz, startAt + note.at);
      overtone.type = "sine";
      overtone.frequency.setValueAtTime(note.hz * 2.756, startAt + note.at);
      bodyGain.gain.setValueAtTime(0.0001, startAt + note.at);
      bodyGain.gain.exponentialRampToValueAtTime(note.gain, startAt + note.at + 0.018);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, startAt + note.at + note.decay);
      overtoneGain.gain.setValueAtTime(0.0001, startAt + note.at);
      overtoneGain.gain.exponentialRampToValueAtTime(note.gain * 0.16, startAt + note.at + 0.012);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startAt + note.at + note.decay * 0.48);
      bell.connect(bodyGain); bodyGain.connect(master);
      overtone.connect(overtoneGain); overtoneGain.connect(master);
      bell.start(startAt + note.at); bell.stop(startAt + note.at + note.decay + 0.02);
      overtone.start(startAt + note.at); overtone.stop(startAt + note.at + note.decay * 0.5);
    }

    // A warm, quiet harmonic cushion makes the chimes feel soft rather than sharp.
    [329.63, 392.00, 493.88].forEach((frequency, index) => {
      const pad = context.createOscillator();
      const gain = context.createGain();
      pad.type = "sine";
      pad.frequency.setValueAtTime(frequency, startAt + 0.15);
      gain.gain.setValueAtTime(0.0001, startAt + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.018, startAt + 0.55);
      gain.gain.setValueAtTime(0.014, startAt + 3.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 5.45 + index * 0.05);
      pad.connect(gain); gain.connect(master);
      pad.start(startAt + 0.15); pad.stop(startAt + 5.5 + index * 0.05);
    });
    return true;
  } catch {
    return false;
  }
}

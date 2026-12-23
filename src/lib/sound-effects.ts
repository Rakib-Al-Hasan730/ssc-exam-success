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

    const startAt = context.currentTime + 0.08;
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, startAt);
    master.gain.exponentialRampToValueAtTime(0.72, startAt + 0.22);
    master.gain.setValueAtTime(0.72, startAt + 4.9);
    master.gain.exponentialRampToValueAtTime(0.0001, startAt + 6.15);
    master.connect(context.destination);

    // Soft, warm harmonic bed — deliberately musical, never a buzzer/alarm tone.
    const chords = [
      { at: 0.00, notes: [261.63, 329.63, 392.00], duration: 1.12 },
      { at: 1.22, notes: [293.66, 369.99, 440.00], duration: 1.12 },
      { at: 2.44, notes: [329.63, 415.30, 493.88], duration: 1.12 },
      { at: 3.66, notes: [349.23, 440.00, 523.25], duration: 1.42 },
    ];
    for (const chord of chords) {
      for (const frequency of chord.notes) {
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(frequency, startAt + chord.at);
        gain.gain.setValueAtTime(0.0001, startAt + chord.at);
        gain.gain.exponentialRampToValueAtTime(0.10, startAt + chord.at + 0.12);
        gain.gain.setValueAtTime(0.075, startAt + chord.at + chord.duration * 0.55);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + chord.at + chord.duration);
        osc.connect(gain);
        gain.connect(master);
        osc.start(startAt + chord.at);
        osc.stop(startAt + chord.at + chord.duration + 0.02);
      }
    }

    // Recognisable ascending chime phrase over the harmony.
    const melody = [
      { at: 0.28, hz: 659.25 }, { at: 0.72, hz: 783.99 },
      { at: 1.48, hz: 880.00 }, { at: 1.92, hz: 987.77 },
      { at: 2.70, hz: 1046.50 }, { at: 3.14, hz: 1174.66 },
      { at: 4.02, hz: 1318.51 }, { at: 4.48, hz: 1567.98 },
    ];
    for (const note of melody) {
      const bell = context.createOscillator();
      const gain = context.createGain();
      bell.type = "sine";
      bell.frequency.setValueAtTime(note.hz, startAt + note.at);
      gain.gain.setValueAtTime(0.0001, startAt + note.at);
      gain.gain.exponentialRampToValueAtTime(0.16, startAt + note.at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + note.at + 0.72);
      bell.connect(gain);
      gain.connect(master);
      bell.start(startAt + note.at);
      bell.stop(startAt + note.at + 0.76);
    }

    // Gentle high bell tail gives the alert a memorable, polished ending.
    [1567.98, 1975.53, 2349.32].forEach((frequency, index) => {
      const at = startAt + 5.02 + index * 0.16;
      const bell = context.createOscillator();
      const gain = context.createGain();
      bell.type = "sine";
      bell.frequency.setValueAtTime(frequency, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.11 - index * 0.02, at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.92);
      bell.connect(gain);
      gain.connect(master);
      bell.start(at);
      bell.stop(at + 0.95);
    });
    return true;
  } catch {
    return false;
  }
}

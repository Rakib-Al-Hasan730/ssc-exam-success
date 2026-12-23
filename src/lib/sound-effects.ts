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
 * Longer, distinctive Live Exam announcement (about 2.4 seconds).
 * It is intentionally reserved for homepage live-exam presence alerts.
 */
/**
 * Premium Live Exam broadcast announcement (about 4.6 seconds).
 * Warm layered chords, a rising three-part motif and a soft bell-like finish.
 * Reserved for the homepage Live Exam announcement only.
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
    const start = context.currentTime + 0.08;
    const chords = [
      { at: 0, notes: [392.0, 493.88, 587.33], length: 0.88, volume: 0.026 },
      { at: 1.02, notes: [440.0, 554.37, 659.25], length: 0.92, volume: 0.029 },
      { at: 2.12, notes: [493.88, 622.25, 739.99], length: 1.02, volume: 0.031 },
      { at: 3.30, notes: [587.33, 739.99, 880.0], length: 1.12, volume: 0.032 },
    ];
    for (const chord of chords) {
      for (const frequency of chord.notes) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start + chord.at);
        gain.gain.setValueAtTime(0.0001, start + chord.at);
        gain.gain.exponentialRampToValueAtTime(chord.volume, start + chord.at + 0.055);
        gain.gain.setValueAtTime(chord.volume * 0.78, start + chord.at + chord.length * 0.48);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + chord.at + chord.length);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start + chord.at);
        oscillator.stop(start + chord.at + chord.length + 0.03);
      }
    }
    // Gentle bell overtones at the end create a recognisable, premium finish.
    [1174.66, 1479.98, 1760].forEach((frequency, index) => {
      const at = start + 3.78 + index * 0.12;
      const bell = context.createOscillator();
      const gain = context.createGain();
      bell.type = "sine";
      bell.frequency.setValueAtTime(frequency, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.018 - index * 0.003, at + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.72);
      bell.connect(gain);
      gain.connect(context.destination);
      bell.start(at);
      bell.stop(at + 0.75);
    });
    return true;
  } catch {
    return false;
  }
}

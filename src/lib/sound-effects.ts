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
/**
 * Short cinematic page transition: a filtered airy sweep with a soft two-note finish.
 * Synthesized locally; no external assets, network requests, or autoplay.
 */
export function playPageTransitionSound(enteringHome = false) {
  if (typeof window === "undefined" || document.visibilityState === "hidden") return;
  try {
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    audioContext ??= new AudioContextClass();
    const context = audioContext;
    if (context.state === "suspended") void context.resume().catch(() => undefined);
    if (context.state !== "running") return;
    const now = context.currentTime + 0.025;
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(enteringHome ? 0.19 : 0.13, now + 0.055);
    master.gain.exponentialRampToValueAtTime(0.0001, now + (enteringHome ? 0.62 : 0.34));
    master.connect(context.destination);

    // Soft filtered noise creates the airy "swish" without a harsh synthetic beep.
    const length = Math.floor(context.sampleRate * 0.28);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const noise = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const noiseGain = context.createGain();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(850, now + 0.28);
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.10, now + 0.10);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);
    noise.buffer = buffer;
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);
    noise.stop(now + 0.30);

    const notes = enteringHome
      ? [{ hz: 523.25, at: 0.20, level: 0.18 }, { hz: 659.25, at: 0.31, level: 0.15 }, { hz: 783.99, at: 0.43, level: 0.12 }]
      : [{ hz: 587.33, at: 0.19, level: 0.12 }, { hz: 783.99, at: 0.25, level: 0.09 }];
    notes.forEach(({ hz, at, level }) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(hz, now + at);
      gain.gain.setValueAtTime(0.0001, now + at);
      gain.gain.exponentialRampToValueAtTime(level, now + at + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + (enteringHome ? 0.27 : 0.15));
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(now + at);
      oscillator.stop(now + at + (enteringHome ? 0.29 : 0.17));
    });
  } catch {
    // Sound is optional and must never interrupt navigation.
  }
}

/**
 * Clear, premium Live Exam alert: a short rising two-pulse signal with a warm finish.
 * Designed to be noticeable without sounding like a phone alarm or harsh buzzer.
 */
/**
 * Broadcast-style Live Exam alert. A firm, recognizable two-tone signal,
 * with a short air/noise edge and a clear pause between calls. Not a musical chime.
 * Synthesized locally; no external files or network requests.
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
    master.gain.exponentialRampToValueAtTime(0.78, startAt + 0.025);
    master.gain.setValueAtTime(0.78, startAt + 2.65);
    master.gain.exponentialRampToValueAtTime(0.0001, startAt + 3.05);
    master.connect(context.destination);

    // Two alternating, sustained alert calls with a distinct pause.
    const calls = [
      { at: 0.00, duration: 0.48, from: 740, to: 988 },
      { at: 0.68, duration: 0.48, from: 988, to: 740 },
      { at: 1.42, duration: 0.48, from: 740, to: 988 },
      { at: 2.10, duration: 0.38, from: 988, to: 880 },
    ];
    calls.forEach(({ at, duration, from, to }) => {
      const when = startAt + at;
      const osc = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(from, when);
      osc.frequency.exponentialRampToValueAtTime(to, when + duration * 0.82);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1850, when);
      filter.Q.setValueAtTime(0.65, when);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.19, when + 0.035);
      gain.gain.setValueAtTime(0.19, when + duration * 0.68);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(when);
      osc.stop(when + duration + 0.015);
    });

    // A subtle low-mid body makes the signal carry on phone speakers.
    const body = context.createOscillator();
    const bodyGain = context.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(370, startAt);
    bodyGain.gain.setValueAtTime(0.0001, startAt);
    bodyGain.gain.linearRampToValueAtTime(0.065, startAt + 0.05);
    bodyGain.gain.setValueAtTime(0.065, startAt + 2.45);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 2.9);
    body.connect(bodyGain);
    bodyGain.connect(master);
    body.start(startAt);
    body.stop(startAt + 2.92);

    return true;
  } catch {
    return false;
  }
}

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
    master.gain.linearRampToValueAtTime(0.58, startAt + 0.22);
    master.gain.setValueAtTime(0.58, startAt + 2.55);
    master.gain.exponentialRampToValueAtTime(0.0001, startAt + 3.05);
    master.connect(context.destination);

    // One smooth broadcast-style "ooo" swell; no alternating peep/pu pulses.
    const voice = context.createOscillator();
    const voiceGain = context.createGain();
    const formant = context.createBiquadFilter();
    voice.type = "triangle";
    voice.frequency.setValueAtTime(410, startAt);
    voice.frequency.exponentialRampToValueAtTime(535, startAt + 1.05);
    voice.frequency.exponentialRampToValueAtTime(465, startAt + 2.95);
    formant.type = "lowpass";
    formant.frequency.setValueAtTime(1150, startAt);
    formant.frequency.linearRampToValueAtTime(1450, startAt + 1.1);
    formant.Q.setValueAtTime(0.75, startAt);
    voiceGain.gain.setValueAtTime(0.0001, startAt);
    voiceGain.gain.linearRampToValueAtTime(0.23, startAt + 0.24);
    voiceGain.gain.setValueAtTime(0.23, startAt + 2.55);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 3.02);
    voice.connect(formant);
    formant.connect(voiceGain);
    voiceGain.connect(master);
    voice.start(startAt);
    voice.stop(startAt + 3.04);

    const harmonic = context.createOscillator();
    const harmonicGain = context.createGain();
    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(820, startAt);
    harmonic.frequency.exponentialRampToValueAtTime(1070, startAt + 1.05);
    harmonic.frequency.exponentialRampToValueAtTime(930, startAt + 2.95);
    harmonicGain.gain.setValueAtTime(0.0001, startAt);
    harmonicGain.gain.linearRampToValueAtTime(0.045, startAt + 0.32);
    harmonicGain.gain.setValueAtTime(0.045, startAt + 2.48);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 3.0);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(master);
    harmonic.start(startAt);
    harmonic.stop(startAt + 3.03);

    return true;
  } catch {
    return false;
  }
}

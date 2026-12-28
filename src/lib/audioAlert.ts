// Web Audio API siren generator for PASS man-down and critical emergency alerts
let audioCtx: AudioContext | null = null;
let beepInterval: number | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

export function playPassTone(freq = 2800, durationMs = 180) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Ignore autoplay restrictions safely
  }
}

export function startPassEmergencyAlarm() {
  stopPassEmergencyAlarm();
  let toggle = false;
  playPassTone(2900, 220);
  beepInterval = window.setInterval(() => {
    toggle = !toggle;
    playPassTone(toggle ? 2200 : 3000, 220);
  }, 420);
}

export function stopPassEmergencyAlarm() {
  if (beepInterval !== null) {
    window.clearInterval(beepInterval);
    beepInterval = null;
  }
}

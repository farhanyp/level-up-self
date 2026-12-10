let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new Ctor();
  }
  return sharedCtx;
}

/**
 * Resumes Web AudioContext on user gesture so subsequent timer ticks play reliably.
 */
export async function unlockFocusAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === "running";
}

function emitTick(ctx: AudioContext, isEvenSecond: boolean): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  // Crisp pitch-drop transient (~40ms) audible on laptop and phone speakers
  osc.type = "triangle";
  osc.frequency.setValueAtTime(isEvenSecond ? 1400 : 1100, now);
  osc.frequency.exponentialRampToValueAtTime(
    isEvenSecond ? 420 : 340,
    now + 0.032
  );

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.28, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.045);
}

/**
 * Plays a mechanical tick/tock pulse via Web Audio API.
 */
export function playTickSound(isEvenSecond: boolean): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "running") {
    emitTick(ctx, isEvenSecond);
    return;
  }
  if (ctx.state === "suspended") {
    ctx
      .resume()
      .then(() => {
        if (ctx.state === "running") emitTick(ctx, isEvenSecond);
      })
      .catch(() => {});
  }
}

function emitChime(ctx: AudioContext): void {
  const notes = [523.25, 659.25];
  notes.forEach((freq, idx) => {
    const start = ctx.currentTime + idx * 0.14;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.55);
  });
}

/**
 * Plays a gentle two-note completion chime when a focus session finishes.
 */
export function playCompletionChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "running") {
    emitChime(ctx);
    return;
  }
  if (ctx.state === "suspended") {
    ctx
      .resume()
      .then(() => {
        if (ctx.state === "running") emitChime(ctx);
      })
      .catch(() => {});
  }
}

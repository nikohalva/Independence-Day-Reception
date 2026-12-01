// Fully synthesized sound (Web Audio). No audio files. Every method is a safe
// no-op before unlock() and whenever AudioContext is unavailable or throws.

const FORMANTS = [[500, 1500], [700, 1200], [350, 2200], [900, 1800], [450, 2700]];
const CHORD = [196.0, 261.63, 329.63, 392.0]; // G3 C4 E4 G4
const ARP = [392.0, 523.25, 659.25, 783.99, 659.25, 523.25]; // G4 C5 E5 G5 E5 C5

export function createSound(AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  let ctx = null, master = null, noise = null, failed = false;
  let muted = false;
  let babbleToken = 0, babbleTimer = null;
  let amb = null;

  const safe = (fn) => { try { fn(); } catch { /* audio must never break the game */ } };
  const ready = () => ctx !== null && !failed;

  function tone(type, freq, t0, dur, peak, dest = master) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.01, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noiseBurst(t0, dur, filterType, f0, f1, peak, q = 1) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; src.loop = true;
    f.type = filterType; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  function syllable(pitch) {
    const t0 = ctx.currentTime, dur = 0.07 + Math.random() * 0.07;
    const base = 180 * pitch * (1 + (Math.random() * 0.3 - 0.15));
    const [a, b] = FORMANTS[Math.floor(Math.random() * FORMANTS.length)];
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = Math.random() < 0.5 ? 'square' : 'sawtooth';
    o.frequency.value = base;
    f.type = 'bandpass'; f.Q.value = 4;
    f.frequency.setValueAtTime(a, t0);
    f.frequency.setValueAtTime(b, t0 + dur / 2);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.16, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
    return dur;
  }

  function stopBabble() {
    babbleToken++;
    if (babbleTimer !== null) { clearTimeout(babbleTimer); babbleTimer = null; }
  }

  function babble(pitch, seconds) {
    if (!ready()) return;
    safe(() => {
      stopBabble();
      const token = babbleToken;
      const endAt = Date.now() + seconds * 1000;
      const step = () => {
        babbleTimer = null;
        if (token !== babbleToken || Date.now() >= endAt) return;
        let dur = 0.1;
        safe(() => { dur = syllable(pitch); });
        // small gap between syllables so it reads as speech
        babbleTimer = setTimeout(step, dur * 1000 + 15 + Math.random() * 35);
      };
      step();
    });
  }

  function slap() {
    if (!ready()) return;
    safe(() => {
      const t0 = ctx.currentTime;
      noiseBurst(t0, 0.06, 'lowpass', 1500, 1500, 0.5, 0.7);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 120;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.5, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.1);
    });
  }

  function whoosh() {
    if (!ready()) return;
    safe(() => noiseBurst(ctx.currentTime, 0.25, 'bandpass', 2000, 400, 0.35, 1.5));
  }

  function jingle() {
    if (!ready()) return;
    safe(() => {
      const t0 = ctx.currentTime;
      [783.99, 1046.5, 1318.51].forEach((f, i) => tone('sine', f, t0 + i * 0.09, 0.28, 0.12));
    });
  }

  function startAmbience() {
    if (!ready() || amb) return;
    safe(() => {
      const t0 = ctx.currentTime;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, t0);
      out.gain.linearRampToValueAtTime(1, t0 + 1.0);
      out.connect(master);
      const nodes = [];
      // murmur: looping noise, low-passed hard so it sits like a distant crowd
      const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), ng = ctx.createGain();
      src.buffer = noise; src.loop = true;
      lp.type = 'lowpass'; lp.frequency.value = 500;
      ng.gain.value = 0.05;
      src.connect(lp); lp.connect(ng); ng.connect(out);
      src.start(t0); nodes.push(src);
      // sustained chord, about -24 dB overall
      const chordGain = ctx.createGain();
      chordGain.gain.value = 0.015;
      chordGain.connect(out);
      for (const f of CHORD) {
        const o = ctx.createOscillator();
        o.type = 'triangle'; o.frequency.value = f;
        o.connect(chordGain); o.start(t0); nodes.push(o);
      }
      // slow triangle arpeggio
      const arpGain = ctx.createGain();
      arpGain.gain.value = 1;
      arpGain.connect(out);
      let i = 0;
      const timer = setInterval(() => safe(() => {
        if (ctx.state !== 'running') return; // don't pile up tones while suspended
        tone('triangle', ARP[i++ % ARP.length], ctx.currentTime, 1.4, 0.03, arpGain);
      }), 900);
      amb = { out, nodes, timer };
    });
  }

  function stopAmbience() {
    const a = amb;
    if (!a) return;
    amb = null;
    clearInterval(a.timer);
    safe(() => {
      const t = ctx.currentTime;
      a.out.gain.cancelScheduledValues?.(t);
      a.out.gain.setValueAtTime(a.out.gain.value || 1, t);
      a.out.gain.linearRampToValueAtTime(0.0001, t + 0.3);
      for (const n of a.nodes) safe(() => n.stop(t + 0.35));
    });
  }

  function applyMute() {
    if (!ready() || !master) return;
    safe(() => {
      const t = ctx.currentTime, target = muted ? 0 : 1;
      master.gain.cancelScheduledValues?.(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(target, t + 0.05);
    });
  }

  function setMuted(m) { muted = !!m; applyMute(); }

  async function unlock() {
    try {
      if (failed || !AudioCtx) return;
      if (!ctx) {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 1;
        master.connect(ctx.destination);
        const len = Math.max(1, Math.floor(ctx.sampleRate));
        noise = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') await ctx.resume();
    } catch {
      failed = true; ctx = null; master = null;
    }
  }

  return {
    unlock, babble, stopBabble, slap, whoosh, jingle, startAmbience, stopAmbience, setMuted,
    get muted() { return muted; },
  };
}

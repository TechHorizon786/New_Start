// ---------------------------------------------------------------------------
// Chidiya Ud! — offline AudioEngine
//
// Native target uses modular OGG clips (vo_hi_bhains.ogg + ud_normal_01.ogg)
// preloaded in SoundPool/AVAudioEngine. On web we mirror the same 2-clip
// stitching architecture with the on-device SpeechSynthesis voice (zero
// network) for <Name> and 5 parameter variations of the "Ud!" suffix, while
// all beats / buzzers / dings are synthesized with WebAudio (zero assets).
// ---------------------------------------------------------------------------

import type { GameItem, TextLang, VoiceLang } from "./types";

interface UdVariation {
  rate: number;
  pitch: number;
  volume: number;
}

// Mirrors ud_normal_01 / ud_fast_02 / ud_tease_03 / ud_high_04 / ud_whisper_05
const UD_VARIATIONS: UdVariation[] = [
  { rate: 1.02, pitch: 1.05, volume: 1 }, // normal
  { rate: 1.24, pitch: 1.12, volume: 1 }, // fast
  { rate: 0.92, pitch: 1.38, volume: 1 }, // tease
  { rate: 1.0, pitch: 1.65, volume: 1 }, // high
  { rate: 0.82, pitch: 0.72, volume: 0.85 }, // whisper
];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private voicesLoaded = false;
  private udIndex = 0;

  voiceOn = true;
  sfxOn = true;

  /** Must be called from a user gesture (Start button). */
  unlock(): void {
    this.ensureContext();
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    this.loadVoices();
    // Prime the speech engine inside the gesture.
    try {
      const synth = window.speechSynthesis;
      if (synth) {
        synth.getVoices();
        const prime = new SpeechSynthesisUtterance(" ");
        prime.volume = 0;
        synth.speak(prime);
      }
    } catch {
      /* speech unavailable */
    }
  }

  setEnabled(opts: { voiceOn?: boolean; sfxOn?: boolean }): void {
    if (opts.voiceOn !== undefined) this.voiceOn = opts.voiceOn;
    if (opts.sfxOn !== undefined) this.sfxOn = opts.sfxOn;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.sfxOn ? 0.9 : 0, this.ctx.currentTime, 0.02);
    }
    if (!this.voiceOn) this.cancelSpeech();
  }

  // ------------------------------------------------------------- WebAudio ----
  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.sfxOn ? 0.9 : 0;
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 1;
      this.sfxBus.connect(this.master);
    }
    return this.ctx;
  }

  /** Generic enveloped oscillator tone. */
  private tone(opts: {
    freq: number;
    to?: number;
    duration: number;
    type?: OscillatorType;
    gain?: number;
    delay?: number;
  }): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || !this.sfxOn) return;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.to), t0 + opts.duration);
    }
    const peak = opts.gain ?? 0.22;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + opts.duration + 0.05);
  }

  private noiseBurst(duration: number, gainVal: number, delay = 0, hp = 1200): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || !this.sfxOn) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(t0);
  }

  /** Soft heartbeat beat during the ready lock. */
  beat(step = 0): void {
    this.tone({ freq: step % 2 === 0 ? 150 : 120, to: 55, duration: 0.16, type: "sine", gain: 0.32 });
    if (step % 2 === 1) this.noiseBurst(0.05, 0.05, 0, 3000);
  }

  /** The crack exactly when "Ud!" fires — tight sync anchor. */
  udCrack(variant = 0): void {
    this.tone({ freq: 190 + variant * 18, to: 60, duration: 0.18, type: "triangle", gain: 0.4 });
    this.noiseBurst(0.09, 0.16, 0, 900);
    this.tone({ freq: 660 + variant * 60, duration: 0.09, type: "square", gain: 0.05, delay: 0.01 });
  }

  lockBlip(): void {
    this.tone({ freq: 520, to: 780, duration: 0.09, type: "sine", gain: 0.16 });
  }

  pop(): void {
    this.tone({ freq: 320, to: 620, duration: 0.08, type: "triangle", gain: 0.18 });
  }

  correct(combo = 0): void {
    const base = 660 + Math.min(combo, 12) * 28;
    this.tone({ freq: base, duration: 0.1, type: "sine", gain: 0.2 });
    this.tone({ freq: base * 1.5, duration: 0.16, type: "sine", gain: 0.18, delay: 0.07 });
  }

  /** Comic descending buzzer for "Animal uda diya!" */
  buzzer(): void {
    this.tone({ freq: 240, to: 120, duration: 0.28, type: "sawtooth", gain: 0.2 });
    this.tone({ freq: 180, to: 70, duration: 0.42, type: "square", gain: 0.12, delay: 0.12 });
    this.noiseBurst(0.18, 0.1, 0, 500);
  }

  falseStart(): void {
    this.tone({ freq: 300, to: 180, duration: 0.16, type: "square", gain: 0.14 });
    this.tone({ freq: 200, to: 120, duration: 0.22, type: "square", gain: 0.12, delay: 0.14 });
  }

  heartLoss(): void {
    this.tone({ freq: 420, to: 180, duration: 0.3, type: "sine", gain: 0.2 });
  }

  fanfare(won = true): void {
    if (won) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) =>
        this.tone({ freq: f, duration: 0.22, type: "triangle", gain: 0.22, delay: i * 0.13 }),
      );
      this.noiseBurst(0.3, 0.06, 0.4, 4000);
    } else {
      [392, 330, 262].forEach((f, i) =>
        this.tone({ freq: f, duration: 0.3, type: "sine", gain: 0.18, delay: i * 0.18 }),
      );
    }
  }

  // -------------------------------------------------------------- Speech ----
  private loadVoices(): void {
    if (this.voicesLoaded || typeof window === "undefined" || !window.speechSynthesis) return;
    const collect = () => {
      this.voices = window.speechSynthesis.getVoices();
      if (this.voices.length > 0) this.voicesLoaded = true;
    };
    collect();
    window.speechSynthesis.onvoiceschanged = collect;
  }

  private pickVoice(lang: string): SpeechSynthesisVoice | null {
    if (!this.voicesLoaded) this.loadVoices();
    const prefix = lang.split("-")[0];
    return (
      this.voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ??
      this.voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ??
      null
    );
  }

  private speak(
    text: string,
    lang: string,
    opts: { rate?: number; pitch?: number; volume?: number; onEnd?: () => void } = {},
  ): void {
    if (!this.voiceOn || typeof window === "undefined" || !window.speechSynthesis) {
      opts.onEnd?.();
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      const v = this.pickVoice(lang);
      if (v) u.voice = v;
      u.rate = opts.rate ?? 0.98;
      u.pitch = opts.pitch ?? 1;
      u.volume = opts.volume ?? 1;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        opts.onEnd?.();
      };
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
      // Watchdog: some engines never fire onend.
      window.setTimeout(finish, Math.max(900, text.length * 70 + 700));
    } catch {
      opts.onEnd?.();
    }
  }

  /**
   * Clip A — subject name. Calls onDone when the name clip finishes
   * (or after a safe estimate), so the engine can insert the suspense gap.
   */
  speakSubject(item: GameItem, voiceLang: VoiceLang, onDone?: () => void): void {
    const text =
      voiceLang === "hi"
        ? item.labels.hi
        : voiceLang === "en"
          ? item.labels.en
          : item.labels.hinglish;
    const lang = voiceLang === "en" ? "en-IN" : "hi-IN";
    this.speak(text, lang, { rate: voiceLang === "hi" ? 0.92 : 0.96, pitch: 1.02, onEnd: onDone });
  }

  /** Clip B — one of 5 "Ud!" suffix variations, picked cyclically+randomly. */
  speakUd(): number {
    const variant = (this.udIndex + Math.floor(Math.random() * UD_VARIATIONS.length)) % 5;
    this.udIndex = variant + 1;
    const v = UD_VARIATIONS[variant];
    // Devanagari "उड़!" reads with authentic Hindi punch for hi/hinglish.
    this.speak("उड़!", "hi-IN", { rate: v.rate, pitch: v.pitch, volume: v.volume });
    return variant;
  }

  /** Funny roast callout after an elimination. */
  speakRoast(text: string, lang: TextLang): void {
    const speechLang = lang === "en" ? "en-IN" : "hi-IN";
    const spoken = lang === "en" ? text : text; // Devanagari + Hinglish both use hi-IN
    window.setTimeout(() => this.speak(spoken, speechLang, { rate: 1.02, pitch: 1.1 }), 260);
  }

  cancelSpeech(): void {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* noop */
    }
  }

  /** Full teardown when leaving the arena. */
  stopAll(): void {
    this.cancelSpeech();
    if (this.ctx && this.ctx.state === "running") {
      // Keep the context alive for reuse; just silence via suspend is avoided
      // because unlock() resumes it. Nothing else to stop (all SFX are short).
    }
  }
}

/** Shared singleton — mirrors the preloaded SoundPool of the native build. */
export const audio = new AudioEngine();

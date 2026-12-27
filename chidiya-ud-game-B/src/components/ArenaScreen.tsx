import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { MatchEngine, type EngineSnapshot } from "@/game/MatchEngine";
import { BOT_PROFILES, RULE_META, streakMultiplier } from "@/game/engine";
import { loadProfile, type ProfileSettings } from "@/game/storage";
import type { MatchConfig, SeatPosition, SeatRuntime } from "@/game/types";
import { cn } from "@/utils/cn";
import SummaryScreen from "./SummaryScreen";
import { SpeakerBars } from "./ui";

// ============================================================ GameScreen ====
export default function GameScreen({
  config,
  onHome,
  onSettingsChange,
}: {
  config: MatchConfig;
  onHome: () => void;
  onSettingsChange: (patch: Partial<ProfileSettings>) => void;
}) {
  const engineRef = useRef<MatchEngine | null>(null);
  if (engineRef.current === null) engineRef.current = new MatchEngine(config);
  const engine = engineRef.current;
  const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot);

  useEffect(() => {
    engine.start();
    return () => engine.destroy();
  }, [engine]);

  if (snap.result) {
    return (
      <SummaryScreen
        summary={snap.result}
        profile={loadProfile()}
        lang={config.textLang}
        onRematch={() => engine.rematch()}
        onHome={onHome}
      />
    );
  }

  return <Arena engine={engine} snap={snap} config={config} onHome={onHome} onSettingsChange={onSettingsChange} />;
}

// ================================================================ Arena =====
const KEY_CODES = ["Space", "Enter", "KeyQ", "KeyP", "KeyZ", "KeyM"];

function keyLabel(code: string): string {
  if (code === "Space") return "Space";
  if (code.startsWith("Key")) return code.slice(3);
  return code;
}

function Arena({
  engine,
  snap,
  config,
  onHome,
  onSettingsChange,
}: {
  engine: MatchEngine;
  snap: EngineSnapshot;
  config: MatchConfig;
  onHome: () => void;
  onSettingsChange: (patch: Partial<ProfileSettings>) => void;
}) {
  const [voiceOn, setVoiceOn] = useState(config.voiceOn);
  const [sfxOn, setSfxOn] = useState(config.sfxOn);

  // True multi-key fallback for desktop testing.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEY_CODES.includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) engine.key(e.code, true);
      } else if (e.code === "Escape") {
        engine.pause();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (KEY_CODES.includes(e.code)) {
        e.preventDefault();
        engine.key(e.code, false);
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [engine]);

  // Wake lock + auto-pause when the tab/app is hidden.
  useEffect(() => {
    type WakeLock = { release: () => Promise<void> };
    type NavigatorWithWake = Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
    let lock: WakeLock | null = null;
    const nav = navigator as NavigatorWithWake;
    const request = () => {
      nav.wakeLock
        ?.request("screen")
        .then((w) => {
          lock = w;
        })
        .catch(() => undefined);
    };
    request();
    const onVisibility = () => {
      if (document.visibilityState === "visible") request();
      else engine.pause();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      lock?.release().catch(() => undefined);
    };
  }, [engine]);

  const updateVoice = (v: boolean) => {
    setVoiceOn(v);
    engine.updateAudio({ voiceOn: v });
    onSettingsChange({ voiceOn: v });
  };
  const updateSfx = (v: boolean) => {
    setSfxOn(v);
    engine.updateAudio({ sfxOn: v });
    onSettingsChange({ sfxOn: v });
  };

  const seatAt = (pos: SeatPosition) => snap.seats.find((s) => s.position === pos);
  const pad = (pos: SeatPosition) => {
    const s = seatAt(pos);
    return s ? <PlayerPad key={s.id} seat={s} snap={snap} config={config} engine={engine} /> : null;
  };

  const n = config.seats.length;

  return (
    <div
      className="table-felt no-callout relative flex h-dvh flex-col overflow-hidden"
      data-testid="arena"
      data-phase={snap.phase}
      data-round={snap.round}
      data-item={snap.item?.labels.hinglish ?? ""}
      data-canfly={snap.item ? String(snap.item.canFly) : ""}
    >
      {/* ---------------------------------------------------------- HUD ---- */}
      <header className="relative z-30 flex items-center gap-2 border-b-[3px] border-ink/40 bg-teal-deep/85 px-2 py-2 text-paper backdrop-blur sm:gap-3 sm:px-4">
        <button
          type="button"
          onClick={onHome}
          aria-label="Back to home"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-[2.5px] border-ink bg-white text-lg shadow-[0_3px_0_rgba(0,0,0,0.45)] transition active:translate-y-0.5 active:shadow-none"
        >
          🏠
        </button>
        <div className="min-w-0 leading-tight">
          <p className="inline-block rounded-lg border-2 border-ink bg-saffron px-2 py-0.5 text-[0.68rem] font-black text-ink sm:text-xs">
            ROUND {snap.round}
          </p>
          <p className="mt-0.5 truncate text-[0.7rem] font-extrabold text-paper/90 sm:text-sm">
            {RULE_META[config.rule].emoji} {RULE_META[config.rule].short}
            <span className="mx-1.5 text-paper/40">|</span>
            <span className="text-sun">
              {config.rule === "fastest" ? "No timer" : `${snap.windowMs}ms window`}
            </span>
          </p>
        </div>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => updateVoice(!voiceOn)}
          aria-pressed={voiceOn}
          title="Toggle voice"
          className={cn(
            "grid h-10 w-10 shrink-0 place-items-center rounded-xl border-[2.5px] border-ink text-base shadow-[0_3px_0_rgba(0,0,0,0.45)] transition active:translate-y-0.5 active:shadow-none",
            voiceOn ? "bg-sky text-white" : "bg-white text-ink/50",
          )}
        >
          {voiceOn ? "🗣️" : "🔇"}
        </button>
        <button
          type="button"
          onClick={() => engine.pause()}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border-[2.5px] border-ink bg-sun px-3 text-sm font-black text-ink shadow-[0_3px_0_rgba(0,0,0,0.45)] transition active:translate-y-0.5 active:shadow-none"
        >
          ⏸ <span className="hidden sm:inline">Pause</span>
        </button>
      </header>

      {/* ------------------------------------------- Roast banner (flow) --- */}
      {snap.roast && (
        <div className="z-40 shrink-0 px-2 pt-2 sm:px-3 sm:pt-3">
          <RoastBanner roast={snap.roast} />
        </div>
      )}

      {/* -------------------------------------------------------- Table ---- */}
      <div className="relative min-h-0 flex-1">
        <div
          className="rangoli-ring pointer-events-none absolute left-1/2 top-1/2 h-[min(86vw,60dvh)] w-[min(86vw,60dvh)] -translate-x-1/2 -translate-y-1/2 rounded-full"
          aria-hidden
        />

        {config.mode === "table4" ? (
          <div className="grid h-full grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 p-2 sm:gap-3 sm:p-3">
            <div className="grid min-h-0 grid-cols-2 gap-2 sm:gap-3">
              {pad("top-left")}
              {pad("top-right")}
            </div>
            <PromptRing snap={snap} config={config} />
            <div className="grid min-h-0 grid-cols-2 gap-2 sm:gap-3">
              {pad("bottom-left")}
              {pad("bottom-right")}
            </div>
          </div>
        ) : n === 2 ? (
          <div className="grid h-full grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 p-2 sm:gap-3 sm:p-3">
            <div className="min-h-0">{pad("top")}</div>
            <PromptRing snap={snap} config={config} />
            <div className="min-h-0">{pad("bottom")}</div>
          </div>
        ) : config.mode === "solo" && n === 4 ? (
          <div className="grid h-full grid-rows-[minmax(0,1fr)_auto_minmax(0,1.15fr)] gap-2 p-2 sm:gap-3 sm:p-3">
            <div className="grid min-h-0 grid-cols-[1fr_1.12fr_1fr] gap-2 sm:gap-3">
              {pad("top-left")}
              {pad("top")}
              {pad("top-right")}
            </div>
            <PromptRing snap={snap} config={config} />
            <div className="min-h-0">{pad("bottom")}</div>
          </div>
        ) : (
          <div className="grid h-full grid-rows-[minmax(0,1fr)_auto_minmax(0,1.15fr)] gap-2 p-2 sm:gap-3 sm:p-3">
            <div className="grid min-h-0 grid-cols-2 gap-2 sm:gap-3">
              {pad("top-left")}
              {pad("top-right")}
            </div>
            <PromptRing snap={snap} config={config} />
            <div className="min-h-0">{pad("bottom")}</div>
          </div>
        )}
      </div>

      {snap.paused && (
        <PauseOverlay
          engine={engine}
          onHome={onHome}
          voiceOn={voiceOn}
          sfxOn={sfxOn}
          onVoice={updateVoice}
          onSfx={updateSfx}
        />
      )}
    </div>
  );
}

// =========================================================== PromptRing =====
function PromptRing({ snap, config }: { snap: EngineSnapshot; config: MatchConfig }) {
  const item = snap.item;
  const lang = config.textLang;
  const displayName = item ? item.labels[lang] : "";
  const subName = item
    ? lang === "hi"
      ? item.labels.hinglish
      : lang === "hinglish"
        ? item.labels.hi
        : item.labels.hinglish
    : "";
  const isUd = snap.phase === "window" && snap.cueStage === "ud";
  const isFastestFinger = config.rule === "fastest";
  const udWord = lang === "hi" ? "उड़!" : "UD!";
  const udSub =
    lang === "hi" ? "अब उंगली उठाओ / रोको!" : lang === "en" ? "Lift or hold — NOW!" : "Ab lift ya hold — FAST!";

  return (
    <div className="relative z-20 mx-auto w-[min(94%,440px)]">
      <div
        key={`${snap.round}-${snap.windowNonce}-${snap.phase}-${snap.cueStage}`}
        className={cn(
          "relative overflow-hidden rounded-[1.7rem] border-[3.5px] border-ink bg-cream px-3 py-2 text-center shadow-[0_6px_0_#2c2118] sm:rounded-[2.2rem] sm:px-6 sm:py-3",
          isUd && "animate-ud-glow border-coral bg-bubble/45",
          snap.phase === "reveal" && "bg-white",
        )}
      >
        <div className="flex items-center justify-center gap-1.5 text-[0.6rem] font-black uppercase tracking-[0.18em] text-ink-soft sm:text-[0.72rem]">
          {snap.phase === "ready" && <span>🎯 Ready Lock · {snap.readyDone}/{snap.readyTotal} taiyaar</span>}
          {snap.phase === "cue" && (
            <span className="inline-flex items-center gap-1.5 text-sky-deep">
              <SpeakerBars className="text-sky" /> Naam suno… {config.voiceLang}
            </span>
          )}
          {isFastestFinger && snap.phase === "window" && (
            <span className="text-coral">
              {item?.canFly ? "🏁 Fastest Finger · Lift now!" : "🚫 Non-flyer · First & last OUT"}
            </span>
          )}
          {isUd && <span className="text-coral">⚡ Reaction Window · {snap.windowMs}ms</span>}
          {snap.phase === "reveal" && <span>🔎 Round Result</span>}
        </div>

        {snap.phase === "ready" ? (
          <div className="flex items-center justify-center gap-3 py-1">
            <span className="animate-hint-press text-4xl sm:text-5xl">👆</span>
            <div className="text-left">
              <p className="text-lg font-black leading-tight text-ink sm:text-2xl">Apna Pad Dabao!</p>
              <p className="text-[0.7rem] font-bold text-ink-soft sm:text-sm">
                Sab active players ≥400ms hold karein
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2.5 py-0.5 sm:gap-4">
            <span
              className={cn(
                "grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-[3px] border-ink bg-white text-4xl shadow-[0_4px_0_#2c2118] sm:h-20 sm:w-20 sm:rounded-3xl sm:text-6xl",
                snap.cueStage === "name" && "animate-bob",
                isUd && "animate-wiggle",
              )}
            >
              {item?.emoji ?? "❓"}
            </span>
            <div className="min-w-0">
              {isUd ? (
                <>
                  <p className="animate-ud-burst text-[clamp(2.7rem,8.5dvh,4.8rem)] font-black leading-[0.95] text-coral text-stroke-thin text-shadow-hard">
                    {udWord}
                  </p>
                  <p className="truncate text-[0.72rem] font-black text-ink sm:text-base">
                    {displayName} · {udSub}
                  </p>
                </>
              ) : (
                <>
                  <p className="truncate text-[clamp(1.45rem,4.4dvh,2.7rem)] font-black leading-tight text-ink">
                    {displayName}
                  </p>
                  <p className="truncate text-[0.74rem] font-extrabold text-saffron-deep sm:text-base">
                    {isFastestFinger && snap.phase === "window"
                      ? item?.canFly
                        ? lang === "hi"
                          ? "सबसे पहले उठाओ!"
                          : lang === "en"
                            ? "Lift first to win!"
                            : "Sabse pehle lift karo!"
                        : lang === "hi"
                          ? "नहीं उड़ता — पहली/आख़िरी lift OUT"
                          : lang === "en"
                            ? "Can't fly — first/last OUT"
                            : "Nahi udta — first/last OUT"
                      : subName}
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {snap.phase === "reveal" && snap.resolutionLine && (
          <p className="animate-pop mt-1 text-[0.76rem] font-black text-ink sm:text-base">{snap.resolutionLine}</p>
        )}

        {isUd && (
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border-2 border-ink/70 bg-white">
            <div
              key={snap.windowNonce}
              className="bar-drain h-full rounded-full bg-linear-to-r from-leaf via-sun to-coral"
              style={{ "--bar-drain-duration": `${snap.windowMs}ms` } as CSSProperties}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================================== RoastBanner ====
function RoastBanner({ roast }: { roast: EngineSnapshot["roast"] }) {
  if (!roast) return null;
  const tone =
    roast.kind === "fly-animal"
      ? "bg-coral text-white"
      : roast.kind === "miss-bird"
        ? "bg-sun text-ink"
        : "bg-saffron text-ink";
  return (
    <div
      key={roast.id}
      className={cn(
        "animate-roast mx-auto flex w-[min(100%,640px)] items-center gap-3 rounded-2xl border-[3px] border-ink px-3 py-2 shadow-[0_6px_0_rgba(44,33,24,0.9)] sm:gap-4 sm:rounded-3xl sm:px-5 sm:py-3",
        tone,
      )}
      role="alert"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-[2.5px] border-ink bg-white/90 text-2xl sm:h-16 sm:w-16 sm:text-4xl">
        {roast.emoji}
      </span>
      <div className="min-w-0">
        <p className="text-[0.68rem] font-black uppercase tracking-[0.16em] opacity-90 sm:text-xs">{roast.title}</p>
        <p className="text-[0.88rem] font-black leading-snug sm:text-xl">{roast.sub}</p>
      </div>
    </div>
  );
}

// ========================================================== PauseOverlay ====
function PauseOverlay({
  engine,
  onHome,
  voiceOn,
  sfxOn,
  onVoice,
  onSfx,
}: {
  engine: MatchEngine;
  onHome: () => void;
  voiceOn: boolean;
  sfxOn: boolean;
  onVoice: (v: boolean) => void;
  onSfx: (v: boolean) => void;
}) {
  return (
    <div className="animate-fade-in fixed inset-0 z-60 grid place-items-center bg-ink/70 p-4 backdrop-blur-sm">
      <div className="animate-pop w-full max-w-sm rounded-4xl border-[3px] border-ink bg-paper p-6 text-center shadow-[0_10px_0_rgba(0,0,0,0.5)]">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border-[3px] border-ink bg-sun text-4xl shadow-[0_4px_0_#2c2118]">
          ⏸
        </div>
        <h2 className="mt-3 text-3xl font-black text-ink">Pause</h2>
        <p className="mt-1 text-sm font-bold text-ink-soft">
          Resume karne par current round naye sirre se ready-lock ke saath shuru hoga.
        </p>

        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onVoice(!voiceOn)}
            className={cn(
              "rounded-xl border-[2.5px] border-ink px-3 py-2 text-sm font-black shadow-[0_3px_0_#2c2118] active:translate-y-0.5 active:shadow-[0_1px_0_#2c2118]",
              voiceOn ? "bg-sky text-white" : "bg-white text-ink/50",
            )}
          >
            {voiceOn ? "🗣️ Voice On" : "🔇 Voice Off"}
          </button>
          <button
            type="button"
            onClick={() => onSfx(!sfxOn)}
            className={cn(
              "rounded-xl border-[2.5px] border-ink px-3 py-2 text-sm font-black shadow-[0_3px_0_#2c2118] active:translate-y-0.5 active:shadow-[0_1px_0_#2c2118]",
              sfxOn ? "bg-leaf text-white" : "bg-white text-ink/50",
            )}
          >
            {sfxOn ? "🥁 SFX On" : "🔕 SFX Off"}
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => engine.resume()}
            className="w-full rounded-2xl border-[3px] border-ink bg-leaf px-6 py-3.5 text-lg font-black text-white shadow-[0_6px_0_#0a4d22] transition hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_#0a4d22]"
          >
            ▶ Resume
          </button>
          <button
            type="button"
            onClick={() => engine.rematch()}
            className="w-full rounded-2xl border-[3px] border-ink bg-saffron px-6 py-3 text-lg font-black text-ink shadow-[0_6px_0_#9a3c05] transition hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_#9a3c05]"
          >
            🔁 Restart Match
          </button>
          <button
            type="button"
            onClick={onHome}
            className="w-full rounded-2xl border-[3px] border-ink bg-white px-6 py-3 text-lg font-black text-ink shadow-[0_6px_0_#2c2118] transition hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_#2c2118]"
          >
            🏠 Home
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================ PlayerPad =====
function PlayerPad({
  seat,
  snap,
  config,
  engine,
}: {
  seat: SeatRuntime;
  snap: EngineSnapshot;
  config: MatchConfig;
  engine: MatchEngine;
}) {
  const human = !seat.isBot;
  const eliminated = seat.outcome === "out" || !seat.alive;
  const showHearts = config.rule === "lives3";
  const mult = streakMultiplier(seat.streak);
  const botProfile = BOT_PROFILES[seat.botProfile ?? "chintu"];

  const pointerHandlers = human
    ? {
        onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* capture unsupported */
          }
          engine.pressDown(seat.id, e.pointerId, e.clientX, e.clientY);
        },
        onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => {
          e.preventDefault();
          engine.pressUp(seat.id, e.pointerId);
        },
        onPointerCancel: (e: ReactPointerEvent<HTMLDivElement>) => engine.pressUp(seat.id, e.pointerId),
        onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => engine.move(seat.id, e.clientX, e.clientY),
        onContextMenu: (e: ReactPointerEvent<HTMLDivElement>) => e.preventDefault(),
      }
    : {};

  const tone = eliminated
    ? "border-ink bg-ink/[0.07] opacity-75 saturate-50"
    : seat.outcome === "wrong"
      ? "animate-shake border-coral bg-coral/15"
      : seat.outcome === "lift-early"
        ? "border-saffron-deep bg-saffron/20"
        : seat.outcome === "miss"
          ? "border-saffron-deep bg-sun/30"
          : seat.outcome === "correct"
            ? "border-leaf-deep bg-leaf/15"
            : seat.outcome === "safe-hold"
              ? "border-teal-table bg-teal-table/15"
              : seat.pressActive
                ? "border-sky bg-white shadow-[inset_0_0_0_4px_rgba(17,163,221,0.35)]"
                : "border-ink bg-cream";

  const hint = (): string => {
    if (snap.phase === "ready") {
      if (seat.outcome === "ready") return "READY ✓";
      if (seat.pressActive) return `Hold… ${Math.round(seat.holdProgress * 100)}%`;
      return human ? "Hold / दबाओ" : "Bot ready…";
    }
    if (snap.phase === "cue") return "👂 Naam suno…";
    if (snap.phase === "window") {
      return config.rule === "fastest" ? "🏁 Animal dikha — lift!" : "⚡ “Ud!” — act!";
    }
    return "…";
  };

  /** Ambient center art for seats without a terminal result this round. */
  const renderIdleCenter = () => {
    if (snap.phase === "cue") {
      return (
        <div className="flex flex-col items-center">
          <span className="animate-bob text-[clamp(1.9rem,5.6dvh,3.2rem)] leading-none">👂</span>
          <p className="mt-1 text-[0.6rem] font-black text-sky-deep sm:text-[0.8rem]">Naam suno…</p>
        </div>
      );
    }
    if (snap.phase === "window") {
      return (
        <div className="flex flex-col items-center">
          <span className="relative grid h-[clamp(52px,12dvh,100px)] w-[clamp(52px,12dvh,100px)] place-items-center">
            <span className="animate-ping-soft absolute inset-0 rounded-full border-4 border-coral" />
            <span className="animate-target-pulse grid h-full w-full place-items-center rounded-full border-[3px] border-ink bg-linear-to-br from-sun to-saffron text-[clamp(1.4rem,4.2dvh,2.5rem)] shadow-[0_4px_0_#2c2118]">
              ⚡
            </span>
          </span>
          <p className="mt-1 text-[0.6rem] font-black text-coral sm:text-[0.8rem]">
            {config.rule === "fastest"
              ? snap.item?.canFly
                ? human
                  ? "Sabse pehle lift karo!"
                  : "reaction…"
                : human
                  ? "Non-flyer — first/last lift OUT"
                  : "reaction…"
              : human
                ? "अब Action! Lift / Hold"
                : "reaction…"}
          </p>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center">
        <div className="relative grid place-items-center">
          <svg
            viewBox="0 0 100 100"
            className="h-[clamp(54px,12.5dvh,104px)] w-[clamp(54px,12.5dvh,104px)] -rotate-90"
          >
            <circle cx="50" cy="50" r="45" fill="#ffffff" stroke="rgba(44,33,24,0.18)" strokeWidth="9" />
            {seat.pressActive && (
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke={seat.outcome === "ready" ? "#20b457" : "#11a3dd"}
                strokeWidth="9"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={100}
                strokeDashoffset={100 - seat.holdProgress * 100}
                style={{ transition: "stroke-dashoffset 90ms linear" }}
              />
            )}
          </svg>
          <span className="absolute text-[clamp(1.4rem,4.2dvh,2.4rem)]">
            {seat.outcome === "ready" ? "✅" : seat.pressActive ? "✋" : "👆"}
          </span>
        </div>
        <p
          className={cn(
            "mt-0.5 text-center text-[0.6rem] font-black sm:text-[0.78rem]",
            seat.outcome === "ready" ? "text-leaf-deep" : "text-ink-soft",
          )}
        >
          {hint()}
        </p>
      </div>
    );
  };

  return (
    <div
      {...pointerHandlers}
      className={cn(
        "pad-touch no-callout relative flex h-full w-full flex-col overflow-hidden rounded-[1.4rem] border-[3px] p-1.5 shadow-[0_5px_0_rgba(44,33,24,0.9)] transition-colors duration-150 sm:rounded-4xl sm:p-3",
        tone,
        seat.tilt === 180 && "rotate-180",
        human && !eliminated && "cursor-pointer",
      )}
      role={human ? "button" : undefined}
      aria-label={`${seat.name} pad`}
    >
      {/* Top identity row */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <span
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-xl border-[2.5px] border-ink text-xl shadow-[0_2px_0_#2c2118] sm:h-11 sm:w-11 sm:rounded-2xl sm:text-2xl",
            human ? "bg-saffron/25" : "",
          )}
          style={!human ? { background: `${botProfile.accent}22` } : undefined}
        >
          {human ? "🧑" : botProfile.emoji}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[0.78rem] font-black text-ink sm:text-[0.95rem]">{seat.name}</p>
          {showHearts ? (
            <p className="text-[0.72rem] leading-none tracking-tight sm:text-sm" aria-label={`${seat.hearts} lives`}>
              {Array.from({ length: seat.maxHearts }).map((_, i) => (
                <span key={i}>{i < seat.hearts ? "❤️" : "🤍"}</span>
              ))}
            </p>
          ) : (
            <p className="truncate text-[0.6rem] font-bold text-ink-soft sm:text-[0.68rem]">
              {human ? `${keyLabel(seat.keyCode)} • hold/lift` : `${botProfile.name} AI • ${BOT_PROFILES[seat.botProfile ?? "chintu"].tagline.en}`}
            </p>
          )}
        </div>
        <span className="min-w-[2.1ch] rounded-lg border-2 border-ink bg-sun px-1.5 py-0.5 text-center text-[0.85rem] font-black text-ink shadow-[0_2px_0_#2c2118] sm:text-base">
          {seat.score}
        </span>
      </div>

      {/* Center state zone */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center py-0.5">
        {eliminated ? (
          <div className="flex flex-col items-center">
            <span className="animate-stamp rounded-xl border-4 border-coral bg-white/90 px-3 py-0.5 text-[clamp(1.3rem,4.2dvh,2.5rem)] font-black tracking-[0.18em] text-coral">
              OUT
            </span>
            {seat.outReason && (
              <span className="mt-1 rounded-md border border-ink/40 bg-ink/85 px-2 py-0.5 text-[0.58rem] font-black text-white sm:text-[0.72rem]">
                {seat.outReason}
              </span>
            )}
          </div>
        ) : seat.outcome === "correct" ? (
          <div key={seat.outcomeToken} className="animate-pop flex flex-col items-center">
            <span className="text-[clamp(1.9rem,6dvh,3.4rem)] leading-none">✅</span>
            <span className="text-[clamp(0.95rem,2.6dvh,1.5rem)] font-black leading-tight text-leaf-deep">
              +{seat.lastGain}
            </span>
            <span className="text-[0.6rem] font-bold text-ink-soft sm:text-xs">
              ⚡{seat.lastReactionMs}ms
              {seat.isFastest && <b className="ml-1 text-saffron-deep">🥇 +25</b>}
            </span>
          </div>
        ) : seat.outcome === "wrong" ? (
          <div key={seat.outcomeToken} className="animate-pop flex flex-col items-center text-center">
            <span className="text-[clamp(1.9rem,6dvh,3.6rem)] leading-none">🐃💨</span>
            <span className="text-[clamp(0.95rem,2.5dvh,1.45rem)] font-black leading-tight text-coral">
              UDAA DIYA!
            </span>
            <span className="text-[0.58rem] font-bold text-ink-soft sm:text-[0.72rem]">
              {seat.lastReactionMs}ms par lift
            </span>
          </div>
        ) : seat.outcome === "miss" ? (
          <div key={seat.outcomeToken} className="animate-pop flex flex-col items-center text-center">
            <span className="text-[clamp(1.9rem,6dvh,3.4rem)] leading-none">🪶💨</span>
            <span className="text-[clamp(0.95rem,2.5dvh,1.4rem)] font-black leading-tight text-saffron-deep">MISS!</span>
            <span className="text-[0.58rem] font-bold text-ink-soft sm:text-[0.72rem]">Uthana tha!</span>
          </div>
        ) : seat.outcome === "lift-early" ? (
          <div key={seat.outcomeToken} className="animate-pop flex flex-col items-center text-center">
            <span className="text-[clamp(1.9rem,6dvh,3.4rem)] leading-none">✋⚠️</span>
            <span className="text-[clamp(0.85rem,2.3dvh,1.3rem)] font-black leading-tight text-saffron-deep">
              FALSE START
            </span>
            <span className="text-[0.58rem] font-bold text-ink-soft sm:text-[0.72rem]">“Ud!” ka wait!</span>
          </div>
        ) : seat.outcome === "safe-hold" ? (
          <div key={seat.outcomeToken} className="animate-pop flex flex-col items-center">
            <span className="text-[clamp(1.8rem,5.6dvh,3.2rem)] leading-none">🛑✅</span>
            <span className="text-[clamp(0.9rem,2.4dvh,1.35rem)] font-black leading-tight text-teal-table">
              SAFE HOLD +{seat.lastGain}
            </span>
          </div>
        ) : (
          renderIdleCenter()
        )}
      </div>

      {/* Bottom meta row */}
      <div className="flex h-5 shrink-0 items-center justify-between gap-1">
        <span className="text-[0.62rem] font-black text-coral sm:text-xs">
          {seat.streak >= 3 ? `🔥 ${seat.streak} streak · ×${mult}` : ""}
        </span>
        {human ? (
          <span className="kbd min-w-[1.4rem]! px-1! py-0! text-[0.6rem]!">{keyLabel(seat.keyCode)}</span>
        ) : (
          <span className="rounded bg-ink/10 px-1.5 py-0.5 text-[0.58rem] font-black text-ink-soft">AI</span>
        )}
      </div>
    </div>
  );
}

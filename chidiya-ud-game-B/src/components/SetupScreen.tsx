import { useMemo, useState } from "react";
import { audio } from "@/game/audio";
import { BOT_PROFILES, layoutFor, MODE_META, RULE_META } from "@/game/engine";
import type { Profile } from "@/game/storage";
import type {
  BotProfileId,
  DraftConfig,
  MatchConfig,
  SeatConfig,
  SeatPosition,
  SpeedDifficulty,
  TextLang,
  VoiceLang,
} from "@/game/types";
import { cn } from "@/utils/cn";
import { Segmented, Toggle, tr } from "./ui";

const POS_LABEL: Record<SeatPosition, { hi: string; en: string }> = {
  bottom: { hi: "नीचे चौड़ा पैड", en: "Bottom wide pad" },
  top: { hi: "ऊपर • 180° rotated", en: "Top • rotated 180°" },
  "top-left": { hi: "ऊपर-बाएँ कोना", en: "Top-left angled" },
  "top-right": { hi: "ऊपर-दाएँ कोना", en: "Top-right angled" },
  "bottom-left": { hi: "नीचे-बाएँ कोना", en: "Bottom-left pad" },
  "bottom-right": { hi: "नीचे-दाएँ कोना", en: "Bottom-right pad" },
};

const BOT_IDS: BotProfileId[] = ["chintu", "raju", "ustad"];

interface Row {
  id: number;
  human: boolean;
  name: string;
  bot?: BotProfileId;
  position: SeatPosition;
  keyLabel: string;
}

export default function SetupScreen({
  draft,
  profile,
  onBack,
  onStart,
  onSaveNames,
}: {
  draft: DraftConfig;
  profile: Profile;
  onBack: () => void;
  onStart: (config: MatchConfig) => void;
  onSaveNames: (names: string[]) => void;
}) {
  const [opts, setOpts] = useState<DraftConfig>(draft);
  const [count, setCount] = useState<number>(
    draft.mode === "solo" ? 3 : draft.mode === "pass2" ? 2 : draft.mode === "table3" ? 3 : 4,
  );
  const [humanNames, setHumanNames] = useState<string[]>([...profile.playerNames]);
  const [botProfiles, setBotProfiles] = useState<BotProfileId[]>(["chintu", "raju", "ustad"]);

  const layout = useMemo(() => layoutFor(opts.mode, count), [opts.mode, count]);

  const rows: Row[] = useMemo(() => {
    return layout.map((l, i) => {
      if (opts.mode === "solo") {
        if (i === 0) {
          return {
            id: 0,
            human: true,
            name: humanNames[0]?.trim() || "Aarav (You)",
            position: l.position,
            keyLabel: l.keyLabel,
          };
        }
        const bp = botProfiles[i - 1] ?? "chintu";
        return {
          id: i,
          human: false,
          name: BOT_PROFILES[bp].name,
          bot: bp,
          position: l.position,
          keyLabel: l.keyLabel,
        };
      }
      return {
        id: i,
        human: true,
        name: humanNames[i]?.trim() || `Player ${i + 1}`,
        position: l.position,
        keyLabel: l.keyLabel,
      };
    });
  }, [layout, opts.mode, humanNames, botProfiles]);

  const setHumanName = (i: number, v: string) => {
    setHumanNames((prev) => {
      const next = [...prev];
      next[i] = v;
      return next;
    });
  };

  const setBot = (seatIndex: number, bp: BotProfileId) => {
    setBotProfiles((prev) => {
      const next = [...prev];
      next[seatIndex - 1] = bp;
      return next;
    });
    audio.pop();
  };

  const start = () => {
    const botCounts = new Map<BotProfileId, number>();
    rows.forEach((r) => {
      if (!r.human && r.bot) botCounts.set(r.bot, (botCounts.get(r.bot) ?? 0) + 1);
    });
    const seen = new Map<BotProfileId, number>();

    const seats: SeatConfig[] = rows.map((r) => {
      if (r.human) {
        return { id: r.id, name: r.name.slice(0, 16), isBot: false };
      }
      const bp = r.bot ?? "chintu";
      const total = botCounts.get(bp) ?? 1;
      const used = (seen.get(bp) ?? 0) + 1;
      seen.set(bp, used);
      const base = BOT_PROFILES[bp].name;
      return {
        id: r.id,
        name: total > 1 ? `${base} ${used}` : base,
        isBot: true,
        botProfile: bp,
      };
    });

    onSaveNames(humanNames);
    audio.unlock();
    audio.setEnabled({ voiceOn: opts.voiceOn, sfxOn: opts.sfxOn });
    audio.pop();
    onStart({ ...opts, seats });
  };

  const text = (bag: { hi: string; hinglish: string; en: string }) => tr(opts.textLang, bag);

  return (
    <div className="relative min-h-dvh bg-paper dot-grid">
      <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-saffron/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 bottom-10 h-72 w-72 rounded-full bg-sky/15 blur-3xl" />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b-[3px] border-ink/10 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={onBack}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-[2.5px] border-ink bg-white text-xl font-black shadow-[0_3px_0_#2c2118] transition hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#2c2118]"
            aria-label="Back to home"
          >
            ←
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-black text-ink sm:text-2xl">
              Seat Setup 🪑 — {text(MODE_META[opts.mode].name)}
            </h1>
            <p className="truncate text-xs font-bold text-ink-soft">
              {text(RULE_META[opts.rule].name)} • {MODE_META[opts.mode].players}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-4 py-8 lg:grid-cols-[1.15fr_0.85fr]">
        {/* ------------------------------------------------ Seat editor ---- */}
        <section className="rounded-4xl border-[3px] border-ink bg-cream p-5 shadow-[0_7px_0_#2c2118] sm:p-6">
          {opts.mode === "solo" && (
            <>
              <h2 className="text-lg font-black text-ink sm:text-xl">🪑 Table Size (Seats)</h2>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setCount(n);
                      audio.pop();
                    }}
                    aria-pressed={count === n}
                    className={cn(
                      "rounded-2xl border-[2.5px] border-ink bg-white p-3 text-center shadow-[0_4px_0_#2c2118] transition hover:-translate-y-0.5",
                      count === n && "-translate-y-0.5 bg-sun/40 ring-4 ring-saffron",
                    )}
                  >
                    <span className="mx-auto flex h-12 items-center justify-center gap-1">
                      {Array.from({ length: n }).map((_, i) => (
                        <span
                          key={i}
                          className={cn(
                            "h-5 w-5 rounded-lg border-2 border-ink",
                            i === 0 ? "bg-saffron" : "bg-sky/70",
                          )}
                        />
                      ))}
                    </span>
                    <span className="mt-1 block text-base font-black">{n} Seats</span>
                    <span className="block text-[0.68rem] font-bold text-ink-soft">
                      1 You + {n - 1} Bot{n - 1 > 1 ? "s" : ""}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          <h2 className="mb-3 mt-6 text-lg font-black text-ink sm:text-xl">
            {opts.mode === "solo" ? "🧑 Your Seat & 🤖 Bots" : "🧑‍🤝‍🧑 Player Names"}
          </h2>

          <div className="space-y-3">
            {rows.map((r) => (
              <div
                key={r.id}
                className={cn(
                  "flex flex-col gap-3 rounded-2xl border-[2.5px] border-ink bg-white p-3.5 shadow-[0_4px_0_rgba(44,33,24,0.9)] sm:flex-row sm:items-center",
                )}
              >
                <span
                  className={cn(
                    "grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-[2.5px] border-ink text-2xl shadow-[0_2px_0_#2c2118]",
                    r.human ? "bg-saffron/25" : "",
                  )}
                  style={!r.human && r.bot ? { background: `${BOT_PROFILES[r.bot].accent}22` } : undefined}
                >
                  {r.human ? "🧑" : r.bot ? BOT_PROFILES[r.bot].emoji : "🤖"}
                </span>

                <div className="min-w-0 flex-1">
                  {r.human ? (
                    <input
                      value={humanNames[r.id] ?? ""}
                      onChange={(e) => setHumanName(r.id, e.target.value)}
                      maxLength={16}
                      placeholder={`Player ${r.id + 1} name`}
                      className="w-full rounded-xl border-[2.5px] border-ink/80 bg-paper px-3 py-2 text-base font-extrabold text-ink outline-none transition focus:border-saffron-deep focus:ring-4 focus:ring-saffron/30"
                    />
                  ) : (
                    <div>
                      <p className="text-base font-black text-ink">{r.name}</p>
                      <p className="text-[0.72rem] font-bold" style={{ color: BOT_PROFILES[r.bot!].accent }}>
                        {text(BOT_PROFILES[r.bot!].tagline)}
                      </p>
                    </div>
                  )}
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.7rem] font-bold text-ink-soft">
                    <span className="rounded-md bg-ink/[0.07] px-1.5 py-0.5">
                      📍 {opts.textLang === "en" ? POS_LABEL[r.position].en : POS_LABEL[r.position].hi}
                    </span>
                    <span className="kbd">{r.keyLabel}</span>
                  </p>
                </div>

                {!r.human && (
                  <div className="flex shrink-0 gap-1 rounded-xl border-2 border-ink/70 bg-paper p-1">
                    {BOT_IDS.map((bp) => (
                      <button
                        key={bp}
                        type="button"
                        onClick={() => setBot(r.id, bp)}
                        aria-pressed={r.bot === bp}
                        title={BOT_PROFILES[bp].name}
                        className={cn(
                          "rounded-lg px-2.5 py-1.5 text-xs font-black transition",
                          r.bot === bp ? "text-white shadow" : "text-ink-soft hover:bg-ink/[0.07]",
                        )}
                        style={r.bot === bp ? { background: BOT_PROFILES[bp].accent } : undefined}
                      >
                        {BOT_PROFILES[bp].emoji} {BOT_PROFILES[bp].name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Ready lock explainer */}
          <div className="mt-5 rounded-2xl border-[2.5px] border-dashed border-ink/50 bg-sky/10 p-4">
            <p className="text-sm font-extrabold text-sky-deep">👇 Ready Lock kaise kaam karta hai?</p>
            <p className="mt-1 text-[0.82rem] font-semibold leading-relaxed text-ink-soft">
              Match shuru hote hi har active player apne pad ko <b>400ms tak dabaye</b> (mouse/touch
              hold ya keyboard key).{" "}
              {opts.rule === "fastest" ? (
                <>
                  Sab ready hote hi animal dikhega — <b>koi timer nahi</b>; flyer par fastest bonus
                  aur last OUT. Non-flyer par first aur last lift OUT, beech wale safe.{" "}
                </>
              ) : (
                <>
                  Jaise hi sab ready, ring <b>“Naam … Ud!”</b> bolega.{" "}
                </>
              )}
              Desktop par keyboard keys (Space / Q / P / Z / M / Enter) bhi kaam karte hain.
            </p>
          </div>
        </section>

        {/* --------------------------------------------------- Options ------ */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-4xl border-[3px] border-ink bg-white p-5 shadow-[0_7px_0_#2c2118]">
            <h2 className="text-lg font-black text-ink">⚙️ Match Options</h2>

            {opts.rule === "fastest" ? (
              <p className="mb-1.5 mt-4 rounded-xl border-2 border-ink/20 bg-sun/35 px-3 py-2 text-sm font-black text-ink">
                🏁 Fastest Finger · No Timer
              </p>
            ) : (
              <>
                <p className="mb-1.5 mt-4 text-xs font-black uppercase tracking-wide text-ink-soft">
                  ⚡ Reaction Speed
                </p>
                <Segmented<SpeedDifficulty>
                  value={opts.speed}
                  onChange={(v) => setOpts((o) => ({ ...o, speed: v }))}
                  options={[
                    { value: "easy", label: "Easy 1400" },
                    { value: "medium", label: "Medium 1000" },
                    { value: "hard", label: "Hard 700" },
                  ]}
                />
              </>
            )}

            <p className="mb-1.5 mt-4 text-xs font-black uppercase tracking-wide text-ink-soft">
              📝 Text Language
            </p>
            <Segmented<TextLang>
              value={opts.textLang}
              onChange={(v) => setOpts((o) => ({ ...o, textLang: v }))}
              options={[
                { value: "hi", label: "हिन्दी" },
                { value: "hinglish", label: "Hinglish" },
                { value: "en", label: "English" },
              ]}
            />

            <p className="mb-1.5 mt-4 text-xs font-black uppercase tracking-wide text-ink-soft">
              🔊 Voice Language
            </p>
            <Segmented<VoiceLang>
              value={opts.voiceLang}
              onChange={(v) => setOpts((o) => ({ ...o, voiceLang: v }))}
              options={[
                { value: "hi", label: "हिंदी" },
                { value: "hinglish", label: "Hinglish" },
                { value: "en", label: "English" },
              ]}
            />

            <div className="mt-4 flex flex-wrap gap-2">
              <Toggle
                checked={opts.voiceOn}
                onChange={(v) => setOpts((o) => ({ ...o, voiceOn: v }))}
                icon="🗣️"
                label="Voice"
              />
              <Toggle
                checked={opts.sfxOn}
                onChange={(v) => setOpts((o) => ({ ...o, sfxOn: v }))}
                icon="🥁"
                label="Beat/SFX"
                activeClass="bg-sky"
              />
            </div>

            {opts.rule !== "fastest" && (
              <button
                type="button"
                onClick={() => {
                  audio.unlock();
                  audio.setEnabled({ voiceOn: true, sfxOn: true });
                  const sample = {
                    id: "bhains_demo",
                    category: "animal" as const,
                    canFly: false,
                    difficulty: "easy" as const,
                    emoji: "🐃",
                    labels: { hi: "भैंस", hinglish: "Bhains", en: "Buffalo" },
                  };
                  audio.speakSubject(sample, opts.voiceLang, () => audio.speakUd());
                  audio.udCrack(0);
                }}
                className="mt-4 w-full rounded-2xl border-[2.5px] border-ink bg-sky/15 px-4 py-2.5 text-sm font-black text-sky-deep shadow-[0_3px_0_#2c2118] transition hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#2c2118]"
              >
                🔈 Test “Bhains … Ud!” Voice
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={start}
            className="w-full rounded-[1.75rem] border-[3.5px] border-ink bg-leaf px-6 py-5 text-2xl font-black text-white shadow-[0_8px_0_#0a4d22] transition-all hover:-translate-y-1 hover:bg-leaf-deep active:translate-y-[5px] active:shadow-[0_3px_0_#0a4d22]"
          >
            🔊 शुरू करें!
            <span className="mt-0.5 block text-sm font-bold text-white/85">
              {count} seats • {text(RULE_META[opts.rule].name)}
            </span>
          </button>
          <p className="text-center text-xs font-bold text-ink-soft">
            Tip: पहली बार voice के लिए browser को एक tap चाहिए — जो आपने अभी कर लिया ✅
          </p>
        </aside>
      </main>
    </div>
  );
}

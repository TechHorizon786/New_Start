import { useState } from "react";
import heroImg from "@/assets/hero.jpg";
import { audio } from "@/game/audio";
import { MODE_META, RULE_META } from "@/game/engine";
import { BADGES, type Profile } from "@/game/storage";
import type {
  DraftConfig,
  GameMode,
  RuleId,
  SpeedDifficulty,
  TextLang,
  VoiceLang,
} from "@/game/types";
import { cn } from "@/utils/cn";
import { Segmented, Toggle, tr } from "./ui";

const MODES: GameMode[] = ["solo", "pass2", "table3", "table4"];
const RULES: RuleId[] = ["classic", "lives3", "quick15", "quick25", "endless", "fastest"];

const MARQUEE_WORDS = [
  "चिड़िया उड़! 🐦",
  "तोता उड़! 🦜",
  "कौआ उड़! 🐦‍⬛",
  "तितली उड़! 🦋",
  "भैंस नहीं! 🐃",
  "हाथी नहीं! 🐘",
  "बकरी नहीं! 🐐",
  "चमगादड़ उड़! 🦇",
  "पेंगुइन नहीं! 🐧",
  "मधुमक्खी उड़! 🐝",
];

export default function HomeScreen({
  profile,
  onStart,
}: {
  profile: Profile;
  onStart: (draft: DraftConfig) => void;
}) {
  const s = profile.settings;
  const [mode, setMode] = useState<GameMode>("solo");
  const [rule, setRule] = useState<RuleId>("classic");
  const [textLang, setTextLang] = useState<TextLang>(s.textLang);
  const [voiceLang, setVoiceLang] = useState<VoiceLang>(s.voiceLang);
  const [voiceOn, setVoiceOn] = useState<boolean>(s.voiceOn);
  const [sfxOn, setSfxOn] = useState<boolean>(s.sfxOn);
  const [speed, setSpeed] = useState<SpeedDifficulty>(s.speed);

  const chooseMode = (m: GameMode) => {
    setMode(m);
    if (m !== "solo" && rule === "endless") setRule("classic");
    audio.pop();
  };

  const chooseRule = (r: RuleId) => {
    setRule(r);
    if (r === "endless") setMode("solo");
    audio.pop();
  };

  const beginSetup = () => {
    const draft: DraftConfig = { mode, rule, speed, textLang, voiceLang, voiceOn, sfxOn };
    audio.unlock();
    audio.setEnabled({ voiceOn, sfxOn });
    audio.pop();
    onStart(draft);
  };

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-paper dot-grid">
      {/* ambient blobs */}
      <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-saffron/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-144 h-80 w-80 rounded-full bg-sky/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-24 left-1/3 h-72 w-72 rounded-full bg-coral/15 blur-3xl" />

      {/* ------------------------------------------------------ Top nav ---- */}
      <header className="sticky top-0 z-40 border-b-[3px] border-ink/10 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-11 w-11 -rotate-6 place-items-center rounded-2xl border-[2.5px] border-ink bg-saffron text-2xl shadow-[0_3px_0_#2c2118]">
              🐦
            </span>
            <span className="leading-none">
              <span className="block text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                Chidiya Ud!
              </span>
              <span className="block text-[0.8rem] font-bold text-saffron-deep">
                चिड़िया उड़! • desi reaction game
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-2xl border-[2.5px] border-ink bg-sun px-3 py-1.5 text-sm font-extrabold shadow-[0_3px_0_#2c2118] sm:inline-flex">
              🏆 {profile.bestScore}
            </span>
            <button
              type="button"
              onClick={() => scrollTo("how")}
              className="rounded-2xl border-[2.5px] border-ink bg-white px-3 py-2 text-sm font-extrabold shadow-[0_3px_0_#2c2118] transition hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#2c2118]"
            >
              📖 <span className="hidden sm:inline">Kaise Khelein</span>
              <span className="sm:hidden">Help</span>
            </button>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------------- Hero ---- */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-10 pt-8 sm:pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="animate-slide-up">
          <span className="inline-flex items-center gap-2 rounded-full border-[2.5px] border-ink bg-leaf/15 px-4 py-1.5 text-xs font-extrabold text-leaf-deep sticker-sm sm:text-sm">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-leaf animate-ping-soft" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-leaf-deep" />
            </span>
            100% Offline • कोई Login / Internet नहीं
          </span>

          <h1 className="mt-5 font-extrabold leading-[0.92] tracking-tight">
            <span className="block text-[clamp(3.1rem,10vw,6.4rem)] text-ink">
              चिड़िया <span className="text-saffron-deep text-stroke-thin text-shadow-hard">उड़!</span>
            </span>
            <span className="mt-1 block -rotate-1 text-[clamp(1.7rem,5.2vw,3.1rem)] text-coral text-shadow-hard">
              Chidiya Ud! 🐦💨
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base font-semibold leading-relaxed text-ink-soft sm:text-lg">
            हर राउंड में नाम सुनो — <b className="text-ink">“भैंस… उड़!”</b> — और उड़ने वाले
            पक्षी/जानवर पर ही उंगली उठाओ। जिसने <b className="text-coral">भैंस को उड़ा दिया</b>,
            वो OUT! 1 से 4 दोस्तों के साथ, एक ही फ़ोन पर।
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={beginSetup}
              className="group inline-flex items-center gap-2 rounded-2xl border-[3px] border-ink bg-saffron px-7 py-4 text-lg font-extrabold text-ink shadow-[0_6px_0_#2c2118] transition-all hover:-translate-y-1 hover:bg-sun hover:shadow-[0_7px_0_#2c2118] active:translate-y-1 active:shadow-[0_2px_0_#2c2118] sm:text-xl"
            >
              🎮 खेल शुरू करें
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </button>
            <button
              type="button"
              onClick={() => scrollTo("play")}
              className="inline-flex items-center gap-2 rounded-2xl border-[3px] border-ink bg-white px-6 py-4 text-lg font-extrabold text-ink shadow-[0_6px_0_#2c2118] transition-all hover:-translate-y-1 active:translate-y-1 active:shadow-[0_2px_0_#2c2118]"
            >
              🎯 Mode चुनो
            </button>
          </div>

          <div className="mt-7 flex flex-wrap gap-2 text-[0.8rem] font-extrabold text-ink sm:text-sm">
            {["👥 1–4 Players", "🤖 3 AI Bots", "🗣️ हिंदी + English Voice", "🏆 12 Badges", "📴 No Internet"].map(
              (chip) => (
                <span
                  key={chip}
                  className="rounded-full border-2 border-ink/80 bg-cream px-3 py-1 shadow-[0_2px_0_rgba(44,33,24,0.85)]"
                >
                  {chip}
                </span>
              ),
            )}
          </div>
        </div>

        {/* Hero artwork */}
        <div className="relative mx-auto w-full max-w-136 animate-slide-up" style={{ animationDelay: "120ms" }}>
          <div className="absolute -inset-3 -rotate-2 rounded-[3rem] bg-sun/70" aria-hidden />
          <img
            src={heroImg}
            alt="Children and grandmother playing Chidiya Ud around a table with glowing pads, birds flying above and buffalo, elephant, goat and tortoise below"
            className="relative w-full rounded-[2.6rem] border-4 border-ink object-cover shadow-[0_12px_0_#2c2118]"
            loading="eager"
            decoding="async"
          />
          <div className="absolute -left-3 -top-5 grid h-16 w-16 rotate-[-10deg] place-items-center rounded-2xl border-[3px] border-ink bg-white text-4xl shadow-[0_5px_0_#2c2118] animate-float sm:-left-7 sm:h-20 sm:w-20 sm:text-5xl">
            🦜
          </div>
          <div
            className="absolute -right-3 top-10 grid h-14 w-14 rotate-[8deg] place-items-center rounded-2xl border-[3px] border-ink bg-white text-3xl shadow-[0_5px_0_#2c2118] animate-float sm:-right-6 sm:h-16 sm:w-16 sm:text-4xl"
            style={{ animationDelay: "1.1s" }}
          >
            🐃
          </div>
          <div className="absolute -bottom-5 left-1/2 w-max max-w-[92%] -translate-x-1/2 -rotate-2 rounded-2xl border-[3px] border-ink bg-bubble px-4 py-2 text-center text-sm font-extrabold shadow-[0_5px_0_#2c2118] animate-bob sm:text-base">
            ⚠️ भैंस को “Ud!” मत बोलना!
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ Marquee ---- */}
      <div className="relative z-10 -rotate-1 border-y-[3px] border-ink bg-coral py-2.5 shadow-[0_4px_0_rgba(44,33,24,0.9)]">
        <div className="marquee-mask overflow-hidden">
          <div className="animate-marquee flex w-max gap-8 whitespace-nowrap pr-8 text-lg font-extrabold text-white text-shadow-hard sm:text-xl">
            {[...MARQUEE_WORDS, ...MARQUEE_WORDS].map((w, i) => (
              <span key={i} className="flex items-center gap-8">
                {w}
                <span className="text-sun">✦</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* -------------------------------------------------- Play setup ---- */}
      <main id="play" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-24 pt-14">
        <div className="mb-7 text-center">
          <p className="text-sm font-extrabold uppercase tracking-[0.25em] text-saffron-deep">
            Game Setup
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-ink sm:text-5xl">
            अपनी <span className="text-sky-deep">Table</span> चुनो, दोस्त जुटाओ! 🎯
          </h2>
        </div>

        {/* Modes */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODES.map((m) => {
            const meta = MODE_META[m];
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => chooseMode(m)}
                aria-pressed={active}
                className={cn(
                  "relative rounded-3xl border-[3px] border-ink bg-cream p-5 text-left shadow-[0_5px_0_#2c2118] transition-all duration-150 hover:-translate-y-1 hover:shadow-[0_7px_0_#2c2118]",
                  active && "-translate-y-1 bg-white ring-4 ring-saffron shadow-[0_8px_0_#2c2118]",
                )}
              >
                {active && (
                  <span className="absolute -right-2.5 -top-2.5 grid h-8 w-8 place-items-center rounded-full border-[2.5px] border-ink bg-leaf text-sm font-black text-white shadow-[0_2px_0_#2c2118]">
                    ✓
                  </span>
                )}
                <span className="grid h-14 w-14 place-items-center rounded-2xl border-[2.5px] border-ink bg-paper-deep text-3xl shadow-[0_3px_0_rgba(44,33,24,0.85)]">
                  {meta.emoji}
                </span>
                <span className="mt-3 block text-lg font-extrabold leading-tight text-ink">
                  {tr(textLang, meta.name)}
                </span>
                <span className="mt-0.5 block text-[0.72rem] font-extrabold uppercase tracking-wide text-saffron-deep">
                  {meta.players}
                </span>
                <span className="mt-2 block text-[0.82rem] font-semibold leading-snug text-ink-soft">
                  {tr(textLang, meta.blurb)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Rules */}
        <h3 className="mb-3 mt-10 text-xl font-extrabold text-ink sm:text-2xl">
          📜 Match Mode & Rules <span className="text-sm font-bold text-ink-soft">(कैसे खेलोगे?)</span>
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {RULES.map((r) => {
            const meta = RULE_META[r];
            const active = rule === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => chooseRule(r)}
                aria-pressed={active}
                className={cn(
                  "relative rounded-2xl border-[3px] border-ink bg-cream p-4 text-left shadow-[0_4px_0_#2c2118] transition-all hover:-translate-y-0.5",
                  active && "-translate-y-0.5 bg-white ring-4",
                )}
                style={active ? ({ ["--tw-ring-color" as string]: meta.color } as React.CSSProperties) : undefined}
              >
                <span
                  className="grid h-11 w-11 place-items-center rounded-xl border-[2.5px] border-ink text-2xl"
                  style={{ background: `${meta.color}22` }}
                >
                  {meta.emoji}
                </span>
                <span className="mt-2 block text-[0.95rem] font-extrabold leading-tight text-ink">
                  {tr(textLang, meta.name)}
                </span>
                <span className="mt-1 block text-[0.76rem] font-semibold leading-snug text-ink-soft">
                  {tr(textLang, meta.blurb)}
                </span>
                {meta.soloOnly && (
                  <span className="mt-2 inline-block rounded-full border-2 border-ink bg-leaf/20 px-2 py-0.5 text-[0.66rem] font-black uppercase tracking-wide text-leaf-deep">
                    Solo Only
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Language / audio / speed */}
        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-3xl border-[3px] border-ink bg-white/80 p-5 shadow-[0_5px_0_#2c2118]">
            <h4 className="flex items-center gap-2 text-base font-extrabold text-ink">
              📝 Text Language
            </h4>
            <p className="mb-3 mt-0.5 text-xs font-semibold text-ink-soft">
              पैड और रिंग पर दिखने वाला नाम
            </p>
            <Segmented<TextLang>
              value={textLang}
              onChange={setTextLang}
              options={[
                { value: "hi", label: "हिन्दी" },
                { value: "hinglish", label: "Hinglish" },
                { value: "en", label: "English" },
              ]}
            />
          </div>

          <div className="rounded-3xl border-[3px] border-ink bg-white/80 p-5 shadow-[0_5px_0_#2c2118]">
            <h4 className="flex items-center gap-2 text-base font-extrabold text-ink">
              🔊 Voice Language
            </h4>
            <p className="mb-3 mt-0.5 text-xs font-semibold text-ink-soft">
              {rule === "fastest"
                ? "Fastest Finger में कोई voice cue नहीं — animal सीधे screen पर दिखेगा"
                : "“नाम … Ud!” आवाज़ की भाषा — अलग टॉगल"}
            </p>
            <Segmented<VoiceLang>
              value={voiceLang}
              onChange={setVoiceLang}
              options={[
                { value: "hi", label: "हिंदी वॉइस" },
                { value: "hinglish", label: "Hinglish" },
                { value: "en", label: "English" },
              ]}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Toggle checked={voiceOn} onChange={setVoiceOn} icon="🗣️" label="Voice" />
              <Toggle checked={sfxOn} onChange={setSfxOn} icon="🔔" label="SFX/Beat" activeClass="bg-sky" />
            </div>
          </div>

          {rule === "fastest" ? (
            <div className="rounded-3xl border-[3px] border-ink bg-sun/40 p-5 shadow-[0_5px_0_#2c2118]">
              <h4 className="flex items-center gap-2 text-base font-extrabold text-ink">
                🏁 Fastest Finger · No Timer
              </h4>
              <p className="mt-1 text-sm font-semibold leading-relaxed text-ink-soft">
                उड़ने वाले पर सबसे तेज़ को +25 बोनस और आख़िरी OUT। न उड़ने वाले पर पहली और आख़िरी lift OUT; बीच वाले safe।
              </p>
            </div>
          ) : (
            <div className="rounded-3xl border-[3px] border-ink bg-white/80 p-5 shadow-[0_5px_0_#2c2118]">
              <h4 className="flex items-center gap-2 text-base font-extrabold text-ink">
                ⚡ Reaction Window
              </h4>
              <p className="mb-3 mt-0.5 text-xs font-semibold text-ink-soft">
                “Ud!” के बाद कितनी देर में लिफ्ट करनी है
              </p>
              <Segmented<SpeedDifficulty>
                value={speed}
                onChange={setSpeed}
                options={[
                  { value: "easy", label: "Easy · 1400ms" },
                  { value: "medium", label: "Medium · 1000ms" },
                  { value: "hard", label: "Hard · 700ms" },
                ]}
              />
              <button
                type="button"
                onClick={() => {
                  audio.unlock();
                  audio.setEnabled({ voiceOn: true, sfxOn: true });
                  audio.speakSubject(
                    { labels: { hi: "भैंस", hinglish: "Bhains", en: "Buffalo" } } as never,
                    voiceLang,
                    () => audio.speakUd(),
                  );
                  audio.udCrack(0);
                }}
                className="mt-3 rounded-2xl border-[2.5px] border-ink bg-sky/15 px-4 py-2 text-sm font-extrabold text-sky-deep shadow-[0_3px_0_#2c2118] transition hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#2c2118]"
              >
                🔈 Test Voice: “Bhains … Ud!”
              </button>
            </div>
          )}
        </div>

        {/* Final CTA bar */}
        <div className="mt-9 flex flex-col items-center justify-between gap-4 rounded-4xl border-[3px] border-ink bg-ink p-5 text-paper shadow-[0_8px_0_rgba(44,33,24,0.55)] sm:flex-row sm:p-6">
          <div className="text-center sm:text-left">
            <p className="text-sm font-bold text-paper/70">Current table</p>
            <p className="text-lg font-extrabold sm:text-2xl">
              {MODE_META[mode].emoji} {tr(textLang, MODE_META[mode].name)}
              <span className="mx-2 text-saffron">•</span>
              {RULE_META[rule].emoji} {tr(textLang, RULE_META[rule].name)}
              <span className="mx-2 text-saffron">•</span>
              {rule === "fastest" ? "🏁 No Timer" : `⚡ ${speed}`}
            </p>
          </div>
          <button
            type="button"
            onClick={beginSetup}
            className="w-full shrink-0 rounded-2xl border-[3px] border-ink bg-saffron px-8 py-4 text-xl font-black text-ink shadow-[0_6px_0_#000] transition-all hover:-translate-y-1 hover:bg-sun active:translate-y-1 active:shadow-[0_2px_0_#000] sm:w-auto"
          >
            Seat Setup →
          </button>
        </div>
      </main>

      {/* ----------------------------------------------------- How to ------ */}
      <section id="how" className="scroll-mt-20 border-y-[3px] border-ink bg-teal-table dot-grid-light py-16 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-9 text-center">
            <p className="text-sm font-black uppercase tracking-[0.25em] text-sun">Kaise Khelein</p>
            <h2 className="mt-1 text-3xl font-extrabold sm:text-5xl">4 Steps mein Chidiya Ud! 🐦</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                n: "1",
                emoji: "👇",
                title: "Pad Hold Karo",
                hi: "सब active players अपनी उंगली pad पर कम से कम 400ms दबाकर रखें — तभी round शुरू होगा।",
                color: "#ffd23f",
              },
              {
                n: "2",
                emoji: "👂",
                title: "Naam Dhyaan se Suno",
                hi: "Center ring बोलेगा — जैसे “Bhains…”। नाम पढ़ो/सुनो और decide करो ये उड़ता है या नहीं।",
                color: "#5eead4",
              },
              {
                n: "3",
                emoji: "⚡",
                title: "“Ud!” pe Lift",
                hi: "“Ud!” सुनते ही उड़ने वाले पर उंगली उठाओ (+Speed Bonus)। न उड़ने वाले पर पूरी window hold रखो।",
                color: "#fdba74",
              },
              {
                n: "4",
                emoji: "💥",
                title: "Galti = Buzzer + OUT",
                hi: "Bhains को उड़ा दिया तो comic buzzer और roast के साथ OUT stamp! बाकी players अगले round में।",
                color: "#fda4af",
              },
            ].map((step) => (
              <div
                key={step.n}
                className="relative rounded-3xl border-[3px] border-ink bg-white p-5 text-ink shadow-[0_6px_0_rgba(0,0,0,0.45)]"
              >
                <span
                  className="absolute -right-3 -top-3 grid h-10 w-10 place-items-center rounded-full border-[2.5px] border-ink text-lg font-black"
                  style={{ background: step.color }}
                >
                  {step.n}
                </span>
                <span className="text-4xl">{step.emoji}</span>
                <h3 className="mt-2 text-lg font-extrabold">{step.title}</h3>
                <p className="mt-1 text-[0.86rem] font-semibold leading-relaxed text-ink-soft">{step.hi}</p>
              </div>
            ))}
          </div>

          {/* Example rounds */}
          <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border-[3px] border-ink bg-leaf/15 p-5">
              <p className="text-sm font-black uppercase tracking-wide text-leaf">✅ Sahi Example</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-lg font-extrabold">
                <span className="rounded-2xl border-[2.5px] border-ink bg-white px-4 py-2 shadow-[0_3px_0_#2c2118]">
                  🐦 “Chidiya…”
                </span>
                <span className="text-sun">…180ms…</span>
                <span className="-rotate-3 rounded-2xl border-[2.5px] border-ink bg-sun px-4 py-2 text-ink shadow-[0_3px_0_#2c2118] animate-wiggle">
                  💥 “Ud!”
                </span>
                <span className="rounded-2xl border-[2.5px] border-ink bg-leaf px-4 py-2 text-white shadow-[0_3px_0_#2c2118]">
                  👆 Lift = +100 + ⚡50
                </span>
              </div>
            </div>
            <div className="rounded-3xl border-[3px] border-ink bg-coral/15 p-5">
              <p className="text-sm font-black uppercase tracking-wide text-coral">🚫 Trap Example</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-lg font-extrabold">
                <span className="rounded-2xl border-[2.5px] border-ink bg-white px-4 py-2 shadow-[0_3px_0_#2c2118]">
                  🐃 “Bhains…”
                </span>
                <span className="text-sun">…380ms suspense…</span>
                <span className="rotate-3 rounded-2xl border-[2.5px] border-ink bg-sun px-4 py-2 text-ink shadow-[0_3px_0_#2c2118]">
                  💥 “Ud!”
                </span>
                <span className="rounded-2xl border-[2.5px] border-ink bg-teal-table px-4 py-2 text-white shadow-[0_3px_0_#2c2118]">
                  ✋ Hold = Safe +100
                </span>
              </div>
            </div>
          </div>

          {/* Scoring strip */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-sm font-extrabold">
            {[
              "✅ Safe +100",
              "⚡ Speed Bonus +1–50",
              "🥇 Fastest Finger +25",
              "🔥 Streak ×1.5 / ×2 / ×3",
              "➖ Quick Penalty −50",
              "❤️ 3-Lives Arcade",
            ].map((c) => (
              <span key={c} className="rounded-full border-2 border-ink bg-paper px-4 py-1.5 text-ink shadow-[0_3px_0_rgba(0,0,0,0.4)]">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------- Stats/Badges --- */}
      <section id="stats" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.25em] text-saffron-deep">
              Local Profile
            </p>
            <h2 className="text-3xl font-extrabold text-ink sm:text-4xl">🏅 Your Record & Badges</h2>
          </div>
          <p className="max-w-sm text-sm font-semibold text-ink-soft">
            Sab stats is phone ke offline JSON storage mein save hote hain — Best Score, Streak,
            Fastest Lift aur “Bhains Udane Ka Record”.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { icon: "🏆", label: "Best Score", value: profile.bestScore },
            { icon: "🔥", label: "Longest Streak", value: profile.longestStreak },
            { icon: "⚡", label: "Fastest Lift", value: profile.fastestLiftMs != null ? `${profile.fastestLiftMs}ms` : "—" },
            { icon: "🛟", label: "Animals Saved", value: profile.totalSaved },
            { icon: "🐃", label: "Bhains Flown", value: profile.totalFlown },
            { icon: "🎮", label: "Matches / Wins", value: `${profile.gamesPlayed} / ${profile.wins}` },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-2xl border-[2.5px] border-ink bg-white p-4 text-center shadow-[0_4px_0_#2c2118]"
            >
              <div className="text-3xl">{tile.icon}</div>
              <div className="mt-1 text-2xl font-black text-ink">{tile.value}</div>
              <div className="text-[0.72rem] font-extrabold uppercase tracking-wide text-ink-soft">
                {tile.label}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {BADGES.map((b) => {
            const earned = profile.badges.includes(b.id);
            return (
              <div
                key={b.id}
                title={tr(textLang, b.desc)}
                className={cn(
                  "group relative flex flex-col items-center rounded-2xl border-[2.5px] border-ink p-4 text-center transition-transform hover:-translate-y-1",
                  earned ? "bg-white shadow-[0_4px_0_#2c2118]" : "bg-ink/4 opacity-60",
                )}
              >
                <span className={cn("text-4xl", !earned && "grayscale")}>{earned ? b.emoji : "🔒"}</span>
                <span className="mt-1.5 text-[0.82rem] font-extrabold leading-tight text-ink">
                  {tr(textLang, b.name)}
                </span>
                <span className="mt-0.5 text-[0.68rem] font-semibold leading-snug text-ink-soft">
                  {tr(textLang, b.desc)}
                </span>
                {earned && (
                  <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full border-2 border-ink bg-leaf text-[0.7rem] font-black text-white">
                    ✓
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ------------------------------------------------------- Footer ---- */}
      <footer className="border-t-[3px] border-ink bg-ink py-8 text-center text-paper">
        <p className="text-2xl font-black">
          🐦 Chidiya <span className="text-saffron">Ud!</span>
        </p>
        <p className="mx-auto mt-2 max-w-xl px-4 text-sm font-semibold text-paper/70">
          Bachpan wali tabletop game — ab 1–4 players mein, bilkul offline. No internet, no
          accounts, no tracking. Sirf awaaz, rhythm aur bijli jaisi ungli.
        </p>
        <p className="mt-3 text-xs font-bold text-paper/45">
          Made with ❤️ for desi playgrounds • React + Web Audio + On-device Speech
        </p>
      </footer>
    </div>
  );
}

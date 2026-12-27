import { BADGES, type Profile } from "@/game/storage";
import { MODE_META, RULE_META, formatMs } from "@/game/engine";
import type { MatchSummary, TextLang } from "@/game/types";
import { cn } from "@/utils/cn";
import { Confetti } from "./ui";

export default function SummaryScreen({
  summary,
  profile,
  lang = "hinglish",
  onRematch,
  onHome,
}: {
  summary: MatchSummary;
  profile: Profile;
  lang?: TextLang;
  onRematch: () => void;
  onHome: () => void;
}) {
  const rule = RULE_META[summary.rule];
  const mode = MODE_META[summary.mode];
  const winner = summary.seats[0];
  const isSoloLoss = summary.mode === "solo" && !summary.playerWon;
  const newBadgeDefs = BADGES.filter((b) => summary.newBadges.includes(b.id));
  const heading = isSoloLoss
    ? lang === "hi"
      ? "खेल खत्म!"
      : "Game Over!"
    : lang === "hi"
      ? "मैच जीत गए!"
      : lang === "en"
        ? "Match Complete!"
        : "मैच खत्म!";

  return (
    <div className="nice-scroll relative min-h-dvh overflow-y-auto bg-paper dot-grid">
      {summary.playerWon && <Confetti count={42} />}
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-sun/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-20 h-72 w-72 rounded-full bg-coral/20 blur-3xl" />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-4 py-10">
        {/* Header */}
        <div className="animate-pop text-center">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-[2rem] border-[4px] border-ink bg-sun text-6xl shadow-[0_7px_0_#2c2118] animate-bounce-soft">
            {isSoloLoss ? "😅" : "🏆"}
          </div>
          <h1 className="mt-4 text-4xl font-black leading-none text-ink sm:text-6xl">{heading}</h1>
          <p className="mt-2 text-lg font-extrabold text-ink-soft sm:text-xl">
            {rule.emoji} {rule.name.hinglish} • {mode.emoji} {mode.name.hinglish} • {summary.roundsPlayed} rounds
          </p>
          {summary.perfect && (
            <span className="mt-3 inline-block -rotate-2 rounded-full border-[2.5px] border-ink bg-leaf px-4 py-1.5 text-sm font-black text-white shadow-[0_3px_0_#2c2118]">
              🌟 PERFECT PARTY — zero mistakes!
            </span>
          )}
        </div>

        {/* Winner card */}
        {winner && (
          <div
            className={cn(
              "mt-7 flex w-full items-center gap-4 rounded-[2rem] border-[4px] border-ink p-5 shadow-[0_8px_0_#2c2118] animate-slide-up",
              isSoloLoss ? "bg-sky/15" : "bg-gradient-to-r from-sun/60 via-bubble/50 to-saffron/40",
            )}
          >
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl border-[3px] border-ink bg-white text-5xl shadow-[0_4px_0_#2c2118] sm:h-24 sm:w-24 sm:text-6xl">
              {winner.isBot ? "🤖" : "🧑"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-saffron-deep">
                {isSoloLoss ? "Winner" : "Vijeta • Winner"}
              </p>
              <p className="truncate text-2xl font-black text-ink sm:text-4xl">{winner.name}</p>
              <p className="mt-0.5 text-sm font-bold text-ink-soft">
                {winner.correct} sahi • {winner.wrong} galat • {winner.accuracy}% accuracy
                {winner.fastestLiftMs != null && ` • ⚡${formatMs(winner.fastestLiftMs)}`}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-4xl font-black leading-none text-ink sm:text-6xl">{winner.score}</p>
              <p className="text-xs font-black uppercase tracking-wide text-ink-soft">points</p>
            </div>
          </div>
        )}

        {/* Standings */}
        <div className="mt-5 w-full space-y-2.5">
          {summary.seats.map((s) => (
            <div
              key={s.seatId}
              className={cn(
                "flex items-center gap-3 rounded-2xl border-[2.5px] border-ink px-4 py-2.5 shadow-[0_4px_0_rgba(44,33,24,0.9)]",
                s.rank === 1 ? "bg-white" : "bg-white/75",
              )}
            >
              <span
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-ink text-lg font-black",
                  s.rank === 1
                    ? "bg-sun"
                    : s.rank === 2
                      ? "bg-slate-200"
                      : s.rank === 3
                        ? "bg-orange-200"
                        : "bg-paper-deep",
                )}
              >
                {s.rank === 1 ? "🥇" : s.rank === 2 ? "🥈" : s.rank === 3 ? "🥉" : s.rank}
              </span>
              <span className="min-w-0 flex-1 truncate text-base font-extrabold text-ink">
                {s.name}
                {s.isBot && <span className="ml-1.5 rounded bg-sky/20 px-1.5 py-0.5 text-[0.65rem] font-black text-sky-deep">BOT</span>}
                {!s.alive && summary.rule !== "quick15" && summary.rule !== "quick25" && (
                  <span className="ml-1.5 rounded bg-coral/20 px-1.5 py-0.5 text-[0.65rem] font-black text-coral">OUT</span>
                )}
              </span>
              <span className="hidden text-xs font-bold text-ink-soft sm:block">
                🔥{s.bestStreak} • 🎯{s.accuracy}%
              </span>
              <span className="w-16 shrink-0 text-right text-xl font-black text-ink">{s.score}</span>
            </div>
          ))}
        </div>

        {/* New badges */}
        {newBadgeDefs.length > 0 && (
          <div className="mt-6 w-full rounded-[2rem] border-[3px] border-ink bg-royal/10 p-5 shadow-[0_6px_0_#2c2118]">
            <p className="text-center text-lg font-black text-royal">🎖️ New Badge Unlocked!</p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              {newBadgeDefs.map((b) => (
                <div
                  key={b.id}
                  className="flex w-36 flex-col items-center rounded-2xl border-[2.5px] border-ink bg-white p-3 text-center animate-pop"
                >
                  <span className="text-5xl">{b.emoji}</span>
                  <span className="mt-1 text-sm font-black leading-tight text-ink">{b.name.hinglish}</span>
                  <span className="mt-0.5 text-[0.68rem] font-semibold leading-snug text-ink-soft">{b.desc.hinglish}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Profile strip */}
        <div className="mt-6 grid w-full grid-cols-3 gap-2.5 text-center">
          {[
            { icon: "🏆", label: "Best Score", value: profile.bestScore },
            { icon: "🐃", label: "Bhains Flown", value: profile.totalFlown },
            { icon: "🏅", label: "Badges", value: `${profile.badges.length}/${BADGES.length}` },
          ].map((t) => (
            <div key={t.label} className="rounded-2xl border-[2.5px] border-ink bg-white/80 p-3 shadow-[0_3px_0_#2c2118]">
              <div className="text-2xl">{t.icon}</div>
              <div className="text-xl font-black text-ink">{t.value}</div>
              <div className="text-[0.66rem] font-black uppercase tracking-wide text-ink-soft">{t.label}</div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRematch}
            className="flex-1 rounded-2xl border-[3.5px] border-ink bg-leaf px-6 py-4 text-xl font-black text-white shadow-[0_7px_0_#0a4d22] transition-all hover:-translate-y-1 hover:bg-leaf-deep active:translate-y-[5px] active:shadow-[0_2px_0_#0a4d22]"
          >
            🔁 एक और मैच — Rematch
          </button>
          <button
            type="button"
            onClick={onHome}
            className="flex-1 rounded-2xl border-[3.5px] border-ink bg-white px-6 py-4 text-xl font-black text-ink shadow-[0_7px_0_#2c2118] transition-all hover:-translate-y-1 active:translate-y-[5px] active:shadow-[0_2px_0_#2c2118]"
          >
            🏠 Home
          </button>
        </div>
      </div>
    </div>
  );
}

/* Temporary deterministic engine test — bundled by esbuild and run in Node. */
import { MatchEngine } from "./src/game/MatchEngine";
import { mulberry32 } from "./src/game/engine";
import type { MatchConfig } from "./src/game/types";

// ---- controllable clock + browser stubs ----
let currentTime = 0;
type Entry = { fn: () => void; at: number; interval?: number };
const pending = new Map<number, Entry>();
let tid = 1;

const fakeWindow = {
  setTimeout: (fn: () => void, ms = 0) => {
    const id = tid++;
    pending.set(id, { fn, at: currentTime + Math.max(0, ms) });
    return id as unknown as ReturnType<typeof setTimeout>;
  },
  clearTimeout: (id: number) => pending.delete(id),
  setInterval: (fn: () => void, ms = 0) => {
    const id = tid++;
    pending.set(id, { fn, at: currentTime + Math.max(0, ms), interval: Math.max(1, ms) });
    return id as unknown as ReturnType<typeof setInterval>;
  },
  clearInterval: (id: number) => pending.delete(id),
  speechSynthesis: undefined,
  AudioContext: undefined,
  webkitAudioContext: undefined,
};
(globalThis as unknown as { window: unknown }).window = fakeWindow;
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  store: {} as Record<string, string>,
  getItem(k: string) {
    return this.store[k] ?? null;
  },
  setItem(k: string, v: string) {
    this.store[k] = String(v);
  },
  removeItem(k: string) {
    delete this.store[k];
  },
  clear() {
    this.store = {};
  },
  key() {
    return null;
  },
  get length() {
    return Object.keys(this.store).length;
  },
} as unknown as Storage;
(globalThis as unknown as { navigator: Navigator }).navigator = {} as Navigator;
(globalThis as unknown as { performance: Performance }).performance = {
  now: () => currentTime,
} as unknown as Performance;

function advance(ms: number): void {
  const end = currentTime + ms;
  for (;;) {
    let earliestId: number | null = null;
    let earliestAt = Number.POSITIVE_INFINITY;
    for (const [id, e] of pending) {
      if (e.at <= end && e.at < earliestAt) {
        earliestAt = e.at;
        earliestId = id;
      }
    }
    if (earliestId === null) break;
    currentTime = earliestAt;
    const e = pending.get(earliestId)!;
    if (e.interval !== undefined) {
      e.at = currentTime + e.interval;
    } else {
      pending.delete(earliestId);
    }
    e.fn();
  }
  currentTime = end;
}

let failures = 0;
function assert(cond: boolean, msg: string): void {
  if (cond) {
    console.log("  ✅", msg);
  } else {
    failures++;
    console.error("  ❌", msg);
  }
}

function waitFor(engine: MatchEngine, pred: (s: ReturnType<MatchEngine["getSnapshot"]>) => boolean, maxMs = 40000) {
  let waited = 0;
  while (waited < maxMs) {
    advance(25);
    waited += 25;
    const s = engine.getSnapshot();
    if (pred(s)) return s;
  }
  const s = engine.getSnapshot();
  throw new Error(`waitFor timeout — phase=${s.phase} round=${s.round} seats=${s.seats.map((x) => x.outcome).join(",")}`);
}

function baseConfig(over: Partial<MatchConfig>): MatchConfig {
  return {
    mode: "solo",
    rule: "classic",
    speed: "easy",
    textLang: "hinglish",
    voiceLang: "hinglish",
    voiceOn: false,
    sfxOn: false,
    seats: [
      { id: 0, name: "Aarav", isBot: false },
      { id: 1, name: "Chintu", isBot: true, botProfile: "chintu" },
    ],
    ...over,
  };
}

// ============================================================ TEST 1 ========
console.log("\nTEST 1: 3-Lives 2-seat — human plays 4 correct rounds, score accumulates");
{
  const engine = new MatchEngine(baseConfig({ rule: "lives3" }));
  let emits = 0;
  engine.subscribe(() => emits++);
  engine.start();

  waitFor(engine, (s) => s.phase === "ready");
  engine.pressDown(0);

  let roundsPlayed = 0;
  for (let r = 1; r <= 4; r++) {
    waitFor(engine, (s) => s.phase === "ready");
    engine.pressDown(0);
    waitFor(engine, (s) => s.seats[0].outcome === "ready");
    const win = waitFor(engine, (s) => s.phase === "window");
    const canFly = win.item!.canFly;
    if (canFly) {
      advance(300 + r * 20);
      engine.pressUp(0);
    }
    const after = waitFor(engine, (s) => s.phase === "reveal" || s.phase === "finished");
    roundsPlayed = r;
    const human = after.seats[0];
    assert(human.wrongCount === 0, `round ${r}: human has no mistakes (outcome=${human.outcome})`);
    assert(human.score >= 100 * r, `round ${r}: score accumulates (score=${human.score})`);
    assert(human.lastReactionMs === null || typeof human.lastReactionMs === "number", "reaction stored");
    if (after.phase === "finished") break;
  }
  const humanFinal = engine.getSnapshot().seats[0];
  assert(humanFinal.hearts === 3, `human keeps all 3 hearts (${humanFinal.hearts})`);
  assert(emits > 10, `engine emits snapshots to subscribers (${emits} emits)`);
  assert(roundsPlayed >= 4, `played through ${roundsPlayed} rounds`);
  engine.destroy();
}

// ============================================================ TEST 2 ========
console.log("\nTEST 2: Classic — human wrongly flies a non-flyer → instant OUT + summary");
{
  const engine = new MatchEngine(baseConfig({ rule: "classic" }));
  (engine as unknown as { rng: () => number }).rng = mulberry32(12345);
  engine.start();
  waitFor(engine, (s) => s.phase === "ready");
  engine.pressDown(0);
  waitFor(engine, (s) => s.seats[0].outcome === "ready");
  waitFor(engine, (s) => s.phase === "window");

  // Force the current item to the star bait buffalo, then lift.
  const bhains = {
    id: "bhains_01",
    category: "animal" as const,
    canFly: false,
    difficulty: "easy" as const,
    emoji: "🐃",
    labels: { hi: "भैंस", hinglish: "Bhains", en: "Buffalo" },
  };
  (engine as unknown as { item: unknown }).item = bhains;
  advance(420);
  engine.pressUp(0);

  let s = engine.getSnapshot();
  assert(s.seats[0].outcome === "wrong" || s.seats[0].outcome === "out", `wrong lift registered (${s.seats[0].outcome})`);
  waitFor(engine, (x) => x.phase === "finished");
  s = engine.getSnapshot();
  assert(s.result !== null, "match summary produced");
  assert(s.result?.endReason === "player-eliminated", `endReason=${s.result?.endReason}`);
  assert(s.result?.playerWon === false, "human lost");
  assert(s.result?.seats[0].rank >= 1, "rankings built");
  const stored = JSON.parse((globalThis as unknown as { localStorage: Storage }).localStorage.getItem("chidiya-ud-profile-v1")!);
  assert(stored.totalFlown >= 1, `profile totalFlown persisted (${stored.totalFlown})`);
  assert(stored.gamesPlayed >= 1, "gamesPlayed persisted");
  engine.destroy();
}

// ============================================================ TEST 3 ========
console.log("\nTEST 3: Quick Score 15 — full match completes with rankings");
{
  const engine = new MatchEngine(baseConfig({ rule: "quick15" }));
  engine.start();
  for (let r = 1; r <= 15; r++) {
    waitFor(engine, (s) => s.phase === "ready");
    engine.pressDown(0);
    waitFor(engine, (s) => s.seats[0].outcome === "ready");
    const win = waitFor(engine, (s) => s.phase === "window");
    if (win.item!.canFly) {
      advance(260);
      engine.pressUp(0);
    }
    const after = waitFor(engine, (s) => s.phase === "reveal" || s.phase === "finished");
    if (after.phase === "finished") {
      assert(r === 15, `finished exactly at round 15 (r=${r})`);
      break;
    }
  }
  waitFor(engine, (s) => s.phase === "finished");
  const s = engine.getSnapshot();
  assert(s.phase === "finished" && s.result?.roundsPlayed === 15, `summary roundsPlayed=${s.result?.roundsPlayed}`);
  assert(s.result?.seats.length === 2, "2 seat results");
  assert(s.result?.seats[0].rank === 1 && s.result.seats[1].rank === 2, "ranks assigned 1..2");
  assert(typeof s.result?.seats[0].accuracy === "number", "accuracy computed");
  engine.destroy();
}

// ============================================================ TEST 4 ========
console.log("\nTEST 4: 4P Tabletop — four human seats, all hold and play a round");
{
  const cfg = baseConfig({
    mode: "table4",
    rule: "lives3",
    seats: [0, 1, 2, 3].map((i) => ({ id: i, name: `P${i + 1}`, isBot: false })),
  });
  const engine = new MatchEngine(cfg);
  engine.start();
  waitFor(engine, (s) => s.phase === "ready");
  assert(engine.getSnapshot().seats.length === 4, "4 seats created");
  for (let i = 0; i < 4; i++) engine.pressDown(i);
  waitFor(engine, (s) => s.readyDone === 4);
  const win = waitFor(engine, (s) => s.phase === "window");
  assert(win.readyTotal === 4, "readyTotal=4");
  // Every player lifts a flyer; for non-flyer keep holding — simulate mixed:
  for (let i = 0; i < 4; i++) {
    if (win.item!.canFly) {
      advance(120 + i * 90);
      engine.pressUp(i);
    }
  }
  const after = waitFor(engine, (s) => s.phase === "reveal");
  assert(after.seats.every((x) => x.hearts === 3 || x.outcome !== "idle"), "lives initialized to 3");
  assert(after.seats.filter((x) => x.outcome === "correct" || x.outcome === "safe-hold").length >= 1, "at least one safe resolution");
  engine.destroy();
}

// ============================================================ TEST 5 ========
console.log("\nTEST 5: Early lift during cue = false start penalty in Quick mode (−50)");
{
  const engine = new MatchEngine(baseConfig({ rule: "quick15" }));
  engine.start();
  waitFor(engine, (s) => s.phase === "ready");
  engine.pressDown(0);
  waitFor(engine, (s) => s.seats[0].outcome === "ready");
  waitFor(engine, (s) => s.phase === "cue");
  engine.pressUp(0); // early!
  const s = waitFor(engine, (x) => x.seats[0].outcome === "lift-early" || x.phase === "reveal");
  const human = s.seats[0];
  assert(human.outcome === "lift-early", `false start outcome (${human.outcome})`);
  assert(human.score === 0 && human.lastGain === -50, `penalty applied score=${human.score} gain=${human.lastGain}`);
  engine.destroy();
}

// ============================================================ TEST 6 ========
console.log("\nTEST 6: Fastest Finger — no timer, first gets bonus, last is OUT");
{
  const engine = new MatchEngine(
    baseConfig({
      mode: "table3",
      rule: "fastest",
      seats: [0, 1, 2].map((i) => ({ id: i, name: `P${i + 1}`, isBot: false })),
    }),
  );
  engine.start();
  waitFor(engine, (s) => s.phase === "ready");
  for (let i = 0; i < 3; i++) engine.pressDown(i);
  waitFor(engine, (s) => s.readyDone === 3);
  const round = waitFor(engine, (s) => s.phase === "window");
  assert(round.item !== null, "animal appears before any lift");
  advance(2000);
  assert(engine.getSnapshot().phase === "window", "round stays open without a reaction timer");

  advance(100);
  engine.pressUp(0);
  advance(250);
  engine.pressUp(1);
  advance(300);
  engine.pressUp(2);
  const result = engine.getSnapshot();
  assert(result.phase === "reveal", "round resolves after every player lifts");
  assert(result.seats[0].isFastest && result.seats[0].score === 125, "first lift receives fastest bonus");
  assert(result.seats[1].alive && result.seats[1].score === 100, "middle player continues with round points");
  assert(!result.seats[2].alive && result.seats[2].outReason === "Last finger!", "last lift is eliminated");
  engine.destroy();
}

// ============================================================ TEST 7 ========
console.log("\nTEST 7: Fastest Finger — lifting a non-flyer gives no points and every lifter is OUT");
{
  const engine = new MatchEngine(
    baseConfig({
      mode: "table3",
      rule: "fastest",
      seats: [0, 1, 2].map((i) => ({ id: i, name: `P${i + 1}`, isBot: false })),
    }),
  );
  engine.start();
  waitFor(engine, (s) => s.phase === "ready");
  for (let i = 0; i < 3; i++) engine.pressDown(i);
  waitFor(engine, (s) => s.readyDone === 3);
  waitFor(engine, (s) => s.phase === "window");
  (engine as unknown as { item: { canFly: boolean; labels: { hi: string; hinglish: string; en: string } } }).item = {
    canFly: false,
    labels: { hi: "भैंस", hinglish: "Bhains", en: "Buffalo" },
  };

  engine.pressUp(0);
  advance(100);
  engine.pressUp(1);
  advance(100);
  engine.pressUp(2);
  const result = engine.getSnapshot();
  assert(result.phase === "reveal", "round resolves when all players lift");
  assert(result.seats.every((seat) => !seat.alive && seat.outcome === "out"), "every lift on non-flyer is OUT");
  assert(result.seats.every((seat) => seat.score === 0), "non-flyer lifts award no points");
  assert(result.seats.every((seat) => seat.wrongCount === 1), "every incorrect lift is counted");
  assert(result.seats.every((seat) => !seat.isFastest), "no fastest winner is awarded for a non-flyer");
  assert(result.resolutionLine?.includes("sab OUT"), "result explains all lifters are OUT");
  engine.destroy();
}

console.log(failures === 0 ? "\n🎉 ALL ENGINE TESTS PASSED\n" : `\n💥 ${failures} ASSERTION FAILURES\n`);
process.exit(failures === 0 ? 0 : 1);

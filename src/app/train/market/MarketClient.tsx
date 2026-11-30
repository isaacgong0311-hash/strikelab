"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Action";
import DiceFace from "@/components/train/DiceFace";
import { shareLink, useTrain } from "@/components/train/useTrain";
import styles from "@/components/train/train.module.css";
import { trackTrainFinish } from "@/lib/analytics";
import {
  DICE,
  MARKET_ROUNDS,
  MAX_WIDTH,
  TICK,
  customerChance,
  fairValue,
  fillEdge,
  fillPnl,
  playStage,
  position,
  quoteError,
  rollDice,
  roundEdge,
  roundPnl,
  signed,
  type Fill,
  type Quote,
} from "@/lib/train/market";
import { freshSeed, seededRandom, type Rand } from "@/lib/train/rng";
import { marketChallengeUrl, marketShareText } from "@/lib/train/share";

type Phase = "intro" | "quoting" | "filled" | "settled" | "done";

interface RoundRecord {
  dice: number[];
  fills: Fill[];
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function Stepper({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  const bump = (delta: number) => {
    const n = Number(value);
    onChange(fmt(Number.isFinite(n) ? n + delta : 10 + delta));
  };
  return (
    <div className={styles.stepper}>
      <label className={styles.stepperLabel} htmlFor={id}>{label}</label>
      <div className={styles.stepperRow}>
        <button type="button" className={styles.stepBtn} onClick={() => bump(-TICK)} aria-label={`${label} down 0.5`}>−</button>
        <input id={id} className={styles.stepInput} value={value} inputMode="decimal" autoComplete="off" onChange={(e) => onChange(e.target.value)} />
        <button type="button" className={styles.stepBtn} onClick={() => bump(TICK)} aria-label={`${label} up 0.5`}>+</button>
      </div>
    </div>
  );
}

function describeFill(f: Fill): string {
  if (f.side === "buy") return `Bought 1 from you at ${fmt(f.quote.ask)}`;
  if (f.side === "sell") return `Sold 1 to you at ${fmt(f.quote.bid)}`;
  return "Passed on your market";
}

function whoText(f: Fill, dice: readonly number[]): string {
  if (f.counterparty === "customer") return "A customer, trading for their own reasons";
  const seen = dice.slice(0, f.stage + 1).join(", ");
  return `Informed: had seen ${seen}, valued it at ${fmt(f.theirFair ?? 0)}`;
}

/** One short, specific lesson from how the game went. */
function takeaway(rounds: RoundRecord[]): string {
  const fills = rounds.flatMap((r) => r.fills.map((f) => ({ f, dice: r.dice })));
  const informedLoss = fills.filter(({ f }) => f.counterparty === "informed" && f.side).reduce((s, { f, dice }) => s + fillEdge(f, dice), 0);
  const customerPasses = fills.filter(({ f }) => f.counterparty === "customer" && !f.side).length;
  const customerTrades = fills.filter(({ f }) => f.counterparty === "customer" && f.side).length;
  const offCentre = fills.filter(({ f, dice }) => Math.abs((f.quote.bid + f.quote.ask) / 2 - fairValue(dice.slice(0, f.stage))) >= 1).length;
  if (offCentre >= 4) {
    return `${offCentre} of your quotes were a point or more away from your own expected value. Centre each market on what you know: the dice you've seen plus 3.5 for every die you haven't.`;
  }
  if (informedLoss <= -3) {
    return `Informed traders took ${fmt(-informedLoss)} from you in edge. When a trader hits you, ask what they might know. A slightly wider market protects you from the dice they've seen.`;
  }
  if (customerPasses > customerTrades) {
    return "Customers passed more often than they traded. Wide markets are safe but earn nothing; try about 2 wide, centred on your expected value.";
  }
  return "Good market making: centred quotes, sensible width. Your P&L swings with the dice, but your edge is what you'd earn on average, and that's the number traders care about.";
}

export default function MarketClient({ challenge = null }: { challenge?: { beat: number } | null }) {
  const { state, hydrated, recordDrill } = useTrain();
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(0);
  const [dice, setDice] = useState<number[]>([]);
  const [stage, setStage] = useState(0);
  const [fills, setFills] = useState<Fill[]>([]);
  const [history, setHistory] = useState<RoundRecord[]>([]);
  const [bid, setBid] = useState("9.5");
  const [ask, setAsk] = useState("11.5");
  const [error, setError] = useState<string | null>(null);
  const [showFair, setShowFair] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [shared, setShared] = useState<"shared" | "copied" | "failed" | null>(null);
  const randRef = useRef<Rand | null>(null);

  const startGame = () => {
    randRef.current = seededRandom(freshSeed());
    setHistory([]);
    setNewBest(false);
    setShared(null);
    startRound(0);
  };

  const startRound = (n: number) => {
    if (!randRef.current) return;
    setRound(n);
    setDice(rollDice(randRef.current));
    setStage(0);
    setFills([]);
    setBid("9.5");
    setAsk("11.5");
    setError(null);
    setPhase("quoting");
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const quote: Quote = { bid: Number(bid), ask: Number(ask) };
    const problem = bid.trim() === "" || ask.trim() === "" ? "Enter both a bid and an ask." : quoteError(quote);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (!randRef.current) return;
    setFills((prev) => [...prev, playStage(stage, quote, dice, randRef.current!)]);
    setPhase("filled");
  };

  const turnOver = () => {
    const next = stage + 1;
    setStage(next);
    if (next >= DICE) {
      const record = { dice, fills };
      setHistory((h) => [...h, record]);
      setPhase("settled");
    } else {
      setPhase("quoting");
    }
  };

  const nextRound = () => {
    if (round + 1 < MARKET_ROUNDS) {
      startRound(round + 1);
      return;
    }
    const all = history;
    const edge = all.reduce((s, r) => s + roundEdge(r.fills, r.dice), 0);
    const scored = Math.round(edge * 10) / 10;
    setNewBest(recordDrill("market", scored));
    trackTrainFinish("market", scored);
    setPhase("done");
  };

  const totalPnl = history.reduce((s, r) => s + roundPnl(r.fills, r.dice), 0);
  const totalEdge = history.reduce((s, r) => s + roundEdge(r.fills, r.dice), 0);
  const best = state.best.market;

  if (phase === "intro") {
    return (
      <div>
        {challenge && (
          <p className={styles.challenge} role="note">
            <strong>A friend made {signed(challenge.beat)} edge</strong> over {MARKET_ROUNDS} rounds. Make a better market.
          </p>
        )}
        <ul className={styles.rules}>
          <li>Three dice are rolled and hidden. The contract settles at their <strong>sum</strong>, somewhere from 3 to 18.</li>
          <li>You quote a <strong>bid</strong> (where you buy) and an <strong>ask</strong> (where you sell), at most {MAX_WIDTH} apart, in steps of 0.5.</li>
          <li>One trader answers each quote. Usually it&apos;s a customer, who trades more often when your market is tight. Sometimes it&apos;s an informed trader who has seen one more die than you, and only trades when your price is wrong.</li>
          <li>After each quote a die is turned over and you quote again: three quotes a round, {MARKET_ROUNDS} rounds.</li>
          <li>Your <strong>edge</strong> is what your trades were worth on average, before dice luck. That&apos;s your score.</li>
        </ul>
        <p className={styles.fine}>
          Hint: an unseen die is worth 3.5 on average, so before anything is shown the sum is worth 10.5.
        </p>
        <div className={styles.actions}>
          <Button onClick={startGame}>Start round 1</Button>
          <Link href="/train" className={styles.back}>All drills</Link>
        </div>
        {hydrated && best !== undefined && <p className={styles.fine}>Your best edge: <span className={styles.num}>{signed(best)}</span></p>}
      </div>
    );
  }

  if (phase === "done") {
    const finalEdge = Math.round(totalEdge * 10) / 10;
    return (
      <div className={`${styles.panel} ${styles.result}`} role="status">
        <p className={styles.drillMeta}>{MARKET_ROUNDS} rounds, {MARKET_ROUNDS * DICE} quotes</p>
        <p className={styles.bigScore}><strong className={finalEdge >= 0 ? styles.pos : styles.neg}>{signed(finalEdge)}</strong><span>edge</span></p>
        {challenge && (
          <p className={`${styles.versus} ${finalEdge > challenge.beat ? styles.versusWon : ""}`}>
            {finalEdge > challenge.beat
              ? `You beat your friend's ${signed(challenge.beat)} edge.`
              : finalEdge === challenge.beat
                ? `Tied with your friend at ${signed(challenge.beat)}.`
                : `Your friend's ${signed(challenge.beat)} edge still stands. Another game?`}
          </p>
        )}
        {newBest ? (
          <p className={styles.newBest}>New personal best</p>
        ) : best !== undefined ? (
          <p className={styles.fine}>Your best edge is <span className={styles.num}>{signed(best)}</span>.</p>
        ) : null}
        <dl className={styles.statGrid}>
          <div><dt>P&amp;L with dice luck</dt><dd className={totalPnl >= 0 ? styles.pos : styles.neg}>{signed(totalPnl)}</dd></div>
          <div><dt>Trades</dt><dd>{history.flatMap((r) => r.fills).filter((f) => f.side).length}</dd></div>
          <div><dt>Informed trades</dt><dd>{history.flatMap((r) => r.fills).filter((f) => f.side && f.counterparty === "informed").length}</dd></div>
        </dl>
        <p className={styles.takeaway}>{takeaway(history)}</p>
        <div className={styles.actions}>
          <Button onClick={startGame}>Play again</Button>
          <Button variant="secondary" onClick={async () => setShared(await shareLink(marketShareText(finalEdge), marketChallengeUrl(finalEdge)))}>
            Challenge a friend
          </Button>
          {shared === "copied" && <span className={styles.copied} role="status">Challenge link copied</span>}
        </div>
      </div>
    );
  }

  const shown = dice.slice(0, Math.min(stage, DICE));
  const myFair = fairValue(shown);
  const widthNow = Number(ask) - Number(bid);
  const widthOk = Number.isFinite(widthNow) && widthNow > 0;
  const roundPnlNow = phase === "settled" ? roundPnl(fills, dice) : null;
  const lastFill = fills[fills.length - 1];

  return (
    <div className={styles.panel}>
      <dl className={styles.marketTop}>
        <div><dt>Round</dt><dd>{round + 1} / {MARKET_ROUNDS}</dd></div>
        <div><dt>Position</dt><dd>{position(fills) > 0 ? "+" : ""}{position(fills)}</dd></div>
        {/* Settled rounds only: a live edge would give away whether the last trader was informed. */}
        <div><dt>Edge, settled rounds</dt><dd className={totalEdge >= 0 ? styles.pos : styles.neg}>{signed(Math.round(totalEdge * 10) / 10)}</dd></div>
      </dl>
      <div className={styles.marketBody}>
        <div className={styles.diceRow}>
          {dice.map((d, i) => (
            <DiceFace key={`${round}-${i}-${i < stage ? "up" : "down"}`} value={i < stage ? d : null} fresh={i === stage - 1} size={64} label={i < stage ? `Die ${i + 1} shows ${d}` : `Die ${i + 1}, face down`} />
          ))}
        </div>
        <p className={styles.diceCaption}>
          {phase === "settled" ? (
            <>Settles at <strong className={styles.num}>{dice.reduce((s, d) => s + d, 0)}</strong>. This round: <strong className={`${styles.num} ${(roundPnlNow ?? 0) >= 0 ? styles.pos : styles.neg}`}>{signed(roundPnlNow ?? 0)}</strong> P&amp;L, <strong className={styles.num}>{signed(roundEdge(fills, dice))}</strong> edge.</>
          ) : stage === 0 ? (
            "Nothing shown yet. What is the sum of three dice worth?"
          ) : (
            <>Shown: <strong className={styles.num}>{shown.join(" + ")}</strong>. {DICE - stage === 1 ? "One die is" : "Two dice are"} still face down.</>
          )}
        </p>

        {phase === "quoting" && (
          <form onSubmit={send} noValidate>
            <div style={{ textAlign: "center" }}>
              <label className={styles.fairToggle}>
                <input type="checkbox" checked={showFair} onChange={(e) => setShowFair(e.target.checked)} />
                Show my expected value{showFair && <>: <strong className={styles.num}>{fmt(myFair)}</strong></>}
              </label>
            </div>
            <div className={styles.quoteGrid}>
              <Stepper id="bid" label="Bid (you buy)" value={bid} onChange={setBid} />
              <Stepper id="ask" label="Ask (you sell)" value={ask} onChange={setAsk} />
            </div>
            <div className={styles.widthMeter} aria-live="polite">
              <span>Width <span className={styles.num}>{widthOk ? fmt(widthNow) : "–"}</span></span>
              <span className={styles.widthTrack} aria-hidden="true">
                <span className={styles.widthFill} style={{ display: "block", width: `${widthOk ? customerChance(widthNow) * 100 : 0}%` }} />
              </span>
              <span>Customer interest <span className={styles.num}>{widthOk ? Math.round(customerChance(widthNow) * 100) : 0}%</span></span>
            </div>
            {error && <p className={styles.quoteError} role="alert">{error}</p>}
            <div className={styles.actions}>
              <Button type="submit">Send quote</Button>
            </div>
          </form>
        )}

        {phase === "filled" && lastFill && (
          <div className={styles.actions} style={{ justifyContent: "center", alignItems: "center" }}>
            <p className={styles.feedback} role="status" style={{ margin: 0 }}>
              {describeFill(lastFill)}.
            </p>
            <Button onClick={turnOver}>{stage + 1 < DICE ? `Turn over die ${stage + 1}` : "Reveal the last die"}</Button>
          </div>
        )}

        {fills.length > 0 && phase !== "settled" && (
          <ol className={styles.tape} aria-label="This round's trades">
            {fills.map((f) => (
              <li key={f.stage} className={styles.tapeItem}>
                <span className={styles.tapeStage}>QUOTE {f.stage + 1}</span>
                <span><span className={styles.num}>{fmt(f.quote.bid)} / {fmt(f.quote.ask)}</span> · <span className={styles.tapeSide}>{describeFill(f)}</span></span>
                <span />
              </li>
            ))}
          </ol>
        )}

        {phase === "settled" && (
          <>
            <table className={styles.settle}>
              <caption className="sl-visually-hidden">Who traded with you this round</caption>
              <thead>
                <tr><th>Quote</th><th>What happened</th><th className={styles.r}>P&amp;L</th><th className={`${styles.r} ${styles.hideSm}`}>Edge</th></tr>
              </thead>
              <tbody>
                {fills.map((f) => {
                  const settlement = dice.reduce((s, d) => s + d, 0);
                  return (
                    <tr key={f.stage}>
                      <td className={styles.num}>{fmt(f.quote.bid)} / {fmt(f.quote.ask)}</td>
                      <td>{describeFill(f)}<span className={styles.who}>{whoText(f, dice)}</span></td>
                      <td className={styles.r}>{signed(fillPnl(f, settlement))}</td>
                      <td className={`${styles.r} ${styles.hideSm}`}>{signed(fillEdge(f, dice))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className={styles.actions}>
              <Button onClick={nextRound}>{round + 1 < MARKET_ROUNDS ? `Start round ${round + 2}` : "See your score"}</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

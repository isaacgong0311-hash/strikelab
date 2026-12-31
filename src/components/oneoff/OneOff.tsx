"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { shareLink } from "@/components/train/useTrain";
import { Button } from "@/components/ui/Action";
import { TextField } from "@/components/ui/Field";
import { trackTrainFinish } from "@/lib/analytics";
import { RoomClient, type View } from "@/lib/oneoff/client";
import { check, type Checked, type Op, type Rules } from "@/lib/oneoff/math";
import { ROUNDS, twist } from "@/lib/oneoff/prompts";
import { CODE_LENGTH, IDEA_POINTS, MAX_PLAYERS, NAME_LENGTH, cleanName, groupsOf, makeCode, parseCode, promptOf, standings, type HostRoom, type Player, type SharedRoom, type Standing } from "@/lib/oneoff/room";
import { connect } from "@/lib/oneoff/transport";
import styles from "./oneoff.module.css";

// ── Remembering who I am, on this device only ────────────────────
interface Seat { code: string; me: Player; hosting: boolean; saved: HostRoom | null }
const NAME_KEY = "strikelab_oneoff_name";
const seatKey = (code: string) => `strikelab_oneoff:${code}`;

function readSeat(code: string): Seat | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(seatKey(code)) ?? "null") as Seat | null;
    return s && typeof s.me?.id === "string" && typeof s.me.name === "string" ? { code, me: s.me, hosting: Boolean(s.hosting), saved: s.saved ?? null } : null;
  } catch { return null; }
}
function writeSeat(seat: Seat) {
  try { sessionStorage.setItem(seatKey(seat.code), JSON.stringify(seat)); } catch { /* Private mode: the game still works, a refresh just starts over. */ }
}
function readName(): string {
  try { return cleanName(localStorage.getItem(NAME_KEY) ?? ""); } catch { return ""; }
}
function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, "0")).join("");
}
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

// ── Getting in ───────────────────────────────────────────────────
export default function OneOff({ linkCode }: { linkCode: string | null }) {
  const [seat, setSeat] = useState<Seat | null>(null);
  const [invited, setInvited] = useState(linkCode);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<{ on: "name" | "code"; text: string } | null>(null);

  // The server can't see this device's storage, so pick it up once here.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setName(readName());
      if (linkCode) setSeat(readSeat(linkCode));
    }, 0);
    return () => window.clearTimeout(t);
  }, [linkCode]);

  function sit(to: string | null) {
    const clean = cleanName(name);
    if (!clean) { setError({ on: "name", text: "Type a name your friends will know." }); return; }
    try { localStorage.setItem(NAME_KEY, clean); } catch { /* Not remembered next time. */ }
    const hosting = to === null;
    const at = to ?? makeCode(Math.random);
    // Going back to a room I was already in keeps my score.
    const seatNow = (!hosting && readSeat(at)) || { code: at, me: { id: newId(), name: clean }, hosting, saved: null };
    writeSeat(seatNow);
    window.history.replaceState(null, "", `/oneoff?room=${at}`);
    setError(null);
    setSeat(seatNow);
  }
  function leave() {
    if (seat) try { sessionStorage.removeItem(seatKey(seat.code)); } catch { /* Nothing was saved. */ }
    window.history.replaceState(null, "", "/oneoff");
    setInvited(null);
    setSeat(null);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (invited) return sit(invited);
    if (!code.trim()) return sit(null);
    const to = parseCode(code);
    if (!to) { setError({ on: "code", text: `A room code is ${CODE_LENGTH} letters.` }); return; }
    sit(to);
  }

  if (seat) return <Table key={seat.code} seat={seat} onLeave={leave} />;

  return (
    <section className={styles.panel} aria-label={invited ? `Join room ${invited}` : "Start or join a room"}>
      {invited && <h2 className={styles.heading}>You&apos;re invited to room <span className={styles.code}>{invited}</span></h2>}
      <HowTo />
      <form onSubmit={submit} noValidate className={styles.form}>
        <TextField label="Your name" value={name} maxLength={NAME_LENGTH} autoComplete="off" autoCapitalize="words" help="A first name or nickname is fine."
          error={error?.on === "name" ? error.text : undefined} onChange={(e) => { setName(e.target.value); setError(null); }} />
        {!invited && (
          <TextField label="Room code, if a friend gave you one" value={code} maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} className={styles.codeInput}
            error={error?.on === "code" ? error.text : undefined} onChange={(e) => { setCode(e.target.value); setError(null); }} />
        )}
        <Button type="submit">{invited || code.trim() ? "Join the room" : "Start a room"}</Button>
        {invited && <Button variant="ghost" onClick={leave}>Start my own instead</Button>}
      </form>
    </section>
  );
}

function HowTo() {
  return (
    <div className={styles.howto}>
      <p>Everyone has a minute to make the same number. Say it&apos;s 14:</p>
      <Split idea="Multiplying" points={50} answers={[{ who: "Two friends", text: "7 × 2" }, { who: "", text: "2 × 7" }]} plain />
      <Split idea="Powers and subtracting" points={100} answers={[{ who: "Just you", text: "4² − 2" }]} plain />
      <p>Each idea is worth {IDEA_POINTS} points, split between everyone who had it.</p>
    </div>
  );
}

/** One idea: a 100-point bar cut into as many pieces as people had it. */
function Split({ idea, points, answers, plain = false }: { idea: string; points: number; answers: { who: string; text: string; me?: boolean }[]; plain?: boolean }) {
  const Title = plain ? "p" : "h3";
  return (
    <div className={styles.split} data-lone={answers.length === 1}>
      <Title className={styles.splitTop}><span>{idea}</span> <strong>{points}{answers.length > 1 ? " each" : ""}</strong></Title>
      <div className={styles.bar} aria-hidden="true">{answers.map((a, i) => <i key={i} data-me={a.me} />)}</div>
      {plain
        ? <p className={styles.example}>{answers[0].who}: {answers.map((a) => a.text).join(" and ")}</p>
        : <ul className={styles.answers}>{answers.map((a, i) => <li key={i}><span>{a.text}</span> <span data-me={a.me}>{a.who}</span></li>)}</ul>}
    </div>
  );
}

// ── In the room ──────────────────────────────────────────────────
function useView(client: RoomClient): View {
  return useSyncExternalStore(client.subscribe, client.getView, client.getView);
}

function Table({ seat, onLeave }: { seat: Seat; onLeave: () => void }) {
  const [client] = useState(() => new RoomClient({
    code: seat.code, me: seat.me, connect,
    hosting: seat.hosting ? { saved: seat.saved, save: (saved) => writeSeat({ ...seat, saved }) } : null,
  }));
  const view = useView(client);
  const { room } = view;
  const me = seat.me.id;

  useEffect(() => {
    client.open();
    return () => client.close();
  }, [client]);

  const total = room?.phase === "done" ? standings(room).find((s) => s.id === me)?.total : undefined;
  useEffect(() => { if (total !== undefined) trackTrainFinish("oneoff", total); }, [total]);

  const inside = room?.players.some((p) => p.id === me);
  const host = room?.players.find((p) => p.id === room.host)?.name ?? "the host";
  return (
    <section className={styles.panel} aria-label={`Room ${seat.code}`}>
      <p className={styles.top}>
        <span>Room <span className={styles.code}>{seat.code}</span></span>
        <button type="button" className={styles.leave} onClick={onLeave}>Leave</button>
      </p>
      <div role="status">
        {room && !view.up && <p className={styles.notice}>You&apos;re offline. Reconnecting…</p>}
        {room && view.up && view.quiet && <p className={styles.notice}>Waiting to hear from {host}. If they switched apps, the game carries on when they&apos;re back.</p>}
      </div>
      {!room || !inside ? (
        <p className={styles.waiting} role="status">
          {room && room.players.length >= MAX_PLAYERS ? `This room is full. It holds ${MAX_PLAYERS} people.`
            : view.quiet ? "No answer from this room yet. Check that whoever started it still has the game open."
              : "Finding the room…"}
        </p>
      ) : room.phase === "lobby" ? <Lobby room={room} code={seat.code} me={me} client={client} />
        : room.phase === "play" ? <Play key={`${room.game}-${room.round}`} room={room} view={view} me={me} client={client} />
          : room.phase === "reveal" ? <Reveal key={`${room.game}-${room.round}`} room={room} me={me} host={host} client={client} />
            : <Done room={room} me={me} host={host} client={client} />}
    </section>
  );
}

/** Moves focus to a new screen's heading, so keyboard and screen reader users follow along. */
function useArrive<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return ref;
}

function Lobby({ room, code, me, client }: { room: SharedRoom; code: string; me: string; client: RoomClient }) {
  const [shared, setShared] = useState<"shared" | "copied" | "failed" | null>(null);
  const [tried, setTried] = useState<string | null>(null);
  const hosting = room.host === me;
  const alone = room.players.length < 2;
  return (
    <>
      <h2 className={styles.heading}>{alone ? "Get your friends in" : `${room.players.length} in the room`}</h2>
      <ul className={styles.people} aria-label="Players">
        {room.players.map((p) => <li key={p.id} data-in="true">{p.name}{p.id === me ? " (you)" : ""}</li>)}
      </ul>
      <div className={styles.form}>
        <Button variant={alone ? "primary" : "secondary"} onClick={async () => setShared(await shareLink("Play One-Off with me:", `${window.location.origin}/oneoff?room=${code}`))}>
          Send the invite link
        </Button>
        <p role="status" className={styles.fine}>{shared === "copied" ? "Copied. Paste it in your group chat." : shared === "failed" ? `Not sent. Read out the code instead: ${code}.` : ""}</p>
        {hosting
          ? <Button variant={alone ? "secondary" : "primary"} disabled={alone} onClick={client.start}>{alone ? "Waiting for one more player" : "Start the game"}</Button>
          : <p className={styles.waiting}>{room.players.find((p) => p.id === room.host)?.name} starts the game when everyone&apos;s in.</p>}
      </div>
      <div className={styles.warmup}>
        <p className={styles.label}>Warm up while you wait: make 14</p>
        <Pad rules={{ target: 14 }} action="Try it" onAnswer={(raw) => { const c = check(raw, { target: 14 }); setTried(c.ok ? c.idea : null); return c; }} />
        <p role="status" className={styles.fine}>{tried ? `That works. Your idea: ${tried.toLowerCase()}. Can you find another?` : ""}</p>
      </div>
    </>
  );
}

function Goal({ rules, small = false }: { rules: Rules; small?: boolean }) {
  const extra = twist(rules);
  return <><span className={small ? undefined : styles.make}>Make</span> <span className={small ? undefined : styles.target}>{rules.target}</span>{extra && <span className={small ? undefined : styles.twist}>{small ? `. ${extra}.` : extra}</span>}</>;
}

/** Whole seconds left, ticking down on this device. */
function useSecondsLeft(endsAt: number): number {
  return useSyncExternalStore(
    (tick) => { const t = setInterval(tick, 200); return () => clearInterval(t); },
    () => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)),
    () => 60,
  );
}

function Play({ room, view, me, client }: { room: SharedRoom; view: View; me: string; client: RoomClient }) {
  const rules = promptOf(room);
  const left = useSecondsLeft(view.endsAt);
  const draft = useRef("");
  const locked = view.mine !== null;
  const mine = view.mine === null ? null : check(view.mine, rules);
  const over = left === 0;
  // Out of time with a right answer typed: count it.
  useEffect(() => { if (over && !locked && draft.current) client.answer(draft.current); }, [over, locked, client]);

  const done = new Set(locked ? [...room.answered, me] : room.answered);
  const waiting = room.players.filter((p) => !done.has(p.id)).map((p) => p.name);
  return (
    <>
      <div className={styles.clock}>
        <span>Round {room.round + 1} of {ROUNDS}</span>
        <span className={styles.seconds} data-low={left <= 10} role="timer" aria-label={`${left} seconds left`}>{left}</span>
      </div>
      <h2 className={styles.goal}><Goal rules={rules} /></h2>
      <ul className={styles.people} aria-label="Players">
        {room.players.map((p) => <li key={p.id} data-in={done.has(p.id)}>{p.name}<span className="sl-visually-hidden">{done.has(p.id) ? ", locked in" : ", still thinking"}</span></li>)}
      </ul>
      {mine?.ok ? (
        <div role="status">
          <p className={styles.locked}>{mine.text}</p>
          <p className={styles.waiting}>Locked in. {waiting.length ? `Waiting for ${list(waiting)}.` : "Here comes the reveal."}</p>
        </div>
      ) : over ? <p className={styles.waiting} role="status">Time&apos;s up.</p>
        : <Pad rules={rules} action="Lock it in" focus onDraft={(d) => { draft.current = d; }} onAnswer={client.answer} />}
    </>
  );
}

function Reveal({ room, me, host, client }: { room: SharedRoom; me: string; host: string; client: RoomClient }) {
  const heading = useArrive<HTMLHeadingElement>();
  const rules = promptOf(room);
  const answers = room.past[room.round];
  const groups = groupsOf(rules, answers);
  const nameOf = (id: string) => room.players.find((p) => p.id === id)?.name ?? "Someone who left";
  const missed = room.players.filter((p) => answers[p.id] === undefined).map((p) => p.name);
  const mine = groups.find((g) => g.answers.some((a) => a.id === me));
  const last = room.round + 1 === ROUNDS;
  return (
    <>
      <p className={styles.clock}><span>Round {room.round + 1} of {ROUNDS}</span><span><Goal rules={rules} small /></span></p>
      <h2 ref={heading} tabIndex={-1} className={styles.heading}>
        {!mine ? "No points this time" : mine.answers.length === 1 ? "Nobody else thought of that" : `${mine.answers.length} of you had the same idea`}
      </h2>
      {groups.length === 0 && <p className={styles.waiting}>Nobody got one in. {`One way: ${shownProof(rules)}.`}</p>}
      {groups.map((g) => <Split key={g.idea} idea={g.idea} points={g.points} answers={g.answers.map((a) => ({ who: a.id === me ? `${nameOf(a.id)} (you)` : nameOf(a.id), text: a.text, me: a.id === me }))} />)}
      {missed.length > 0 && groups.length > 0 && <p className={styles.fine}>No answer from {list(missed)}.</p>}
      <Scores rows={standings(room)} me={me} />
      {room.host === me
        ? <Button className={styles.wide} onClick={client.next}>{last ? "See who won" : "Next round"}</Button>
        : <p className={styles.waiting}>{host} starts the next one.</p>}
    </>
  );
}
function shownProof(rules: Rules & { proof?: [string, string] }): string {
  const c = check(rules.proof?.[1] ?? "", rules);
  return c.ok ? c.text : "";
}

function Scores({ rows, me, final = false }: { rows: Standing[]; me: string; final?: boolean }) {
  return (
    <table className={styles.scores}>
      <caption className="sl-visually-hidden">{final ? "Final scores" : "Scores so far"}</caption>
      <thead className="sl-visually-hidden"><tr><th scope="col">Place</th><th scope="col">Player</th>{!final && <th scope="col">This round</th>}<th scope="col">Total</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} data-me={r.id === me}>
            <td>{r.place}</td><th scope="row">{r.name}{r.id === me ? " (you)" : ""}</th>{!final && <td>{r.last ? `+${r.last}` : "0"}</td>}<td>{r.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Done({ room, me, host, client }: { room: SharedRoom; me: string; host: string; client: RoomClient }) {
  const heading = useArrive<HTMLHeadingElement>();
  const [shared, setShared] = useState<"shared" | "copied" | "failed" | null>(null);
  const rows = standings(room);
  const winners = rows.filter((r) => r.place === 1).map((r) => r.name);
  const lone = room.past.flatMap((answers, i) => groupsOf(promptOf(room, i), answers).filter((g) => g.answers.length === 1).map((g) => ({ target: promptOf(room, i).target, ...g.answers[0] })));
  const nameOf = (id: string) => room.players.find((p) => p.id === id)?.name ?? "Someone who left";
  return (
    <>
      <h2 ref={heading} tabIndex={-1} className={styles.heading}>{rows[0].total === 0 ? "Nobody scored. Rematch?" : winners.length > 1 ? `${list(winners)} tie` : `${winners[0]} wins`}</h2>
      <Scores rows={rows} me={me} final />
      {lone.length > 0 && (
        <>
          <h3 className={styles.label}>One-offs</h3>
          <ul className={styles.answers}>{lone.map((a, i) => <li key={i}><span>{a.text} = {a.target}</span> <span data-me={a.id === me}>{nameOf(a.id)}</span></li>)}</ul>
        </>
      )}
      <div className={styles.form}>
        {room.host === me ? <Button onClick={client.start}>Play again</Button> : <p className={styles.waiting}>{host} can start another game.</p>}
        <Button variant="secondary" onClick={async () => setShared(await shareLink(`One-Off: ${rows.map((r) => `${r.name} ${r.total}`).join(", ")}\nStart your own:`, `${window.location.origin}/oneoff`))}>Share the scores</Button>
        <p role="status" className={styles.fine}>{shared === "copied" ? "Copied. Paste it in a chat." : shared === "failed" ? "Not shared. Try again." : ""}</p>
      </div>
    </>
  );
}

// ── Typing an answer ─────────────────────────────────────────────
const KEYS: { key: string; op?: Op; say?: string }[] = [
  { key: "7" }, { key: "8" }, { key: "9" }, { key: "÷", op: "/", say: "divided by" }, { key: "√", op: "√", say: "square root" }, { key: "⌫", say: "Delete" },
  { key: "4" }, { key: "5" }, { key: "6" }, { key: "×", op: "*", say: "times" }, { key: "^", op: "^", say: "to the power of" }, { key: "!", op: "!", say: "factorial" },
  { key: "1" }, { key: "2" }, { key: "3" }, { key: "−", op: "-", say: "minus" }, { key: "(", say: "open parenthesis" }, { key: ")", say: "close parenthesis" },
  { key: "0" }, { key: ".", say: "decimal point" }, { key: "%", op: "%", say: "percent" }, { key: "+", op: "+", say: "plus" },
];

function Pad({ rules, action, focus = false, onAnswer, onDraft }: { rules: Rules; action: string; focus?: boolean; onAnswer: (raw: string) => Checked; onDraft?: (raw: string) => void }) {
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const extra = twist(rules);
  // A new round is ready to type into straight away, and its label says the whole task.
  useEffect(() => { if (focus) input.current?.focus({ preventScroll: true }); }, [focus]);

  function change(next: string) { setText(next); setProblem(null); onDraft?.(next); }
  function press(key: string) {
    const el = input.current;
    if (!el) return;
    const from = el.selectionStart ?? text.length;
    const to = el.selectionEnd ?? from;
    if (key === "⌫") el.setRangeText("", from === to ? Math.max(0, from - 1) : from, to, "end");
    else el.setRangeText(key, from, to, "end");
    change(el.value);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const c = onAnswer(text);
    setProblem(c.ok ? null : c.reason);
    if (c.ok) setText("");
  }
  const off = (k: (typeof KEYS)[number]) => (k.op !== undefined && Boolean(rules.ban?.includes(k.op))) || (rules.digit !== undefined && /\d/.test(k.key) && k.key !== String(rules.digit));

  return (
    <form onSubmit={submit} noValidate className={styles.pad}>
      {/* The keys below stand in for the phone's keyboard, which has no × or √. A real keyboard still types here. */}
      <input ref={input} value={text} inputMode="none" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={60} aria-label={`Make ${rules.target}.${extra ? ` ${extra}.` : ""} Your answer`}
        aria-invalid={problem !== null} aria-describedby={`help-${rules.target}`} className={styles.answer} onChange={(e) => change(e.target.value)} />
      <p id={`help-${rules.target}`} className={styles.help} data-error={problem !== null} role={problem ? "alert" : undefined}>{problem ?? "Up to 5 numbers. Any math that works."}</p>
      <div className={styles.keys}>
        {KEYS.map((k) => (
          <button key={k.key} type="button" aria-label={k.say} data-digit={/[\d.]/.test(k.key)} disabled={off(k)} onMouseDown={(e) => e.preventDefault()} onClick={() => press(k.key)}>{k.key}</button>
        ))}
        <button type="submit" className={styles.go}>{action}</button>
      </div>
    </form>
  );
}

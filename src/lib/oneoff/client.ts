import { check, type Checked } from "./math";
import { answer, hello, next, openRoom, promptOf, readMessage, share, start, tick, type HostRoom, type Message, type Player, type SharedRoom } from "./room";
import type { Connect, Transport } from "./transport";

/** What the page draws. */
export interface View {
  /** The room as this player knows it; null until the host has answered. */
  room: SharedRoom | null;
  /** This device's clock time when the round ends. */
  endsAt: number;
  /** What I locked in this round. */
  mine: string | null;
  /** The host hasn't been heard from for a while (or ever). */
  quiet: boolean;
  /** This device is connected. */
  up: boolean;
}

const TICK_MS = 250;
/** Everyone repeats themselves this often, so a lost message heals on its own. */
const REPEAT_MS = 2_000;
const QUIET_MS = 7_000;

export interface Options {
  code: string;
  me: Player;
  /** Present on the host's page: a new room, or the one saved before a refresh. */
  hosting: { saved: HostRoom | null; save: (room: HostRoom) => void } | null;
  connect: Connect;
  clock?: () => number;
  random?: () => number;
}

/** One player's end of a room. The host's copy decides; everyone else shows what it sends. */
export class RoomClient {
  private view: View = { room: null, endsAt: 0, mine: null, quiet: false, up: false };
  private listeners = new Set<() => void>();
  private host: HostRoom | null = null;
  private wire: Transport | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private heardAt = 0;
  private spokeAt = 0;
  private clock: () => number;
  private random: () => number;

  constructor(private o: Options) {
    this.clock = o.clock ?? Date.now;
    this.random = o.random ?? Math.random;
    if (o.hosting) {
      this.host = o.hosting.saved ?? openRoom(o.me, this.clock());
      this.view = { ...this.view, room: share(this.host, this.clock()), endsAt: this.host.endsAt, mine: this.host.now[o.me.id] ?? null };
    }
  }

  /** Connects. Creating a client does nothing by itself, so a page can open and close it freely. */
  open() {
    this.heardAt = this.clock();
    this.wire = this.o.connect(this.o.code, (raw) => this.receive(raw), (up) => { this.set({ up }); if (up) this.speak(); });
    this.timer = setInterval(() => this.beat(), TICK_MS);
  }
  close() {
    clearInterval(this.timer);
    this.wire?.close();
    this.wire = null;
    this.set({ up: false });
  }

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  getView = () => this.view;

  start = () => this.update((r) => start(r, this.clock(), this.random));
  next = () => this.update((r) => next(r, this.clock()));

  /** Checks the answer here first, so a wrong one gets a reason and never leaves this device. */
  answer = (raw: string): Checked => {
    const room = this.view.room;
    if (!room || room.phase !== "play") return { ok: false, reason: "This round is over." };
    if (this.view.mine !== null) return { ok: false, reason: "You're already locked in." };
    const result = check(raw, promptOf(room));
    if (!result.ok) return result;
    this.set({ mine: raw });
    if (this.host) this.update((r) => answer(r, { id: this.o.me.id, game: room.game, round: room.round, text: raw }, this.clock()));
    else this.speak();
    return result;
  };

  private set(patch: Partial<View>) {
    if ((Object.keys(patch) as (keyof View)[]).every((k) => this.view[k] === patch[k])) return;
    this.view = { ...this.view, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  /** Host only: apply a rule and, if anything visible changed, tell everyone. */
  private update(rule: (r: HostRoom) => HostRoom) {
    if (!this.host) return;
    const before = this.host;
    this.host = rule(before);
    const shown = (["players", "phase", "game", "round", "now", "endsAt"] as const).some((k) => before[k] !== this.host![k]);
    if (!shown) return;
    this.o.hosting?.save(this.host);
    this.show(share(this.host, this.clock()));
    this.speak();
  }

  private show(room: SharedRoom) {
    const old = this.view.room;
    const sameRound = old && old.game === room.game && old.round === room.round;
    const endsAt = this.host ? this.host.endsAt : this.clock() + room.msLeft;
    // Each copy lands a few milliseconds apart; only move the clock when it's really off.
    const keep = sameRound && Math.abs(endsAt - this.view.endsAt) < 750;
    this.set({ room, endsAt: keep ? this.view.endsAt : endsAt, mine: sameRound && room.phase !== "lobby" ? this.view.mine : null, quiet: false });
  }

  private receive(raw: unknown) {
    const m = readMessage(raw);
    if (!m) return;
    if (this.host) {
      if (m.t === "hi") this.update((r) => hello(r, m.id, m.name, this.clock()));
      if (m.t === "answer") this.update((r) => answer(r, m, this.clock()));
      return;
    }
    // Follow the first host heard, so a second one can't take the room over.
    if (m.t !== "room" || (this.view.room && this.view.room.host !== m.room.host)) return;
    this.heardAt = this.clock();
    this.show(m.room);
  }

  private beat() {
    const now = this.clock();
    if (this.host) {
      this.update((r) => tick(r, now));
      // Remember when we were last awake, so a refresh gives the time back too.
      if (now - this.spokeAt >= REPEAT_MS) this.o.hosting?.save(this.host);
    } else this.set({ quiet: now - this.heardAt > QUIET_MS });
    if (now - this.spokeAt >= REPEAT_MS) this.speak();
  }

  private speak() {
    const now = this.clock();
    this.spokeAt = now;
    const send = (m: Message) => this.wire?.send(m);
    if (this.host) { send({ t: "room", room: share(this.host, now) }); return; }
    const { me } = this.o;
    const { room, mine } = this.view;
    send({ t: "hi", id: me.id, name: me.name });
    if (room?.phase === "play" && mine !== null && !room.answered.includes(me.id)) send({ t: "answer", id: me.id, game: room.game, round: room.round, text: mine });
  }
}

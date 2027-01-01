import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RoomClient } from "./client";
import { PROMPTS } from "./prompts";
import type { HostRoom } from "./room";
import type { Connect } from "./transport";

/** A relay in memory that can lose messages, like a real network. */
function relay() {
  const pages = new Set<(raw: unknown) => void>();
  const net = { lose: () => false, connect: null as unknown as Connect };
  net.connect = (_code, onMessage, onStatus) => {
    pages.add(onMessage);
    const t = setTimeout(() => onStatus(true), 0);
    return {
      send: (m) => { if (!net.lose()) pages.forEach((p) => { if (p !== onMessage) setTimeout(() => p(JSON.parse(JSON.stringify(m))), 40); }); },
      close: () => { clearTimeout(t); pages.delete(onMessage); },
    };
  };
  return net;
}

describe("a live room", () => {
  let open: RoomClient[] = [];
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1_000_000); });
  afterEach(() => { open.forEach((c) => c.close()); open = []; vi.useRealTimers(); });

  function setup() {
    const net = relay();
    const disk: { room: HostRoom | null } = { room: null };
    const host = () => { const c = new RoomClient({ code: "BCDFG", me: { id: "host-0001", name: "Isaac" }, hosting: { saved: disk.room, save: (r) => { disk.room = r; } }, connect: net.connect, random: () => 0 }); open.push(c); c.open(); return c; };
    const guest = (id: string, name: string) => { const c = new RoomClient({ code: "BCDFG", me: { id, name }, hosting: null, connect: net.connect }); open.push(c); c.open(); return c; };
    return { net, disk, host, guest };
  }
  const wait = (ms: number) => vi.advanceTimersByTime(ms);
  const names = (c: RoomClient) => c.getView().room?.players.map((p) => p.name);

  it("plays a round that everyone sees the same way", () => {
    const { host, guest } = setup();
    const h = host(); const a = guest("anna-0001", "Anna"); const b = guest("ben-00001", "Ben");
    wait(500);
    expect(names(a)).toEqual(["Isaac", "Anna", "Ben"]);
    h.start(); wait(100);
    expect(b.getView().room).toMatchObject({ phase: "play", round: 0 });
    expect(PROMPTS[b.getView().room!.prompts[0]].target).toBe(24);
    expect(Math.abs(b.getView().endsAt - h.getView().endsAt)).toBeLessThan(100);

    expect(a.answer("11*2")).toEqual({ ok: false, reason: "That makes 22, not 24." });
    expect(a.answer("12*2").ok).toBe(true);
    wait(100);
    expect(b.getView().room).toMatchObject({ phase: "play", answered: ["anna-0001"], past: [] });
    b.answer("5^2-1"); h.answer("8*3"); wait(600);
    for (const c of [h, a, b]) expect(c.getView().room).toMatchObject({ phase: "reveal", past: [{ "host-0001": "8*3", "anna-0001": "12*2", "ben-00001": "5^2-1" }] });
    h.next(); wait(100);
    expect(a.getView()).toMatchObject({ mine: null, room: { phase: "play", round: 1 } });
  });

  it("heals when messages get lost", () => {
    const { net, host, guest } = setup();
    let n = 0;
    net.lose = () => n++ % 3 !== 0; // Two in every three never arrive.
    const h = host(); const a = guest("anna-0001", "Anna");
    wait(12_000);
    expect(names(h)).toEqual(["Isaac", "Anna"]);
    h.start(); wait(9_000);
    expect(a.getView().room?.phase).toBe("play");
    a.answer("4!"); wait(9_000);
    expect(h.getView().room?.answered).toEqual(["anna-0001"]);
  });

  it("survives the host refreshing in the middle of a round", () => {
    const { disk, host, guest } = setup();
    const h = host(); const a = guest("anna-0001", "Anna");
    wait(500); h.start(); wait(2_500);
    a.answer("4!"); wait(100);
    h.close(); wait(10_000);
    expect(a.getView().quiet).toBe(true);
    const left = disk.room!.endsAt - disk.room!.tickedAt;
    const h2 = host(); wait(2_500);
    expect(a.getView()).toMatchObject({ quiet: false, mine: "4!", room: { phase: "play", answered: ["anna-0001"] } });
    expect(h2.getView().endsAt - Date.now()).toBeGreaterThan(left - 4_000);
    h2.answer("12*2"); wait(500);
    expect(a.getView().room?.phase).toBe("reveal");
  });

  it("says when there's no host, and ignores a second one", () => {
    const { net, host, guest } = setup();
    const a = guest("anna-0001", "Anna");
    wait(8_000);
    expect(a.getView()).toMatchObject({ room: null, quiet: true });
    host(); wait(2_500);
    expect(a.getView()).toMatchObject({ quiet: false, room: { host: "host-0001" } });
    const fake = new RoomClient({ code: "BCDFG", me: { id: "fake-0001", name: "Nope" }, hosting: { saved: null, save: () => {} }, connect: net.connect });
    open.push(fake); fake.open(); wait(5_000);
    expect(a.getView().room?.host).toBe("host-0001");
  });
});

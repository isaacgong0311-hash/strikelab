import { describe, expect, it } from "vitest";
import { check, type Rules } from "./math";
import { PROMPTS, ROUNDS, pickPrompts, twist } from "./prompts";
import { AWAY_MS, GRACE_MS, MAX_PLAYERS, ROUND_MS, answer, cleanName, groupsOf, hello, makeCode, next, openRoom, parseCode, readMessage, share, standings, start, tick, type HostRoom } from "./room";

const makes24: Rules = { target: 24 };
const idea = (raw: string, rules = makes24) => { const c = check(raw, rules); return c.ok ? c.idea : `✗ ${c.reason}`; };
const shown = (raw: string, rules = makes24) => { const c = check(raw, rules); return c.ok ? c.text : `✗ ${c.reason}`; };
const why = (raw: string, rules = makes24) => { const c = check(raw, rules); return c.ok ? `accepted: ${c.text}` : c.reason; };

describe("reading answers", () => {
  it.each([
    ["12x2", "12 × 2"], ["12 X 2 = 24", "12 × 2"], ["24 = 12·2", "12 × 2"], ["48÷2", "48 ÷ 2"], ["48/2", "48 ÷ 2"], ["48:2", "48 ÷ 2"],
    ["5²-1", "5² − 1"], ["5^2 − 1", "5² − 1"], ["5**2-1", "5² − 1"], ["4!", "4!"], ["√576", "√576"], ["sqrt(576)", "√(576)"],
    ["2(12)", "2(12)"], ["(2)(12)", "(2)(12)"], ["6√16", "6√16"], ["50% of 48", "50% × 48"], ["½×48", "(1 ÷ 2) × 48"], [".5*48", "0.5 × 48"],
    ["-6 + 30", "−6 + 30"], ["-4*-6", "−4 × −6"], ["(20+4", "(20 + 4"], ["1,000-976", "1000 − 976"], ["2^3*3", "2³ × 3"], ["576^(1/2)", "576^(1 ÷ 2)"],
    ["5!/5", "5! ÷ 5"], ["3!*2^2", "3! × 2²"], ["0.1*240", "0.1 × 240"], ["20 + 4!/3!", "20 + 4! ÷ 3!"],
  ])("accepts %s", (raw, text) => expect(shown(raw)).toBe(text));

  it("is exact, with the usual order of operations", () => {
    expect(why("2+2*11")).toMatch(/^accepted/);
    expect(why("(2+2)*11")).toBe("That makes 44, not 24.");
    expect(why("0.1+0.2+23.7")).toMatch(/^accepted/);
    expect(why("23.9999999999999999999+0.0000000000000000001")).toMatch(/^accepted/);
    expect(why("23.9999999999999999999+0.0000000000000000002")).toMatch(/^That makes/);
    expect(why("-5^2+49")).toMatch(/^accepted/);
    expect(why("2^3^1*3")).toMatch(/^accepted/);
    expect(why("72/3")).toMatch(/^accepted/);
    expect(why("71/3")).toBe("That makes 71/3, not 24.");
  });

  it.each([
    ["", "Type something first."], ["24", "You can't use 24 itself."], ["24+7-7", "You can't use 24 itself."], ["12+", "That's not finished yet."],
    ["12 2", "Two numbers need something between them."], ["(20+4))", "Check your parentheses."], ["()", "Check your parentheses."], ["twelve", "Use numbers and + − × ÷ ^ √ ! % ( )."],
    ["5/0", "You can't divide by zero."], ["5/(3-3)", "You can't divide by zero."], ["√2*√288", "Roots have to come out even here, like √16."], ["√(0-4)", "You can't take the root of a negative number here."],
    ["9^9^9", "That power is too big. Try something smaller."], ["99!", "That factorial is too big."], ["2.5!", "Factorials need a whole number, like 4!"], ["0^0", "Zero can't go to that power."],
    ["12*2=8*3", "Leave out the = sign. Just write something that makes 24."], ["1=2=24", "Leave out the = signs."],
    ["10+10+1+1+1+1", "Use 5 numbers or fewer."], ["1".repeat(70), "That's too long. Try something shorter."], ["999999999^40", "That gets too big. Try something smaller."],
  ])("explains what's wrong with %s", (raw, reason) => expect(why(raw)).toBe(reason));

  it("never throws or hangs, whatever is typed", () => {
    const bits = ["1", "2", "9", "0", ".", "+", "-", "*", "/", "^", "√", "!", "%", "(", ")", "²", "=", " ", ","];
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 20_000; i++) {
      const raw = Array.from({ length: 1 + Math.floor(rnd() * 14) }, () => bits[Math.floor(rnd() * bits.length)]).join("");
      const c = check(raw, makes24);
      if (c.ok) expect(c.idea, raw).not.toBe("");
      else expect(c.reason, raw).toBeTruthy();
    }
  });
});

describe("naming the idea", () => {
  it("treats the same kind of math as the same idea", () => {
    expect(idea("12*2")).toBe("Multiplying");
    for (const same of ["2*12", "6*4", "2*3*4", "(12)(2)", "2(12)"]) expect(idea(same)).toBe("Multiplying");
    expect(idea("30-6")).toBe("Subtracting");
    // Far-fetched numbers aren't a new idea.
    for (const same of ["1000000-999976", "-6+30", "30+-6", "40-(10+6)"]) expect(idea(same)).toBe("Subtracting");
  });
  it("ignores parts that change nothing", () => {
    for (const padded of ["12*2+0", "12*2*1", "12*2+7-7", "12*2*5/5", "(12*2)^1", "12*2*(5-4)", "12*2*1!", "√((12*2)^2)", "(√12^2)*2"]) {
      const c = check(padded, makes24);
      if (c.ok) expect(c.idea, padded).toBe("Multiplying");
    }
    expect(idea("12*2+7-7")).toBe("Multiplying");
    expect(idea("√((12*2)^2)")).toBe("Multiplying");
  });
  it("tells real ideas apart", () => {
    const all = ["12*2", "20+4", "30-6", "48/2", "5^2-1", "4!", "√576", "50%*48", "0.5*48", "-4*-6", "3!*√16", "4^2+8", "72/6*2"].map((x) => idea(x));
    expect(new Set(all).size).toBe(all.length);
    expect(idea("5^2-1")).toBe("Powers and subtracting");
    expect(idea("3!*√16")).toBe("Factorials, roots and multiplying");
  });
  it("counts 4 ÷ 4 when it does real work", () => {
    expect(idea("4+4+4/4", { target: 9, digit: 4 })).toBe("Dividing and adding");
    expect(idea("4!*4/4", { target: 24, digit: 4 })).toBe("Factorials");
  });
});

describe("round rules", () => {
  it("enforces bans and single digits", () => {
    expect(why("12*2", { target: 24, ban: ["*"] })).toBe("No × this round.");
    expect(why("2(12)", { target: 24, ban: ["*"] })).toBe("No × this round, even without the sign.");
    expect(why("5²-1", { target: 24, digit: 2 })).toBe("Only the digit 2 is allowed this round.");
    expect(why("22+2", { target: 24, digit: 2 })).toMatch(/^accepted/);
  });
  it("has at least two different ideas for every prompt", () => {
    for (const p of PROMPTS) {
      const [a, b] = p.proof.map((x) => check(x, p));
      expect(a, `${p.target}: ${p.proof[0]}`).toMatchObject({ ok: true });
      expect(b, `${p.target}: ${p.proof[1]}`).toMatchObject({ ok: true });
      if (a.ok && b.ok) expect(a.idea, `${p.target}: ${p.proof}`).not.toBe(b.idea);
    }
  });
  it("picks five prompts with five different targets, and new ones next game", () => {
    for (let s = 1; s < 200; s++) {
      let x = s;
      const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
      const one = pickPrompts(rnd);
      const two = pickPrompts(rnd, one);
      expect(one).toHaveLength(ROUNDS);
      expect(new Set(one.map((i) => PROMPTS[i].target)).size).toBe(ROUNDS);
      expect(two.some((i) => one.includes(i))).toBe(false);
    }
  });
  it("says the twist in words", () => {
    expect(PROMPTS.map(twist)).toContain("No + or ×");
    expect(twist({ target: 20, digit: 4 })).toBe("Only the digit 4");
    expect(twist({ target: 20 })).toBeNull();
  });
});

const ids = ["host-0001", "anna-0001", "ben-00001", "cara-0001"];
function room(players = 3): HostRoom {
  let r = openRoom({ id: ids[0], name: "Isaac" }, 0);
  for (let i = 1; i < players; i++) r = hello(r, ids[i], ["", "Anna", "Ben", "Cara"][i], 0);
  return r;
}
/** A started room on a known open prompt (make 24). */
const playing = (players = 3) => ({ ...start(room(players), 0, () => 0), prompts: [0, 12, 1, 22, 13] });
const say = (r: HostRoom, i: number, text: string, now = 1000) => answer(r, { id: ids[i], game: r.game, round: r.round, text }, now);

describe("the room", () => {
  it("needs two people, and takes no more than the limit", () => {
    expect(start(openRoom({ id: ids[0], name: "Isaac" }, 0), 0, () => 0).phase).toBe("lobby");
    let r = room(1);
    for (let i = 0; i < 20; i++) r = hello(r, `guest-${1000 + i}`, `G${i}`, 0);
    expect(r.players).toHaveLength(MAX_PLAYERS);
  });
  it("keeps names apart and clean", () => {
    let r = hello(room(1), ids[1], "isaac", 0);
    r = hello(r, ids[2], "<b>Isaac</b>", 0);
    expect(r.players.map((p) => p.name)).toEqual(["Isaac", "isaac 2", "bIsaacb"]);
    expect(cleanName("  José   María de la Cruz ")).toBe("José María de");
    expect(hello(r, ids[3], "<>", 0).players).toHaveLength(3);
  });
  it("splits 100 points between everyone with the same idea", () => {
    let r = playing(4);
    r = say(r, 0, "12*2"); r = say(r, 1, "6*4"); r = say(r, 2, "5^2-1");
    r = tick(r, 2000);
    expect(r.phase).toBe("play");
    r = tick({ ...r, tickedAt: r.endsAt }, r.endsAt + GRACE_MS + 1);
    expect(r.phase).toBe("reveal");
    expect(groupsOf(PROMPTS[0], r.past[0]).map((g) => [g.idea, g.points, g.answers.length])).toEqual([["Powers and subtracting", 100, 1], ["Multiplying", 50, 2]]);
    expect(standings(r).map((s) => [s.name, s.total, s.place])).toEqual([["Ben", 100, 1], ["Isaac", 50, 2], ["Anna", 50, 2], ["Cara", 0, 4]]);
  });
  it("takes one right answer each, and only for this round", () => {
    let r = playing(2);
    expect(say(r, 1, "11*2")).toBe(r);
    r = say(r, 1, "12*2");
    expect(say(r, 1, "4!")).toBe(r);
    expect(answer(r, { id: ids[0], game: r.game + 1, round: 0, text: "4!" }, 1000)).toBe(r);
    expect(answer(r, { id: ids[0], game: r.game, round: 1, text: "4!" }, 1000)).toBe(r);
    expect(answer(r, { id: "stranger-1", game: r.game, round: 0, text: "4!" }, 1000)).toBe(r);
    expect(say(r, 0, "4!", r.endsAt + GRACE_MS + 1)).toBe(r);
  });
  it("moves on once everyone here has answered, without waiting for someone who left", () => {
    let r = playing(3);
    r = say(r, 0, "4!"); r = say(r, 1, "12*2");
    expect(tick(r, 1100).phase).toBe("play");
    const later = AWAY_MS + 100;
    r = { ...r, tickedAt: later - 100, seen: { ...r.seen, [ids[1]]: later } };
    expect(tick(r, later).phase).toBe("reveal");
  });
  it("gives time back when the host's phone was asleep", () => {
    const r = tick({ ...playing(3), tickedAt: 5_000 }, 125_000);
    expect(r.phase).toBe("play");
    expect(r.endsAt).toBe(ROUND_MS + 120_000);
    expect(tick({ ...room(3), tickedAt: 0 }, 300_000).players).toHaveLength(3);
  });
  it("plays five rounds, then another game with a clean score", () => {
    let r = playing(2);
    for (let i = 0; i < ROUNDS; i++) {
      expect(r.round).toBe(i);
      const p = PROMPTS[r.prompts[i]];
      r = say(r, 0, p.proof[0]); r = say(r, 1, p.proof[1]);
      r = tick(r, 1200);
      expect(r.phase).toBe("reveal");
      r = next(r, 1000);
    }
    expect(r.phase).toBe("done");
    expect(standings(r).map((s) => s.total)).toEqual([500, 500]);
    const again = start(r, 2000, () => 0.5);
    expect([again.phase, again.game, again.past.length]).toEqual(["play", 2, 0]);
  });
});

describe("what goes over the network", () => {
  it("never sends answers or later prompts before the reveal", () => {
    const r = say(playing(3), 1, "12*2");
    const sent = share(r, 1000);
    expect(JSON.stringify(sent)).not.toContain("12*2");
    expect(sent.prompts).toEqual([0]);
    expect(sent.answered).toEqual([ids[1]]);
    expect(sent).not.toHaveProperty("now");
    expect(readMessage(JSON.parse(JSON.stringify({ t: "room", room: sent })))).toEqual({ t: "room", room: sent });
  });
  it("throws away anything malformed", () => {
    const good = share(playing(2), 0);
    const bad = [null, 1, "hi", [], {}, { t: "hi" }, { t: "hi", id: "x", name: "A" }, { t: "hi", id: ids[1], name: 5 }, { t: "answer", id: ids[1], game: -1, round: 0, text: "" },
      { t: "room" }, ...[{ phase: "x" }, { prompts: [999] }, { prompts: [] }, { players: [{ id: 1 }] }, { msLeft: NaN }, { round: 99 }, { past: [{ [ids[0]]: 5 }] }, { phase: "reveal" }, { answered: [{}] }].map((x) => ({ t: "room", room: { ...good, ...x } }))];
    for (const b of bad) expect(readMessage(b), JSON.stringify(b)).toBeNull();
  });
  it("makes room codes that read back however they're typed", () => {
    const code = makeCode(() => 0.42);
    expect(parseCode(` ${code.toLowerCase()} `)).toBe(code);
    for (const no of ["", "ABC", "AEIOU", "BCDFGH", undefined]) expect(parseCode(no)).toBeNull();
  });
});

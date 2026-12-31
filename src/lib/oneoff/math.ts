/**
 * The math behind One-Off: reads what a player typed, works out its exact
 * value, and names the idea behind it. Any correct expression is accepted;
 * there is no answer list.
 *
 * Values are exact fractions, so 0.1 + 0.2 is 0.3 and nothing is "close enough".
 */

// ── Exact fractions ──────────────────────────────────────────────
interface Rat { n: bigint; d: bigint }
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TEN = BigInt(10);

class MathError extends Error {}
const fail = (message: string): never => { throw new MathError(message); };

const abs = (a: bigint) => (a < ZERO ? -a : a);
function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b];
  return a;
}
function rat(n: bigint, d: bigint = ONE): Rat {
  if (d === ZERO) return fail("You can't divide by zero.");
  if (abs(n).toString().length > 80 || abs(d).toString().length > 80) return fail("That gets too big. Try something smaller.");
  const g = gcd(abs(n), abs(d)) || ONE;
  const s = d < ZERO ? -ONE : ONE;
  return { n: (s * n) / g, d: (s * d) / g };
}
const int = (n: number) => rat(BigInt(n));
const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
const neg = (a: Rat): Rat => ({ n: -a.n, d: a.d });
const inv = (a: Rat) => rat(a.d, a.n);
const eq = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
const isInt = (a: Rat) => a.d === ONE;

/** The whole-number kth root of n, or null when it doesn't come out even. */
function rootInt(n: bigint, k: number): bigint | null {
  let lo = ZERO;
  let hi = ONE;
  const p = BigInt(k);
  while (hi ** p < n) hi *= BigInt(2);
  while (lo < hi) {
    const mid = (lo + hi) / BigInt(2);
    if (mid ** p < n) lo = mid + ONE;
    else hi = mid;
  }
  return lo ** p === n ? lo : null;
}
function root(a: Rat, k: number): Rat {
  if (a.n < ZERO) return fail("You can't take the root of a negative number here.");
  const n = rootInt(a.n, k);
  const d = rootInt(a.d, k);
  return n === null || d === null ? fail("Roots have to come out even here, like √16.") : rat(n, d);
}
function power(b: Rat, e: Rat): Rat {
  const top = Number(e.n);
  const bottom = Number(e.d);
  if (Math.abs(top) > 40 || bottom > 6) return fail("That power is too big. Try something smaller.");
  if (b.n === ZERO && top <= 0) return fail("Zero can't go to that power.");
  const base = bottom === 1 ? b : root(b, bottom);
  const digits = Math.max(abs(base.n).toString().length, base.d.toString().length);
  if ((digits - 1) * Math.abs(top) > 80) return fail("That gets too big. Try something smaller.");
  const p = BigInt(Math.abs(top));
  const raised = rat(base.n ** p, base.d ** p);
  return top < 0 ? inv(raised) : raised;
}
function factorial(a: Rat): Rat {
  if (!isInt(a) || a.n < ZERO) return fail("Factorials need a whole number, like 4!");
  if (a.n > BigInt(20)) return fail("That factorial is too big.");
  let out = ONE;
  for (let i = BigInt(2); i <= a.n; i++) out *= i;
  return rat(out);
}

/** 24, -3, 0.5, or 7/3 when it has no short decimal. */
function show(a: Rat): string {
  if (isInt(a)) return a.n.toString().replace("-", "−").replace(/\B(?=(\d{3})+$)/g, ",");
  const dec = Number(a.n) / Number(a.d);
  const short = dec.toFixed(4).replace(/0+$/, "");
  const text = Math.abs(Number(short) - dec) < 1e-12 ? short : `${a.n}/${a.d}`;
  return text.replace("-", "−");
}

// ── Reading what people type ─────────────────────────────────────
export type Op = "+" | "-" | "*" | "/" | "^" | "√" | "!" | "%";
type Token = { t: "num"; v: Rat; text: string } | { t: "op"; op: Op; sup?: boolean } | { t: "(" } | { t: ")" };

export const MAX_LENGTH = 60;
export const MAX_NUMBERS = 5;
const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const ALLOWED = "Use numbers and + − × ÷ ^ √ ! % ( ).";

function normalise(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/square root of|square root|sqrt/g, "√")
    .replace(/\bof\b/g, "*")
    .replace(/\*\*/g, "^")
    .replace(/[x×·∙•]/g, "*")
    .replace(/[÷:∕]/g, "/")
    .replace(/[−–—]/g, "-")
    .replace(/½/g, "(1/2)").replace(/¼/g, "(1/4)").replace(/¾/g, "(3/4)")
    .trim();
}

function tokenise(text: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === " ") { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(text.slice(i))?.[0];
    if (num) {
      const last = out.at(-1);
      if (last?.t === "num") return fail("Two numbers need something between them.");
      const [whole, part = ""] = num.split(".");
      out.push({ t: "num", v: rat(BigInt(`${whole}${part}`), TEN ** BigInt(part.length)), text: `${whole || "0"}${part && `.${part}`}` });
      i += num.length;
      continue;
    }
    if (SUPERSCRIPTS.includes(c)) {
      let digits = "";
      while (i < text.length && SUPERSCRIPTS.includes(text[i])) digits += SUPERSCRIPTS.indexOf(text[i++]);
      out.push({ t: "op", op: "^", sup: true }, { t: "num", v: rat(BigInt(digits)), text: digits });
      continue;
    }
    if (c === "(" || c === ")") out.push({ t: c });
    else if ("+-*/^√!%".includes(c)) out.push({ t: "op", op: c as Op });
    else return fail(ALLOWED);
    i++;
  }
  return out;
}

type Node =
  | { k: "num"; v: Rat }
  | { k: "neg"; a: Node; v: Rat }
  | { k: "bin"; op: "+" | "-" | "*" | "/"; a: Node; b: Node; v: Rat }
  | { k: "pow"; a: Node; b: Node; v: Rat }
  | { k: "root" | "fact" | "pct"; a: Node; v: Rat };

function parse(tokens: Token[]): Node {
  let i = 0;
  const isOp = (...ops: Op[]) => {
    const t = tokens[i];
    return t?.t === "op" && ops.includes(t.op) ? t.op : null;
  };

  function sum(): Node {
    let a = product();
    for (let op = isOp("+", "-"); op; op = isOp("+", "-")) {
      i++;
      const b = product();
      a = { k: "bin", op: op as "+" | "-", a, b, v: add(a.v, op === "+" ? b.v : neg(b.v)) };
    }
    return a;
  }
  function product(): Node {
    let a = signed();
    for (;;) {
      const op = isOp("*", "/");
      const t = tokens[i];
      // 2(3+4) and 2√9 multiply without a sign.
      const implied = !op && t && (t.t === "(" || t.t === "num" || isOp("√"));
      if (!op && !implied) return a;
      if (op) i++;
      const b = signed();
      a = op === "/" ? { k: "bin", op: "/", a, b, v: mul(a.v, inv(b.v)) } : { k: "bin", op: "*", a, b, v: mul(a.v, b.v) };
    }
  }
  function signed(): Node {
    if (isOp("-")) { i++; const a = signed(); return { k: "neg", a, v: neg(a.v) }; }
    if (isOp("+")) { i++; return signed(); }
    return raised();
  }
  function raised(): Node {
    const a = postfix();
    if (!isOp("^")) return a;
    i++;
    const b = signed();
    return { k: "pow", a, b, v: power(a.v, b.v) };
  }
  function postfix(): Node {
    let a = atom();
    for (;;) {
      const t = tokens[i];
      if (isOp("!")) { i++; a = { k: "fact", a, v: factorial(a.v) }; }
      else if (isOp("%")) { i++; a = { k: "pct", a, v: mul(a.v, rat(ONE, BigInt(100))) }; }
      else if (t?.t === "op" && t.op === "^" && t.sup) {
        const n = tokens[i + 1] as Token & { t: "num" };
        i += 2;
        a = { k: "pow", a, b: { k: "num", v: n.v }, v: power(a.v, n.v) };
      } else return a;
    }
  }
  function atom(): Node {
    const t = tokens[i];
    if (!t) return fail("That's not finished yet.");
    if (t.t === "num") { i++; return { k: "num", v: t.v }; }
    if (t.t === "(") {
      i++;
      const a = sum();
      // A missing parenthesis at the very end is forgiven, as on a calculator.
      if (tokens[i]?.t === ")") i++;
      else if (i < tokens.length) return fail("Check your parentheses.");
      return a;
    }
    if (isOp("√")) { i++; const a = atom(); return { k: "root", a, v: root(a.v, 2) }; }
    return fail(t.t === ")" ? "Check your parentheses." : "That's not finished yet.");
  }

  const out = sum();
  return i < tokens.length ? fail("Check your parentheses.") : out;
}

// ── The idea behind it ───────────────────────────────────────────
// Two answers share an idea when they use the same kinds of math once
// anything that changes nothing (+ 0, × 1, + 7 − 7) is taken out. That's what
// stops 1,000,000 − 999,976 from beating 30 − 6: both are just subtracting.
type Tag = "factorials" | "roots" | "powers" | "percents" | "multiplying" | "dividing" | "adding" | "subtracting" | "decimals" | "negatives";
const TAG_ORDER: Tag[] = ["factorials", "roots", "powers", "percents", "multiplying", "dividing", "adding", "subtracting", "decimals", "negatives"];

type Plain =
  | { k: "num"; v: Rat }
  | { k: "sum" | "prod"; parts: { flip: boolean; x: Plain }[]; v: Rat }
  | { k: "pow"; a: Plain; b: Plain; v: Rat }
  | { k: "root" | "fact" | "pct"; a: Plain; v: Rat };

/** Drops the biggest group of parts that cancels out to `nothing`. */
function dropCancelling(parts: { flip: boolean; x: Plain }[], nothing: Rat, value: (p: { flip: boolean; x: Plain }) => Rat, join: (a: Rat, b: Rat) => Rat) {
  if (parts.length > 10) return parts;
  let best = 0;
  let bestSize = 0;
  for (let mask = 1; mask < 1 << parts.length; mask++) {
    let total = nothing;
    let size = 0;
    parts.forEach((p, i) => { if (mask & (1 << i)) { total = join(total, value(p)); size++; } });
    if (size > bestSize && eq(total, nothing)) { best = mask; bestSize = size; }
  }
  // 4 ÷ 4 on its own is a real way to make 1; it's only filler inside something bigger.
  return bestSize === parts.length ? parts : parts.filter((_, i) => !(best & (1 << i)));
}

function makeSum(parts: { flip: boolean; x: Plain }[], v: Rat): Plain {
  const flat = parts.flatMap(({ flip, x }) => {
    if (x.k === "sum") return x.parts.map((p) => ({ flip: p.flip !== flip, x: p.x }));
    if (x.k === "num" && x.v.n < ZERO) return [{ flip: !flip, x: { k: "num" as const, v: neg(x.v) } }];
    return [{ flip, x }];
  });
  const kept = dropCancelling(flat, int(0), (p) => (p.flip ? neg(p.x.v) : p.x.v), add);
  if (kept.length === 1) {
    if (!kept[0].flip) return kept[0].x;
    if (kept[0].x.k === "num") return { k: "num", v };
  }
  return { k: "sum", parts: kept, v };
}
function makeProduct(parts: { flip: boolean; x: Plain }[], v: Rat): Plain {
  const flat = parts.flatMap(({ flip, x }) => (x.k === "prod" ? x.parts.map((p) => ({ flip: p.flip !== flip, x: p.x })) : [{ flip, x }]));
  const kept = dropCancelling(flat, int(1), (p) => (p.flip ? inv(p.x.v) : p.x.v), mul);
  return kept.length === 1 && !kept[0].flip ? kept[0].x : { k: "prod", parts: kept, v };
}

function plain(node: Node): Plain {
  switch (node.k) {
    case "num": return node;
    case "neg": return makeSum([{ flip: true, x: plain(node.a) }], node.v);
    case "bin": {
      const parts = [{ flip: false, x: plain(node.a) }, { flip: node.op === "-" || node.op === "/", x: plain(node.b) }];
      return node.op === "+" || node.op === "-" ? makeSum(parts, node.v) : makeProduct(parts, node.v);
    }
    case "pow": {
      const a = plain(node.a);
      const b = plain(node.b);
      if (eq(node.v, a.v)) return a;
      // (√x)² is x again.
      if (a.k === "root" && eq(node.v, a.a.v)) return a.a;
      if (eq(b.v, rat(ONE, BigInt(2)))) return { k: "root", a, v: node.v };
      return { k: "pow", a, b, v: node.v };
    }
    default: {
      const a = plain(node.a);
      if (eq(node.v, a.v)) return a;
      if (node.k === "root" && a.k === "pow" && eq(node.v, a.a.v)) return a.a;
      return { k: node.k, a, v: node.v };
    }
  }
}

function tagsOf(p: Plain, into: Set<Tag> = new Set()): Set<Tag> {
  switch (p.k) {
    case "num":
      if (!isInt(p.v)) into.add("decimals");
      if (p.v.n < ZERO) into.add("negatives");
      break;
    case "sum":
      if (p.parts.length === 1) into.add("negatives");
      else {
        if (p.parts.some((x) => x.flip)) into.add("subtracting");
        if (p.parts.filter((x) => !x.flip).length > 1) into.add("adding");
      }
      p.parts.forEach((x) => tagsOf(x.x, into));
      break;
    case "prod":
      if (p.parts.some((x) => x.flip)) into.add("dividing");
      if (p.parts.filter((x) => !x.flip).length > 1) into.add("multiplying");
      p.parts.forEach((x) => tagsOf(x.x, into));
      break;
    case "pow":
      into.add("powers");
      tagsOf(p.a, into);
      tagsOf(p.b, into);
      break;
    default:
      into.add(p.k === "root" ? "roots" : p.k === "fact" ? "factorials" : "percents");
      tagsOf(p.a, into);
  }
  return into;
}

function ideaName(tags: Set<Tag>): string {
  const list = TAG_ORDER.filter((t) => tags.has(t));
  const text = list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ── Showing it back neatly ───────────────────────────────────────
function pretty(tokens: Token[]): string {
  let out = "";
  tokens.forEach((t, i) => {
    const prev = tokens[i - 1];
    if (t.t === "num") {
      const raised = prev?.t === "op" && prev.op === "^" && /^\d+$/.test(t.text);
      // 2^3^2 and 2^3! would read wrongly as superscripts, so they keep the ^.
      const next = tokens[i + 1];
      const simple = !(next?.t === "op" && ((next.op === "^" && !next.sup) || next.op === "!" || next.op === "%"));
      if (raised && (simple || prev.sup)) out = out.slice(0, -1) + [...t.text].map((d) => SUPERSCRIPTS[Number(d)]).join("");
      else out += t.text;
      return;
    }
    if (t.t !== "op") { out += t.t; return; }
    const afterValue = prev && (prev.t === "num" || prev.t === ")" || (prev.t === "op" && (prev.op === "!" || prev.op === "%")));
    const binary = "+-*/".includes(t.op) && afterValue;
    const sign = { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^", "√": "√", "!": "!", "%": "%" }[t.op];
    out += binary ? ` ${sign} ` : sign;
  });
  return out;
}

// ── The one thing the game calls ─────────────────────────────────
export interface Rules {
  target: number;
  /** Operations that aren't allowed this round. */
  ban?: Op[];
  /** The only digit allowed this round. */
  digit?: number;
}
export type Checked =
  | { ok: true; text: string; idea: string }
  | { ok: false; reason: string };

const OP_NAMES: Record<Op, string> = { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "powers", "√": "roots", "!": "factorials", "%": "percents" };

export function check(raw: string, rules: Rules): Checked {
  const goal = int(rules.target);
  const goalText = show(goal);
  try {
    let text = normalise(raw);
    if (!text) return { ok: false, reason: "Type something first." };
    if (text.length > MAX_LENGTH) return { ok: false, reason: "That's too long. Try something shorter." };
    // "12 × 2 = 24" is how people write it, so read the side that isn't the target.
    const sides = text.split("=").map((s) => s.trim());
    if (sides.length === 2) {
      const at = sides.indexOf(String(rules.target));
      if (at === -1) return { ok: false, reason: `Leave out the = sign. Just write something that makes ${goalText}.` };
      text = sides[1 - at];
    } else if (sides.length > 2) return { ok: false, reason: "Leave out the = signs." };

    const tokens = tokenise(text);
    const numbers = tokens.filter((t) => t.t === "num");
    if (rules.digit !== undefined && numbers.some((t) => [...t.text].some((d) => d !== "." && d !== String(rules.digit))))
      return { ok: false, reason: `Only the digit ${rules.digit} is allowed this round.` };
    const banned = rules.ban?.find((op) => tokens.some((t) => t.t === "op" && t.op === op));
    if (banned) return { ok: false, reason: `No ${OP_NAMES[banned]} this round.` };

    const tree = parse(tokens);
    // Multiplying without a sign, as in 2(12), still counts as ×.
    if (rules.ban?.includes("*") && usesTimes(tree)) return { ok: false, reason: "No × this round, even without the sign." };
    if (numbers.some((t) => eq(t.v, goal))) return { ok: false, reason: `You can't use ${goalText} itself.` };
    if (!eq(tree.v, goal)) return { ok: false, reason: `That makes ${show(tree.v)}, not ${goalText}.` };
    if (numbers.length > MAX_NUMBERS) return { ok: false, reason: `Use ${MAX_NUMBERS} numbers or fewer.` };
    return { ok: true, text: pretty(tokens), idea: ideaName(tagsOf(plain(tree))) };
  } catch (e) {
    if (e instanceof MathError) return { ok: false, reason: e.message };
    throw e;
  }
}

function usesTimes(n: Node): boolean {
  if (n.k === "num") return false;
  if (n.k === "bin" || n.k === "pow") return (n.k === "bin" && n.op === "*") || usesTimes(n.a) || usesTimes(n.b);
  return usesTimes(n.a);
}

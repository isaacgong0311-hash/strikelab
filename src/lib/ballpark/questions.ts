import { pick, randInt, seededRandom, type Rand } from "@/lib/train/rng";
import { addDaysToKey } from "@/lib/progress/streak";

/**
 * Ballpark's daily five. Every answer is worked out from the question itself
 * (time, arithmetic, money, chance, counting), so there is no trivia to source
 * and a new set exists for every day. The day number seeds the numbers, which
 * is what makes the five the same for everyone.
 *
 * Changing a template, or the order of a list, changes past days' questions.
 */
export interface Question {
  category: "Time" | "Arithmetic" | "Money" | "Chance" | "Counting";
  prompt: string;
  /** Shown beside the box: "$" goes before the number, anything else after. */
  unit: string;
  answer: number;
  /** One line on how to get there. */
  why: string;
}
type Template = (rand: Rand) => Omit<Question, "category">;

export const QUESTIONS_PER_DAY = 5;
/** Day #1, as a local calendar day. */
export const BALLPARK_EPOCH = "2026-12-29";

const num = (n: number, places = 0) => n.toLocaleString("en-US", { maximumFractionDigits: places });
const round1 = (n: number) => Math.round(n * 10) / 10;

export function choose(n: number, k: number): number {
  let out = 1;
  for (let i = 1; i <= k; i++) out = (out * (n - k + i)) / i;
  return Math.round(out);
}
const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

const TIME: Template[] = [
  (r) => { const d = randInt(r, 2, 9); return { prompt: `How many seconds are in ${d} days?`, unit: "seconds", answer: d * 86_400, why: `A day is 24 × 60 × 60 = 86,400 seconds. Times ${d}.` }; },
  (r) => { const a = randInt(r, 13, 18); return { prompt: `Someone turns ${a} today. About how many days have they been alive?`, unit: "days", answer: Math.round(a * 365.25), why: `${a} years × 365.25 days.` }; },
  (r) => { const w = randInt(r, 2, 9); return { prompt: `How many minutes are in ${w} weeks?`, unit: "minutes", answer: w * 10_080, why: `A week is 7 × 24 × 60 = 10,080 minutes. Times ${w}.` }; },
  (r) => { const m = randInt(r, 2, 9); return { prompt: `How many days is ${m} million seconds?`, unit: "days", answer: round1((m * 1_000_000) / 86_400), why: `${m},000,000 ÷ 86,400 seconds in a day.` }; },
  (r) => { const d = randInt(r, 2, 7), s = randInt(r, 3, 4); return { prompt: `Every song is ${s} minutes long. How many can you play back to back in ${d} days?`, unit: "songs", answer: (d * 1440) / s, why: `${d} × 1,440 minutes a day ÷ ${s}.` }; },
  (r) => { const y = randInt(r, 2, 9); return { prompt: `How many hours are in ${y} years of 365 days?`, unit: "hours", answer: y * 8_760, why: `365 × 24 = 8,760 hours in a year. Times ${y}.` }; },
  (r) => { const d = randInt(r, 2, 9); return { prompt: `A heart beats 70 times a minute. How many beats in ${d} days?`, unit: "beats", answer: d * 1440 * 70, why: `${d} × 1,440 minutes a day × 70.` }; },
];

const ARITHMETIC: Template[] = [
  (r) => { const a = randInt(r, 23, 97), b = randInt(r, 23, 97); return { prompt: `What is ${a} × ${b}?`, unit: "", answer: a * b, why: `Round first: ${Math.round(a / 10) * 10} × ${Math.round(b / 10) * 10} = ${num(Math.round(a / 10) * Math.round(b / 10) * 100)} gets you close.` }; },
  (r) => { const n = randInt(r, 4, 20) * 10; return { prompt: `Add up every whole number from 1 to ${n}. What do you get?`, unit: "", answer: (n * (n + 1)) / 2, why: `Pair the ends: ${n / 2} pairs that each add to ${n + 1}.` }; },
  (r) => { const n = randInt(r, 11, 20); return { prompt: `What is 2 multiplied by itself, ${n} twos in all (2 to the power ${n})?`, unit: "", answer: 2 ** n, why: `2¹⁰ is 1,024, so each ten doublings is about × 1,000.` }; },
  (r) => { const p = randInt(r, 11, 89), y = randInt(r, 12, 98) * 100; return { prompt: `What is ${p}% of ${num(y)}?`, unit: "", answer: (p * y) / 100, why: `1% is ${num(y / 100)}. Times ${p}.` }; },
  (r) => { const a = randInt(r, 12, 39), b = randInt(r, 12, 39), c = randInt(r, 5, 19); return { prompt: `What is ${a} × ${b} × ${c}?`, unit: "", answer: a * b * c, why: `${a} × ${b} = ${num(a * b)}, then × ${c}.` }; },
  (r) => { const d = randInt(r, 13, 48), n = randInt(r, 30, 99) * 100; return { prompt: `What is ${num(n)} ÷ ${d}?`, unit: "", answer: round1(n / d), why: `Ask how many ${d}s fit in ${num(n)}: ${d} × ${Math.round(n / d)} = ${num(d * Math.round(n / d))}.` }; },
];

const MONEY: Template[] = [
  (r) => { const p = pick(r, [100, 500, 1000, 2000]), i = randInt(r, 5, 10), y = pick(r, [10, 20, 30, 40]); return { prompt: `$${num(p)} grows ${i}% every year. What is it worth after ${y} years?`, unit: "$", answer: Math.round(p * (1 + i / 100) ** y), why: `${num(p)} × 1.${String(i).padStart(2, "0")} multiplied in ${y} times. At ${i}% money doubles about every ${Math.round(72 / i)} years.` }; },
  (r) => { const d = randInt(r, 15, 31); return { prompt: `You get 1 cent on day 1, and the amount doubles every day. How many dollars do you get on day ${d} alone?`, unit: "$", answer: 2 ** (d - 1) / 100, why: `${d - 1} doublings of one cent.` }; },
  (r) => { const x = randInt(r, 4, 15), y = randInt(r, 2, 10); return { prompt: `You spend $${x} a day, every day, for ${y} years. How much is that?`, unit: "$", answer: x * 365 * y, why: `$${x} × 365 = $${num(x * 365)} a year, times ${y}.` }; },
  (r) => { const p = randInt(r, 6, 14) * 100, n = randInt(r, 3, 6); return { prompt: `A phone costs $${num(p)} and loses 25% of its value every year. What is it worth after ${n} years?`, unit: "$", answer: Math.round(p * 0.75 ** n), why: `Multiply by 0.75, ${n} times.` }; },
  (r) => { const m = randInt(r, 12, 36); return { prompt: `A $100 stock goes up 10% every month. What is the price after ${m} months?`, unit: "$", answer: Math.round(100 * 1.1 ** m), why: `100 × 1.1 multiplied in ${m} times. At 10% it doubles about every 7 months.` }; },
  (r) => { const x = randInt(r, 3, 12) * 5, y = randInt(r, 3, 12); return { prompt: `You save $${x} a week for ${y} years, with no interest. How much do you have?`, unit: "$", answer: x * 52 * y, why: `$${x} × 52 weeks = $${num(x * 52)} a year, times ${y}.` }; },
];

function atLeast(n: number, k: number, p: number): number {
  let total = 0;
  for (let i = k; i <= n; i++) total += choose(n, i) * p ** i * (1 - p) ** (n - i);
  return total;
}
const CHANCE: Template[] = [
  (r) => { const n = randInt(r, 15, 40); let miss = 1; for (let i = 0; i < n; i++) miss *= (365 - i) / 365; return { prompt: `${n} people are in a room. What is the chance that at least two share a birthday?`, unit: "%", answer: round1((1 - miss) * 100), why: `${n} people make ${choose(n, 2)} pairs, and any one pair could match.` }; },
  (r) => { const n = randInt(r, 20, 200); return { prompt: `A game drops a rare item 1% of the time. You open ${n} chests. What is the chance you get at least one?`, unit: "%", answer: round1((1 - 0.99 ** n) * 100), why: `The chance of missing every time is 0.99 multiplied in ${n} times. The rest is your chance.` }; },
  (r) => { const n = randInt(r, 3, 10); return { prompt: `You roll a die ${n} times. What is the chance of at least one 6?`, unit: "%", answer: round1((1 - (5 / 6) ** n) * 100), why: `The chance of no 6 at all is 5/6 multiplied in ${n} times. The rest is your chance.` }; },
  (r) => { const n = randInt(r, 7, 14); return { prompt: `Getting ${n} heads in a row is a 1 in how many chance?`, unit: "", answer: 2 ** n, why: `Every flip doubles it: 2 multiplied in ${n} times.` }; },
  (r) => { const n = randInt(r, 5, 15) * 2; return { prompt: `You flip a coin ${n} times. What is the chance of exactly ${n / 2} heads?`, unit: "%", answer: round1((choose(n, n / 2) / 2 ** n) * 100), why: `${num(choose(n, n / 2))} of the ${num(2 ** n)} possible sequences have exactly ${n / 2} heads.` }; },
  (r) => { const s = pick(r, [6, 8, 10, 12, 20]); let e = 0; for (let i = 1; i <= s; i++) e += s / i; return { prompt: `On average, how many rolls of a ${s}-sided die does it take to see every side at least once?`, unit: "rolls", answer: round1(e), why: `The first new side is instant, but the very last one takes ${s} rolls on average by itself.` }; },
  (r) => { const k = randInt(r, 6, 8); return { prompt: `You guess on all 10 questions of a true-or-false quiz. What is the chance you get ${k} or more right?`, unit: "%", answer: round1(atLeast(10, k, 0.5) * 100), why: `Count the winning answer sheets out of 2¹⁰ = 1,024.` }; },
];

const COUNTING: Template[] = [
  (r) => { const n = randInt(r, 12, 60); return { prompt: `${n} people all shake hands with each other once. How many handshakes?`, unit: "handshakes", answer: choose(n, 2), why: `${n} × ${n - 1} ÷ 2, because each handshake involves two people.` }; },
  (r) => { const n = randInt(r, 5, 10); return { prompt: `How many ways can you line up ${n} books on a shelf?`, unit: "ways", answer: factorial(n), why: `${Array.from({ length: n }, (_, i) => n - i).join(" × ")}.` }; },
  (r) => { const w = randInt(r, 8, 20), l = randInt(r, 10, 30); return { prompt: `A room is ${w} by ${l} feet. How many 1-inch square tiles cover the floor?`, unit: "tiles", answer: w * l * 144, why: `${num(w * l)} square feet, and each one holds 12 × 12 = 144 tiles.` }; },
  (r) => { const k = randInt(r, 3, 6); let a = 1; for (let i = 0; i < k; i++) a *= 10 - i; return { prompt: `How many ${k}-digit PINs have no repeated digit?`, unit: "PINs", answer: a, why: `${Array.from({ length: k }, (_, i) => 10 - i).join(" × ")}. A PIN can start with 0.` }; },
  (r) => { const f = randInt(r, 2, 6); return { prompt: `How many 1-inch cubes fill a box that is ${f} feet on every side?`, unit: "cubes", answer: (f * 12) ** 3, why: `${f * 12} inches a side, so ${f * 12} × ${f * 12} × ${f * 12}.` }; },
  (r) => { const n = randInt(r, 8, 30); return { prompt: `${n} teams each play every other team twice. How many games is that?`, unit: "games", answer: n * (n - 1), why: `${n} × ${n - 1}: every pair meets once at home and once away.` }; },
  (r) => { const n = randInt(r, 15, 35); return { prompt: `How many different groups of 3 can you pick from a class of ${n}?`, unit: "groups", answer: choose(n, 3), why: `${n} × ${n - 1} × ${n - 2} ÷ 6, because each group can be picked in 6 orders.` }; },
  (r) => { const d = randInt(r, 5, 12) * 2; return { prompt: `How many square inches of pizza are in a ${d}-inch-wide round pizza?`, unit: "square inches", answer: Math.round(Math.PI * (d / 2) ** 2), why: `π × ${d / 2} × ${d / 2}. Use 3 for π and you are nearly there.` }; },
];

const SLOTS: { category: Question["category"]; templates: Template[] }[] = [
  { category: "Time", templates: TIME },
  { category: "Arithmetic", templates: ARITHMETIC },
  { category: "Chance", templates: CHANCE },
  { category: "Money", templates: MONEY },
  { category: "Counting", templates: COUNTING },
];

/** Day #n's five questions, the same for everyone. */
export function questionsFor(day: number): Question[] {
  return SLOTS.map(({ category, templates }, slot) => {
    const rand = seededRandom(day * 1009 + slot * 97);
    return { category, ...templates[(day - 1 + slot) % templates.length](rand) };
  });
}

/** Day number for a local calendar day ("YYYY-MM-DD"). Never below 1. */
export function dayNumberFor(dateKey: string): number {
  const utc = (key: string) => { const [y, m, d] = key.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.max(1, Math.round((utc(dateKey) - utc(BALLPARK_EPOCH)) / 86_400_000) + 1);
}
export const dateForDay = (day: number) => addDaysToKey(BALLPARK_EPOCH, day - 1);

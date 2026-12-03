import { addDaysToKey } from "@/lib/progress/streak";

/**
 * The daily puzzle bank. One puzzle a day, the same for everyone, in this
 * order. Every answer here is exact math with a worked solution, so nothing on
 * the page is a claim that needs a source. Add new puzzles at the END of the
 * list: the order is the release schedule, and inserting earlier would change
 * which puzzle past days point to.
 */

export type PuzzleTopic = "Probability" | "Expected value" | "Counting" | "Mental math" | "Markets";

export interface Puzzle {
  id: string;
  title: string;
  topic: PuzzleTopic;
  /** 1 warm-up, 2 standard, 3 hard. */
  level: 1 | 2 | 3;
  prompt: string[];
  /** What to type, shown under the answer box. */
  format: string;
  answer: number;
  /** How the answer reads in the solution ("671/1296, about 0.518"). */
  answerText: string;
  /** "percent": the student types percentage points (−25 for −25%). */
  unit?: "percent";
  /** Absolute tolerance; defaults to exact for whole numbers, else about 3 places. */
  tolerance?: number;
  hint: string;
  solution: string[];
}

export const PUZZLES: Puzzle[] = [
  {
    id: "first-six",
    title: "Waiting for a six",
    topic: "Expected value",
    level: 1,
    prompt: ["You roll a fair six-sided die until a 6 comes up.", "On average, how many rolls does that take, counting the roll that shows the 6?"],
    format: "A whole number",
    answer: 6,
    answerText: "6",
    hint: "Call the answer E. After one roll you either stopped, or you are back where you started.",
    solution: [
      "Call the expected number of rolls E. You always spend one roll. With probability 5/6 it misses, and then you face exactly the same problem again.",
      "So E = 1 + (5/6)E. Subtract (5/6)E from both sides: E/6 = 1, so E = 6.",
      "In general, waiting for something with probability p takes 1/p tries on average.",
    ],
  },
  {
    id: "spread-capture",
    title: "Both sides fill",
    topic: "Markets",
    level: 1,
    prompt: [
      "You make a market on the sum of three dice: 10 bid, 11 ask.",
      "One customer buys one contract from you at 11. A second customer sells one contract to you at 10. Then the dice are revealed.",
      "What is your total profit, whatever the dice show?",
    ],
    format: "A number",
    answer: 1,
    answerText: "1",
    hint: "You end up with no position at all. Where did the money go?",
    solution: [
      "Selling at 11 pays you 11 − S at settlement, and buying at 10 pays you S − 10, where S is the sum.",
      "Add them: (11 − S) + (S − 10) = 1. The dice cancel out.",
      "That 1 is the spread. It is what a market maker earns when customers trade on both sides, and it is why a market maker wants flow from people who don't know more than they do.",
    ],
  },
  {
    id: "at-least-one-six",
    title: "One six in four rolls",
    topic: "Probability",
    level: 1,
    prompt: ["You roll a fair die four times.", "What is the probability that at least one roll is a 6?"],
    format: "A fraction or a decimal to 3 places",
    answer: 671 / 1296,
    answerText: "671/1296, about 0.518",
    hint: "\"At least one\" is easier through its opposite: no sixes at all.",
    solution: [
      "The chance a single roll is not a 6 is 5/6. The rolls are independent, so the chance none of the four is a 6 is (5/6)⁴ = 625/1296.",
      "At least one 6 is everything else: 1 − 625/1296 = 671/1296, about 0.518.",
      "So the bet \"a six in four rolls\" is slightly better than a coin flip.",
    ],
  },
  {
    id: "up-fifty-down-fifty",
    title: "Up 50%, down 50%",
    topic: "Mental math",
    level: 1,
    prompt: ["A stock rises 50% on Monday and falls 50% on Tuesday.", "What is its total change over the two days, in percent?"],
    format: "A percent, like 12 or −12",
    unit: "percent",
    answer: -25,
    answerText: "−25%",
    hint: "Percent moves multiply, they don't add.",
    solution: [
      "Rising 50% multiplies the price by 1.5. Falling 50% multiplies it by 0.5.",
      "1.5 × 0.5 = 0.75, so the stock ends at 75% of where it started: a 25% loss.",
      "This is why a portfolio that loses 50% needs a 100% gain to get back to even.",
    ],
  },
  {
    id: "max-of-two-dice",
    title: "The higher of two dice",
    topic: "Expected value",
    level: 2,
    prompt: ["You roll two fair dice and keep the higher number (if they tie, that number).", "What is the expected value of the number you keep?"],
    format: "A fraction or a decimal to 3 places",
    answer: 161 / 36,
    answerText: "161/36, about 4.472",
    hint: "The chance that the maximum is at most k is (k/6)².",
    solution: [
      "Both dice are at most k with probability (k/6)², so P(max = k) = (k² − (k − 1)²)/36 = (2k − 1)/36.",
      "E[max] = Σ k(2k − 1)/36 for k = 1 to 6 = (1 + 6 + 15 + 28 + 45 + 66)/36 = 161/36, about 4.472.",
      "Compare that with 3.5 for one die: being allowed to pick the better of two is worth almost a full point.",
    ],
  },
  {
    id: "reroll-once",
    title: "Keep it or roll again",
    topic: "Expected value",
    level: 2,
    prompt: [
      "You roll a die and win that many dollars. Once, if you like, you may throw the first result away and roll again; then you must keep the second roll.",
      "Playing as well as possible, what is the game worth?",
    ],
    format: "A decimal",
    answer: 4.25,
    answerText: "$4.25",
    hint: "A second roll is worth 3.5 on average. Which first rolls beat that?",
    solution: [
      "If you reroll, you get 3.5 on average. So keep any first roll above 3.5 (a 4, 5 or 6) and reroll a 1, 2 or 3.",
      "Value = (1/6)(4 + 5 + 6) + (3/6)(3.5) = 2.5 + 1.75 = 4.25.",
      "The rule \"keep it when it beats what you'd expect by continuing\" is the core of every optimal-stopping problem.",
    ],
  },
  {
    id: "seventeen-times-twenty-three",
    title: "17 × 23",
    topic: "Mental math",
    level: 1,
    prompt: ["Without paper, what is 17 × 23?"],
    format: "A whole number",
    answer: 391,
    answerText: "391",
    hint: "Both numbers are the same distance from 20.",
    solution: [
      "17 = 20 − 3 and 23 = 20 + 3, so 17 × 23 = 20² − 3² = 400 − 9 = 391.",
      "Difference of squares turns any product of two numbers equally spaced around a round number into one easy square minus one tiny square.",
    ],
  },
  {
    id: "three-doors",
    title: "Three doors",
    topic: "Probability",
    level: 2,
    prompt: [
      "A prize is behind one of three doors. You pick door 1. The host, who knows where the prize is and always opens a different door with nothing behind it, opens door 3 and offers you a switch to door 2.",
      "If you switch, what is your probability of winning?",
    ],
    format: "A fraction or a decimal to 3 places",
    answer: 2 / 3,
    answerText: "2/3",
    hint: "How often was your first pick right?",
    solution: [
      "Your first pick is right 1/3 of the time. Switching loses in exactly those cases.",
      "The other 2/3 of the time the prize is behind one of the doors you didn't pick, and the host has just shown you which one. Switching wins all of those.",
      "The key word is \"knows\": the host's choice carries information, so the two closed doors are not equally likely.",
    ],
  },
  {
    id: "informed-buyer",
    title: "Who just bought from you?",
    topic: "Markets",
    level: 2,
    prompt: [
      "You quote 8 bid, 9 ask on the sum of two dice. A trader who has looked at the first die (it is a 6) buys one contract from you at 9.",
      "What is your expected profit on that trade?",
    ],
    format: "A decimal, negative if it loses",
    answer: -0.5,
    answerText: "−0.5",
    hint: "Given a 6 on the first die, what is the sum worth?",
    solution: [
      "With the first die a 6, the sum is 6 plus one unseen die: 6 + 3.5 = 9.5 on average.",
      "You sold at 9, so you expect 9 − 9.5 = −0.5.",
      "Before the trade your market looked generous (the sum averages 7). The trade itself was the warning: someone who knows more only buys when your price is too low. That is adverse selection.",
    ],
  },
  {
    id: "heads-then-tails",
    title: "Heads, then tails",
    topic: "Expected value",
    level: 2,
    prompt: ["You flip a fair coin until you see heads immediately followed by tails.", "How many flips does that take on average?"],
    format: "A whole number",
    answer: 4,
    answerText: "4",
    hint: "Once you have seen a head, you are only waiting for a tail.",
    solution: [
      "First you wait for a head: 2 flips on average.",
      "After that, a tail finishes it and another head changes nothing (you still have a head to build on). So you are just waiting for a tail: 2 more flips.",
      "2 + 2 = 4.",
    ],
  },
  {
    id: "two-heads",
    title: "Two heads in a row",
    topic: "Expected value",
    level: 2,
    prompt: ["You flip a fair coin until you get two heads in a row.", "How many flips does that take on average?"],
    format: "A whole number",
    answer: 6,
    answerText: "6",
    hint: "Unlike heads-then-tails, a tail here sends you all the way back to the start.",
    solution: [
      "Let E be the expected flips from scratch and F the expected flips after one head.",
      "From scratch: E = 1 + ½F + ½E. After a head: F = 1 + ½(0) + ½E.",
      "The first gives E = 2 + F. Substituting, F = 1 + ½(2 + F), so F = 4 and E = 6.",
      "It takes longer than heads-then-tails (4) because a failure here wipes out your progress.",
    ],
  },
  {
    id: "three-dice-ten",
    title: "Three dice make ten",
    topic: "Counting",
    level: 2,
    prompt: ["You roll three fair dice.", "What is the probability that they sum to exactly 10?"],
    format: "A fraction or a decimal to 3 places",
    answer: 27 / 216,
    answerText: "27/216 = 1/8",
    hint: "Count the ordered triples (a, b, c) from 1 to 6 that add to 10.",
    solution: [
      "Write each die as 1 + x with x from 0 to 5. Then x + y + z = 7.",
      "Without the upper limit there are C(9, 2) = 36 solutions. Any x of 6 or more breaks the limit: set x = 6 + x′ and x′ + y + z = 1 has 3 solutions, for each of the 3 dice, so 9 to remove.",
      "36 − 9 = 27 ways out of 6³ = 216, which is exactly 1/8. Ten and eleven are the most likely sums of three dice.",
    ],
  },
  {
    id: "three-to-one",
    title: "Break-even odds",
    topic: "Markets",
    level: 1,
    prompt: ["A bet pays 3 to 1: risk $1, and if you win you get your $1 back plus $3.", "What probability of winning makes this a fair bet?"],
    format: "A fraction or a decimal",
    answer: 0.25,
    answerText: "1/4",
    hint: "Set the expected profit to zero.",
    solution: ["Expected profit = 3p − 1(1 − p) = 4p − 1.", "That is zero at p = 1/4. Win more often than a quarter of the time and the bet is worth taking."],
  },
  {
    id: "cards-before-ace",
    title: "Cards before the first ace",
    topic: "Expected value",
    level: 3,
    prompt: ["You shuffle a standard 52-card deck and turn cards over one at a time.", "On average, how many cards come up before the first ace?"],
    format: "A decimal",
    answer: 9.6,
    answerText: "48/5 = 9.6",
    hint: "Take one non-ace. Where does it fall relative to the four aces?",
    solution: [
      "Look at any single non-ace card together with the four aces. All five orderings of those five cards are equally likely, so the non-ace comes before every ace with probability 1/5.",
      "There are 48 non-aces, and expectation adds up even when the events are dependent: 48 × 1/5 = 9.6.",
      "Linearity of expectation, used this way, solves a surprising number of interview questions.",
    ],
  },
  {
    id: "call-profit",
    title: "A call at expiry",
    topic: "Markets",
    level: 1,
    prompt: ["You paid $3 for a call with a $50 strike. At expiry the stock is at $58.", "What is your profit per share?"],
    format: "A number of dollars",
    answer: 5,
    answerText: "$5",
    hint: "First work out what the call is worth at expiry.",
    solution: ["At expiry a call is worth max(S − K, 0) = max(58 − 50, 0) = 8.", "You paid 3 for it, so the profit is 8 − 3 = 5 per share."],
  },
  {
    id: "eight-given-a-five",
    title: "A five, and a sum of eight",
    topic: "Probability",
    level: 2,
    prompt: ["Two fair dice are rolled. Someone tells you at least one of them is a 5.", "What is the probability the sum is 8?"],
    format: "A fraction or a decimal to 3 places",
    answer: 2 / 11,
    answerText: "2/11, about 0.182",
    hint: "List the outcomes that contain a 5. How many are there?",
    solution: [
      "Outcomes with at least one 5: six with the first die a 5, six with the second a 5, minus (5, 5) counted twice. That is 11.",
      "Of those, the sum is 8 for (5, 3) and (3, 5): 2 outcomes.",
      "So the answer is 2/11. Conditioning shrinks the sample space; count inside the new one.",
    ],
  },
  {
    id: "every-face",
    title: "See every face",
    topic: "Expected value",
    level: 2,
    prompt: ["You roll a fair die until every face from 1 to 6 has appeared at least once.", "On average, how many rolls does that take?"],
    format: "A decimal",
    answer: 14.7,
    answerText: "14.7",
    hint: "Split it into stages: waiting for a new face when you have already seen k of them.",
    solution: [
      "When you have seen k faces, a new one comes up with probability (6 − k)/6, so that stage takes 6/(6 − k) rolls on average.",
      "Add the stages: 6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 6 × (1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6) = 6 × 2.45 = 14.7.",
      "This is the coupon collector's problem. Notice the last face alone takes 6 rolls on average.",
    ],
  },
  {
    id: "rule-of-72",
    title: "How long to double?",
    topic: "Mental math",
    level: 1,
    prompt: ["Money grows at 8% a year, compounded yearly.", "To the nearest whole year, how long does it take to double?"],
    format: "A whole number of years",
    answer: 9,
    answerText: "9 years",
    tolerance: 0.01,
    hint: "There's a well-known shortcut: divide a certain number by the rate.",
    solution: [
      "The rule of 72: years to double ≈ 72 ÷ rate in percent = 72 ÷ 8 = 9.",
      "Exactly, you need 1.08ⁿ = 2, so n = ln 2 / ln 1.08 ≈ 9.006. The shortcut works because ln 2 ≈ 0.693 and 72 has a lot of divisors.",
    ],
  },
  {
    id: "kelly",
    title: "How much to bet",
    topic: "Markets",
    level: 3,
    prompt: [
      "A biased coin lands heads 60% of the time. You can bet any fraction of your money on heads at even odds (win the amount you bet, or lose it), as many times as you like.",
      "To grow your money as fast as possible over the long run, what fraction of your bankroll should you bet each time?",
    ],
    format: "A fraction of your bankroll, like 0.1",
    answer: 0.2,
    answerText: "0.2 (20%)",
    hint: "Maximise the expected logarithm of your wealth after one bet.",
    solution: [
      "Betting fraction f, your wealth is multiplied by (1 + f) on a win and (1 − f) on a loss. Long-run growth maximises 0.6 ln(1 + f) + 0.4 ln(1 − f).",
      "Set the derivative to zero: 0.6/(1 + f) = 0.4/(1 − f), so 0.6 − 0.6f = 0.4 + 0.4f, and f = 0.2.",
      "This is the Kelly criterion: for an even-money bet, bet your edge, 2p − 1. Betting more than twice that makes you lose money over time even though every bet is in your favour.",
    ],
  },
  {
    id: "broken-stick",
    title: "Break a stick twice",
    topic: "Probability",
    level: 3,
    prompt: ["You break a stick at two points chosen uniformly at random along its length.", "What is the probability the three pieces can form a triangle?"],
    format: "A fraction or a decimal",
    answer: 0.25,
    answerText: "1/4",
    hint: "Three pieces make a triangle when no piece is half the stick or longer.",
    solution: [
      "With a stick of length 1 and break points x and y, the pieces form a triangle exactly when every piece is shorter than 1/2.",
      "Draw the unit square of (x, y). The region where all three pieces are under 1/2 is two small triangles, each of area 1/8.",
      "Total area 1/4, so the probability is 1/4.",
    ],
  },
  {
    id: "same-suit",
    title: "Two cards, one suit",
    topic: "Probability",
    level: 1,
    prompt: ["You draw two cards from a shuffled standard deck.", "What is the probability they are the same suit?"],
    format: "A fraction or a decimal to 3 places",
    answer: 12 / 51,
    answerText: "12/51 = 4/17, about 0.235",
    hint: "The first card can be anything.",
    solution: ["Whatever the first card is, 12 of the remaining 51 cards share its suit.", "So the probability is 12/51 = 4/17, about 0.235."],
  },
  {
    id: "put-call-parity",
    title: "Price the put",
    topic: "Markets",
    level: 2,
    prompt: [
      "A stock trades at $105. A European call with a $100 strike costs $9. Interest rates are zero and the stock pays no dividend.",
      "What must the European put with the same strike and expiry cost?",
    ],
    format: "A number of dollars",
    answer: 4,
    answerText: "$4",
    hint: "Holding a call and selling a put with the same strike is the same as a forward.",
    solution: [
      "Put-call parity: C − P = S − K·e^(−rT). With zero rates that is C − P = S − K.",
      "9 − P = 105 − 100 = 5, so P = 4.",
      "If the put traded anywhere else, you could buy the cheap side, sell the rich side, and lock in the difference with no risk.",
    ],
  },
  {
    id: "no-two-heads",
    title: "No two heads together",
    topic: "Counting",
    level: 2,
    prompt: ["You flip a fair coin 5 times.", "What is the probability you never get two heads in a row?"],
    format: "A fraction or a decimal to 3 places",
    answer: 13 / 32,
    answerText: "13/32, about 0.406",
    hint: "Let a(n) count the good sequences of length n. How does a good sequence end?",
    solution: [
      "A good sequence either ends in T (anything good of length n − 1 before it) or ends in TH (anything good of length n − 2 before it). So a(n) = a(n − 1) + a(n − 2).",
      "a(1) = 2 and a(2) = 3, so a(3) = 5, a(4) = 8, a(5) = 13. They are Fibonacci numbers.",
      "13 good sequences out of 2⁵ = 32, so 13/32.",
    ],
  },
  {
    id: "forty-seven-squared",
    title: "47 squared",
    topic: "Mental math",
    level: 1,
    prompt: ["Without paper, what is 47²?"],
    format: "A whole number",
    answer: 2209,
    answerText: "2,209",
    hint: "47 is 50 minus something small.",
    solution: ["(50 − 3)² = 2500 − 2·50·3 + 9 = 2500 − 300 + 9 = 2209.", "Squaring near a round number is (round)² − 2·round·gap + gap²."],
  },
  {
    id: "letters-in-envelopes",
    title: "Letters in the wrong envelopes",
    topic: "Expected value",
    level: 2,
    prompt: ["Ten letters are put into ten addressed envelopes completely at random, one letter each.", "On average, how many letters end up in the right envelope?"],
    format: "A whole number",
    answer: 1,
    answerText: "1",
    hint: "What is the chance that one particular letter is in the right envelope?",
    solution: [
      "Each letter lands in its own envelope with probability 1/10.",
      "Expected value adds even though the events depend on each other: 10 × 1/10 = 1.",
      "The answer is 1 for any number of letters.",
    ],
  },
  {
    id: "straddle",
    title: "Where a straddle breaks even",
    topic: "Markets",
    level: 1,
    prompt: [
      "You buy a $100-strike call for $4 and a $100-strike put for $3, same expiry.",
      "Above what stock price at expiry do you make money?",
    ],
    format: "A number of dollars",
    answer: 107,
    answerText: "$107",
    hint: "Above the strike only the call pays off, and it has to cover both premiums.",
    solution: [
      "You paid 4 + 3 = 7 in total. Above 100 the put expires worthless and the call is worth S − 100.",
      "You break even when S − 100 = 7, at S = 107. (The other break-even is 93, on the way down.)",
      "A straddle is a bet that the stock moves a lot, in either direction.",
    ],
  },
  {
    id: "gamblers-ruin",
    title: "Three dollars to ten",
    topic: "Probability",
    level: 2,
    prompt: ["You have $3 and bet $1 at a time on fair coin flips. You stop when you reach $10 or go broke.", "What is the probability you reach $10?"],
    format: "A fraction or a decimal",
    answer: 0.3,
    answerText: "3/10",
    hint: "A fair game keeps your expected money constant, including at the moment you stop.",
    solution: [
      "Every bet is fair, so your expected money when you stop equals what you started with: $3.",
      "When you stop you have $10 with probability p or $0 otherwise, so 10p = 3 and p = 0.3.",
      "This is gambler's ruin. In a fair game your chance of reaching a target is just your share of the distance.",
    ],
  },
  {
    id: "lottery-ticket",
    title: "Is the ticket worth it?",
    topic: "Expected value",
    level: 1,
    prompt: [
      "A ticket costs $2. It wins $1,000 with probability 1/1,000, or $50 with probability 1/100, and otherwise nothing (it can't win both).",
      "What is your expected profit from buying one ticket?",
    ],
    format: "A number of dollars, negative if it loses",
    answer: -0.5,
    answerText: "−$0.50",
    hint: "Expected winnings minus the price.",
    solution: ["Expected winnings: 1000 × 1/1000 + 50 × 1/100 = 1 + 0.5 = 1.5.", "Subtract the $2 price: an expected profit of −$0.50 a ticket."],
  },
  {
    id: "all-different",
    title: "Three different faces",
    topic: "Probability",
    level: 1,
    prompt: ["You roll three fair dice.", "What is the probability all three show different numbers?"],
    format: "A fraction or a decimal to 3 places",
    answer: 120 / 216,
    answerText: "120/216 = 5/9, about 0.556",
    hint: "Roll them one at a time.",
    solution: ["The first die can be anything, the second must miss it (5/6), the third must miss both (4/6).", "1 × 5/6 × 4/6 = 20/36 = 5/9, about 0.556."],
  },
  {
    id: "reroll-twice",
    title: "Two chances to reroll",
    topic: "Expected value",
    level: 3,
    prompt: [
      "Same game as \"keep it or roll again,\" but now you may roll up to three times, keeping whichever roll you stop on.",
      "Playing as well as possible, what is the game worth?",
    ],
    format: "A fraction or a decimal to 3 places",
    answer: 14 / 3,
    answerText: "14/3, about 4.667",
    hint: "Work backwards. With two rolls left, the game is worth 4.25.",
    solution: [
      "With one roll left, the game is worth 3.5. With two left, it is worth 4.25 (keep 4 or more).",
      "On your first roll, keep it only if it beats 4.25: a 5 or a 6. Otherwise roll on and expect 4.25.",
      "Value = (5 + 6)/6 + (4/6)(4.25) = 11/6 + 17/6 = 28/6 = 14/3, about 4.667.",
    ],
  },
  {
    id: "flagged-trade",
    title: "The alarm went off",
    topic: "Probability",
    level: 2,
    prompt: [
      "1% of trades at a firm are bad. A checker flags 90% of bad trades, and also wrongly flags 9% of good ones.",
      "A trade has just been flagged. What is the probability it is actually bad?",
    ],
    format: "A decimal to 3 places",
    answer: 0.009 / 0.0981,
    answerText: "about 0.092",
    hint: "Imagine 10,000 trades and count the flagged ones.",
    solution: [
      "Out of 10,000 trades, 100 are bad and 90 of those are flagged. 9,900 are good and 9% of them, 891, are flagged too.",
      "So 90 of the 981 flagged trades are bad: 90/981, about 0.092.",
      "That is Bayes' rule. When the thing you're looking for is rare, most alarms are false, even from a good checker.",
    ],
  },
  {
    id: "higher-roll",
    title: "Who rolls higher?",
    topic: "Probability",
    level: 1,
    prompt: ["You and a friend each roll a fair die.", "What is the probability your number is strictly higher?"],
    format: "A fraction or a decimal to 3 places",
    answer: 15 / 36,
    answerText: "15/36 = 5/12, about 0.417",
    hint: "Ties happen 6 times out of 36. The rest split evenly.",
    solution: ["You tie in 6 of the 36 outcomes. By symmetry, the other 30 split evenly between you and your friend.", "So you win 15/36 = 5/12, about 0.417."],
  },
  {
    id: "down-twenty-up-twenty-five",
    title: "Down 20%, up 25%",
    topic: "Mental math",
    level: 1,
    prompt: ["A stock falls 20%, then rises 25%.", "What is its total change, in percent?"],
    format: "A percent, like 12 or −12",
    unit: "percent",
    answer: 0,
    answerText: "0%",
    hint: "Multiply the two moves.",
    solution: ["0.8 × 1.25 = 1. The stock is exactly back where it started.", "A 20% drop needs a 25% gain to recover, because the gain is on a smaller base."],
  },
  {
    id: "max-of-two-uniforms",
    title: "The larger of two random numbers",
    topic: "Expected value",
    level: 2,
    prompt: ["Pick two numbers independently and uniformly between 0 and 1.", "What is the expected value of the larger one?"],
    format: "A fraction or a decimal to 3 places",
    answer: 2 / 3,
    answerText: "2/3",
    hint: "P(max ≤ x) = x².",
    solution: [
      "Both numbers are at most x with probability x², so the maximum has density 2x on [0, 1].",
      "E[max] = ∫ x · 2x dx from 0 to 1 = 2/3.",
      "In general, the largest of n uniform numbers averages n/(n + 1): the n numbers split [0, 1] into n + 1 gaps of equal expected length.",
    ],
  },
  {
    id: "die-variance",
    title: "How spread out is a die?",
    topic: "Expected value",
    level: 2,
    prompt: ["What is the variance of one roll of a fair six-sided die?"],
    format: "A fraction or a decimal to 3 places",
    answer: 35 / 12,
    answerText: "35/12, about 2.917",
    hint: "Variance = E[X²] − (E[X])².",
    solution: ["E[X²] = (1 + 4 + 9 + 16 + 25 + 36)/6 = 91/6. E[X] = 7/2, so (E[X])² = 49/4.", "Variance = 91/6 − 49/4 = 182/12 − 147/12 = 35/12, about 2.917."],
  },
  {
    id: "compound-growth",
    title: "Three years at ten percent",
    topic: "Mental math",
    level: 1,
    prompt: ["You invest $1,000 at 10% a year, compounded yearly.", "How much do you have after 3 years?"],
    format: "A number of dollars",
    answer: 1331,
    answerText: "$1,331",
    hint: "Multiply by 1.1 three times.",
    solution: ["1000 × 1.1 = 1100, × 1.1 = 1210, × 1.1 = 1331.", "The extra $31 over simple interest is interest earned on interest."],
  },
  {
    id: "distinct-faces",
    title: "Six rolls, how many faces?",
    topic: "Expected value",
    level: 3,
    prompt: ["You roll a fair die six times.", "On average, how many different faces appear?"],
    format: "A decimal to 3 places",
    answer: 6 * (1 - (5 / 6) ** 6),
    answerText: "6(1 − (5/6)⁶), about 3.991",
    hint: "Ask, face by face, whether it shows up at all.",
    solution: [
      "A given face never appears in six rolls with probability (5/6)⁶, about 0.335. So it appears with probability about 0.665.",
      "Add over the six faces (linearity again): 6 × (1 − (5/6)⁶), about 3.991.",
      "Four different faces is the most common result (about half the time), which is why seeing all six takes 14.7 rolls on average.",
    ],
  },
  {
    id: "three-uniforms",
    title: "Three numbers under one",
    topic: "Probability",
    level: 3,
    prompt: ["Pick three numbers independently and uniformly between 0 and 1.", "What is the probability their sum is less than 1?"],
    format: "A fraction or a decimal to 3 places",
    answer: 1 / 6,
    answerText: "1/6",
    hint: "It is the volume of a corner of the unit cube.",
    solution: [
      "The region x + y + z < 1 inside the unit cube is a pyramid with three perpendicular edges of length 1.",
      "Its volume is (1/3) × base × height = (1/3) × (1/2) × 1 = 1/6.",
      "In n dimensions the same corner has volume 1/n!.",
    ],
  },
  {
    id: "round-robin",
    title: "Everyone plays everyone",
    topic: "Counting",
    level: 1,
    prompt: ["Eight teams each play every other team exactly once.", "How many games are played in total?"],
    format: "A whole number",
    answer: 28,
    answerText: "28",
    hint: "Each game is a pair of teams.",
    solution: ["Each team plays 7 games, which counts 8 × 7 = 56, but every game has been counted from both sides.", "56 / 2 = 28, which is C(8, 2)."],
  },
  {
    id: "heads-before-tails",
    title: "Heads before the first tail",
    topic: "Expected value",
    level: 1,
    prompt: ["You flip a fair coin until it lands tails.", "On average, how many heads do you see first?"],
    format: "A whole number",
    answer: 1,
    answerText: "1",
    hint: "How many flips does it take to get the tail?",
    solution: ["Waiting for a tail takes 2 flips on average, and the last flip is the tail.", "So the heads before it average 2 − 1 = 1."],
  },
  {
    id: "three-dice-spread",
    title: "How wide is the sum?",
    topic: "Expected value",
    level: 2,
    prompt: ["What is the standard deviation of the sum of three fair dice?"],
    format: "A decimal to 3 places",
    answer: Math.sqrt(105 / 12),
    answerText: "√(35/4), about 2.958",
    hint: "Variances of independent dice add. One die has variance 35/12.",
    solution: [
      "Each die has variance 35/12, and for independent dice the variances add: 3 × 35/12 = 35/4 = 8.75.",
      "The standard deviation is √8.75, about 2.958.",
      "That is a useful number in the dice market: before any die is shown, the sum lands within about 3 of 10.5 roughly two times out of three.",
    ],
  },
  {
    id: "forward-price",
    title: "Price a forward",
    topic: "Markets",
    level: 2,
    prompt: [
      "A stock trades at $50 and pays no dividend. The continuously compounded interest rate is 4% a year.",
      "What is the fair price today for delivery of one share in one year?",
    ],
    format: "A number of dollars, to the cent",
    answer: 50 * Math.exp(0.04),
    answerText: "50e^0.04, about $52.04",
    tolerance: 0.006,
    hint: "If the forward were cheaper, you could short the stock and lend the cash.",
    solution: [
      "Buy the share now with borrowed money and hold it for a year. You owe 50e^0.04, about 52.04, and you have the share: exactly what the forward delivers.",
      "So the forward must cost 50e^0.04, about $52.04. At any other price one side of that trade makes riskless money.",
    ],
  },
  {
    id: "sum-past-one",
    title: "Add until you pass one",
    topic: "Expected value",
    level: 3,
    prompt: ["You keep picking uniform random numbers between 0 and 1 and adding them up, and stop as soon as the total exceeds 1.", "On average, how many numbers do you pick?"],
    format: "A decimal to 3 places",
    answer: Math.E,
    answerText: "e, about 2.718",
    hint: "You need more than n numbers exactly when the first n add to less than 1. That probability is 1/n!.",
    solution: [
      "Let N be how many you pick. N > n exactly when the first n numbers sum to less than 1, which has probability 1/n! (the corner of the cube, in n dimensions).",
      "E[N] = Σ P(N > n) for n = 0, 1, 2, … = 1/0! + 1/1! + 1/2! + … = e.",
      "A favourite interview question, because the answer is a famous constant hiding in a coin-flip-sized game.",
    ],
  },
  {
    id: "min-of-two-dice",
    title: "The lower of two dice",
    topic: "Expected value",
    level: 2,
    prompt: ["You roll two fair dice and keep the lower number.", "What is its expected value?"],
    format: "A fraction or a decimal to 3 places",
    answer: 91 / 36,
    answerText: "91/36, about 2.528",
    hint: "The higher and the lower together are the two dice.",
    solution: [
      "max + min = the sum of the two dice, which averages 7.",
      "The maximum averages 161/36, so the minimum averages 7 − 161/36 = 91/36, about 2.528.",
    ],
  },
];

/** The first puzzle went up on this local date. */
export const PUZZLE_EPOCH = "2026-11-20";

function daysBetween(fromKey: string, toKey: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(toKey) - toUtc(fromKey)) / 86_400_000);
}

/** Puzzle number for a local day ("YYYY-MM-DD"): #1 on the epoch, counting up. */
export function puzzleNumberFor(dateKey: string): number {
  return Math.max(1, daysBetween(PUZZLE_EPOCH, dateKey) + 1);
}

/** Puzzle #n, cycling through the bank once it runs out. */
export function puzzleByNumber(n: number): Puzzle {
  return PUZZLES[(((n - 1) % PUZZLES.length) + PUZZLES.length) % PUZZLES.length];
}

/** The local date that puzzle #n went up. */
export function dateForPuzzle(n: number): string {
  return addDaysToKey(PUZZLE_EPOCH, n - 1);
}

/** Reads an answer: 0.25, .25, 1/4, 25%, $1,331 and −0.5 all work. */
export function parseAnswer(input: string, unit?: "percent"): number | null {
  const s = input.trim().replace(/[\s,$]/g, "").replace(/[−–]/g, "-");
  if (!s) return null;
  const percent = s.endsWith("%");
  const body = percent ? s.slice(0, -1) : s;
  let value: number;
  const frac = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(body);
  if (frac) {
    const den = Number(frac[2]);
    if (den === 0) return null;
    value = Number(frac[1]) / den;
  } else if (/^-?(\d+\.?\d*|\.\d+)$/.test(body)) {
    value = Number(body);
  } else {
    return null;
  }
  if (!Number.isFinite(value)) return null;
  // "25%" on an ordinary answer means 0.25; on a percent answer it means 25.
  if (percent && unit !== "percent") value /= 100;
  return value;
}

export function toleranceFor(p: Puzzle): number {
  if (p.tolerance !== undefined) return p.tolerance;
  if (Number.isInteger(p.answer)) return 1e-9;
  return Math.max(0.0006, Math.abs(p.answer) * 0.0005);
}

export function isCorrectAnswer(p: Puzzle, input: string): boolean {
  const value = parseAnswer(input, p.unit);
  return value !== null && Math.abs(value - p.answer) <= toleranceFor(p);
}

import { getLessonContext } from "@/lib/tracks";
import { QUIZZES, type QuizQuestion } from "@/lib/quizzes";
import { buildLessonToc } from "@/lib/lessonToc";

/**
 * A seven-period investing unit for high-school personal finance courses,
 * built entirely from the Investing Fundamentals lessons that already exist.
 * Nothing here is new curriculum: each day points at real lessons, a real
 * formula sandbox, and the lessons' own quiz questions as the exit ticket.
 * Tests in investingUnit.test.ts check every reference and every number in
 * the answer keys against the code students actually run.
 */

/**
 * Grade-12 Investing standards from the 2021 National Standards for Personal
 * Financial Education (Council for Economic Education and Jump$tart). The
 * labels are our short summaries, not the standards' wording; teachers look
 * the code up in the source. Read 2026-12-03 from the Connecticut State
 * Department of Education's grade-12 crosswalk, which quotes them in full.
 */
export const STANDARDS_SOURCE = {
  name: "2021 National Standards for Personal Financial Education",
  publisher: "Council for Economic Education and Jump$tart Coalition",
  href: "https://www.councilforeconed.org/policy-advocacy/k-12-standards/",
  crosswalkHref:
    "https://portal.ct.gov/-/media/sde/cte/grade-12-natl-standards-for-pers-fin-educ-crosswalk-to-natl-bus-admin-standards.pdf",
  checked: "2026-12-03",
} as const;

export const STANDARDS = {
  "12-2": "Returns come from price changes and from cash flows such as dividends and interest.",
  "12-3": "Investors expect higher returns for taking on riskier assets.",
  "12-5": "Prices respond to new information, interest rates, company performance and demand.",
  "12-6": "Diversification and asset allocation depend on risk tolerance, goals and time horizon.",
  "12-7": "The costs of buying, selling and holding investments reduce returns.",
  "12-8": "Tax rules and the type of account change an investment's return.",
  "12-9": "Behavioral biases lead investors into decisions that hurt their outcomes.",
  "12-13": "Investors compare performance against a benchmark such as a market index.",
} as const;

export type StandardCode = keyof typeof STANDARDS;

/** One setting of a sandbox's sliders and the result the sandbox shows for it. */
export interface SandboxCheck {
  label: string;
  values: Record<string, number>;
  /** What the sandbox displays for `values`; the test recomputes it. */
  expected: number;
}

export interface UnitActivity {
  /** Lesson whose sandbox the class uses (not always that day's lesson). */
  lessonId: string;
  sandboxTitle: string;
  steps: string[];
  question: string;
  checks: SandboxCheck[];
  answer: string;
}

export interface UnitDay {
  day: number;
  title: string;
  lessonIds: string[];
  goal: string;
  standards: StandardCode[];
  warmup: string;
  activity: UnitActivity;
  discuss: string;
  /** [lessonId, question index] pairs from that lesson's own quiz. */
  exitTicket: [string, number][];
}

/**
 * Minutes per block; the four add up to one 50-minute period. Each day reads
 * one lesson, and a test checks its listed duration fits `read`.
 */
export const PERIOD_PLAN = { warmup: 5, read: 20, activity: 15, exitTicket: 10 } as const;

export const INVESTING_UNIT: UnitDay[] = [
  {
    day: 1,
    title: "What you own when you buy a stock",
    lessonIds: ["inv-1"],
    goal: "Explain what a share is, how returns reach its owner, and why its price moves.",
    standards: ["12-2", "12-5"],
    warmup: "Name a company you bought something from this week. If you owned one share of it, what would you actually own?",
    activity: {
      lessonId: "inv-1",
      sandboxTitle: "Market Cap",
      steps: [
        "Set the share price to $100 and shares outstanding to 10B. Note the market cap.",
        "Now model a 2-for-1 stock split: set the price to $50 and shares to 20B.",
      ],
      question: "Did the split make the company more valuable?",
      checks: [
        { label: "Before the split", values: { price: 100, shares: 10 }, expected: 1e12 },
        { label: "After the split", values: { price: 50, shares: 20 }, expected: 1e12 },
      ],
      answer:
        "No. Market cap is $1,000,000,000,000 both times. A split cuts each slice in half and doubles the number of slices; the pizza is the same size. Only a change in what investors expect the company to earn moves the total.",
    },
    discuss: "A company reports record earnings and its stock falls. How can both be true?",
    exitTicket: [["inv-1", 0], ["inv-1", 1], ["inv-1", 2]],
  },
  {
    day: 2,
    title: "How a trade actually happens",
    lessonIds: ["inv-2"],
    goal: "Describe how buyers and sellers meet on an exchange, what the bid-ask spread costs, and what an index like the S&P 500 measures.",
    standards: ["12-7", "12-13"],
    warmup: "You want to sell a used phone today, not next month. Would you take less than it's worth? How much less?",
    activity: {
      lessonId: "inv-2",
      sandboxTitle: "Bid-Ask Spread",
      steps: [
        "A heavily traded large company: set the bid to $149.99 and the ask to $150.00.",
        "A thinly traded small company: set the bid to $19.80 and the ask to $20.20.",
      ],
      question: "You buy 100 shares of each and sell them a minute later at an unchanged price. What did the round trip cost you?",
      checks: [
        { label: "Large company", values: { bid: 149.99, ask: 150 }, expected: 0.01 },
        { label: "Small company", values: { bid: 19.8, ask: 20.2 }, expected: 0.4 },
      ],
      answer:
        "The spreads are $0.01 and $0.40 a share, so 100 shares cost $1 against $40. On the small company that's 2% of the money gone before the price moves at all: the spread is a real cost of trading.",
    },
    discuss: "Why does almost every news report on \"the market\" quote the S&P 500 instead of one stock?",
    exitTicket: [["inv-2", 0], ["inv-2", 1], ["inv-2", 2]],
  },
  {
    day: 3,
    title: "Risk, return and diversification",
    lessonIds: ["inv-5"],
    goal: "Compare two investments by return per unit of risk, and say which kind of risk diversification removes.",
    standards: ["12-3", "12-6"],
    warmup: "Would you rather have $50 for sure, or a coin flip for $0 or $110? What would change your answer?",
    activity: {
      lessonId: "inv-5",
      sandboxTitle: "Sharpe Ratio",
      steps: [
        "Fund A: set the return to 12%, the risk-free rate to 5% and volatility to 10%.",
        "Fund B: keep the risk-free rate at 5%, set the return to 18% and volatility to 25%.",
      ],
      question: "Fund B earned more. Which fund paid more for each unit of risk it took?",
      checks: [
        { label: "Fund A", values: { ret: 12, rf: 5, vol: 10 }, expected: 0.7 },
        { label: "Fund B", values: { ret: 18, rf: 5, vol: 25 }, expected: 0.52 },
      ],
      answer:
        "Fund A. Its Sharpe ratio is 0.70 against Fund B's 0.52: B's extra return came with far more than proportionally more swings.",
    },
    discuss: "If you own one stock and its CEO is caught in a scandal, what happens to you? If you own 500 stocks?",
    exitTicket: [["inv-5", 1], ["inv-5", 2]],
  },
  {
    day: 4,
    title: "Building a portfolio, and why time matters most",
    lessonIds: ["inv-6"],
    goal: "Describe a simple index-fund portfolio and show with numbers how compounding rewards starting early.",
    standards: ["12-6", "12-7", "12-13"],
    warmup: "You can have $1,000 today or $2,000 in ten years. Which do you take, and what would you need to know first?",
    activity: {
      lessonId: "inv-6",
      sandboxTitle: "Compound Growth",
      steps: [
        "Set the initial amount to $10,000 and the annual return to 10%. Set years to 20.",
        "Now set years to 40.",
      ],
      question: "Twice the time. How many times the money?",
      checks: [
        { label: "20 years", values: { initial: 10000, rate: 10, years: 20 }, expected: 67275 },
        { label: "40 years", values: { initial: 10000, rate: 10, years: 40 }, expected: 452593 },
      ],
      answer:
        "About $67,275 after 20 years and $452,593 after 40: doubling the time gives roughly 6.7 times the money, because the second 20 years compound on everything the first 20 built.",
    },
    discuss: "Why might a three-fund index portfolio beat most professionally picked portfolios over decades?",
    exitTicket: [["inv-6", 0], ["inv-6", 2]],
  },
  {
    day: 5,
    title: "Bonds: lending instead of owning",
    lessonIds: ["inv-7"],
    goal: "Explain why bond prices fall when interest rates rise, and why longer bonds fall further.",
    standards: ["12-5"],
    warmup: "You lent a friend $100 at 4% a year. Now banks pay 6%. Would anyone pay you $100 for your IOU?",
    activity: {
      lessonId: "inv-7",
      sandboxTitle: "Bond Price",
      steps: [
        "Set face value $1,000, coupon 4%, 10 years to maturity, market yield 5%. Note the price.",
        "Raise the market yield to 6%. Note the price.",
        "Set years to maturity to 30 and repeat: yield 5%, then 6%.",
      ],
      question: "Rates rose one point both times. Which bond lost more, and why?",
      checks: [
        { label: "10-year at 5%", values: { face: 1000, coupon: 4, years: 10, yield: 5 }, expected: 922.78 },
        { label: "10-year at 6%", values: { face: 1000, coupon: 4, years: 10, yield: 6 }, expected: 852.8 },
        { label: "30-year at 5%", values: { face: 1000, coupon: 4, years: 30, yield: 5 }, expected: 846.28 },
        { label: "30-year at 6%", values: { face: 1000, coupon: 4, years: 30, yield: 6 }, expected: 724.7 },
      ],
      answer:
        "The 10-year bond falls from $922.78 to $852.80 (about $70). The 30-year falls from $846.28 to $724.70 (about $122). The longer bond has more fixed payments locked in below the new rate, so it loses more.",
    },
    discuss: "Why would anyone own bonds if stocks have earned more over long periods?",
    exitTicket: [["inv-7", 0], ["inv-7", 1], ["inv-7", 2]],
  },
  {
    day: 6,
    title: "Retirement accounts and tax drag",
    lessonIds: ["inv-8"],
    goal: "Compare Roth and traditional accounts, and put a dollar figure on what taxes cost a long-term investment.",
    standards: ["12-8"],
    warmup: "Would you rather pay a tax of 10% now or 25% later on the same money? Does it depend on how much the money grows?",
    activity: {
      lessonId: "inv-8",
      sandboxTitle: "Compound Growth",
      steps: [
        "Set $6,000 invested at 9% for 40 years: the full return, inside a retirement account.",
        "Lower the return to 8%: the same investments in a taxable account losing one point a year to taxes.",
      ],
      question: "What does one point of tax drag cost over 40 years?",
      checks: [
        { label: "9% for 40 years", values: { initial: 6000, rate: 9, years: 40 }, expected: 188457 },
        { label: "8% for 40 years", values: { initial: 6000, rate: 8, years: 40 }, expected: 130347 },
      ],
      answer:
        "$188,457 against $130,347: one point a year costs about $58,110, nearly a third of the ending balance. The investments were identical; only the account around them changed.",
    },
    discuss: "You earn $3,000 this summer. Why might a Roth IRA make more sense for you now than it will at 45?",
    exitTicket: [["inv-8", 0], ["inv-8", 1], ["inv-8", 2]],
  },
  {
    day: 7,
    title: "The mistakes that cost the most",
    lessonIds: ["inv-9"],
    goal: "Name common investing mistakes, put a dollar figure on fees, and write a plan that guards against them.",
    standards: ["12-7", "12-9"],
    warmup: "A friend says a stock doubled last year so it's a sure thing. What would you ask them?",
    activity: {
      lessonId: "inv-6",
      sandboxTitle: "Compound Growth",
      steps: [
        "Set $10,000 for 40 years at 7%, a fund that charges almost nothing.",
        "Set the return to 6%: the same fund with a 1% yearly fee taken out.",
      ],
      question: "What does a 1% fee cost over 40 years?",
      checks: [
        { label: "7% for 40 years", values: { initial: 10000, rate: 7, years: 40 }, expected: 149745 },
        { label: "6% for 40 years", values: { initial: 10000, rate: 6, years: 40 }, expected: 102857 },
      ],
      answer:
        "$149,745 against $102,857: the fee costs about $46,888, nearly a third of the ending balance, from a number that looks tiny on a fund's fact sheet.",
    },
    discuss: "Write a three-line investing plan you could follow without checking prices. What would make you break it?",
    exitTicket: [["inv-9", 0], ["inv-9", 1], ["inv-9", 2]],
  },
];

/** Optional extension for an honors section or a club. */
export const EXTENSION_LESSON_IDS = ["inv-3", "inv-4"] as const;

export interface ResolvedLesson {
  id: string;
  title: string;
  duration: string;
  href: string;
}

export function resolveLesson(id: string): ResolvedLesson {
  const ctx = getLessonContext(id);
  if (!ctx) throw new Error(`Investing unit points at missing lesson ${id}`);
  return { id, title: ctx.lesson.title, duration: ctx.lesson.duration, href: `/lesson/${id}` };
}

/** Link to the section the sandbox sits under, so the class lands on it. */
export function activityHref(activity: UnitActivity): string {
  const ctx = getLessonContext(activity.lessonId);
  const sandbox = ctx?.lesson.sandboxes?.find((s) => s.title === activity.sandboxTitle);
  if (!ctx || !sandbox) {
    throw new Error(`Investing unit points at missing sandbox ${activity.sandboxTitle} in ${activity.lessonId}`);
  }
  const anchor = buildLessonToc(ctx.lesson.content).sections.find((t) => t.id === sandbox.afterSectionId);
  return anchor ? `/lesson/${activity.lessonId}#${anchor.id}` : `/lesson/${activity.lessonId}`;
}

export interface ExitTicketItem extends QuizQuestion {
  lessonId: string;
}

export function exitTicket(day: UnitDay): ExitTicketItem[] {
  return day.exitTicket.map(([lessonId, index]) => {
    const q = QUIZZES[lessonId]?.[index];
    if (!q) throw new Error(`Investing unit exit ticket points at missing question ${lessonId}#${index}`);
    return { ...q, lessonId };
  });
}

export const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

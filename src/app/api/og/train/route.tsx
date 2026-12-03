import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { signed } from "@/lib/train/market";
import { puzzleByNumber } from "@/lib/train/puzzles";
import { parseMarketBeat, parseMode, parsePuzzleNumber, parseSprintBeat } from "@/lib/train/share";

/**
 * GET /api/og/train?d=sprint&beat=34&mode=trader — the card a Train link
 * unfurls into. Same look as the seasons card. Every parameter is validated
 * and anything unexpected falls back to the plain drill card, so the image
 * can't be made to say arbitrary text. Puzzle cards show the title and topic,
 * never the answer.
 */
const size = { width: 1200, height: 630 };

function content(params: URLSearchParams): { label: string; headline: string; sub: string } {
  const d = params.get("d");
  if (d === "sprint") {
    const beat = parseSprintBeat(params.get("beat") ?? undefined);
    const mode = parseMode(params.get("mode") ?? undefined) ?? "standard";
    const modeLabel = mode === "trader" ? "Trader" : "Standard";
    return beat
      ? { label: "MENTAL MATH SPRINT", headline: `Beat ${beat}.`, sub: `A friend got ${beat} right in two minutes, ${modeLabel} mode. Your turn.` }
      : { label: "MENTAL MATH SPRINT", headline: "Two minutes. How many can you get?", sub: "Arithmetic against the clock, free in your browser." };
  }
  if (d === "market") {
    const beat = parseMarketBeat(params.get("beat") ?? undefined);
    return beat !== null
      ? { label: "MAKE A MARKET", headline: `Beat ${signed(beat)} edge.`, sub: "Quote three hidden dice while a better-informed trader hunts for your mistake." }
      : { label: "MAKE A MARKET", headline: "Price three dice you can't see.", sub: "The game trading desks use to teach market making. Free, five minutes." };
  }
  if (d === "puzzle") {
    const n = parsePuzzleNumber(params.get("n") ?? undefined);
    if (n) {
      const p = puzzleByNumber(n);
      return { label: `DAILY PUZZLE #${n}`, headline: p.title, sub: `${p.topic} · level ${p.level} of 3 · worked solution after you answer` };
    }
    return { label: "DAILY PUZZLE", headline: "One quant puzzle a day.", sub: "Probability and expected value, the same puzzle for everyone." };
  }
  return { label: "TRAIN", headline: "Think like a trader, a few minutes a day.", sub: "Mental math sprint · Make a market · Daily puzzle" };
}

export function GET(req: NextRequest) {
  const { label, headline, sub } = content(req.nextUrl.searchParams);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "#102620", color: "#f4f7ee", fontFamily: "sans-serif", backgroundImage: "radial-gradient(circle at 92% 8%, #2f7356 0%, transparent 45%), radial-gradient(circle at 0% 100%, #1b4335 0%, transparent 40%)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, fontWeight: 800, letterSpacing: 2, color: "#a7ddaf" }}>
        STRIKELAB <span style={{ color: "#a8bcb1", fontSize: 20, fontWeight: 500 }}>/ TRAIN</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", color: "#a7ddaf", fontSize: 26, letterSpacing: 3 }}>{label}</div>
        <div style={{ display: "flex", fontSize: headline.length > 26 ? 72 : 104, fontWeight: 800, letterSpacing: -3, lineHeight: 1.04 }}>{headline}</div>
        <div style={{ display: "flex", fontSize: 30, color: "#c4d6ca" }}>{sub}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #426354", paddingTop: 26, fontSize: 26, color: "#c4d6ca" }}>
        <span>Free for high schoolers · no account needed</span>
        <span style={{ color: "#a7ddaf", fontWeight: 700 }}>strikelab.dev/train</span>
      </div>
    </div>,
    { ...size, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable" } },
  );
}

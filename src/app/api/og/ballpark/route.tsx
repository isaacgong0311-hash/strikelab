import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { parseBeat } from "@/lib/ballpark/game";

/** The card a Ballpark link unfurls into. `beat` is validated, so it can't be made to say anything else. */
export function GET(req: NextRequest) {
  const beat = parseBeat(req.nextUrl.searchParams.get("beat") ?? undefined);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#f5f6f3", color: "#17201b", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: "#0d5c2e" }}>StrikeLab Ballpark</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 116, fontWeight: 800, letterSpacing: -5, lineHeight: 1 }}>{beat === null ? "How good is your gut?" : `Can you beat ${beat}?`}</div>
        <div style={{ display: "flex", fontSize: 36, color: "#4e5a53" }}>Five quick guesses. Bet on how close you are.</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30 }}>
        <div style={{ display: "flex", gap: 10 }}>
          {["#1f8f4e", "#d9a514", "#1f8f4e", "#3a443e", "#d9722b"].map((c, i) => <div key={i} style={{ width: 52, height: 52, borderRadius: 6, background: c }} />)}
        </div>
        <span>strikelab.dev, no account needed</span>
      </div>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } },
  );
}

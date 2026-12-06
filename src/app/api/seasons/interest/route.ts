/**
 * POST   /api/seasons/interest { seasonId } — "tell me when the season after
 *        this one opens" (migration 0028).
 * DELETE /api/seasons/interest { seasonId } — take that back.
 *
 * Only the student's own row, under RLS. Nothing is emailed from here: the
 * founder writes to the list by hand when the next season is scheduled.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/requireUser";
import { rateLimit } from "@/lib/rateLimit";
import { isMissingSchemaError } from "@/lib/supabase/missingSchema";
import { parseSeasonId } from "@/lib/seasons/finale";

async function seasonIdFrom(req: NextRequest): Promise<string | null> {
  const body: unknown = await req.json().catch(() => null);
  // A literal `null`, an array or a string parses fine but has no seasonId.
  if (!body || typeof body !== "object") return null;
  return parseSeasonId((body as { seasonId?: unknown }).seasonId);
}

function notReady() {
  return NextResponse.json({ error: "This isn't switched on yet" }, { status: 503 });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const limited = await rateLimit(auth.supabase, "season-interest");
  if (limited) return limited;

  const seasonId = await seasonIdFrom(req);
  if (!seasonId) return NextResponse.json({ error: "Unknown season" }, { status: 400 });

  const { error } = await auth.supabase.from("season_interest").insert({ user_id: auth.userId, after_season_id: seasonId });
  // 23505: already on the list, which is what the student asked for.
  if (error && error.code !== "23505") {
    if (isMissingSchemaError(error)) return notReady();
    if (error.code === "23503") return NextResponse.json({ error: "Unknown season" }, { status: 400 });
    console.error("[seasons/interest] POST", error.message);
    return NextResponse.json({ error: "Couldn't save that" }, { status: 500 });
  }
  return NextResponse.json({ optedIn: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const limited = await rateLimit(auth.supabase, "season-interest");
  if (limited) return limited;

  const seasonId = await seasonIdFrom(req);
  if (!seasonId) return NextResponse.json({ error: "Unknown season" }, { status: 400 });

  const { error } = await auth.supabase.from("season_interest").delete()
    .eq("user_id", auth.userId).eq("after_season_id", seasonId);
  if (error) {
    if (isMissingSchemaError(error)) return notReady();
    console.error("[seasons/interest] DELETE", error.message);
    return NextResponse.json({ error: "Couldn't change that" }, { status: 500 });
  }
  return NextResponse.json({ optedIn: false });
}

/**
 * POST /api/activity — count one device as active on one day (migration 0027).
 * Anonymous by design: a random device UUID, a day, and a kind from a fixed
 * list. Idempotent (the row is the primary key), so retries and double sends
 * are harmless. Production only, so local development and preview builds never
 * write into the founder's numbers. Always answers 204: the page doesn't wait
 * on it and learns nothing from it.
 */
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isMissingSchemaError } from "@/lib/supabase/missingSchema";
import { isActivityKind, isDeviceId, isPlausibleDay } from "@/lib/activity/kinds";

const done = () => new NextResponse(null, { status: 204 });

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { deviceId?: unknown; day?: unknown; kind?: unknown };
  if (!isDeviceId(body.deviceId) || !isPlausibleDay(body.day) || !isActivityKind(body.kind)) {
    return NextResponse.json({ error: "Bad activity." }, { status: 400 });
  }
  if (process.env.VERCEL_ENV !== "production") return done();

  const admin = getSupabaseAdmin();
  if (!admin) return done();

  const { error } = await admin
    .from("activity_days")
    .upsert({ device_id: body.deviceId, day: body.day, kind: body.kind }, { onConflict: "device_id,day,kind", ignoreDuplicates: true });
  if (error && !isMissingSchemaError(error)) console.error("[activity]", error.message);
  return done();
}

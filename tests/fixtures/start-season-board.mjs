// Local-only seeded Supabase HTTP stand-in for the chapter board browser test.
// PGlite tests cover the real SQL/RLS; this exercises the Next pages, auth
// cookie handling, and class selector without touching a hosted database.
import { createServer } from "node:http";
import { spawn } from "node:child_process";

const apiPort = 54399;
const appPort = 3113;
const studentId = "11111111-1111-4111-8111-111111111111";
const teacherId = "22222222-2222-4222-8222-222222222222";
const verifyFixture = Boolean(process.env.VERIFY_E2E);
const adminFixture = Boolean(process.env.SEASON_ADMIN_E2E || verifyFixture);
const recordFixture = Boolean(process.env.RECORD_E2E || verifyFixture);
const statusFixture = Boolean(process.env.SEASON_STATUS_E2E || adminFixture || recordFixture);
// A season whose three weeks have all closed: /seasons shows the final board.
const endedFixture = Boolean(process.env.SEASON_ENDED_E2E);
// A 40-player season board with the student at #24, for the league folding.
const longBoardFixture = Boolean(process.env.LONG_BOARD_E2E);
const longBoard = (you) => Array.from({ length: 40 }, (_, i) => i === 23
  ? { rank: 24, handle: "student_one", total_score: 41, solved: 1, is_you: you }
  : { rank: i + 1, handle: `player_${String(i + 1).padStart(2, "0")}`, total_score: 80 - i, solved: 1, is_you: false });
const firstClub = { id: "33333333-3333-4333-8333-333333333333", name: "Options Club" };
const secondClub = { id: "44444444-4444-4444-8444-444444444444", name: "Quant Club" };
// Season dates are New York calendar days (src/lib/seasons/seasonDate.ts), so read them there, not in UTC.
const EASTERN_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
const isoDay = (offset) => EASTERN_DAY.format(new Date(Date.now() + offset * 86_400_000));
const isoTime = (minutes) => new Date(Date.now() + minutes * 60_000).toISOString();
const season = { id: "s1", title: "Season 1", starts_on: isoDay(recordFixture || endedFixture ? -30 : -7), ends_on: isoDay(recordFixture || endedFixture ? -1 : 30) };
// Share links are per session token, so record.spec and shared-record.spec can
// create and revoke their own link in parallel without breaking each other's.
const SHARE_TOKENS = {
  "student-token": "77777777-7777-4777-8777-777777777777",
  "share-student-token": "78787878-7878-4878-8878-787878787878",
};
const activeShares = new Map();
const recordedVerifications = [];
const challenge = (week, opens, closes) => ({
  id: `s1-w${week}`, season_id: "s1", week, template_slug: "put-call-parity",
  opens_at: isoTime(opens), closes_at: isoTime(closes), time_limit_minutes: 60,
});
const statusChallenges = [
  challenge(1, 2_880, 4_320), // upcoming
  challenge(2, -1_440, 2_880), // open
  challenge(3, -1_440, 2_880), // started
  challenge(4, -1_440, 2_880), // submitted
  challenge(5, -1_440, 2_880), // scored
  challenge(6, -1_440, 2_880), // pending review
  challenge(7, -4_320, -1_440), // closed
  challenge(8, -1_440, 2_880), // expired attempt
];
const endedChallenges = [
  { ...challenge(1, -43_200, -33_120), template_slug: "put-call-parity" },
  { ...challenge(2, -33_120, -23_040), template_slug: "black-scholes-call" },
  { ...challenge(3, -23_040, -1_440), template_slug: "call-delta" },
];
// The ended season from the student's side: week 1 scored, week 2 still being checked, week 3 missed.
const endedAttempts = [
  { challenge_id: "s1-w1", status: "scored", deadline: isoTime(-40_000), official_score: 72.5 },
  { challenge_id: "s1-w2", status: "pending_review", deadline: isoTime(-30_000), official_score: null },
];
// "Tell me when the next season opens" (0028), by user id. Only the ended
// fixture has the table; elsewhere it answers as if 0028 weren't applied.
const seasonInterest = new Set();
const statusAttempts = [
  { challenge_id: "s1-w3", status: "started", deadline: isoTime(20), official_score: null },
  { challenge_id: "s1-w4", status: "submitted", deadline: isoTime(-20), official_score: null },
  { challenge_id: "s1-w5", status: "scored", deadline: isoTime(-20), official_score: 72.5 },
  { challenge_id: "s1-w6", status: "pending_review", deadline: isoTime(-20), official_score: null },
  { challenge_id: "s1-w8", status: "started", deadline: isoTime(-1), official_score: null },
];

function json(response, status, value, extraHeaders = {}) {
  response.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, prefer, accept-profile",
    "access-control-allow-methods": "GET, HEAD, POST, OPTIONS",
    ...extraHeaders,
  });
  response.end(response.req.method === "HEAD" ? undefined : JSON.stringify(value));
}

const service = createServer(async (request, response) => {
  if (request.method === "OPTIONS") return json(response, 200, {});
  const url = new URL(request.url, `http://127.0.0.1:${apiPort}`);
  const token = (request.headers.authorization ?? "").replace(/^Bearer /i, "");
  const userId = token in SHARE_TOKENS ? studentId : token === "teacher-token" ? teacherId : null;
  if (url.pathname === "/auth/v1/user") {
    return userId
      ? json(response, 200, { id: userId, aud: "authenticated", role: "authenticated", email: `${token}@example.test`, app_metadata: {}, user_metadata: {}, created_at: "2026-10-01T00:00:00Z" })
      : json(response, 401, { message: "No session" });
  }
  if (verifyFixture && request.method === "POST" && url.pathname === "/rest/v1/verifications" && token === "fixture-service-role-key") {
    let body = "";
    for await (const chunk of request) body += chunk;
    const row = { ...JSON.parse(body), id: "99999999-9999-4999-8999-999999999999" };
    recordedVerifications.push(row);
    return json(response, 201, request.headers.accept?.includes("application/vnd.pgrst.object+json") ? row : [row]);
  }

  let value;
  switch (url.pathname) {
    case "/rest/v1/seasons": value = [season]; break;
    case "/rest/v1/season_challenges": value = endedFixture ? endedChallenges : statusFixture ? statusChallenges : []; break;
    case "/rest/v1/season_attempts": {
      if (adminFixture && token === "fixture-service-role-key") {
        value = statusAttempts.map((row) => ({
          ...row, user_id: studentId, submitted_at: isoTime(-15),
          code: "print('Example review')", explanation: "Example reasoning for this submission.",
        }));
        const challengeFilter = url.searchParams.get("challenge_id");
        if (challengeFilter?.startsWith("eq.")) value = value.filter((row) => row.challenge_id === challengeFilter.slice(3));
        if (challengeFilter?.startsWith("in.")) value = value.filter((row) => challengeFilter.slice(4).includes(row.challenge_id));
        const statusFilter = url.searchParams.get("status");
        if (statusFilter?.startsWith("eq.")) value = value.filter((row) => row.status === statusFilter.slice(3));
        const userFilter = url.searchParams.get("user_id");
        if (userFilter?.startsWith("eq.")) value = value.filter((row) => row.user_id === userFilter.slice(3));
      } else value = userId === studentId ? (endedFixture ? endedAttempts : statusFixture ? statusAttempts : []) : [];
      break;
    }
    case "/rest/v1/profiles": value = token === "fixture-service-role-key" ? [{ id: studentId, handle: "student_one", display_name: "Example Student" }] : userId === studentId ? [{ handle: "student_one" }] : []; break;
    case "/rest/v1/verifications": value = verifyFixture && token === "fixture-service-role-key" ? recordedVerifications : recordFixture && userId === studentId ? [
      { kind: "placing", subject_id: "s1:1", verified_at: isoTime(-60) },
      { kind: "capstone", subject_id: "55555555-5555-4555-8555-555555555555", verified_at: isoTime(-50) },
    ] : []; break;
    case "/rest/v1/record_shares": value = recordFixture && userId === studentId && activeShares.get(token)
      ? [{ token: activeShares.get(token), revoked_at: null }] : []; break;
    case "/rest/v1/capstone_submissions": value = recordFixture && (userId === studentId || (verifyFixture && token === "fixture-service-role-key")) ? [{
      id: "55555555-5555-4555-8555-555555555555", user_id: studentId, title: "Example capstone", status: "submitted", submitted_at: isoTime(-1_440),
      thesis: "Example thesis", code: "print('Example capstone')", result_summary: "Example result", reflection: "Example reflection",
    }] : []; break;
    case "/rest/v1/certificates": value = recordFixture && token === "fixture-service-role-key" && url.searchParams.get("user_id") === `eq.${studentId}`
      ? [{ id: "66666666-6666-4666-8666-666666666666", track_id: "investing", issued_at: isoTime(-2_880) }] : []; break;
    case "/rest/v1/class_members": value = token === "fixture-service-role-key" ? [{ student_id: studentId }] : userId === studentId ? [{ class_id: firstClub.id }, { class_id: secondClub.id }] : []; break;
    case "/rest/v1/classes": value = userId === studentId ? [firstClub, secondClub] : userId === teacherId ? [firstClub] : []; break;
    case "/rest/v1/progress": value = []; break;
    case "/rest/v1/season_interest": {
      if (!endedFixture) return json(response, 404, { code: "PGRST205", message: "Could not find the table 'public.season_interest'" });
      if (!userId) return json(response, 401, { message: "Not authenticated" });
      if (request.method === "POST") {
        request.resume(); // the body (the row) isn't needed
        seasonInterest.add(userId);
        return json(response, 201, []);
      }
      if (request.method === "DELETE") {
        seasonInterest.delete(userId);
        return json(response, 200, []);
      }
      value = seasonInterest.has(userId) ? [{ after_season_id: season.id }] : [];
      break;
    }
    case "/rest/v1/assignments": value = []; break;
    case "/rest/v1/rpc/season_leaderboard": {
      let body = "";
      for await (const chunk of request) body += chunk;
      const clubId = JSON.parse(body).p_class_id;
      value = clubId === firstClub.id
        ? [{ rank: 1, handle: "student_one", total_score: 72.5, solved: 1, is_you: userId === studentId }]
        : clubId === secondClub.id
          ? [{ rank: 1, handle: "quant_friend", total_score: 64, solved: 1, is_you: false }]
          : longBoardFixture
            ? longBoard(userId === studentId)
            : [{ rank: 1, handle: "student_one", total_score: 72.5, solved: 1, is_you: userId === studentId }, { rank: 2, handle: "quant_friend", total_score: 64, solved: 1, is_you: false }];
      break;
    }
    // Scalar function: PostgREST returns the bare number, not a row set.
    case "/rest/v1/rpc/my_invite_count": return json(response, 200, userId === studentId ? 2 : 0);
    case "/rest/v1/rpc/set_record_sharing": {
      if (!recordFixture || !userId) return json(response, 401, { message: "Not authenticated" });
      let body = "";
      for await (const chunk of request) body += chunk;
      if (JSON.parse(body).p_enabled) activeShares.set(token, SHARE_TOKENS[token]);
      else activeShares.delete(token);
      return json(response, 200, activeShares.get(token) ?? null);
    }
    case "/rest/v1/rpc/get_shared_record": {
      let body = "";
      for await (const chunk of request) body += chunk;
      const suppliedToken = JSON.parse(body).p_token;
      return json(response, 200, recordFixture && [...activeShares.values()].includes(suppliedToken) ? [{
        handle: "student_one",
        items: [
          { kind: "placing", subject_id: "s1:1", verified_at: isoTime(-60) },
          { kind: "capstone", subject_id: "55555555-5555-4555-8555-555555555555", verified_at: isoTime(-50) },
        ],
      }] : []);
    }
    default: return json(response, 404, { message: `Unseeded route: ${url.pathname}` });
  }
  const singular = request.headers.accept?.includes("application/vnd.pgrst.object+json");
  const countHeader = request.headers.prefer?.includes("count=exact")
    ? { "content-range": value.length ? `0-${value.length - 1}/${value.length}` : "*/0" }
    : {};
  return json(response, 200, singular ? (value[0] ?? null) : value, countHeader);
});

service.listen(apiPort, "127.0.0.1", () => {
  const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(appPort)], {
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${apiPort}`,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture-anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "fixture-service-role-key",
      ...(adminFixture ? { FOUNDER_USER_IDS: teacherId } : {}),
    },
    stdio: "inherit",
  });
  app.on("exit", (code) => {
    service.close();
    process.exit(code ?? 0);
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      app.kill(signal);
      service.close();
    });
  }
});

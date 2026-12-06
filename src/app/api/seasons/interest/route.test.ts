import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const rateLimitMock = vi.fn().mockResolvedValue(null);
vi.mock("@/lib/rateLimit", () => ({ rateLimit: () => rateLimitMock() }));

const requireUserMock = vi.fn();
vi.mock("@/lib/supabase/requireUser", () => ({ requireUser: () => requireUserMock() }));

/** Records inserts and deletes; `result` is what the write returns. */
function supabaseStub(result: { code: string; message?: string } | null = null) {
  const insert = vi.fn().mockResolvedValue({ error: result });
  const eqs: [string, string][] = [];
  const del = { eq: (col: string, val: string) => { eqs.push([col, val]); return eqs.length >= 2 ? Promise.resolve({ error: result }) : del; } };
  const deleteFn = vi.fn().mockReturnValue(del);
  return { client: { from: () => ({ insert, delete: deleteFn }) }, insert, deleteFn, eqs };
}

function req(method: "POST" | "DELETE", body: unknown) {
  return new NextRequest("http://localhost/api/seasons/interest", { method, body: JSON.stringify(body) });
}

describe("/api/seasons/interest", () => {
  beforeEach(() => {
    vi.resetModules();
    rateLimitMock.mockResolvedValue(null);
  });

  it("adds the signed-in student's own row", async () => {
    const stub = supabaseStub();
    requireUserMock.mockResolvedValue({ userId: "u1", supabase: stub.client });
    const { POST } = await import("./route");
    const res = await POST(req("POST", { seasonId: "s1-2026" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ optedIn: true });
    expect(stub.insert).toHaveBeenCalledWith({ user_id: "u1", after_season_id: "s1-2026" });
  });

  it("treats signing up twice as success", async () => {
    const stub = supabaseStub({ code: "23505" });
    requireUserMock.mockResolvedValue({ userId: "u1", supabase: stub.client });
    const { POST } = await import("./route");
    expect((await POST(req("POST", { seasonId: "s1-2026" }))).status).toBe(200);
  });

  it("rejects a malformed or unknown season", async () => {
    const stub = supabaseStub({ code: "23503" });
    requireUserMock.mockResolvedValue({ userId: "u1", supabase: stub.client });
    const { POST } = await import("./route");
    expect((await POST(req("POST", { seasonId: "S1; drop" }))).status).toBe(400);
    expect(stub.insert).not.toHaveBeenCalled();
    expect((await POST(req("POST", { seasonId: "s9-2030" }))).status).toBe(400);
  });

  it("answers 400, not 500, to a body that isn't an object", async () => {
    const stub = supabaseStub();
    requireUserMock.mockResolvedValue({ userId: "u1", supabase: stub.client });
    const { POST, DELETE } = await import("./route");
    for (const body of [null, "s1-2026", ["s1-2026"], 7]) {
      expect((await POST(req("POST", body))).status).toBe(400);
      expect((await DELETE(req("DELETE", body))).status).toBe(400);
    }
    expect(stub.insert).not.toHaveBeenCalled();
  });

  it("answers 503, not 500, before migration 0028 is applied", async () => {
    const stub = supabaseStub({ code: "PGRST205" });
    requireUserMock.mockResolvedValue({ userId: "u1", supabase: stub.client });
    const { POST, DELETE } = await import("./route");
    expect((await POST(req("POST", { seasonId: "s1-2026" }))).status).toBe(503);
    expect((await DELETE(req("DELETE", { seasonId: "s1-2026" }))).status).toBe(503);
  });

  it("removes only the student's own row", async () => {
    const stub = supabaseStub();
    requireUserMock.mockResolvedValue({ userId: "u1", supabase: stub.client });
    const { DELETE } = await import("./route");
    const res = await DELETE(req("DELETE", { seasonId: "s1-2026" }));
    expect(await res.json()).toEqual({ optedIn: false });
    expect(stub.eqs).toEqual([["user_id", "u1"], ["after_season_id", "s1-2026"]]);
  });

  it("requires sign-in and respects the rate limit", async () => {
    requireUserMock.mockResolvedValue({ error: "Not authenticated", status: 401 });
    const { POST } = await import("./route");
    expect((await POST(req("POST", { seasonId: "s1-2026" }))).status).toBe(401);

    const stub = supabaseStub();
    requireUserMock.mockResolvedValue({ userId: "u1", supabase: stub.client });
    rateLimitMock.mockResolvedValue(new Response(null, { status: 429 }));
    expect((await POST(req("POST", { seasonId: "s1-2026" }))).status).toBe(429);
    expect(stub.insert).not.toHaveBeenCalled();
  });
});

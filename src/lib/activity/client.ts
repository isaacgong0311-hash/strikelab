"use client";

import { localDateKey } from "@/lib/progress/streak";
import type { ActivityKind } from "./kinds";

/**
 * Counts this device as active today, once per kind per local day. The device
 * id is a random UUID kept in localStorage; nothing about the student is sent.
 * Browsers that ask not to be tracked (Global Privacy Control or Do Not Track)
 * send nothing. Fire-and-forget: a failure never affects the page.
 */
const DEVICE_KEY = "strikelab_device_v1";
const SENT_KEY = "strikelab_activity_sent_v1";

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === "1";
}

function deviceId(): string | null {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") return null;
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export function logActivity(kind: ActivityKind): void {
  if (typeof window === "undefined") return;
  try {
    if (optedOut()) return;
    const day = localDateKey(new Date());
    const sent = JSON.parse(localStorage.getItem(SENT_KEY) ?? "{}") as { day?: string; kinds?: string[] };
    const kinds = sent.day === day && Array.isArray(sent.kinds) ? sent.kinds : [];
    if (kinds.includes(kind)) return;
    const id = deviceId();
    if (!id) return;
    localStorage.setItem(SENT_KEY, JSON.stringify({ day, kinds: [...kinds, kind] }));
    void fetch("/api/activity", {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deviceId: id, day, kind }),
    }).catch(() => undefined);
  } catch {
    // Storage blocked or JSON damaged: skip counting, never break the page.
  }
}

"use client";

import { useEffect } from "react";
import { logActivity } from "@/lib/activity/client";

/** Counts this device once a day as a visitor (anonymous; see migration 0027). */
export default function ActivityBeacon() {
  useEffect(() => {
    const t = window.setTimeout(() => logActivity("visit"), 1500);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}

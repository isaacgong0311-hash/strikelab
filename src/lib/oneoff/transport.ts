import { loadSupabaseBrowser } from "@/lib/supabase/lazy";

/** Passes messages between the pages in one room. Nothing sent here is saved anywhere. */
export interface Transport {
  send(message: unknown): void;
  close(): void;
}
export type Connect = (code: string, onMessage: (raw: unknown) => void, onStatus: (up: boolean) => void) => Transport;

/**
 * Supabase Realtime broadcast: a live relay with no table behind it. Sends made
 * while disconnected are dropped, because both sides keep repeating themselves
 * until they're heard (see client.ts).
 */
const overSupabase: Connect = (code, onMessage, onStatus) => {
  let closed = false;
  let up = false;
  let drop = () => {};
  let push: (message: unknown) => void = () => {};
  const status = (next: boolean) => { if (!closed && next !== up) { up = next; onStatus(next); } };
  void loadSupabaseBrowser().then((client) => {
    if (closed || !client) return;
    const channel = client
      .channel(`oneoff:${code}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "m" }, ({ payload }) => { if (!closed) onMessage(payload); })
      .subscribe((state) => status(state === "SUBSCRIBED"));
    push = (message) => { if (up) void channel.send({ type: "broadcast", event: "m", payload: message }); };
    drop = () => void client.removeChannel(channel);
  }, () => onStatus(false));
  return { send: (m) => push(m), close: () => { closed = true; drop(); } };
};

/** Tabs of one browser, for development and tests without Supabase keys. */
const overTabs: Connect = (code, onMessage, onStatus) => {
  const channel = new BroadcastChannel(`oneoff:${code}`);
  channel.onmessage = (e) => onMessage(e.data);
  const t = setTimeout(() => onStatus(true), 0);
  return { send: (m) => channel.postMessage(m), close: () => { clearTimeout(t); channel.close(); } };
};

export const connect: Connect = (...args) => (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? overSupabase : overTabs)(...args);

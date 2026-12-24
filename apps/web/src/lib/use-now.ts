"use client";

import { useSyncExternalStore } from "react";

// The browser's clock, to the minute. The server renders null, so prerendering never reads
// the time and the browser fills it in after hydration without a mismatch.
const noSubscribe = () => () => {};
const minute = () => Math.floor(Date.now() / 60_000) * 60_000;
const serverMinute = () => null;

export function useNow(): Date | null {
  const ms = useSyncExternalStore(noSubscribe, minute, serverMinute);
  return ms === null ? null : new Date(ms);
}

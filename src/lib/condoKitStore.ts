import { useSyncExternalStore } from "react";
import type { KitFields } from "./condoKit";

/**
 * What a person has typed and ticked in the kit, kept in localStorage.
 *
 * The page promises that this never leaves the device. Keep it true: nothing
 * here, or anywhere in the kit, may be sent to a server.
 */

export type KitLogKind = "call" | "visit" | "photo" | "expense" | "other";
export type KitLogEntry = {
  id: string;
  /** Local wall-clock time, "YYYY-MM-DDTHH:mm", as the input gives it. */
  at: string;
  kind: KitLogKind;
  note: string;
  amount?: string;
};
export type KitState = { fields: KitFields; ticks: string[]; log: KitLogEntry[] };

const KEY = "rv_condo_kit";
const EMPTY: KitState = { fields: {}, ticks: [], log: [] };

let state: KitState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

/** Tolerates anything found in storage: an older shape, or someone's edit. */
export function parseKitState(raw: string | null): KitState {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw) as Partial<KitState> | null;
    return {
      fields: value?.fields && typeof value.fields === "object" ? value.fields : {},
      ticks: Array.isArray(value?.ticks) ? value.ticks.filter((t) => typeof t === "string") : [],
      log: Array.isArray(value?.log)
        ? value.log.filter((e) => e && typeof e.id === "string" && typeof e.at === "string" && typeof e.note === "string")
        : [],
    };
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): KitState {
  if (!loaded) {
    loaded = true;
    try {
      state = parseKitState(window.localStorage.getItem(KEY));
    } catch {
      // Storage blocked (private mode): the kit works, it just forgets.
    }
  }
  return state;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateKit(change: (current: KitState) => KitState): void {
  state = change(getSnapshot());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Same as above.
  }
  listeners.forEach((l) => l());
}

export function clearKit(): void {
  updateKit(() => EMPTY);
}

export function useKit(): KitState {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

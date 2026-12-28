import type { HistoryEntry } from "./types";

/**
 * Three-way merge of saved summaries. `synced` holds the ids this device last knew were in the
 * account, which is what tells "added here" apart from "deleted on another device".
 */
export function mergeHistory(local: HistoryEntry[], cloud: HistoryEntry[], synced: Iterable<string>): HistoryEntry[] {
  const known = new Set(synced);
  const localIds = new Set(local.map((e) => e.id));
  const cloudIds = new Set(cloud.map((e) => e.id));
  const fromCloud = cloud.filter((e) => localIds.has(e.id) || !known.has(e.id));
  const addedHere = local.filter((e) => !cloudIds.has(e.id) && !known.has(e.id));
  return [...fromCloud, ...addedHere].sort((a, b) => b.timestamp - a.timestamp);
}

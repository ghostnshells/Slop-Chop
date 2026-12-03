import type { Account, Dataset, ListChange, ListSnapshot } from "./types";

export interface SeriesPoint {
  asOf: string;
  value: number;
  sourceSnapshot: string | null;
}

export interface AccountRow {
  handle: string;
  sourceId: string | null;
  displayName: string | null;
  followers: number | null;
  following: number | null;
  lifetimePosts: number | null;
  aiFlags: number | null;
  spamFlags: number | null;
  sampled: number | null;
  aiPeak: number | null;
  spamPeak: number | null;
  firstSeen: string | null;
  lastSeen: string | null;
  removedAt: string | null;
}

export interface ListModel {
  name: string;
  url: string;
  description: string;
  flagRule: string | null;
  allPoints: SeriesPoint[];
  aiPoints: SeriesPoint[];
  latestAll: number | null;
  latestAi: number | null;
  spamOnly: number | null;
  changes: ListChange[];
  accounts: AccountRow[];
}

const ET_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function etDate(asOf: string): string {
  return ET_DATE.format(new Date(asOf));
}

function numberOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" ? value : null;
}

function pointsFor(snapshots: ListSnapshot[], series: ListSnapshot["series"]): SeriesPoint[] {
  return snapshots
    .filter((snapshot) => snapshot.series === series)
    .map((snapshot) => ({
      asOf: snapshot.as_of,
      value: snapshot.member_count,
      sourceSnapshot: snapshot.source_snapshot ?? null,
    }));
}

export function listModel(dataset: Dataset): ListModel {
  const list = dataset.lists[0];
  const snapshots = dataset.snapshots
    .filter((snapshot) => snapshot.list_id === list?.id)
    .slice()
    .sort((a, b) => a.as_of.localeCompare(b.as_of) || a.id.localeCompare(b.id));
  const allPoints = pointsFor(snapshots, "all");
  const aiPoints = pointsFor(snapshots, "ai");
  const seen = new Map<string, { first: string; last: string }>();
  for (const snapshot of snapshots) {
    if (!snapshot.members_complete) continue;
    for (const handle of snapshot.handles) {
      const key = handle.toLowerCase();
      const prior = seen.get(key);
      if (!prior) seen.set(key, { first: snapshot.as_of, last: snapshot.as_of });
      else {
        if (snapshot.as_of < prior.first) prior.first = snapshot.as_of;
        if (snapshot.as_of > prior.last) prior.last = snapshot.as_of;
      }
    }
  }
  const removedAt = new Map<string, string>();
  const changes = dataset.changes
    .filter((change) => change.list_id === list?.id)
    .slice()
    .sort((a, b) => a.as_of.localeCompare(b.as_of) || a.id.localeCompare(b.id));
  for (const change of changes) {
    if (change.action === "removed" && change.handle) {
      removedAt.set(change.handle.toLowerCase(), change.as_of);
    }
  }
  const accounts = dataset.accounts
    .map((account) => toRow(account, seen.get(account.handle.toLowerCase()), removedAt.get(account.handle.toLowerCase()) ?? null))
    .sort((a, b) => (b.aiFlags ?? -1) - (a.aiFlags ?? -1) || a.handle.localeCompare(b.handle));
  const spamOnly = accounts.filter((account) => account.aiFlags === 0).length;
  return {
    name: list?.name ?? "Public list",
    url: list?.url ?? "",
    description: list?.description ?? "",
    flagRule: list?.flag_rule ?? null,
    allPoints,
    aiPoints,
    latestAll: allPoints.at(-1)?.value ?? null,
    latestAi: aiPoints.at(-1)?.value ?? null,
    spamOnly: accounts.length > 0 ? spamOnly : numberOrNull(list?.wider_spam_only),
    changes,
    accounts,
  };
}

function toRow(
  account: Account,
  seen: { first: string; last: string } | undefined,
  removedAt: string | null,
): AccountRow {
  return {
    handle: account.handle,
    sourceId: account.source_id ?? null,
    displayName: account.display_name ?? null,
    followers: numberOrNull(account.followers),
    following: numberOrNull(account.following),
    lifetimePosts: numberOrNull(account.lifetime_posts),
    aiFlags: numberOrNull(account.ai_flags),
    spamFlags: numberOrNull(account.spam_flags),
    sampled: numberOrNull(account.sampled),
    aiPeak: numberOrNull(account.ai_peak),
    spamPeak: numberOrNull(account.spam_peak),
    firstSeen: seen?.first ?? null,
    lastSeen: seen?.last ?? null,
    removedAt,
  };
}

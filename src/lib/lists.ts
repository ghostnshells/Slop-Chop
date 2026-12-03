import type { Account, Dataset, ListChange, ListSnapshot } from "./types";

export interface SizeDay {
  date: string;
  memberCount: number;
  asOf: string;
  status: ListSnapshot["status"];
  membersComplete: boolean;
}

export interface AccountRow {
  handle: string;
  displayName: string | null;
  followers: number | null;
  following: number | null;
  lifetimePosts: number | null;
  aiFlags: number | null;
  spamFlags: number | null;
  sampled: number | null;
  aiPeak: number | null;
  firstSeen: string | null;
  lastSeen: string | null;
  removedAt: string | null;
}

export interface ListModel {
  name: string;
  url: string;
  description: string;
  widerFlagged: number | null;
  widerSpamOnly: number | null;
  named: ListSnapshot | null;
  latest: ListSnapshot | null;
  days: SizeDay[];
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

export function listModel(dataset: Dataset): ListModel {
  const list = dataset.lists[0];
  const snapshots = dataset.snapshots
    .filter((snapshot) => snapshot.list_id === list?.id)
    .slice()
    .sort((a, b) => a.as_of.localeCompare(b.as_of) || a.id.localeCompare(b.id));
  const named = snapshots.filter((snapshot) => snapshot.members_complete).at(-1) ?? null;
  const latest = snapshots.at(-1) ?? null;
  const byDate = new Map<string, ListSnapshot>();
  for (const snapshot of snapshots) {
    if (!snapshot.members_complete) byDate.set(etDate(snapshot.as_of), snapshot);
  }
  const days: SizeDay[] = [...byDate.entries()].map(([date, snapshot]) => ({
    date,
    memberCount: snapshot.member_count,
    asOf: snapshot.as_of,
    status: snapshot.status,
    membersComplete: false,
  }));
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
  return {
    name: list?.name ?? "Public list",
    url: list?.url ?? "",
    description: list?.description ?? "",
    widerFlagged: numberOrNull(list?.wider_flagged_total),
    widerSpamOnly: numberOrNull(list?.wider_spam_only),
    named,
    latest,
    days,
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
    displayName: account.display_name ?? null,
    followers: numberOrNull(account.followers),
    following: numberOrNull(account.following),
    lifetimePosts: numberOrNull(account.lifetime_posts),
    aiFlags: numberOrNull(account.ai_flags),
    spamFlags: numberOrNull(account.spam_flags),
    sampled: numberOrNull(account.sampled),
    aiPeak: numberOrNull(account.ai_peak),
    firstSeen: seen?.first ?? null,
    lastSeen: seen?.last ?? null,
    removedAt,
  };
}

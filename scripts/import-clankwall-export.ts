import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Account, InboxExport, ListChange, ListSnapshot } from "../src/lib/types";
import { ROOT } from "./paths";

interface FeedAccount {
  id: string;
  username: string;
  spam_flags: number;
  ai_flags: number;
  sampled: number;
  spam_peak: number | null;
  ai_peak: number | null;
}

interface HistoryPoint {
  observed_at_utc: string;
  kind: string;
  snapshot_all: string | null;
  snapshot_ai: string | null;
  total_all: number | null;
  total_ai: number | null;
}

interface SizeChange {
  observed_at_utc: string;
  kind: string;
  total_all: number | null;
  total_ai: number | null;
  added?: FeedAccount[];
  removed?: FeedAccount[];
  field_changes?: Array<{ id: string; username: string }>;
  note?: string;
}

const FLAG_RULE =
  "spam_flags and ai_flags count sampled replies scoring above 0.60; ai_flags also need an AI-style rating note. Flags are signals, not proof.";

function snapshotId(series: "all" | "ai", asOf: string): string {
  return `list-snapshot:clankwall:${asOf}:${series}`;
}

function accountFrom(raw: FeedAccount): Account {
  return {
    id: `account:${raw.username.toLowerCase()}`,
    handle: raw.username,
    source_id: raw.id,
    ai_flags: raw.ai_flags,
    spam_flags: raw.spam_flags,
    sampled: raw.sampled,
    ai_peak: raw.ai_peak,
    spam_peak: raw.spam_peak,
  };
}

function isBundle(value: Record<string, unknown>): boolean {
  const current = value.current;
  const history = value.history;
  return Boolean(current && typeof current === "object" && history && typeof history === "object");
}

export function bundleToInbox(raw: Record<string, unknown>): InboxExport {
  const current = raw.current as {
    fetched_at_utc: string;
    flags: { all: { snapshot: string; total: number }; ai: { snapshot: string; total: number; generated_at: string } };
    accounts_all: FeedAccount[];
    derived_counts: { all: number; ai: number; spam_only: number };
  };
  const history = raw.history as { points: HistoryPoint[]; size_changes: SizeChange[] };
  const exportId = String(raw.export_id);
  const exportedAt = String(raw.exported_at);
  const allAccounts = current.accounts_all;
  const aiAccounts = allAccounts.filter((account) => account.ai_flags > 0);

  const snapshots: ListSnapshot[] = [];
  for (const point of history.points) {
    if (typeof point.total_ai === "number") {
      snapshots.push({
        id: snapshotId("ai", point.observed_at_utc),
        list_id: "clankwall",
        series: "ai",
        as_of: point.observed_at_utc,
        status: "complete",
        member_count: point.total_ai,
        members_complete: point.kind === "live_fetch",
        handles: point.kind === "live_fetch" ? aiAccounts.map((account) => account.username) : [],
        ...(point.snapshot_ai ? { source_snapshot: point.snapshot_ai } : {}),
        provenance: `Observed AI-flagged total ${point.total_ai} at ${point.observed_at_utc}.`,
        notes:
          point.kind === "live_fetch"
            ? "Live paged AI-flagged subset. Names are the accounts with ai_flags above 0 in the full file."
            : "Observed AI-flagged size. This row does not name every account.",
      });
    }
    if (typeof point.total_all === "number") {
      const named = point.kind === "live_fetch";
      snapshots.push({
        id: snapshotId("all", point.observed_at_utc),
        list_id: "clankwall",
        series: "all",
        as_of: point.observed_at_utc,
        status: "complete",
        member_count: point.total_all,
        members_complete: named,
        handles: named ? allAccounts.map((account) => account.username) : [],
        ...(point.snapshot_all ? { source_snapshot: point.snapshot_all } : {}),
        provenance: `Observed full-list total ${point.total_all} at ${point.observed_at_utc}.`,
        notes: named
          ? "Live paged full list. Every account in this file is named."
          : "Observed full-list size. Accounts were not named on this read.",
      });
    }
  }

  const changes: ListChange[] = [];
  for (const change of history.size_changes) {
    const series = change.total_all != null && (change.added ?? []).length === 0 && (change.removed ?? []).length === 0 && change.kind.includes("full")
      ? "all"
      : "ai";
    for (const account of change.added ?? []) {
      changes.push({
        id: `list-change:clankwall:${series}:added:${account.username.toLowerCase()}`,
        list_id: "clankwall",
        series,
        as_of: change.observed_at_utc,
        action: "added",
        handle: account.username,
        source_id: account.id,
        member_count_after: series === "ai" ? change.total_ai : change.total_all,
        provenance: `Named join on the ${series} series at ${change.observed_at_utc}.`,
        notes: `@${account.username} joined the ${series === "ai" ? "AI-flagged subset" : "full list"}.`,
      });
    }
    for (const account of change.removed ?? []) {
      changes.push({
        id: `list-change:clankwall:${series}:removed:${account.username.toLowerCase()}`,
        list_id: "clankwall",
        series,
        as_of: change.observed_at_utc,
        action: "removed",
        handle: account.username,
        source_id: account.id,
        member_count_after: series === "ai" ? change.total_ai : change.total_all,
        provenance: `Named departure on the ${series} series at ${change.observed_at_utc}.`,
        notes: `@${account.username} left the ${series === "ai" ? "AI-flagged subset" : "full list"}. This is a list change.`,
      });
    }
    for (const account of change.field_changes ?? []) {
      changes.push({
        id: `list-change:clankwall:ai:updated:${account.username.toLowerCase()}`,
        list_id: "clankwall",
        series: "ai",
        as_of: change.observed_at_utc,
        action: "updated",
        handle: account.username,
        source_id: account.id,
        member_count_after: change.total_ai,
        provenance: `Record update on the AI-flagged subset at ${change.observed_at_utc}.`,
        notes: `@${account.username} stayed on the list while spam_flags, sampled, and spam_peak changed. The AI-flagged size stayed ${change.total_ai}.`,
      });
    }
  }
  const fullStart = history.points.find((point) => point.total_all != null);
  const fullEnd = [...history.points].reverse().find((point) => point.total_all != null);
  if (fullStart && fullEnd && fullStart !== fullEnd && fullStart.total_all != null && fullEnd.total_all != null) {
    changes.push({
      id: `list-change:clankwall:all:count:${fullEnd.observed_at_utc}`,
      list_id: "clankwall",
      series: "all",
      as_of: fullEnd.observed_at_utc,
      action: "count",
      member_count_after: fullEnd.total_all,
      provenance: "Full list was measured twice, with no reads between those times.",
      notes: `Full list size was ${fullStart.total_all} on the first read and ${fullEnd.total_all} on the latest read. It was not tracked daily, so this file does not name who joined or left in between.`,
    });
  }

  return {
    schema_version: "2.1.0",
    export_id: exportId,
    exported_at: exportedAt,
    exported_by: "clankwall-public",
    source: "clankwall-public",
    provenance: `Full public list and observed size history through ${exportedAt}.`,
    list: {
      id: "clankwall",
      name: "Clankwall public list",
      url: "https://clankwall.vogel.dev/api/accounts?flag=all",
      description:
        "Every account on the public Clankwall feed. AI-flagged accounts are the subset with ai_flags above 0. Spam-only accounts have no AI flag.",
      flag_rule: typeof raw.flag_rule === "string" ? raw.flag_rule : FLAG_RULE,
      wider_flagged_total: currentDerived(raw),
      wider_spam_only: spamOnly(raw),
      wider_as_of: current.fetched_at_utc,
    },
    snapshots,
    changes,
    accounts: allAccounts.map(accountFrom),
  };
}

function currentDerived(raw: Record<string, unknown>): number | null {
  const current = raw.current as { derived_counts?: { all?: number } };
  return current.derived_counts?.all ?? null;
}

function spamOnly(raw: Record<string, unknown>): number | null {
  const current = raw.current as { derived_counts?: { spam_only?: number } };
  return current.derived_counts?.spam_only ?? null;
}

function writeInbox(body: InboxExport) {
  const dir = resolve(ROOT, "data/inbox");
  mkdirSync(dir, { recursive: true });
  const path = resolve(dir, `${body.export_id}.json`);
  writeFileSync(path, `${JSON.stringify(body)}\n`);
  console.log(`wrote ${path}`);
}

const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Usage: npm run list:import -- <export.json>");
  process.exit(1);
}
const raw = JSON.parse(readFileSync(resolve(inputPath), "utf8")) as Record<string, unknown>;
if (raw.schema_version === "2.1.0" && raw.list && (raw.snapshots || raw.changes || raw.accounts)) {
  writeInbox(raw as unknown as InboxExport);
} else if (isBundle(raw)) {
  writeInbox(bundleToInbox(raw));
} else {
  console.error("File is neither a 2.1.0 list export nor a Clankwall history bundle.");
  process.exit(1);
}

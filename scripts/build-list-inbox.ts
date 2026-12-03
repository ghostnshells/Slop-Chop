import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { normalizeClankwall, summarize } from "../src/lib/clankwall";
import type { InboxExport, ListDefinition } from "../src/lib/types";
import { ROOT } from "./paths";

const COUNTS: Array<{ as_of: string; member_count: number; source_snapshot?: string }> = [
  { as_of: "2026-11-09T14:57:37.610451-05:00", member_count: 772 },
  { as_of: "2026-11-09T19:41:20.344880-05:00", member_count: 787 },
  { as_of: "2026-11-10T23:19:27-05:00", member_count: 787 },
  { as_of: "2026-11-11T23:49:00-05:00", member_count: 787 },
  { as_of: "2026-11-12T23:51:07-05:00", member_count: 787 },
  { as_of: "2026-11-13T23:40:00-05:00", member_count: 787 },
  { as_of: "2026-11-14T13:12:05-05:00", member_count: 787 },
  { as_of: "2026-11-15T07:16:10-05:00", member_count: 787 },
  { as_of: "2026-11-16T07:50:34-05:00", member_count: 787 },
  { as_of: "2026-11-17T07:09:06-05:00", member_count: 787 },
  { as_of: "2026-11-18T07:14:19-05:00", member_count: 787 },
  { as_of: "2026-11-19T07:13:51-05:00", member_count: 787 },
  { as_of: "2026-11-20T07:13:59-05:00", member_count: 786, source_snapshot: "948e6fa1" },
  { as_of: "2026-11-21T07:08:09-05:00", member_count: 786 },
  { as_of: "2026-11-22T07:18:56-05:00", member_count: 786 },
  { as_of: "2026-11-23T07:11:56-05:00", member_count: 785, source_snapshot: "38246d50" },
  { as_of: "2026-11-24T07:20:31-05:00", member_count: 785 },
  { as_of: "2026-11-25T07:15:38-05:00", member_count: 785 },
  { as_of: "2026-11-26T07:22:35-05:00", member_count: 785, source_snapshot: "0012bb47" },
  { as_of: "2026-11-27T07:14:49-05:00", member_count: 785 },
  { as_of: "2026-11-28T07:12:50-05:00", member_count: 785 },
  { as_of: "2026-11-29T07:09:30-05:00", member_count: 785 },
  { as_of: "2026-11-30T07:07:20-05:00", member_count: 785 },
  { as_of: "2026-12-01T07:14:24-05:00", member_count: 785 },
  { as_of: "2026-12-02T07:06:46-05:00", member_count: 785 },
  { as_of: "2026-12-03T07:14:30-05:00", member_count: 785, source_snapshot: "0012bb47" },
];

const list: ListDefinition = {
  id: "clankwall-ai",
  name: "Clankwall AI-flagged",
  url: "https://clankwall.vogel.dev/api/accounts?flag=ai",
  description:
    "Accounts with at least one AI flag on the public Clankwall feed. Membership is that feed's assessment, not independent evidence.",
};

function writeExport(name: string, body: InboxExport) {
  const path = resolve(ROOT, "data/inbox", name);
  writeFileSync(path, `${JSON.stringify(body, null, 2)}\n`);
  console.log(`wrote ${path}`);
}

const raw = JSON.parse(readFileSync(resolve(ROOT, "data/clankwall/current.json"), "utf8")) as unknown;
const parsed = normalizeClankwall(raw, "2026-11-10T04:48:58.622Z");
if (!parsed.ok) {
  console.error(parsed.errors.join("\n"));
  process.exit(1);
}
const summary = summarize(parsed.value.accounts);
list.wider_flagged_total = summary.total;
list.wider_spam_only = summary.spamOnly;
list.wider_as_of = parsed.value.generated_at;
const ai = parsed.value.accounts
  .filter((account) => account.ai_flags > 0)
  .sort((a, b) => a.username.localeCompare(b.username));

const membership: InboxExport = {
  schema_version: "2.0.0",
  export_id: "2026-11-08t1901z-clankwall-ai",
  exported_at: parsed.value.imported_at,
  exported_by: "clankwall-public",
  source: "clankwall-public",
  provenance: `Public Clankwall snapshot ${parsed.value.snapshot} generated ${parsed.value.generated_at}.`,
  list,
  snapshots: [
    {
      id: `list-snapshot:clankwall-ai:${parsed.value.snapshot}`,
      list_id: list.id,
      as_of: parsed.value.generated_at,
      status: "complete",
      member_count: ai.length,
      members_complete: true,
      handles: ai.map((account) => account.username),
      source_snapshot: parsed.value.snapshot,
      provenance: `Accounts with ai_flags above 0 in public snapshot ${parsed.value.snapshot}.`,
      notes: `${ai.length} AI-flagged accounts. The wider public file has ${summary.total} flagged accounts, including ${summary.spamOnly} with no AI flag. Those spam-only accounts are not on this list.`,
    },
  ],
  accounts: ai.map((account) => ({
    id: `account:${account.username.toLowerCase()}`,
    handle: account.username,
    ai_flags: account.ai_flags,
    spam_flags: account.spam_flags,
    sampled: account.sampled,
    ai_peak: account.ai_peak,
    spam_peak: account.spam_peak,
  })),
};

const counts: InboxExport = {
  schema_version: "2.0.0",
  export_id: "2026-12-03t1235z-clankwall-ai-counts",
  exported_at: "2026-12-03T12:35:00Z",
  exported_by: "list-history",
  source: "clankwall-public",
  provenance: "Reported sizes of the Clankwall AI-flagged feed from Nov 9 through Dec 3, 2026.",
  list,
  snapshots: COUNTS.map((row) => ({
    id: `list-snapshot:clankwall-ai:${row.as_of}`,
    list_id: list.id,
    as_of: row.as_of,
    status: "complete" as const,
    member_count: row.member_count,
    members_complete: false,
    handles: [],
    ...(row.source_snapshot ? { source_snapshot: row.source_snapshot } : {}),
    provenance: `Reported AI-flagged feed size at ${row.as_of}.`,
    notes: "Reported list size only. This row does not name the accounts.",
  })),
  changes: [
    {
      id: "list-change:clankwall-ai:count:2026-11-09T19:41:20.344880-05:00",
      list_id: list.id,
      as_of: "2026-11-09T19:41:20.344880-05:00",
      action: "count",
      member_count_after: 787,
      provenance: "Same-day reported size moved from 772 to 787.",
      notes: "Reported size went from 772 to 787. This file does not name who was added or who left.",
    },
    {
      id: "list-change:clankwall-ai:removed:devvrathans",
      list_id: list.id,
      as_of: "2026-11-20T07:13:59-05:00",
      action: "removed",
      handle: "devvrathans",
      member_count_after: 786,
      provenance: "Nov 20, 2026 list check named @devvrathans as leaving the AI-flagged feed.",
      notes: "@devvrathans left the AI-flagged feed. Reported size went from 787 to 786. This is a list change.",
    },
    {
      id: "list-change:clankwall-ai:removed:stefano_caioni",
      list_id: list.id,
      as_of: "2026-11-23T07:11:56-05:00",
      action: "removed",
      handle: "stefano_caioni",
      member_count_after: 785,
      provenance: "Nov 23, 2026 list check named @stefano_caioni as leaving the AI-flagged feed.",
      notes: "@stefano_caioni left the AI-flagged feed. Reported size went from 786 to 785. This is a list change.",
    },
  ],
};

mkdirSync(resolve(ROOT, "data/inbox"), { recursive: true });
writeExport("2026-11-08t1901z-clankwall-ai.json", membership);
writeExport("2026-12-03t1235z-clankwall-ai-counts.json", counts);

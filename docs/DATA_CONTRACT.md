# Data contract

Schema version **2.0.0**. Canonical file: `data/dataset.json`. JSON Schema: `data/schema/v2.schema.json`. Worked shape: `data/examples/list-snapshot.example.json` (do not ingest that file).

The UI reads the dataset at build time. Changing data does not require an edit under `src/`.

## What to export

```text
data/inbox/<export_id>.json
```

```json
{
  "schema_version": "2.0.0",
  "export_id": "2026-11-08t1901z-clankwall-ai",
  "exported_at": "2026-11-08T19:01:38.305Z",
  "exported_by": "clankwall-public",
  "source": "clankwall-public",
  "provenance": "One sentence naming the public list file.",
  "list": {
    "id": "clankwall-ai",
    "name": "Clankwall AI-flagged",
    "url": "https://clankwall.vogel.dev/api/accounts?flag=ai",
    "description": "Accounts with at least one AI flag on the public feed."
  },
  "snapshots": [],
  "changes": [],
  "accounts": []
}
```

The export must contain at least one snapshot, change, or account. Reuse a snapshot id or change id to correct that row. The same export id with the same body is a no-op. The same export id with a different body is rejected.

## One list snapshot

| Field | Meaning |
| --- | --- |
| `id` | `list-snapshot:` plus the list id plus a stable token, usually `as_of` or the source snapshot id. |
| `as_of` | When this size or membership was observed. |
| `member_count` | Accounts on the list at `as_of`. |
| `members_complete` | True only when `handles` names every account in `member_count`. |
| `handles` | Empty when the row is a size with no names. |
| `source_snapshot` | Optional public snapshot id. |
| `notes` | What the row does and does not know. |

## One account

| Field | Meaning |
| --- | --- |
| `id` | `account:` plus the lowercase handle. |
| `handle` | Public username. |
| `display_name`, `followers`, `following`, `lifetime_posts` | Optional public profile counters. Omit them when the file does not have them. |
| `ai_flags`, `spam_flags`, `sampled`, `ai_peak`, `spam_peak` | Optional flag metrics from the public feed. |

A named removal is a `changes` row with `action: "removed"` and a handle. A size change that does not name anyone uses `action: "count"` and no handle. Those are list changes.

## Rebuild

```bash
npm run ingest
npm run ingest -- --check
```

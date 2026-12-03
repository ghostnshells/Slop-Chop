# Data contract

Schema version **2.1.0**. Canonical file: `data/dataset.json`. JSON Schema: `data/schema/v2.schema.json`. Worked shape: `data/examples/list-snapshot.example.json` (do not ingest that file).

The primary list is the full public Clankwall feed (`flag=all`). `flag=ai` is the subset with `ai_flags` above 0. Each snapshot's `series` is `all` or `ai`. A missing day is left out. Do not invent a size for a day that was not read.

## Daily export

Save this file as `data/inbox/<export_id>.json`, or pass a Clankwall history bundle to `npm run list:import -- <file.json>`.

| Field | Meaning |
| --- | --- |
| `schema_version` | `2.1.0` |
| `export_id` | Stable file id. The same id and body is a no-op. A different body needs a new id. |
| `exported_at` | When the export was written. |
| `exported_by` | Short name of the exporter. |
| `source` | `clankwall-public` for the live feed. |
| `provenance` | One sentence naming the read. |
| `list.id` | `clankwall` |
| `list.url` | `https://clankwall.vogel.dev/api/accounts?flag=all` |
| `list.flag_rule` | The published flag sentence, including that flags are sampled signals, not proof. |
| `snapshots[]` | One row for `series: "all"` and one for `series: "ai"` when that series was read. |
| `snapshots[].id` | `list-snapshot:clankwall:<as_of>:<series>` |
| `snapshots[].as_of` | When the size was observed. |
| `snapshots[].member_count` | Published total for that series. |
| `snapshots[].members_complete` | True only when `handles` names every account in the count. |
| `snapshots[].source_snapshot` | Public snapshot hash when the feed returned one. |
| `changes[]` | `added` or `removed` rows for named accounts on `all` or `ai`, plus `updated` when a stored metric changes and `count` when a series changes size without names. |
| `changes[].id` | `list-change:clankwall:<series>:<action>:<handle or as_of>` |
| `accounts[]` | Accounts to insert or replace. Include `source_id`, `handle`, `spam_flags`, `ai_flags`, `sampled`, `spam_peak`, and `ai_peak`. |

A count-only day leaves `handles` empty and `members_complete` false. Reuse a snapshot id to correct that observation.

```bash
npm run list:import -- path/to/export.json
npm run ingest
npm run validate && npm test && npm run lint && npm run ingest -- --check && npm run build
```

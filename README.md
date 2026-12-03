# Slop-Chop

Public list of AI-flagged accounts from [Clankwall](https://clankwall.vogel.dev/api/accounts?flag=ai). The page shows who is in the named file, later reported list sizes, and named list changes.

List membership is that feed's assessment, not independent evidence. AI flags are sampled signals, not proof. Spam-only accounts in the wider public file are not on this list. Follower and post counts are shown only when a public profile counter is stored. This named file does not include them.

## What is stored

| Measurement | Value | What it is |
| --- | --- | --- |
| Named file | 773 | Public snapshot `f33b6c40e173c09e8727bf2e379d5fd3` at 2026-11-08T19:01:38.305Z. Accounts with `ai_flags` above 0. |
| Wider public file | 2,769 | Same snapshot. 1,996 have no AI flag and are not on this list. |
| Nov 9 reported size | 772, then 787 | Count only. The file does not name who changed. |
| Nov 20 | 786 | @devvrathans left the list. |
| Nov 23 through Dec 3 | 785 | @stefano_caioni left the list on Nov 23. Later days report the same size. |
| Profile counters | none | The named file has AI-flag metrics only. |

## Commands

```bash
npm install
npm test
npm run lint
npm run validate
npm run ingest -- --check
npm run build
```

`npm run build` writes a static site to `dist/`. See [docs/DATA_CONTRACT.md](docs/DATA_CONTRACT.md) for the v2 list snapshot export.

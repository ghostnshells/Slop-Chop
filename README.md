# Slop-Chop

Public Clankwall list at [flag=all](https://clankwall.vogel.dev/api/accounts?flag=all). The page names every account on that list and lets visitors filter to the AI-flagged subset or the spam-only rows. Flags are sampled signals, not proof.

List membership is that feed's assessment, not independent evidence. AI flags are sampled signals, not proof. Spam-only accounts in the wider public file are not on this list. Follower and post counts are shown only when a public profile counter is stored. This named file does not include them.

## What is stored

| Measurement | Value | What it is |
| --- | --- | --- |
| Full list on Dec 3 | 2,808 | Live `flag=all` snapshot `2674c2885921918507de5132d26fff26`. Every account is named. |
| AI-flagged | 785 | `ai_flags` above 0. Snapshot `0012bb470338ee2d0e34b3946a4e7d85`. |
| Spam-only | 2,023 | On the full list with no AI flag. |
| Full-list history | 2,769 then 2,808 | Nov 8 and Dec 3 only. The days between were not read and are not filled in. |
| AI-flagged history | 28 reads | Nov 8 (773) through Dec 3 (785). Nov 7 has no observation. |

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

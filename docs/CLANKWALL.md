# Clankwall public file

The AI-flagged list comes from the public feed at [https://clankwall.vogel.dev/api/accounts?flag=ai](https://clankwall.vogel.dev/api/accounts?flag=ai), published by [@ryanvogel](https://x.com/ryanvogel). No API key is used.

`data/clankwall/current.json` is the full public snapshot that was imported, including spam-only accounts. The site dataset keeps the AI-flagged accounts from that file (`ai_flags` above 0) plus later reported sizes. Spam-only accounts are not on the AI-flagged list.

`flag_rule` from the feed: flags count sampled replies scoring above 0.60. AI flags also need an AI-style note. Flags are signals, not proof.

A new public snapshot is saved at `data/clankwall/inbox/<snapshot-id>.json` and applied with `npm run clankwall:ingest`. That updates `data/clankwall/current.json` only. Rebuild the list inbox with `npx tsx scripts/build-list-inbox.ts` and then `npm run ingest` before the site picks up a new membership file.

`CLANKWALL_REFRESH=public` compares the committed snapshot with the public feed and does not write. `CLANKWALL_REFRESH_WRITE=1` can save a new inbox file. A failed fetch leaves the last good file in place.

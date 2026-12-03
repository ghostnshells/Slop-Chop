# Clankwall public file

The public feed is [https://clankwall.vogel.dev/api/accounts?flag=all](https://clankwall.vogel.dev/api/accounts?flag=all), published by [@ryanvogel](https://x.com/ryanvogel). `flag=ai` is the subset with an AI flag. `flag=spam` is currently the same rows as `flag=all`. No API key is used.

`data/clankwall/current.json` remains the Nov 8 archive of the full feed. The site reads `data/dataset.json`, built from `data/inbox`.

`flag_rule` from the feed: flags count sampled replies scoring above 0.60. AI flags also need an AI-style note. Flags are signals, not proof.

A daily export, or a history bundle with `current` and `history`, is imported with `npm run list:import -- <file.json>` and then `npm run ingest`.

`CLANKWALL_REFRESH=public` compares the committed snapshot with the public feed and does not write. `CLANKWALL_REFRESH_WRITE=1` can save a new inbox file. A failed fetch leaves the last good file in place.

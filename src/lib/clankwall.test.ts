import { describe, expect, it } from "vitest";
import current from "../../data/clankwall/current.json";
import history from "../../data/clankwall/history.json";
import { distributionBuckets, normalizeClankwall, summarize } from "./clankwall";

describe("Clankwall snapshot", () => {
  const parsed = normalizeClankwall(current, current.imported_at);

  it("keeps the published Nov 8 totals and treats spam-only separately", () => {
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const summary = summarize(parsed.value.accounts);
    expect(summary.total).toBe(2769);
    expect(summary.aiFlagged).toBe(773);
    expect(summary.spamOnly).toBe(1996);
    expect(summary.aiAtLeast).toEqual({ two: 329, three: 234, five: 158 });
    expect(distributionBuckets(summary).find((bucket) => bucket.label === "1")?.accounts).toBe(444);
    expect(history.entries.map((entry) => entry.snapshot)).toContain(parsed.value.snapshot);
  });

  it("rejects a short file", () => {
    const broken = normalizeClankwall(
      {
        source: "https://clankwall.vogel.dev",
        meta_all: {
          snapshot: "aaaaaaaaaaaaaaaa",
          generated_at: "2026-11-08T19:01:38.305Z",
          total: 2,
          flag_rule: "Flags are signals, not proof of AI use.",
        },
        accounts: [],
      },
      "2026-11-10T00:00:00Z",
    );
    expect(broken.ok).toBe(false);
  });
});

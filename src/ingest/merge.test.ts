import { describe, expect, it } from "vitest";
import { contentHash } from "../lib/hash";
import type { InboxExport } from "../lib/types";
import { IngestError, emptyDataset, mergeDataset } from "./merge";

function inbox(exportId: string, count: number): InboxExport {
  return {
    schema_version: "2.1.0",
    export_id: exportId,
    exported_at: "2026-11-08T19:01:38.305Z",
    exported_by: "test",
    source: "example-only",
    provenance: "Unit test list snapshot. Not a live observation.",
    list: {
      id: "example-list",
      name: "Example list",
      url: "https://example.invalid/list",
      description: "Unit test list used to check idempotent ingest.",
    },
    snapshots: [
      {
        id: "list-snapshot:example-list:2026-11-08T19:01:38.305Z:all",
        list_id: "example-list",
        series: "all",
        as_of: "2026-11-08T19:01:38.305Z",
        status: "complete",
        member_count: count,
        members_complete: false,
        handles: [],
        provenance: "Unit test count-only snapshot.",
        notes: `Reported size ${count}.`,
      },
    ],
  };
}

describe("idempotent list ingest", () => {
  const now = new Date("2026-11-10T00:00:00Z");
  const first = mergeDataset(emptyDataset(now), inbox("2026-11-08t1901z-test", 2), now);

  it("applies a snapshot once and ignores an exact resubmit", () => {
    const second = mergeDataset(first, inbox("2026-11-08t1901z-test", 2), new Date("2026-11-11T00:00:00Z"));
    expect(contentHash(second)).toBe(contentHash(first));
    expect(second.applied_exports).toHaveLength(1);
    expect(second.snapshots).toHaveLength(1);
    expect(second.snapshots[0]?.member_count).toBe(2);
  });

  it("replaces the same snapshot id instead of adding another copy", () => {
    const fixed = mergeDataset(first, inbox("2026-11-08t1902z-test", 4), new Date("2026-11-11T00:00:00Z"));
    expect(fixed.snapshots).toHaveLength(1);
    expect(fixed.snapshots[0]?.member_count).toBe(4);
    expect(fixed.revisions.some((revision) => revision.op === "replace")).toBe(true);
  });

  it("refuses to reuse an export id for a different body", () => {
    expect(() => mergeDataset(first, inbox("2026-11-08t1901z-test", 9))).toThrow(IngestError);
    expect(first.snapshots[0]?.member_count).toBe(2);
  });

  it("stores a named removal as a list change", () => {
    const removal: InboxExport = {
      ...inbox("2026-11-20t0713z-test", 1),
      changes: [
        {
          id: "list-change:example-list:ai:removed:example_name",
          list_id: "example-list",
          series: "ai",
          as_of: "2026-11-20T07:13:59-05:00",
          action: "removed",
          handle: "example_name",
          member_count_after: 1,
          provenance: "Unit test named removal from the example list.",
          notes: "@example_name left the list. This is a list change.",
        },
      ],
    };
    const next = mergeDataset(first, removal, now);
    expect(next.changes).toHaveLength(1);
    expect(next.changes[0]?.action).toBe("removed");
    expect(next.changes[0]?.handle).toBe("example_name");
  });
});

import { describe, expect, it } from "vitest";
import { validateInbox } from "./validate";

const list = {
  id: "example-list",
  name: "Example list",
  url: "https://example.invalid/list",
  description: "Example list used by the schema tests.",
};

describe("list schema", () => {
  it("rejects a personal block event shape", () => {
    const result = validateInbox({
      schema_version: "2.1.0",
      export_id: "2026-11-08t1901z-bad",
      exported_at: "2026-11-08T19:01:38.305Z",
      exported_by: "test",
      source: "example-only",
      provenance: "A rejected shape from the old monitor export.",
      list,
      events: [{ id: "monitor-new:2026-11-08:07:00", new_blocks: 1 }],
    });
    expect(result.ok).toBe(false);
  });

  it("rejects a complete snapshot whose handles do not match the count", () => {
    const result = validateInbox({
      schema_version: "2.1.0",
      export_id: "2026-11-08t1901z-short",
      exported_at: "2026-11-08T19:01:38.305Z",
      exported_by: "test",
      source: "example-only",
      provenance: "Complete snapshot with the wrong handle count.",
      list,
      snapshots: [
        {
          id: "list-snapshot:example-list:bbbbbbbbbbbbbbbb:all",
          list_id: "example-list",
          series: "all",
          as_of: "2026-11-08T19:01:38.305Z",
          status: "complete",
          member_count: 2,
          members_complete: true,
          handles: ["one_name"],
          provenance: "Short handle list for a complete snapshot.",
          notes: "The count and the handles disagree.",
        },
      ],
      accounts: [{ id: "account:one_name", handle: "one_name" }],
    });
    expect(result.ok).toBe(false);
  });

  it("accepts a count-only snapshot", () => {
    const result = validateInbox({
      schema_version: "2.1.0",
      export_id: "2026-11-09t1941z-count",
      exported_at: "2026-11-09T19:41:20.344Z",
      exported_by: "test",
      source: "example-only",
      provenance: "Count-only snapshot with no account names.",
      list,
      snapshots: [
        {
          id: "list-snapshot:example-list:2026-11-09T19:41:20.344Z:ai",
          list_id: "example-list",
          series: "ai",
          as_of: "2026-11-09T19:41:20.344Z",
          status: "complete",
          member_count: 10,
          members_complete: false,
          handles: [],
          provenance: "Reported size without names.",
          notes: "Size only.",
        },
      ],
    });
    expect(result.ok).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import raw from "../../data/dataset.json";
import { aggregate } from "./aggregates";
import { formatAsOf } from "./format";
import type { Dataset } from "./types";
import { validateDataset } from "../schema/validate";

const dataset = validateDataset(structuredClone(raw)).value as Dataset;

describe("verified monitor totals", () => {
  const totals = aggregate(dataset);

  it("keeps Nov 1–5 at 450, Nov 6 at 347, and Nov 7 at 64", () => {
    expect(totals.days.map((day) => [day.date, day.newBlocks, day.status])).toEqual([
      ["2026-11-01", 41, "complete"],
      ["2026-11-02", 17, "complete"],
      ["2026-11-03", 13, "complete"],
      ["2026-11-04", 1, "complete"],
      ["2026-11-05", 378, "complete"],
      ["2026-11-06", 347, "complete"],
      ["2026-11-07", 64, "complete"],
      ["2026-11-08", 11, "partial"],
      ["2026-11-09", 78, "complete"],
      ["2026-11-10", 0, "partial"],
      ["2026-11-11", 0, "complete"],
      ["2026-11-12", 0, "partial"],
      ["2026-11-13", 0, "complete"],
      ["2026-11-14", 0, "partial"],
      ["2026-11-15", 0, "complete"],
      ["2026-11-16", 0, "complete"],
      ["2026-11-17", 0, "complete"],
      ["2026-11-18", 0, "complete"],
      ["2026-11-19", 0, "complete"],
      ["2026-11-20", 0, "complete"],
      ["2026-11-21", 0, "complete"],
      ["2026-11-22", 0, "complete"],
      ["2026-11-23", 0, "complete"],
      ["2026-11-24", 0, "complete"],
      ["2026-11-25", 0, "complete"],
      ["2026-11-26", 0, "partial"],
      ["2026-11-27", 0, "complete"],
      ["2026-11-28", 0, "complete"],
      ["2026-11-29", 0, "partial"],
      ["2026-11-30", 0, "complete"],
      ["2026-12-01", 0, "complete"],
      ["2026-12-02", 0, "complete"],
      ["2026-12-03", 0, "partial"],
    ]);
    expect(totals.completeNewBlocks).toBe(939);
    expect(totals.partialNewBlocks).toBe(11);
    expect(totals.recordedNewBlocks).toBe(950);
    expect(totals.lastCompleteDate).toBe("2026-12-02");
    expect(totals.days[4]?.cumulativeComplete).toBe(450);
    expect(totals.days[5]?.cumulativeRecorded).toBe(797);
    expect(totals.days[6]?.cumulativeRecorded).toBe(861);
    expect(totals.days[7]?.newBlocks).toBe(11);
    expect(totals.days[7]?.cumulativeComplete).toBe(861);
    expect(totals.days[8]?.cumulativeRecorded).toBe(950);
    expect(totals.days[9]?.newBlocks).toBe(0);
    expect(totals.days[9]?.status).toBe("partial");
    expect(totals.days[9]?.cumulativeRecorded).toBe(950);
    expect(totals.days[10]?.newBlocks).toBe(0);
    expect(totals.days[10]?.status).toBe("complete");
    expect(totals.days[10]?.cumulativeRecorded).toBe(950);
    expect(totals.days[11]?.status).toBe("partial");
    expect(totals.days[13]?.status).toBe("partial");
    expect(totals.days[15]?.newBlocks).toBe(0);
    expect(totals.days[15]?.cumulativeRecorded).toBe(950);
    expect(totals.days[22]?.status).toBe("complete");
    expect(totals.days[23]?.status).toBe("complete");
    expect(totals.days[24]?.status).toBe("complete");
    expect(totals.days[25]?.status).toBe("partial");
    expect(totals.days[26]?.status).toBe("complete");
    expect(totals.days[27]?.status).toBe("complete");
    expect(totals.days[28]?.status).toBe("partial");
    expect(totals.days[29]?.status).toBe("complete");
    expect(totals.days[31]?.status).toBe("complete");
    expect(totals.days[32]?.status).toBe("partial");
    expect(totals.days[32]?.newBlocks).toBe(0);
    expect(totals.days[32]?.cumulativeRecorded).toBe(950);
    const closed = dataset.events.find((event) => event.id === "monitor-new:2026-11-11:23:23");
    expect(closed?.status).toBe("superseded");
    const superseded = dataset.events.find((event) => event.id === "monitor-new:2026-11-06:11:35");
    expect(superseded?.status).toBe("superseded");
    expect(superseded?.new_blocks).toBe(110);
  });

  it("does not fold snapshots, unfinished batch size, or preexisting blocks into the monitor sum", () => {
    const mutated = structuredClone(dataset);
    mutated.snapshots[0]!.x_blocks_total = 99999;
    mutated.open_work[0]!.approved_count = 99999;
    mutated.open_work[0]!.remaining = 99999;
    mutated.monitoring.preexisting_blocked_excluded = 70;
    const next = aggregate(mutated);
    expect(next.recordedNewBlocks).toBe(950);
    expect(next.completeNewBlocks).toBe(939);
    expect(next.preexistingBlockedExcluded).toBe(70);
  });

  it("leaves superseded events out of the daily sum", () => {
    const mutated = structuredClone(dataset);
    mutated.events.push({
      ...mutated.events[0]!,
      id: "monitor-new:2026-11-01:09:00:old",
      status: "superseded",
      new_blocks: 100,
      notes: "Superseded copy kept only for the audit trail.",
    });
    expect(aggregate(mutated).days[0]?.newBlocks).toBe(41);
  });

  it("formats the Nov 6 partial timestamp in Eastern time", () => {
    expect(formatAsOf("2026-11-06T11:35:00-05:00")).toMatch(/Nov 6, 2026.*11:35 AM EST/);
    expect(formatAsOf("2026-11-06T09:00:00-05:00")).toMatch(/9:00 AM EST/);
    expect(formatAsOf("2026-11-05T23:35:00-05:00")).toMatch(/Nov 5, 2026.*11:35 PM EST/);
  });
});

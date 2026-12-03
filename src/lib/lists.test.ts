import { describe, expect, it } from "vitest";
import raw from "../../data/dataset.json";
import type { Dataset } from "./types";
import { validateDataset } from "../schema/validate";
import { listModel } from "./lists";

const dataset = validateDataset(structuredClone(raw)).value as Dataset;

describe("public list model", () => {
  const model = listModel(dataset);

  it("keeps the named file separate from the later reported size", () => {
    expect(model.named?.member_count).toBe(773);
    expect(model.named?.members_complete).toBe(true);
    expect(model.named?.handles).toHaveLength(773);
    expect(model.latest?.member_count).toBe(785);
    expect(model.latest?.members_complete).toBe(false);
    expect(model.accounts).toHaveLength(773);
    expect(model.widerSpamOnly).toBe(1996);
    expect(model.days.at(-1)).toMatchObject({ date: "2026-12-03", memberCount: 785 });
    expect(model.days.find((day) => day.date === "2026-11-09")?.memberCount).toBe(787);
  });

  it("records named removals without treating them as anything else", () => {
    const removed = model.accounts.filter((account) => account.removedAt);
    expect(removed.map((account) => account.handle).sort()).toEqual(["devvrathans", "stefano_caioni"]);
    expect(removed.every((account) => account.firstSeen === model.named?.as_of)).toBe(true);
    expect(model.changes.filter((change) => change.action === "removed")).toHaveLength(2);
    expect(model.changes.some((change) => change.action === "count")).toBe(true);
  });
});

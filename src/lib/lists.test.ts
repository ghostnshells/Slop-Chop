import { describe, expect, it } from "vitest";
import raw from "../../data/dataset.json";
import type { Dataset } from "./types";
import { validateDataset } from "../schema/validate";
import { listModel } from "./lists";

const dataset = validateDataset(structuredClone(raw)).value as Dataset;

describe("public list model", () => {
  const model = listModel(dataset);

  it("uses the full list as the primary count and keeps the AI subset separate", () => {
    expect(model.accounts).toHaveLength(2808);
    expect(model.latestAll).toBe(2808);
    expect(model.latestAi).toBe(785);
    expect(model.spamOnly).toBe(2023);
    expect(model.allPoints.map((point) => point.value)).toEqual([2769, 2808]);
    expect(model.aiPoints).toHaveLength(28);
    expect(model.aiPoints[0]?.value).toBe(773);
    expect(model.aiPoints.at(-1)?.value).toBe(785);
    expect(model.accounts.filter((account) => (account.aiFlags ?? 0) > 0)).toHaveLength(785);
  });

  it("keeps named AI-subset changes and does not invent full-list names", () => {
    const removed = model.changes.filter((change) => change.action === "removed").map((change) => change.handle);
    expect(removed.sort()).toEqual(["devvrathans", "grok", "stefano_caioni"]);
    const fullNamed = model.changes.filter((change) => change.series === "all" && change.handle);
    expect(fullNamed).toHaveLength(0);
    expect(model.changes.some((change) => change.series === "all" && change.action === "count")).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { analyzeDecision } from "@/lib/ripple/engine";

const base = { category: "Product", department: "engineering" };

describe("demo analysis engine", () => {
  it("launch delay affects the six named departments plus management", () => {
    const a = analyzeDecision({ ...base, title: "Delay launch", description: "Move the product launch from December 15 to December 30" }, "x");
    expect(a.nodeLabel).toBe("PRODUCT LAUNCH DELAY");
    for (const id of ["engineering", "marketing", "sales", "finance", "support", "operations"]) {
      expect(a.impacts.some((i) => i.id === id)).toBe(true);
    }
  });
  it("unknown evidence surfaces as missing information, never as verified", () => {
    const a = analyzeDecision({ ...base, title: "Delay launch", description: "postpone the launch" }, "x");
    const unknowns = a.impacts.flatMap((i) => i.evidence.filter((e) => e.kind === "unknown"));
    expect(a.missingInfo.length).toBe(unknowns.length);
    expect(unknowns.every((e) => !e.source)).toBe(true);
  });
  it("is deterministic", () => {
    const i = { category: "Pricing", department: "finance", title: "New tier", description: "Add usage pricing" };
    expect(analyzeDecision(i, "t")).toEqual(analyzeDecision(i, "t"));
  });
});

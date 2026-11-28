import { describe, expect, it } from "vitest";
import { decisionSchema, operationSchema, profileSchema } from "@/lib/ripple/schemas";

describe("Workspace input rules", () => {
  const input = { title: "Launch decision", description: "Move the product launch after engineering review.", category: "Product", department: "engineering", date: "2026-12-30", priority: "Critical" };
  it("accepts a valid decision and rejects invalid implementation dates", () => {
    expect(decisionSchema.parse(input).date).toBe("2026-12-30");
    expect(decisionSchema.safeParse({ ...input, date: "2026-02-30" }).success).toBe(false);
  });
  it("does not accept a fabricated action status", () => {
    expect(operationSchema.safeParse({ command: "action", id: "f3afdd41-4b58-4e84-8463-65549fc9d7da", status: "Completed" }).success).toBe(true);
    expect(operationSchema.safeParse({ command: "action", id: "f3afdd41-4b58-4e84-8463-65549fc9d7da", status: "Deleted" }).success).toBe(false);
  });
  it("profile updates cannot carry roles into the database update", () => {
    const result = profileSchema.parse({ display_name: "Prithvi", organization: "Ripple", role: "admin" });
    expect(result).toEqual({ display_name: "Prithvi", organization: "Ripple" });
  });
});
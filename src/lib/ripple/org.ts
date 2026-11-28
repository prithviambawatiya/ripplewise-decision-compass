export const ORG = {
  name: "Nexus Technologies",
  user: { name: "Alex Morgan", role: "Executive Administrator", initials: "AM" },
};

export const DEPARTMENTS = [
  { id: "engineering", name: "Engineering", lead: "Priya Raman", headcount: 84 },
  { id: "marketing", name: "Marketing", lead: "Jordan Ellis", headcount: 22 },
  { id: "sales", name: "Sales", lead: "Marcus Chen", headcount: 41 },
  { id: "finance", name: "Finance", lead: "Elena Novak", headcount: 14 },
  { id: "support", name: "Customer Support", lead: "Sam Okafor", headcount: 36 },
  { id: "operations", name: "Operations", lead: "Dana Whitfield", headcount: 19 },
  { id: "management", name: "Management", lead: "Alex Morgan", headcount: 8 },
] as const;

export type DeptId = (typeof DEPARTMENTS)[number]["id"];

export function deptName(id: string): string {
  return DEPARTMENTS.find((d) => d.id === id)?.name ?? id;
}
export function deptLead(id: string): string {
  return DEPARTMENTS.find((d) => d.id === id)?.lead ?? "Unassigned";
}

export const CATEGORIES = ["Product", "Pricing", "Staffing", "Vendor", "Policy", "Infrastructure"];

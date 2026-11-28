import { z } from "zod";

export const decisionSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(15).max(5000),
  category: z.enum(["Product", "Pricing", "Staffing", "Vendor", "Policy", "Infrastructure"]),
  department: z.enum(["engineering", "marketing", "sales", "finance", "support", "operations", "management"]),
  date: z.iso.date(),
  priority: z.enum(["Critical", "High", "Medium", "Low"]),
});
export const operationSchema = z.discriminatedUnion("command", [
  z.object({ command: z.literal("approve"), id: z.uuid() }),
  z.object({ command: z.literal("reverse"), id: z.uuid(), keep: z.array(z.uuid()).max(100) }),
  z.object({ command: z.literal("action"), id: z.uuid(), status: z.enum(["Pending", "In Progress", "Completed", "Needs Review"]) }),
]);
export const profileSchema = z.object({ display_name: z.string().trim().max(100), organization: z.string().trim().max(120) });
export const passwordSchema = z.string().min(12, "Use at least 12 characters.").max(128);
export const emailSchema = z.email().max(254);
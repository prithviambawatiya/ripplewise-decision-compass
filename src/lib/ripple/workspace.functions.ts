import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { analyzeDecision } from "./engine";
import { decisionSchema, operationSchema, profileSchema } from "./schemas";
import type { Action, Analysis, Decision, HistoryEvent } from "./types";

async function readPages<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += 200) {
    const { data, error } = await read(offset, offset + 199);
    if (error) throw new Error("Your workspace could not be loaded. Please try again.");
    rows.push(...(data ?? []));
    if (!data || data.length < 200) return rows;
  }
}

export const getWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context: { supabase, userId } }) => {
    const [decisions, actions, history, profile] = await Promise.all([
      readPages((from, to) => supabase.from("decisions").select("*").eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(from, to)),
      readPages((from, to) => supabase.from("actions").select("*").eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(from, to)),
      readPages((from, to) => supabase.from("history_events").select("*").eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(from, to)),
      supabase.from("profiles").select("display_name, organization").eq("id", userId).single(),
    ]);
    if (profile.error) throw new Error("Your profile could not be loaded.");
    return {
      profile: profile.data,
      decisions: decisions.map((d): Decision => ({ id: d.id, title: d.title, description: d.description, category: d.category, department: d.department, date: d.implementation_date, priority: d.priority as Decision["priority"], status: d.status as Decision["status"], createdAt: d.created_at, analysis: d.analysis as unknown as Analysis })),
      actions: actions.map((a): Action => ({ id: a.id, decisionId: a.decision_id, title: a.title, department: a.department, owner: a.owner, priority: a.priority as Action["priority"], due: a.due, status: a.status as Action["status"], detail: a.detail })),
      history: history.map((h): HistoryEvent => ({ id: h.id, decisionId: h.decision_id, kind: h.kind as HistoryEvent["kind"], actor: h.actor, note: h.note, at: h.created_at })),
    };
  });

export const createDecision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => decisionSchema.parse(input))
  .handler(async ({ data, context }) => {
    const analysis = analyzeDecision(data, new Date().toISOString());
    const { data: id, error } = await context.supabase.rpc("mutate_ripple", { _command: "create", _data: JSON.parse(JSON.stringify({ ...data, analysis })) as Json });
    if (error || !id) throw new Error("Decision could not be saved. Please try again.");
    return id;
  });

export const mutateWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => operationSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { command, ...payload } = data;
    const { error } = await context.supabase.rpc("mutate_ripple", { _command: command, _data: payload });
    if (error) throw new Error("This change could not be saved. Refresh and try again.");
    return true;
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").update(data).eq("id", context.userId);
    if (error) throw new Error("Profile could not be saved. Please try again.");
    return true;
  });
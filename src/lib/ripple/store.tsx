import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import type { Action, ActionStatus, Decision, HistoryEvent, Priority } from "./types";
import type { DecisionInput } from "./engine";
import { decisionSchema, operationSchema } from "./schemas";
import { createDecision, mutateWorkspace } from "./workspace.functions";
import { workspaceQuery } from "./queries";

interface Store {
  decisions: Decision[]; actions: Action[]; history: HistoryEvent[];
  profile: { display_name: string; organization: string };
  activeId: string; active: Decision; busy: boolean;
  setActive: (id: string) => void;
  addDecision: (input: DecisionInput & { date: string; priority: Priority }) => Promise<string | null>;
  approve: (id: string) => Promise<boolean>;
  reverse: (id: string, keep: string[]) => Promise<boolean>;
  setActionStatus: (id: string, status: ActionStatus) => Promise<boolean>;
}
const Ctx = createContext<Store | null>(null);
const EMPTY: Decision = {
  id: "", title: "No decisions yet", description: "", category: "Product", department: "engineering", date: "", priority: "Low", status: "Analyzed", createdAt: "",
  analysis: { engine: "demo-deterministic", nodeLabel: "", impacts: [], edges: [], risks: [], missingInfo: [], generatedAt: "" },
};

export function RippleProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const { data } = useSuspenseQuery(workspaceQuery(userId));
  const queryClient = useQueryClient();
  const create = useServerFn(createDecision);
  const mutate = useServerFn(mutateWorkspace);
  const [activeId, setActive] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["workspace", userId] });
  const operation = async (input: unknown) => {
    if (lock.current) return false;
    lock.current = true; setBusy(true);
    try { await mutate({ data: operationSchema.parse(input) }); await refresh(); return true; }
    catch (error) { toast.error(error instanceof Error ? error.message : "Change could not be saved"); return false; }
    finally { lock.current = false; setBusy(false); }
  };
  const addDecision: Store["addDecision"] = async (input) => {
    if (lock.current) return null;
    lock.current = true; setBusy(true);
    try {
      const id = await create({ data: decisionSchema.parse(input) });
      setActive(id); await refresh(); return id;
    } catch (error) { toast.error(error instanceof Error ? error.message : "Decision could not be saved"); return null; }
    finally { lock.current = false; setBusy(false); }
  };
  return <Ctx.Provider value={{ ...data, activeId, active: data.decisions.find(d => d.id === activeId) ?? data.decisions[0] ?? EMPTY,
    busy, setActive, addDecision,
    approve: (id) => operation({ command: "approve", id }),
    reverse: (id, keep) => operation({ command: "reverse", id, keep }),
    setActionStatus: (id, status) => operation({ command: "action", id, status }),
  }}>{children}</Ctx.Provider>;
}
export function useRipple(): Store {
  const value = useContext(Ctx);
  if (!value) throw new Error("useRipple must be inside RippleProvider");
  return value;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Action, ActionStatus, Decision, HistoryEvent, Priority } from "./types";
import { analyzeDecision, suggestActions, type DecisionInput } from "./engine";
import { ORG } from "./org";

export const DEMO_DECISION_ID = "dec-launch";

function seed() {
  const mk = (id: string, input: DecisionInput, date: string, priority: Priority, status: Decision["status"], createdAt: string): Decision => ({
    id, ...input, date, priority, status, createdAt, analysis: analyzeDecision(input, createdAt),
  });
  const decisions: Decision[] = [
    mk(DEMO_DECISION_ID, {
      title: "Move product launch to December 30",
      description: "Move the product launch from December 15 to December 30 because engineering delivery is delayed.",
      category: "Product", department: "engineering",
    }, "2026-12-30", "Critical", "Approved", "2026-11-27T09:14:00Z"),
    mk("dec-pricing", {
      title: "Introduce usage-based pricing tier",
      description: "Add a usage-based pricing tier for SMB customers starting Q1.",
      category: "Pricing", department: "finance",
    }, "2027-01-15", "High", "Analyzed", "2026-11-25T14:02:00Z"),
    mk("dec-vendor", {
      title: "Consolidate cloud vendors",
      description: "Migrate secondary workloads from two cloud vendors to one primary provider.",
      category: "Vendor", department: "operations",
    }, "2027-02-01", "Medium", "Analyzed", "2026-11-22T10:40:00Z"),
    mk("dec-hiring", {
      title: "Pause backfill hiring in Support",
      description: "Freeze backfill hiring for Customer Support until headcount review.",
      category: "Staffing", department: "support",
    }, "2026-12-05", "Medium", "Reversed", "2026-11-18T16:20:00Z"),
  ];
  const statuses: ActionStatus[] = ["In Progress", "Pending", "Pending", "Needs Review", "Completed", "Pending", "In Progress"];
  const dues = ["2026-12-01", "2026-11-30", "2026-12-03", "2026-12-04", "2026-11-29", "2026-12-02", "2026-12-01"];
  const actions: Action[] = decisions.slice(0, 3).flatMap((d, di) =>
    suggestActions(d.analysis).slice(0, di === 0 ? 7 : 3).map((a, i) => ({
      id: `${d.id}-a${i}`, ...a, decisionId: d.id,
      status: di === 0 ? (statuses[i] ?? "Pending") : "Pending",
      due: di === 0 ? (dues[i] ?? "2026-12-05") : `2026-12-${String(8 + i + di * 3).padStart(2, "0")}`,
    })),
  );
  const ev = (id: string, kind: HistoryEvent["kind"], at: string, actor: string, decisionId: string, note: string): HistoryEvent => ({ id, kind, at, actor, decisionId, note });
  const history: HistoryEvent[] = [
    ev("h1", "created", "2026-11-27T09:14:00Z", "Priya Raman", DEMO_DECISION_ID, "Proposed launch move to Dec 30"),
    ev("h2", "analyzed", "2026-11-27T09:15:00Z", "Ripple OS (demo engine)", DEMO_DECISION_ID, "7 departments affected · 4 high/medium risks"),
    ev("h3", "approved", "2026-11-27T11:02:00Z", ORG.user.name, DEMO_DECISION_ID, "Approved with board briefing condition"),
    ev("h4", "assigned", "2026-11-27T11:05:00Z", ORG.user.name, DEMO_DECISION_ID, "7 actions assigned to department leads"),
    ev("h5", "created", "2026-11-25T14:02:00Z", "Elena Novak", "dec-pricing", "Proposed usage-based tier"),
    ev("h6", "analyzed", "2026-11-25T14:03:00Z", "Ripple OS (demo engine)", "dec-pricing", "Impact analysis completed"),
    ev("h7", "changed", "2026-11-24T08:30:00Z", "Dana Whitfield", "dec-vendor", "Migration date moved to Feb 1"),
    ev("h8", "reversed", "2026-11-20T17:45:00Z", ORG.user.name, "dec-hiring", "Reversed after ticket backlog review; 2 actions cancelled"),
  ];
  return { decisions, actions, history };
}

interface Store {
  decisions: Decision[];
  actions: Action[];
  history: HistoryEvent[];
  activeId: string;
  active: Decision;
  setActive: (id: string) => void;
  addDecision: (input: DecisionInput & { date: string; priority: Priority }) => string;
  approve: (id: string) => void;
  reverse: (id: string, keep: string[]) => void;
  setActionStatus: (id: string, status: ActionStatus) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);
const KEY = "ripple-os-v1";

export function RippleProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => ({ ...seed(), activeId: DEMO_DECISION_ID }));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState(JSON.parse(raw));
    } catch { /* ignore corrupt storage */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, loaded]);

  const log = (kind: HistoryEvent["kind"], decisionId: string, note: string, actor: string = ORG.user.name): HistoryEvent => ({
    id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind, at: new Date().toISOString(), actor, decisionId, note,
  });

  const addDecision = useCallback<Store["addDecision"]>((input) => {
    const now = new Date().toISOString();
    const id = `dec-${Date.now()}`;
    const d: Decision = {
      id, title: input.title, description: input.description, category: input.category, department: input.department,
      date: input.date, priority: input.priority, status: "Analyzed", createdAt: now, analysis: analyzeDecision(input, now),
    };
    setState((s) => ({
      ...s, activeId: id, decisions: [d, ...s.decisions],
      history: [log("analyzed", id, `${d.analysis.impacts.length} departments affected`, "Ripple OS (demo engine)"), log("created", id, d.title), ...s.history],
    }));
    return id;
  }, []);

  const approve = useCallback((id: string) => {
    setState((s) => {
      const d = s.decisions.find((x) => x.id === id);
      if (!d || d.status === "Approved") return s;
      const existing = new Set(s.actions.filter((a) => a.decisionId === id).map((a) => a.title));
      const base = new Date();
      const newActions: Action[] = suggestActions(d.analysis).filter((a) => !existing.has(a.title)).map((a, i) => ({
        id: `${id}-a${Date.now()}-${i}`, ...a, decisionId: id, status: "Pending",
        due: new Date(base.getTime() + (3 + i) * 86400000).toISOString().slice(0, 10),
      }));
      return {
        ...s,
        decisions: s.decisions.map((x) => (x.id === id ? { ...x, status: "Approved" } : x)),
        actions: [...newActions, ...s.actions],
        history: [log("assigned", id, `${newActions.length} actions assigned to stakeholders`), log("approved", id, "Decision approved"), ...s.history],
      };
    });
  }, []);

  const reverse = useCallback((id: string, keep: string[]) => {
    setState((s) => {
      const keepSet = new Set(keep);
      let review = 0;
      const actions = s.actions.map((a) => {
        if (a.decisionId !== id || keepSet.has(a.id)) return a;
        review++;
        return { ...a, status: "Needs Review" as const };
      });
      return {
        ...s, actions,
        decisions: s.decisions.map((x) => (x.id === id ? { ...x, status: "Reversed" } : x)),
        history: [log("reversed", id, `Decision reversed · ${review} actions flagged for review/recovery`), ...s.history],
      };
    });
  }, []);

  const setActionStatus = useCallback((aid: string, status: ActionStatus) => {
    setState((s) => {
      const a = s.actions.find((x) => x.id === aid);
      return {
        ...s,
        actions: s.actions.map((x) => (x.id === aid ? { ...x, status } : x)),
        history: a ? [log("changed", a.decisionId, `Action "${a.title}" → ${status}`), ...s.history] : s.history,
      };
    });
  }, []);

  const value = useMemo<Store>(() => {
    const active = state.decisions.find((d) => d.id === state.activeId) ?? state.decisions[0]!;
    return {
      ...state, active,
      setActive: (id) => setState((s) => ({ ...s, activeId: id })),
      addDecision, approve, reverse, setActionStatus,
      reset: () => setState({ ...seed(), activeId: DEMO_DECISION_ID }),
    };
  }, [state, addDecision, approve, reverse, setActionStatus]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRipple(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useRipple must be inside RippleProvider");
  return v;
}

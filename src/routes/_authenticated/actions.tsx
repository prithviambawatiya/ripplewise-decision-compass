import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Eye, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { DemoBadge, EmptyState, PageHeader, Panel, PriorityLabel, StatusPill, fmtDate } from "@/components/ripple/ui";
import { useRipple } from "@/lib/ripple/store";
import { DEPARTMENTS, ORG } from "@/lib/ripple/org";
import type { ActionStatus } from "@/lib/ripple/types";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/actions")({
  head: () => ({
    meta: [
      { title: "Action Center — Ripple OS" },
      { name: "description", content: "Accountable, need-to-know actions assigned to affected stakeholders." },
      { property: "og:title", content: "Action Center — Ripple OS" },
      { property: "og:description", content: "Coordinated execution, not indiscriminate broadcasts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Actions,
});

const STATUSES: ActionStatus[] = ["Pending", "In Progress", "Completed", "Needs Review"];
const sel = "h-9 rounded-md border border-input bg-card px-2 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function Actions() {
  const { actions, decisions, setActionStatus, busy, profile } = useRipple();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"All" | ActionStatus>("All");
  const [dept, setDept] = useState("All");
  const [viewer, setViewer] = useState("admin");

  const viewerDept = DEPARTMENTS.find((d) => d.id === viewer);
  const visible = useMemo(() => actions.filter((a) =>
    (!viewerDept || a.department === viewerDept.name) &&
    (status === "All" || a.status === status) &&
    (dept === "All" || a.department === dept) &&
    (q === "" || `${a.title} ${a.owner} ${a.department}`.toLowerCase().includes(q.toLowerCase())),
  ), [actions, viewerDept, status, dept, q]);
  const scoped = viewerDept ? actions.filter((a) => a.department === viewerDept.name) : actions;
  const counts = STATUSES.map((s) => ({ s, n: scoped.filter((a) => a.status === s).length }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Action Center" title="Coordinated, accountable execution"
        subtitle="Private account actions · department filters are illustrative, not access permissions."
        actions={<DemoBadge />} />

      <Panel>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div className="flex items-center gap-2 text-sm">
            <Eye className="size-4 text-secondary" />
            <span className="text-muted-foreground">Department preview</span>
            <select aria-label="Department preview" className={sel} value={viewer} onChange={(e) => { setViewer(e.target.value); setDept("All"); }}>
              <option value="admin">{profile.display_name || "Workspace member"} — all departments</option>
              {DEPARTMENTS.filter((d) => d.id !== "management").map((d) => <option key={d.id} value={d.id}>{d.lead} — {d.name} lead</option>)}
            </select>
          </div>
          <p className="text-xs text-muted-foreground">
            {viewerDept ? `Filtered: ${actions.length - scoped.length} actions from other teams are hidden.` : "All departments in your private account."}
          </p>
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {counts.map(({ s, n }) => (
          <button key={s} onClick={() => setStatus(status === s ? "All" : s)}
            className={`panel p-4 text-left transition-colors hover:border-primary/40 ${status === s ? "border-primary" : ""}`}>
            <StatusPill s={s} /><div className="mt-2 text-2xl font-semibold">{n}</div>
          </button>
        ))}
      </div>

      <Panel>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input aria-label="Search actions" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search actions or owners" className="h-9 bg-card pl-8" />
          </div>
          <select aria-label="Filter status" className={sel} value={status} onChange={(e) => setStatus(e.target.value as "All" | ActionStatus)}>
            <option>All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {!viewerDept && (
            <select aria-label="Filter department" className={sel} value={dept} onChange={(e) => setDept(e.target.value)}>
              <option>All</option>{DEPARTMENTS.map((d) => <option key={d.id}>{d.name}</option>)}
            </select>
          )}
        </div>

        {visible.length === 0 ? (
          <EmptyState title="No actions match" body="Try clearing filters, or approve a decision to generate actions."
            action={<Button variant="outline" size="sm" onClick={() => { setQ(""); setStatus("All"); setDept("All"); }}>Clear filters</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead><tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="py-2 font-medium">Action</th><th className="font-medium">Department</th><th className="font-medium">Owner</th>
                <th className="font-medium">Priority</th><th className="font-medium">Due</th><th className="font-medium">Linked decision</th><th className="font-medium">Status</th>
              </tr></thead>
              <tbody>
                {visible.map((a) => (
                  <tr key={a.id} className="border-b border-border/60 transition-colors last:border-0 hover:bg-accent/30">
                    <td className="max-w-xs py-3 pr-3"><div className="font-medium">{a.title}</div><div className="truncate text-[11px] text-muted-foreground">{a.detail}</div></td>
                    <td className="text-muted-foreground">{a.department}</td>
                    <td>{a.owner}</td>
                    <td><PriorityLabel p={a.priority} /></td>
                    <td className="font-mono text-xs text-muted-foreground">{fmtDate(a.due)}</td>
                    <td className="max-w-44 truncate pr-3 text-xs text-muted-foreground">{decisions.find((d) => d.id === a.decisionId)?.title ?? "—"}</td>
                    <td>
                      <select aria-label={`Status for ${a.title}`} value={a.status} className={`${sel} h-8 text-xs`}
                        disabled={busy} onChange={async (e) => { const value = e.target.value as ActionStatus; if (await setActionStatus(a.id, value)) toast.success(`Status updated to ${value}`, { description: a.title }); }}>
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

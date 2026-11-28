import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, FilePlus2, GitBranch, ListChecks, PencilLine, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { DemoBadge, EmptyState, PageHeader, Panel, StatusPill, fmtTime } from "@/components/ripple/ui";
import { useRipple } from "@/lib/ripple/store";
import type { Action, HistoryKind } from "@/lib/ripple/types";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: "Decision History — Ripple OS" },
      { name: "description", content: "Audit timeline of decisions, approvals, changes and reversals." },
      { property: "og:title", content: "Decision History — Ripple OS" },
      { property: "og:description", content: "Every decision, auditable and reversible." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

const kindMeta: Record<HistoryKind, { label: string; Icon: typeof Sparkles; cls: string }> = {
  created: { label: "Decision created", Icon: FilePlus2, cls: "text-foreground" },
  analyzed: { label: "Analysis completed", Icon: Sparkles, cls: "text-primary" },
  approved: { label: "Decision approved", Icon: CheckCircle2, cls: "text-success" },
  assigned: { label: "Actions assigned", Icon: ListChecks, cls: "text-secondary" },
  changed: { label: "Decision changed", Icon: PencilLine, cls: "text-warning" },
  reversed: { label: "Decision reversed", Icon: Undo2, cls: "text-danger" },
};

function recovery(a: Action) {
  if (a.status === "Completed") return { label: "Recovery needed", cls: "text-danger" };
  if (a.status === "In Progress") return { label: "Review & likely cancel", cls: "text-warning" };
  return { label: "Cancel", cls: "text-muted-foreground" };
}

function HistoryPage() {
  const { history, decisions, actions, reverse, busy } = useRipple();
  const [filter, setFilter] = useState("All");
  const [reversing, setReversing] = useState<string | null>(null);
  const [keep, setKeep] = useState<string[]>([]);
  const list = history.filter((h) => filter === "All" || h.decisionId === filter);
  const target = decisions.find((d) => d.id === reversing);
  const linked = actions.filter((a) => a.decisionId === reversing);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Decision History" title="Audit trail" subtitle="Every decision, approval, change and reversal — with actors and timestamps." actions={<DemoBadge />} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Timeline" right={
          <select aria-label="Filter by decision" value={filter} onChange={(e) => setFilter(e.target.value)} className="h-8 max-w-52 rounded-md border border-input bg-card px-2 text-xs">
            <option value="All">All decisions</option>{decisions.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
          </select>}>
          {list.length === 0 ? <EmptyState title="No events" body="No history for this decision yet." /> : (
            <ol className="relative space-y-5 border-l border-border pl-6">
              {list.map((h) => {
                const m = kindMeta[h.kind];
                return (
                  <li key={h.id} className="relative">
                    <span className="absolute -left-[37px] grid size-6 place-items-center rounded-full border border-border bg-card"><m.Icon className={`size-3 ${m.cls}`} /></span>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                      <div className="min-w-0">
                        <div className={`text-sm font-medium ${m.cls}`}>{m.label}</div>
                        <div className="text-sm text-foreground/90">{h.note}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground"><GitBranch className="size-3" />{decisions.find((d) => d.id === h.decisionId)?.title ?? "—"} · by {h.actor}</div>
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground">{fmtTime(h.at)}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>

        <Panel title="Decisions" subtitle="Reverse an approved decision">
          <ul className="space-y-2">
            {decisions.map((d) => (
              <li key={d.id} className="rounded-md border border-border bg-background/40 p-3">
                <div className="text-sm font-medium">{d.title}</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className={`text-[11px] ${d.status === "Reversed" ? "text-danger" : d.status === "Approved" ? "text-success" : "text-muted-foreground"}`}>{d.status}</span>
                  {d.status === "Approved" && (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setReversing(d.id); setKeep([]); }}><Undo2 className="size-3" />Reverse</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Dialog open={!!reversing} onOpenChange={(o) => !o && setReversing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Reverse “{target?.title}”</DialogTitle>
            <DialogDescription>Ripple OS identified {linked.length} linked actions. Unchecked actions are flagged “Needs Review” for review; no emails are sent.</DialogDescription>
          </DialogHeader>
          <ul className="max-h-80 space-y-2 overflow-auto">
            {linked.map((a) => {
              const r = recovery(a);
              return (
                <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-border p-3">
                  <Checkbox id={`k-${a.id}`} checked={keep.includes(a.id)} onCheckedChange={(c) => setKeep((k) => (c ? [...k, a.id] : k.filter((x) => x !== a.id)))} />
                  <label htmlFor={`k-${a.id}`} className="min-w-0">
                    <div className="truncate text-sm">{a.title}</div>
                    <div className="text-[11px] text-muted-foreground">{a.department} · {a.owner} · <span className={r.cls}>{r.label}</span></div>
                  </label>
                  <StatusPill s={a.status} />
                </li>
              );
            })}
          </ul>
          <p className="text-[11px] text-muted-foreground">Tick an action to keep it active despite the reversal.</p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setReversing(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={async () => { if (!reversing) return; if (await reverse(reversing, keep)) { toast.success("Decision reversed", { description: `${linked.length - keep.length} actions flagged for review or recovery.` }); setReversing(null); } }}>
              Confirm reversal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

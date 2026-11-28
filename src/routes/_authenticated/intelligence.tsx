import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, ListChecks, Network, Undo2 } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfidenceBar, DemoBadge, EvidenceBadge, PageHeader, Panel, SeverityBadge, evidenceMeta, fmtDate } from "@/components/ripple/ui";
import { DecisionPicker } from "@/components/ripple/decision-picker";
import { useRipple } from "@/lib/ripple/store";
import { deptName } from "@/lib/ripple/org";
import type { EvidenceKind } from "@/lib/ripple/types";

export const Route = createFileRoute("/_authenticated/intelligence")({
  head: () => ({
    meta: [
      { title: "Intelligence Center — Ripple OS" },
      { name: "description", content: "Per-department impact, evidence, confidence and uncertainty for each decision." },
      { property: "og:title", content: "Intelligence Center — Ripple OS" },
      { property: "og:description", content: "Evidence vs. assumption, for every affected team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Intelligence,
});

const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, color: "var(--foreground)" };

function Intelligence() {
  const { active, approve, actions, busy } = useRipple();
  const a = active.analysis;
  const sevData = (["high", "medium", "low"] as const).map((s) => ({ name: s, value: a.impacts.filter((i) => i.severity === s).length }));
  const sevColor = { high: "var(--danger)", medium: "var(--warning)", low: "var(--info)" };
  const evCount = (k: EvidenceKind) => a.impacts.reduce((n, i) => n + i.evidence.filter((e) => e.kind === k).length, 0);
  const totalEv = evCount("verified") + evCount("inferred") + evCount("unknown");
  const linked = actions.filter((x) => x.decisionId === active.id).length;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Intelligence Center" title={active.title} subtitle={active.description}
        actions={<><DemoBadge>Demo analysis · deterministic engine</DemoBadge><DecisionPicker /></>} />

      <Panel>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>Status <b className="ml-1 text-foreground">{active.status}</b></span>
            <span>Origin <b className="ml-1 text-foreground">{deptName(active.department)}</b></span>
            <span>Implementation <b className="ml-1 text-foreground">{fmtDate(active.date)}</b></span>
            <span>Priority <b className="ml-1 text-foreground">{active.priority}</b></span>
            <span>Linked actions <b className="ml-1 text-foreground">{linked}</b></span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm"><Link to="/map"><Network className="size-4" />Ripple Map</Link></Button>
            {active.status === "Analyzed" && (
              <Button size="sm" disabled={busy} onClick={async () => { if (await approve(active.id)) toast.success("Decision approved", { description: "Actions saved for illustrative stakeholders. No emails sent." }); }}>
                <CheckCircle2 className="size-4" />Approve & assign actions
              </Button>
            )}
            {active.status === "Approved" && (
              <Button asChild size="sm" variant="secondary"><Link to="/actions"><ListChecks className="size-4" />View actions</Link></Button>
            )}
            {active.status !== "Reversed" && (
              <Button asChild size="sm" variant="ghost"><Link to="/history"><Undo2 className="size-4" />Reverse…</Link></Button>
            )}
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Impact distribution" subtitle={`${a.impacts.length} departments`}>
          <div className="relative h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sevData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={76} paddingAngle={3} stroke="none">
                  {sevData.map((d) => <Cell key={d.name} fill={sevColor[d.name]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div><div className="text-2xl font-semibold">{a.impacts.length}</div><div className="text-[10px] uppercase tracking-wider text-muted-foreground">affected</div></div>
            </div>
          </div>
          <div className="mt-2 flex justify-center gap-4 text-[11px] capitalize text-muted-foreground">
            {sevData.map((d) => <span key={d.name} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: sevColor[d.name] }} />{d.name} {d.value}</span>)}
          </div>
        </Panel>

        <Panel title="Evidence vs. Assumption" subtitle="How much of this analysis is grounded">
          <div className="mb-4 flex h-2 overflow-hidden rounded-full bg-muted">
            <div className="bg-success" style={{ width: `${(evCount("verified") / Math.max(totalEv, 1)) * 100}%` }} />
            <div className="bg-primary" style={{ width: `${(evCount("inferred") / Math.max(totalEv, 1)) * 100}%` }} />
            <div className="bg-warning" style={{ width: `${(evCount("unknown") / Math.max(totalEv, 1)) * 100}%` }} />
          </div>
          <ul className="space-y-3">
            {(["verified", "inferred", "unknown"] as EvidenceKind[]).map((k) => {
              const m = evidenceMeta[k];
              return (
                <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <span className="flex items-center gap-2 text-sm"><m.Icon className={`size-4 ${m.cls.split(" ").find((c) => c.startsWith("text-"))}`} />{k === "verified" ? "VERIFIED EVIDENCE" : k === "inferred" ? "INFERRED IMPACT" : "UNKNOWN / REQUIRES VALIDATION"}</span>
                  <span className="font-mono text-sm">{evCount(k)}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[11px] text-muted-foreground">Inferred items are model-style reasoning over demo data, never organizational fact.</p>
        </Panel>

        <Panel title="Missing information" subtitle="Validate before approval">
          {a.missingInfo.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open unknowns for this decision.</p>
          ) : (
            <ul className="space-y-2">
              {a.missingInfo.map((m) => (
                <li key={m} className="flex gap-2 rounded-md border border-warning/30 bg-warning/5 p-2.5 text-xs">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-warning" /><span>{m}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Risk analysis" subtitle="Likelihood × impact (1–5 scale, estimated)">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="py-2 font-medium">Risk</th><th className="font-medium">Department</th><th className="font-medium">Likelihood</th><th className="font-medium">Impact</th><th className="font-medium">Score</th><th className="font-medium">Mitigation</th>
            </tr></thead>
            <tbody>
              {a.risks.map((r) => {
                const score = r.likelihood * r.impact;
                return (
                  <tr key={r.id} className="border-b border-border/60 last:border-0">
                    <td className="py-2.5 pr-3">{r.title}</td><td className="text-muted-foreground">{r.department}</td>
                    <td className="font-mono">{r.likelihood}</td><td className="font-mono">{r.impact}</td>
                    <td><span className={`font-mono ${score >= 16 ? "text-danger" : score >= 9 ? "text-warning" : "text-info"}`}>{score}</span></td>
                    <td className="max-w-xs pl-3 text-xs text-muted-foreground">{r.mitigation}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {a.impacts.map((i) => (
          <article key={i.id} className="panel p-5 transition-colors hover:border-primary/30">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div className="min-w-0">
                <h3 className="truncate font-medium">{i.name}</h3>
                <p className="mt-0.5 text-xs capitalize text-muted-foreground">{i.relation} impact · {i.stakeholders.join(", ")}</p>
              </div>
              <SeverityBadge severity={i.severity} />
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">Confidence <ConfidenceBar value={i.confidence} /></div>
            <p className="mt-3 text-sm text-foreground/90">{i.summary}</p>
            <div className="mt-4 space-y-2">
              {i.evidence.map((e) => (
                <div key={e.text} className="grid gap-1.5 rounded-md border border-border bg-background/40 p-2.5 text-xs sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start sm:gap-3">
                  <EvidenceBadge kind={e.kind} />
                  <span>{e.text}{e.source && <span className="text-muted-foreground"> — {e.source}</span>}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <h4 className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Operational consequences</h4>
                <ul className="space-y-1 text-xs">{i.consequences.map((c) => <li key={c} className="flex gap-1.5"><span className="text-primary">›</span>{c}</li>)}</ul>
              </div>
              <div>
                <h4 className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Uncertainty</h4>
                <p className="text-xs text-muted-foreground">{i.uncertainty}</p>
              </div>
            </div>
            <div className="mt-4 rounded-md border border-secondary/30 bg-secondary/5 px-3 py-2 text-xs">
              <span className="font-medium text-secondary">Recommended next step: </span>{i.nextStep}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

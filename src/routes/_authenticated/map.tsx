import { createFileRoute, Link } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { ArrowDownRight, ArrowUpLeft, MousePointerClick } from "lucide-react";
import { ConfidenceBar, DemoBadge, EvidenceBadge, PageHeader, SeverityBadge } from "@/components/ripple/ui";
import { DecisionPicker } from "@/components/ripple/decision-picker";
import { useRipple } from "@/lib/ripple/store";
import { deptName } from "@/lib/ripple/org";
import { Button } from "@/components/ui/button";

const RippleGraph = lazy(() => import("@/components/ripple/ripple-graph"));

export const Route = createFileRoute("/_authenticated/map")({
  head: () => ({
    meta: [
      { title: "Ripple Map — Ripple OS" },
      { name: "description", content: "Interactive dependency graph showing how a decision propagates across departments." },
      { property: "og:title", content: "Ripple Map — Ripple OS" },
      { property: "og:description", content: "See who and what will be affected next." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MapPage,
});

function GraphFallback() {
  return <div className="grid h-full place-items-center text-sm text-muted-foreground">Rendering dependency network…</div>;
}

function MapPage() {
  const { active } = useRipple();
  const [selected, setSelected] = useState<string | null>(null);
  const a = active.analysis;
  const imp = a.impacts.find((i) => i.id === selected);
  const upstream = a.edges.filter((e) => e.to === selected);
  const downstream = a.edges.filter((e) => e.from === selected);

  return (
    <div>
      <PageHeader eyebrow="Ripple Map" title="Organizational dependency network"
        subtitle="Click a department to trace its upstream causes and downstream consequences."
        actions={<><DemoBadge /><DecisionPicker /></>} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="panel relative h-[640px] overflow-hidden p-0">
          <ClientOnly fallback={<GraphFallback />}>
            <Suspense fallback={<GraphFallback />}>
              <RippleGraph key={active.id} analysis={a} selected={selected} onSelect={setSelected} />
            </Suspense>
          </ClientOnly>
          <div className="pointer-events-none absolute right-3 top-3 space-y-1.5 rounded-md border border-border bg-card/90 p-3 text-[11px] text-muted-foreground backdrop-blur">
            <div className="flex items-center gap-2"><span className="size-2 rounded-full bg-danger" />High impact</div>
            <div className="flex items-center gap-2"><span className="size-2 rounded-full bg-warning" />Medium impact</div>
            <div className="flex items-center gap-2"><span className="size-2 rounded-full bg-info" />Low impact</div>
            <div className="flex items-center gap-2"><span className="w-4 border-t border-dashed border-muted-foreground" />Unverified relationship</div>
            <div className="flex items-center gap-2"><span className="w-4 border-t border-muted-foreground" />Verified relationship</div>
          </div>
        </div>

        <aside className="panel h-fit p-5" aria-label="Department details">
          {!imp ? (
            <div className="py-10 text-center">
              <MousePointerClick className="mx-auto size-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">Select a department</p>
              <p className="mt-1 text-xs text-muted-foreground">{a.impacts.length} departments affected · {a.edges.filter((e) => !e.verified).length} unverified links</p>
              <ul className="mt-6 space-y-1.5 text-left">
                {a.impacts.map((i) => (
                  <li key={i.id}>
                    <button onClick={() => setSelected(i.id)} className="flex w-full items-center justify-between rounded-md border border-border bg-background/40 px-3 py-2 text-sm transition-colors hover:border-primary/50">
                      {i.name}<SeverityBadge severity={i.severity} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-medium">{imp.name}</h2>
                  <SeverityBadge severity={imp.severity} />
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="capitalize">{imp.relation} impact</span><ConfidenceBar value={imp.confidence} />
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{imp.summary}</p>
              </div>
              <div>
                <h3 className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Upstream</h3>
                {upstream.map((e) => (
                  <div key={e.from + e.to} className="mb-1.5 flex items-start gap-2 text-xs">
                    <ArrowUpLeft className="mt-0.5 size-3.5 shrink-0 text-secondary" />
                    <span><b className="font-medium text-foreground">{e.from === "decision" ? "Decision" : deptName(e.from)}</b> <span className="text-muted-foreground">— {e.label}{!e.verified && " (unverified)"}</span></span>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Downstream</h3>
                {downstream.length === 0 && <p className="text-xs text-muted-foreground">No downstream dependencies found.</p>}
                {downstream.map((e) => (
                  <div key={e.from + e.to} className="mb-1.5 flex items-start gap-2 text-xs">
                    <ArrowDownRight className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    <span><b className="font-medium text-foreground">{deptName(e.to)}</b> <span className="text-muted-foreground">— {e.label}{!e.verified && " (unverified)"}</span></span>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Evidence</h3>
                <ul className="space-y-2">
                  {imp.evidence.map((ev) => (
                    <li key={ev.text} className="rounded-md border border-border bg-background/40 p-2.5 text-xs">
                      <EvidenceBadge kind={ev.kind} />
                      <p className="mt-1.5 text-foreground/90">{ev.text}</p>
                      {ev.source && <p className="mt-1 text-[11px] text-muted-foreground">Source: {ev.source}</p>}
                    </li>
                  ))}
                </ul>
              </div>
              <Button asChild variant="outline" className="w-full"><Link to="/intelligence">Full intelligence report</Link></Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

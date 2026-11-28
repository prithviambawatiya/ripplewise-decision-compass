import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DemoBadge, PageHeader, Panel, SeverityBadge } from "@/components/ripple/ui";
import { analyzeDecision } from "@/lib/ripple/engine";
import { DEPARTMENTS } from "@/lib/ripple/org";

export const Route = createFileRoute("/_authenticated/simulation")({
  head: () => ({
    meta: [
      { title: "What-If Simulation — Ripple OS" },
      { name: "description", content: "Compare the downstream impact of two alternative decisions side by side." },
      { property: "og:title", content: "What-If Simulation — Ripple OS" },
      { property: "og:description", content: "Compare two futures before you commit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Simulation,
});

const score = { high: 3, medium: 2, low: 1 } as const;
const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, color: "var(--foreground)" };

function Simulation() {
  const [a, setA] = useState("Keep the product launch on December 15 and ship with the current engineering scope.");
  const [b, setB] = useState("Move the product launch to December 30 because engineering delivery is delayed.");
  const [run, setRun] = useState({ a, b });

  const res = useMemo(() => {
    const mk = (t: string) => analyzeDecision({ title: t, description: t, category: "Product", department: "engineering" }, "2026-11-28T00:00:00Z");
    return { A: mk(run.a), B: mk(run.b) };
  }, [run]);

  const chart = DEPARTMENTS.map((d) => ({
    name: d.name.replace("Customer ", ""),
    A: (() => { const i = res.A.impacts.find((x) => x.id === d.id); return i ? score[i.severity] : 0; })(),
    B: (() => { const i = res.B.impacts.find((x) => x.id === d.id); return i ? score[i.severity] : 0; })(),
  }));

  const metrics = (an: typeof res.A) => [
    { k: "Affected departments", v: an.impacts.length },
    { k: "High-impact departments", v: an.impacts.filter((i) => i.severity === "high").length },
    { k: "Operational risks", v: an.risks.length },
    { k: "Dependencies", v: an.edges.length },
    { k: "Required actions", v: an.impacts.length },
    { k: "Uncertainties", v: an.missingInfo.length + an.impacts.filter((i) => i.confidence < 65).length },
  ];
  const mA = metrics(res.A), mB = metrics(res.B);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="What-If Simulation" title="Compare two futures before you commit"
        subtitle="Predictions are estimates from the demo engine over synthetic Nexus Technologies data."
        actions={<DemoBadge>Estimates · demo data</DemoBadge>} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {([["A", a, setA, "border-primary/40"], ["B", b, setB, "border-secondary/40"]] as const).map(([k, v, set, cls]) => (
          <Panel key={k} className={cls}>
            <label htmlFor={`sc-${k}`} className={`mb-2 block font-mono text-[11px] uppercase tracking-wider ${k === "A" ? "text-primary" : "text-secondary"}`}>Scenario {k}</label>
            <Textarea id={`sc-${k}`} value={v} onChange={(e) => set(e.target.value)} className="min-h-24 bg-background/60" />
          </Panel>
        ))}
      </div>
      <div className="flex justify-end"><Button onClick={() => setRun({ a, b })}><GitCompareArrows className="size-4" />Run comparison</Button></div>

      <Panel title="Impact by department" subtitle="Severity score: 3 high · 2 medium · 1 low · 0 not affected">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{ left: -20 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} domain={[0, 3]} ticks={[0, 1, 2, 3]} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--accent)" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="A" name="Scenario A" fill="var(--primary)" radius={[3, 3, 0, 0]} barSize={14} />
              <Bar dataKey="B" name="Scenario B" fill="var(--secondary)" radius={[3, 3, 0, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {mA.map((m, i) => {
          const vb = mB[i]?.v ?? 0;
          return (
            <div key={m.k} className="panel p-4">
              <div className="text-[11px] text-muted-foreground">{m.k}</div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-xl font-semibold text-primary">{m.v}</span>
                <span className="text-xs text-muted-foreground">vs</span>
                <span className="text-xl font-semibold text-secondary">{vb}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(["A", "B"] as const).map((k) => (
          <Panel key={k} title={`Scenario ${k} · ${res[k].nodeLabel}`} subtitle="Top risks and required actions">
            <ul className="space-y-2">
              {res[k].impacts.slice().sort((x, y) => score[y.severity] - score[x.severity]).slice(0, 5).map((i) => (
                <li key={i.id} className="rounded-md border border-border bg-background/40 p-3">
                  <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">{i.name}</span><SeverityBadge severity={i.severity} /></div>
                  <p className="mt-1 text-xs text-muted-foreground">{i.summary}</p>
                  <p className="mt-1.5 text-xs"><span className="text-secondary">Action:</span> {i.nextStep}</p>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </div>
  );
}

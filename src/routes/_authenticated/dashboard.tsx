import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, ArrowUpRight, ListChecks, Plus, Users, Activity, Layers } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import { Button } from "@/components/ui/button";
import { DemoBadge, Panel, PriorityLabel, SeverityBadge, StatusPill, fmtDate, fmtTime } from "@/components/ripple/ui";
import { useRipple } from "@/lib/ripple/store";
import { DEPARTMENTS } from "@/lib/ripple/org";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Command Center — Ripple OS" },
      { name: "description", content: "Executive overview of decision impact, risks and pending actions across Nexus Technologies." },
      { property: "og:title", content: "Command Center — Ripple OS" },
      { property: "og:description", content: "One Decision. Every Consequence. Understood." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommandCenter,
});

const STATS = [
  { label: "Total Decisions", value: "128", delta: "+14 this month", icon: Layers, tone: "text-primary" },
  { label: "Affected Stakeholders", value: "342", delta: "across 7 departments", icon: Users, tone: "text-secondary" },
  { label: "Active Risks", value: "12", delta: "4 high severity", icon: AlertTriangle, tone: "text-danger" },
  { label: "Pending Actions", value: "27", delta: "9 due this week", icon: ListChecks, tone: "text-warning" },
];

const TREND = [
  { w: "W40", impact: 32, resolved: 20 }, { w: "W41", impact: 41, resolved: 28 }, { w: "W42", impact: 38, resolved: 33 },
  { w: "W43", impact: 52, resolved: 36 }, { w: "W44", impact: 47, resolved: 41 }, { w: "W45", impact: 61, resolved: 45 },
  { w: "W46", impact: 58, resolved: 52 }, { w: "W47", impact: 72, resolved: 55 },
];

const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, color: "var(--foreground)" };

function CommandCenter() {
  const { decisions, actions, history, active, setActive, profile } = useRipple();
  const stats = STATS.map((s, i) => ({ ...s, value: String([decisions.length, new Set(decisions.flatMap(d => d.analysis.impacts.flatMap(i => i.stakeholders))).size, decisions.filter(d => d.status !== "Reversed").reduce((n,d) => n+d.analysis.risks.length,0), actions.filter(a => a.status !== "Completed").length][i] ?? 0), delta: ["Saved decisions", "Illustrative stakeholders", "Estimated risks", "Open actions"][i] }));
  const deptData = DEPARTMENTS.map((d) => {
    const score = decisions.reduce((sum, dec) => {
      const i = dec.analysis.impacts.find((x) => x.id === d.id);
      return sum + (i ? (i.severity === "high" ? 3 : i.severity === "medium" ? 2 : 1) : 0);
    }, 0);
    return { name: d.name.replace("Customer ", ""), score };
  });
  const maxScore = Math.max(...deptData.map((d) => d.score), 1);
  const risks = decisions.flatMap((d) => d.analysis.risks.map((r) => ({ ...r, decision: d }))).sort((a, b) => b.impact * b.likelihood - a.impact * a.likelihood).slice(0, 5);
  const pending = actions.filter((a) => a.status !== "Completed").slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:flex md:items-end md:justify-between">
        <div>
          <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-secondary">Command Center · {profile.organization || "Private workspace"}</div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">Welcome, {profile.display_name || "decision maker"}.</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Understand the impact behind every decision.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DemoBadge />
          <Button asChild><Link to="/studio"><Plus className="size-4" />New Decision</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} style={{ animationDelay: `${i * 60}ms` }}
            className="panel group p-5 transition-colors animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 hover:border-primary/40">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <s.icon className={`size-4 ${s.tone}`} />
            </div>
            <div className="mt-3 text-3xl font-semibold tracking-tight">{s.value}</div>
            <div className="mt-1 text-xs text-muted-foreground">{s.delta}</div>
          </div>
        ))}
      </div>

      {/* Featured decision */}
      <Panel className="relative overflow-hidden">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">Active decision</span>
              <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">{active.status}</span>
            </div>
            <h2 className="mt-2 text-lg font-medium">{active.title}</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{active.description}</p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span><b className="text-foreground">{active.analysis.impacts.length}</b> departments</span>
              <span><b className="text-danger">{active.analysis.impacts.filter((i) => i.severity === "high").length}</b> high impact</span>
              <span><b className="text-warning">{active.analysis.missingInfo.length}</b> unknowns to validate</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link to="/map">Open Ripple Map<ArrowUpRight className="size-4" /></Link></Button>
            <Button asChild variant="secondary"><Link to="/intelligence">Intelligence<ArrowRight className="size-4" /></Link></Button>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Organizational Impact Overview" subtitle="Stakeholder impacts raised vs. resolved per week · demo data" className="lg:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TREND} margin={{ left: -20, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--secondary)" stopOpacity={0.25} /><stop offset="100%" stopColor="var(--secondary)" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="w" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="impact" name="Impacts raised" stroke="var(--primary)" strokeWidth={2} fill="url(#gi)" />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="var(--secondary)" strokeWidth={2} fill="url(#gr)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Department Impact" subtitle="Weighted exposure across all decisions">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptData} layout="vertical" margin={{ left: 8, right: 8 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={84} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--accent)" }} />
                <Bar dataKey="score" name="Exposure" radius={[0, 3, 3, 0]} barSize={12}>
                  {deptData.map((d) => <Cell key={d.name} fill={d.score / maxScore > 0.75 ? "var(--danger)" : d.score / maxScore > 0.5 ? "var(--warning)" : "var(--secondary)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Recent Decisions" right={<Link to="/history" className="text-xs text-secondary hover:underline">View all</Link>}>
          <ol className="relative space-y-4 border-l border-border pl-4">
            {decisions.slice(0, 5).map((d) => (
              <li key={d.id} className="relative">
                <span className={`absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-background ${d.status === "Reversed" ? "bg-danger" : d.status === "Approved" ? "bg-success" : "bg-primary"}`} />
                <Link to="/intelligence" onClick={() => setActive(d.id)} className="block rounded transition-colors hover:text-primary">
                  <div className="text-sm font-medium">{d.title}</div>
                  <div className="text-[11px] text-muted-foreground">{d.status} · {fmtDate(d.createdAt)}</div>
                </Link>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Critical Risks" subtitle="Ranked by likelihood × impact">
          <ul className="space-y-2.5">
            {risks.map((r) => (
              <li key={`${r.decision.id}-${r.id}`} className="rounded-md border border-border bg-background/40 p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <span className="truncate text-sm">{r.title}</span>
                  <span className="font-mono text-xs text-danger">{r.likelihood * r.impact}</span>
                </div>
                <div className="mt-1 truncate text-[11px] text-muted-foreground">{r.department} · {r.decision.title}</div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Pending Actions" right={<Link to="/actions" className="text-xs text-secondary hover:underline">Action Center</Link>}>
          <ul className="space-y-2.5">
            {pending.map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border bg-background/40 p-3">
                <div className="min-w-0">
                  <div className="truncate text-sm">{a.title}</div>
                  <div className="text-[11px] text-muted-foreground">{a.department} · due {fmtDate(a.due)} · <PriorityLabel p={a.priority} /></div>
                </div>
                <StatusPill s={a.status} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent Organizational Activity" right={<Activity className="size-4 text-muted-foreground" />}>
        <ul className="divide-y divide-border">
          {history.slice(0, 6).map((h) => (
            <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm">
              <span className="min-w-0 truncate"><span className="text-foreground">{h.actor}</span> <span className="text-muted-foreground">— {h.note}</span></span>
              <span className="font-mono text-[11px] text-muted-foreground">{fmtTime(h.at)}</span>
            </li>
          ))}
        </ul>
        {active.analysis.impacts.some((i) => i.severity === "high") && (
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><SeverityBadge severity="high" /> High-impact departments need acknowledgement for the active decision.</div>
        )}
      </Panel>
    </div>
  );
}

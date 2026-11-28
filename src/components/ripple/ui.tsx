import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ActionStatus, EvidenceKind, Priority, Severity } from "@/lib/ripple/types";
import { CheckCircle2, CircleHelp, FlaskConical, Sparkles } from "lucide-react";

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 grid grid-cols-1 gap-4 md:flex md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-secondary">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, right, children, className }: { title?: string; subtitle?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("panel p-5", className)}>
      {(title || right) && (
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            {title && <h2 className="truncate text-sm font-medium text-foreground">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

const sevStyle: Record<Severity, string> = {
  high: "border-danger/30 bg-danger/10 text-danger",
  medium: "border-warning/30 bg-warning/10 text-warning",
  low: "border-info/30 bg-info/10 text-info",
};
export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider", sevStyle[severity])}>
      <span className="size-1.5 rounded-full bg-current" />
      {severity}
    </span>
  );
}

export const evidenceMeta: Record<EvidenceKind, { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
  verified: { label: "Verified evidence", cls: "border-success/30 bg-success/10 text-success", Icon: CheckCircle2 },
  inferred: { label: "Inferred impact", cls: "border-primary/30 bg-primary/10 text-primary", Icon: Sparkles },
  unknown: { label: "Requires validation", cls: "border-warning/30 bg-warning/10 text-warning", Icon: CircleHelp },
};
export function EvidenceBadge({ kind }: { kind: EvidenceKind }) {
  const m = evidenceMeta[kind];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide", m.cls)}>
      <m.Icon className="size-3" />
      {m.label}
    </span>
  );
}

export function DemoBadge({ children = "Illustrative demo data" }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[11px] text-muted-foreground">
      <FlaskConical className="size-3 text-secondary" />
      {children}
    </span>
  );
}

const prioStyle: Record<Priority, string> = {
  Critical: "text-danger", High: "text-warning", Medium: "text-secondary", Low: "text-muted-foreground",
};
export function PriorityLabel({ p }: { p: Priority }) {
  return <span className={cn("text-xs font-medium", prioStyle[p])}>{p}</span>;
}

const statusStyle: Record<ActionStatus, string> = {
  Pending: "border-border bg-muted text-muted-foreground",
  "In Progress": "border-info/30 bg-info/10 text-info",
  Completed: "border-success/30 bg-success/10 text-success",
  "Needs Review": "border-warning/30 bg-warning/10 text-warning",
};
export function StatusPill({ s }: { s: ActionStatus }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium", statusStyle[s])}>{s}</span>;
}

export function ConfidenceBar({ value }: { value: number }) {
  const tone = value >= 80 ? "bg-success" : value >= 60 ? "bg-secondary" : "bg-warning";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1 w-20 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${value}%` }} />
      </div>
      <span className="font-mono text-[11px] text-muted-foreground">{value}%</span>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-6 py-14 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
export function fmtTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
}

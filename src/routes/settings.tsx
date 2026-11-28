import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/ripple/ui";
import { useRipple } from "@/lib/ripple/store";
import { DEPARTMENTS, ORG } from "@/lib/ripple/org";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Ripple OS" },
      { name: "description", content: "Organization, analysis engine and demo data settings." },
      { property: "og:title", content: "Settings — Ripple OS" },
      { property: "og:description", content: "Configure Ripple OS for your organization." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { reset } = useRipple();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Settings" title="Workspace settings" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Profile">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Name</dt><dd>{ORG.user.name}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Role</dt><dd>{ORG.user.role}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Organization</dt><dd>{ORG.name}</dd></div>
          </dl>
        </Panel>
        <Panel title="Analysis engine">
          <p className="text-sm text-muted-foreground">Mode: <span className="text-foreground">Deterministic demo engine</span>. No live AI model is called; impacts come from Nexus Technologies' synthetic dependency graph and keyword rules, and every inference is labelled.</p>
        </Panel>
        <Panel title="Departments" className="lg:col-span-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {DEPARTMENTS.map((d) => (
              <div key={d.id} className="rounded-md border border-border bg-background/40 p-3">
                <div className="text-sm font-medium">{d.name}</div>
                <div className="text-xs text-muted-foreground">{d.lead} · {d.headcount} people</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Demo data">
          <p className="mb-3 text-sm text-muted-foreground">Restore the original Nexus Technologies scenario before a live demo.</p>
          <Button variant="outline" onClick={() => { reset(); toast.success("Demo data restored"); }}><RotateCcw className="size-4" />Reset demo data</Button>
        </Panel>
      </div>
    </div>
  );
}

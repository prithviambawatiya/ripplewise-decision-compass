import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DemoBadge, PageHeader, Panel } from "@/components/ripple/ui";
import { CATEGORIES, DEPARTMENTS } from "@/lib/ripple/org";
import { useRipple } from "@/lib/ripple/store";
import { decisionSchema } from "@/lib/ripple/schemas";
import type { Priority } from "@/lib/ripple/types";

export const Route = createFileRoute("/_authenticated/studio")({
  head: () => ({
    meta: [
      { title: "Decision Studio — Ripple OS" },
      { name: "description", content: "Describe a business decision and analyze its downstream impact." },
      { property: "og:title", content: "Decision Studio — Ripple OS" },
      { property: "og:description", content: "Describe a decision. See every consequence." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Studio,
});

const STEPS = [
  "Parsing decision intent",
  "Traversing organizational dependency graph",
  "Identifying direct & indirect stakeholders",
  "Separating verified evidence from inferences",
  "Scoring risk and confidence",
  "Drafting accountable actions",
];
const EXAMPLE = "Move the upcoming product launch from December 15 to December 30 due to delayed engineering delivery.";
const selectCls = "h-10 w-full rounded-md border border-input bg-background/60 px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function Studio() {
  const { addDecision } = useRipple();
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", description: "", category: "Product", department: "engineering", date: "2026-12-30", priority: "High" as Priority });
  const [step, setStep] = useState(-1);
  const [error, setError] = useState("");

  useEffect(() => {
    if (step < 0) return;
    if (step >= STEPS.length) {
      const title = form.title.trim() || form.description.trim().slice(0, 60);
      void addDecision({ ...form, title }).then((id) => {
        if (id) void navigate({ to: "/intelligence" });
        else setStep(-1);
      });
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), 520);
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.description.trim().length < 15) { setError("Describe the decision in at least a sentence so dependencies can be traced."); return; }
    const parsed = decisionSchema.safeParse({ ...form, title: form.title.trim() || form.description.trim().slice(0,60) });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your decision details."); return; }
    setError("");
    setStep(0);
  };

  const loadDemo = () => setForm({ title: "Move product launch to December 30", description: EXAMPLE, category: "Product", department: "engineering", date: "2026-12-30", priority: "Critical" });

  return (
    <div>
      <PageHeader eyebrow="Decision Studio" title="Model a decision before it ripples."
        subtitle="Describe what's changing. Ripple OS traces who and what is affected next."
        actions={<><DemoBadge>Demo analysis engine · no live AI</DemoBadge><Button type="button" variant="outline" onClick={loadDemo}><Wand2 className="size-4" />Load demo decision</Button></>} />

      <form onSubmit={submit} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">Decision title</Label>
              <Input id="title" maxLength={160} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Move product launch to December 30" className="h-10 bg-background/60" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc">Detailed description</Label>
              <Textarea id="desc" maxLength={5000} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder={EXAMPLE}
                className="min-h-48 resize-y bg-background/60 text-[15px] leading-relaxed" />
              {error && <p className="text-xs text-danger">{error}</p>}
            </div>
          </div>
        </Panel>
        <Panel title="Decision context">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cat">Decision category</Label>
              <select id="cat" className={selectCls} value={form.category} onChange={(e) => set("category", e.target.value)}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="dept">Originating department</Label>
              <select id="dept" className={selectCls} value={form.department} onChange={(e) => set("department", e.target.value)}>
                {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Proposed implementation date</Label>
              <Input id="date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className="h-10 bg-background/60" />
            </div>
            <div className="space-y-2">
              <Label>Decision priority</Label>
              <div className="grid grid-cols-4 gap-1 rounded-md border border-border bg-background/60 p-1">
                {(["Low", "Medium", "High", "Critical"] as Priority[]).map((p) => (
                  <button key={p} type="button" onClick={() => set("priority", p)}
                    className={`rounded px-1 py-1.5 text-xs transition-colors ${form.priority === p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{p}</button>
                ))}
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={step >= 0}>
              <Sparkles className="size-4" />Analyze Decision
            </Button>
            <p className="text-[11px] leading-relaxed text-muted-foreground">Results come from a deterministic demo engine over Nexus Technologies' synthetic dependency data. Inferences are labelled and never presented as verified facts.</p>
          </div>
        </Panel>
      </form>

      <AnimatePresence>
        {step >= 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-background/80 backdrop-blur-sm">
            <motion.div initial={{ y: 12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} className="panel w-[min(440px,92vw)] p-6" role="status" aria-label="Analyzing decision">
              <div className="mb-5 flex items-center gap-3">
                <div className="relative grid size-10 place-items-center">
                  <span className="absolute inset-0 animate-ping rounded-full border border-primary/40" />
                  <span className="size-3 rounded-full bg-primary" />
                </div>
                <div>
                  <div className="text-sm font-medium">Analyzing decision impact</div>
                  <div className="text-xs text-muted-foreground">Demo engine · synthetic org graph</div>
                </div>
              </div>
              <ul className="space-y-2.5">
                {STEPS.map((s, i) => (
                  <li key={s} className={`flex items-center gap-2.5 text-sm transition-colors ${i < step ? "text-foreground" : i === step ? "text-foreground" : "text-muted-foreground/50"}`}>
                    {i < step ? <Check className="size-4 text-success" /> : i === step ? <Loader2 className="size-4 animate-spin text-primary" /> : <span className="size-4 rounded-full border border-border" />}
                    {s}
                  </li>
                ))}
              </ul>
              <div className="mt-5 h-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-primary transition-all duration-500" style={{ width: `${(Math.min(step, STEPS.length) / STEPS.length) * 100}%` }} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, LogOut, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Panel } from "@/components/ripple/ui";
import { useRipple } from "@/lib/ripple/store";
import { useAccount } from "@/lib/ripple/auth";
import { profileSchema } from "@/lib/ripple/schemas";
import { saveProfile } from "@/lib/ripple/workspace.functions";
export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { title: "Settings — Ripple OS" }, { name: "description", content: "Manage your account profile and export saved workspace data." },
    { property: "og:title", content: "Settings — Ripple OS" }, { property: "og:description", content: "Private account and workspace settings." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: SettingsPage,
});
function SettingsPage() {
  const { profile, decisions, actions, history } = useRipple();
  const { user, signOut } = useAccount();
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const save = useServerFn(saveProfile);
  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true);
    try { await save({ data: profileSchema.parse(form) }); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); toast.success("Profile saved"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Profile could not be saved"); }
    finally { setSaving(false); }
  }
  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ profile, decisions, actions, history }, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = "ripple-workspace.json"; a.click(); URL.revokeObjectURL(url);
  }
  return <div className="space-y-6">
    <PageHeader eyebrow="Settings" title="Workspace settings" />
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Panel title="Profile"><form className="space-y-4" onSubmit={submit}>
        <div className="space-y-2"><Label htmlFor="display-name">Display name</Label><Input id="display-name" value={form.display_name} maxLength={100} onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))} /></div>
        <div className="space-y-2"><Label htmlFor="organization">Organization</Label><Input id="organization" value={form.organization} maxLength={120} onChange={e => setForm(f => ({ ...f, organization: e.target.value }))} /></div>
        <div className="break-all text-sm text-muted-foreground">{user?.email}</div>
        <Button type="submit" disabled={saving}><Save />{saving ? "Saving…" : "Save profile"}</Button>
      </form></Panel>
      <Panel title="Account privacy"><p className="text-sm text-muted-foreground">Decisions, actions and history are private to your account. An organization name does not grant access to other accounts.</p><Button className="mt-5" variant="outline" onClick={() => void signOut().catch(() => toast.error("Sign-out failed. Please try again."))}><LogOut />Sign out</Button></Panel>
      <Panel title="Analysis engine"><p className="text-sm text-muted-foreground">Illustrative deterministic analysis over Nexus Technologies’ synthetic dependencies. No live AI model or organizational system is connected. Stakeholder names and evidence are illustrative; no notification emails are sent.</p></Panel>
      <Panel title="Workspace data"><p className="mb-4 text-sm text-muted-foreground">{decisions.length} decisions · {actions.length} actions · {history.length} history events</p><Button variant="outline" onClick={exportData}><Download />Export workspace</Button></Panel>
    </div>
  </div>;
}

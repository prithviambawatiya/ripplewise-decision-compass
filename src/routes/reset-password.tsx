import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/lib/ripple/auth";
import { passwordSchema } from "@/lib/ripple/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset password — Ripple OS" }, { name: "description", content: "Set a new password using your Ripple OS recovery link." },
    { property: "og:title", content: "Reset password — Ripple OS" }, { property: "og:description", content: "Recover access to your private workspace." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: ResetPassword,
});
function ResetPassword() {
  const { user, loading } = useAccount();
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setRecovery(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery"); }, []);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError("");
    if (!recovery || !user) { setError("Open a valid password reset link from your email."); return; }
    if (!passwordSchema.safeParse(password).success) { setError("Use at least 12 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message); else setDone(true);
  }
  return <main className="flex min-h-screen items-center justify-center px-5 py-12"><div className="w-full max-w-sm">
    <h1 className="text-2xl font-semibold">{done ? "Password updated" : "Set a new password"}</h1>
    {done ? <Button asChild className="mt-6"><Link to="/dashboard">Open workspace</Link></Button> : <form className="mt-6 space-y-4" onSubmit={submit}>
      {!loading && (!user || !recovery) && <p role="alert" className="text-sm text-warning">Open the password reset link from your email. Request a new link if it has expired.</p>}
      <Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)} />
      <Label htmlFor="confirm-password">Confirm password</Label><Input id="confirm-password" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={busy || loading || !user || !recovery} className="w-full">{busy ? "Saving…" : "Update password"}</Button>
      <Button asChild variant="link"><Link to="/auth">Back to sign in</Link></Button>
    </form>}
  </div></main>;
}

import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Loader2, LockKeyhole } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAccount } from "@/lib/ripple/auth";
import { emailSchema, passwordSchema } from "@/lib/ripple/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RippleLogo } from "@/components/ripple/logo";

export function AuthScreen() {
  const { user, loading } = useAccount();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!loading && user) void navigate({ to: "/dashboard", replace: true });
  }, [loading, user, navigate]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    if (!emailSchema.safeParse(email.trim()).success) { setError("Enter a valid email address."); return; }
    if (mode === "signup" && !passwordSchema.safeParse(password).success) { setError("Use a password with at least 12 characters."); return; }
    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice("If this email has an account, a reset link is on its way. Check your inbox and spam folder.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin, data: { full_name: name.trim() } } });
        if (error) throw error;
        if (!data.session) { setNotice("Check your email to confirm your account, then sign in."); setPassword(""); }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        await navigate({ to: "/dashboard", replace: true });
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(false); }
  }
  async function social(provider: "google" | "lovable") {
    setError(""); setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/dashboard", replace: true });
    } catch (e) { setError(e instanceof Error ? e.message : "Sign-in could not be completed."); }
    finally { setBusy(false); }
  }
  return <main className="grid-bg flex min-h-screen items-center justify-center px-5 py-12">
    <div className="w-full max-w-sm">
      <RippleLogo className="mb-5 size-11" />
      <div className="mb-2 font-mono text-xs uppercase tracking-widest text-secondary">Decision Impact Intelligence</div>
      <h1 className="text-3xl font-semibold">RIPPLE OS</h1>
      <h2 className="mt-5 text-lg font-medium">{mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Sign in to your workspace"}</h2>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "signup" && <div className="space-y-2"><Label htmlFor="name">Display name</Label><Input id="name" value={name} onChange={e => setName(e.target.value)} maxLength={100} autoComplete="name" /></div>}
        <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        {mode !== "forgot" && <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" required maxLength={128} minLength={mode === "signup" ? 12 : 1} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} /></div>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {notice && <p role="status" className="text-sm text-secondary">{notice}</p>}
        <Button className="w-full" type="submit" disabled={busy || loading}>{busy ? <Loader2 className="animate-spin" /> : <LockKeyhole />}{mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}</Button>
      </form>
      {mode !== "forgot" && <div className="mt-5 space-y-3">
        <Button className="google-sign-in w-full" variant="outline" disabled={busy} onClick={() => void social("google")}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continue with Google
        </Button>
        <Button className="w-full" variant="outline" disabled={busy} onClick={() => void social("lovable")}><LovableMark className="size-[18px]" />Continue with Lovable</Button>
      </div>}
      <div className="mt-5 flex flex-wrap justify-between gap-2">
        <Button size="sm" variant="link" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(""); setNotice(""); }}>{mode === "signup" ? "Already have an account?" : "Create an account"}</Button>
        <Button size="sm" variant="link" onClick={() => { setMode(mode === "forgot" ? "signin" : "forgot"); setError(""); setNotice(""); }}>{mode === "forgot" ? "Back to sign in" : "Forgot password?"}</Button>
      </div>
    </div>
  </main>;
}

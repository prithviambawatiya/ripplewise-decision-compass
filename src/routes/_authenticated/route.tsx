import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { workspaceQuery } from "@/lib/ripple/queries";
import { RippleProvider, useRipple } from "@/lib/ripple/store";
import { AppShell } from "@/components/ripple/app-shell";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { accountId: data.user.id };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQuery(context.accountId)),
  component: ProtectedWorkspace,
});
function ProtectedWorkspace() {
  const { accountId } = Route.useRouteContext();
  return <RippleProvider key={accountId} userId={accountId}><AppShell><WorkspaceContent /></AppShell></RippleProvider>;
}
function WorkspaceContent() {
  const { decisions } = useRipple();
  const path = useRouterState({ select: s => s.location.pathname });
  if (!decisions.length && !["/studio", "/settings", "/simulation"].includes(path)) return (
    <section className="py-16">
      <div className="mb-3 font-mono text-xs uppercase text-secondary">Your private workspace</div>
      <h1 className="text-3xl font-semibold">Your next decision starts here.</h1>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">No saved decisions yet.</p>
      <Button asChild className="mt-6"><Link to="/studio"><Plus />New Decision</Link></Button>
    </section>
  );
  return <Outlet />;
}

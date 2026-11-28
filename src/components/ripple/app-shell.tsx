import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity, Bell, GitCompareArrows, History, LayoutDashboard, ListChecks, Network, Plus, Search, Settings, Sparkles, Brain,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { RippleLogo } from "./logo";
import { useRipple } from "@/lib/ripple/store";
import { ORG } from "@/lib/ripple/org";
import { fmtTime } from "./ui";

const NAV = [
  { title: "Command Center", url: "/dashboard", icon: LayoutDashboard },
  { title: "Decision Studio", url: "/studio", icon: Sparkles },
  { title: "Ripple Map", url: "/map", icon: Network },
  { title: "Intelligence Center", url: "/intelligence", icon: Brain },
  { title: "Action Center", url: "/actions", icon: ListChecks },
  { title: "What-If Simulation", url: "/simulation", icon: GitCompareArrows },
  { title: "Decision History", url: "/history", icon: History },
  { title: "Settings", url: "/settings", icon: Settings },
] as const;

function AppSidebar() {
  const { profile } = useRipple();
  const name = profile.display_name || "Workspace member";
  const initials = name.split(" ").map(s => s[0]).slice(0,2).join("").toUpperCase();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader className="px-3 py-4">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <RippleLogo className="size-8 shrink-0" />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="text-[13px] font-semibold tracking-[0.14em] text-foreground">RIPPLE OS</div>
              <div className="truncate text-[11px] text-muted-foreground">Decision Intelligence Platform</div>
            </div>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="font-mono text-[10px] uppercase tracking-[0.16em]">Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => {
                const active = item.url === "/" ? path === "/dashboard" : path.startsWith(item.url);
                return (
                  <SidebarMenuButton key={item.url} asChild isActive={active} tooltip={item.title}
                    className="h-9 text-[13px] text-muted-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-foreground">
                    <Link to={item.url}>
                      <item.icon className={active ? "text-primary" : ""} />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                );
              }).map((el, i) => <SidebarMenuItem key={NAV[i]?.url}>{el}</SidebarMenuItem>)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-3">
        {!collapsed && (
          <div className="mb-2 rounded-md border border-sidebar-border bg-background/40 px-2.5 py-2">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Organization</div>
            <div className="text-xs font-medium text-foreground">{profile.organization || "Private workspace"}</div>
          </div>
        )}
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/20 text-xs font-semibold text-primary">{initials}</div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-xs font-medium text-foreground">{name}</div>
              <div className="truncate text-[11px] text-muted-foreground">Private account</div>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const { decisions, actions, setActive } = useRipple();
  const navigate = useNavigate();
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Search"
        className="flex h-9 w-full max-w-sm items-center gap-2 rounded-md border border-border bg-card/60 px-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">
        <Search className="size-4 shrink-0" />
        <span className="truncate">Search decisions, actions, teams…</span>
        <kbd className="ml-auto hidden rounded border border-border px-1.5 font-mono text-[10px] sm:block">⌘K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search decisions, actions, pages…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Decisions">
            {decisions.map((d) => (
              <CommandItem key={d.id} value={`decision ${d.title}`} onSelect={() => { setActive(d.id); setOpen(false); navigate({ to: "/intelligence" }); }}>
                <Activity className="size-4" />{d.title}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Actions">
            {actions.slice(0, 12).map((a) => (
              <CommandItem key={a.id} value={`action ${a.title} ${a.department}`} onSelect={() => { setOpen(false); navigate({ to: "/actions" }); }}>
                <ListChecks className="size-4" />{a.title}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Pages">
            {NAV.map((n) => (
              <CommandItem key={n.url} value={`page ${n.title}`} onSelect={() => { setOpen(false); navigate({ to: n.url }); }}>
                <n.icon className="size-4" />{n.title}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications() {
  const { history, decisions } = useRipple();
  const recent = history.slice(0, 6);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative text-muted-foreground hover:text-foreground">
          <Bell className="size-4" />
          <span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border px-4 py-3 text-sm font-medium">Notifications</div>
        <ul className="max-h-80 overflow-auto">
          {recent.map((h) => (
            <li key={h.id} className="border-b border-border/60 px-4 py-3 last:border-0">
              <div className="text-xs text-foreground">{h.note}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {decisions.find((d) => d.id === h.decisionId)?.title ?? "Decision"} · {fmtTime(h.at)}
              </div>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, busy } = useRipple();
  const initials = (profile.display_name || "Workspace member").split(" ").map(s => s[0]).slice(0,2).join("").toUpperCase();
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md">
            <SidebarTrigger className="text-muted-foreground" />
            <GlobalSearch />
            <div className="ml-auto flex items-center gap-1.5">
              <Button asChild size="sm" className="hidden gap-1.5 sm:inline-flex">
                <Link to="/studio"><Plus className="size-4" />New Decision</Link>
              </Button>
              <span className="hidden text-[11px] text-muted-foreground md:block" role="status">{busy ? "Saving…" : "Cloud workspace"}</span>
              <Notifications />
              <Link to="/settings" aria-label="Profile" className="grid size-8 place-items-center rounded-full bg-primary/20 text-xs font-semibold text-primary">
                {initials}
              </Link>
            </div>
          </header>
          <main className="grid-bg flex-1 px-4 py-8 md:px-8">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

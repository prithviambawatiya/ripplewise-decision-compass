import { useRipple } from "@/lib/ripple/store";

export function DecisionPicker() {
  const { decisions, activeId, setActive } = useRipple();
  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="hidden sm:inline">Decision</span>
      <select aria-label="Select decision" value={activeId} onChange={(e) => setActive(e.target.value)}
        className="h-9 max-w-64 truncate rounded-md border border-input bg-card px-2 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
        {decisions.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
      </select>
    </label>
  );
}

import { useMemo } from "react";
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Analysis, Severity } from "@/lib/ripple/types";
import { cn } from "@/lib/utils";

const sevVar: Record<Severity, string> = { high: "var(--danger)", medium: "var(--warning)", low: "var(--info)" };

type DeptData = { label: string; severity: Severity; relation: string; confidence: number; selected: boolean; dim: boolean; related: boolean };
type CoreData = { label: string; dim: boolean };

function DeptNode({ data }: NodeProps<Node<DeptData>>) {
  return (
    <div
      className={cn(
        "w-[184px] rounded-lg border bg-card/95 px-3 py-2.5 backdrop-blur transition-all duration-200",
        data.selected ? "border-primary ring-3 ring-primary/30" : data.related ? "border-foreground/30" : "border-border",
        data.dim && "opacity-30",
      )}
      style={{ boxShadow: data.selected ? `0 0 0 1px var(--primary), 0 12px 32px -12px var(--primary)` : undefined }}
    >
      <Handle type="target" position={Position.Top} className="!size-1.5 !border-0 !bg-border" />
      <div className="flex items-center gap-2">
        <span className="size-2 shrink-0 rounded-full" style={{ background: sevVar[data.severity], boxShadow: `0 0 10px ${sevVar[data.severity]}` }} />
        <span className="truncate text-[13px] font-medium text-foreground">{data.label}</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>{data.relation}</span>
        <span>{data.confidence}% conf</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!size-1.5 !border-0 !bg-border" />
    </div>
  );
}

function CoreNode({ data }: NodeProps<Node<CoreData>>) {
  return (
    <div className={cn("relative grid place-items-center transition-opacity", data.dim && "opacity-50")}>
      <span className="absolute size-44 animate-ping rounded-full border border-primary/20 [animation-duration:3s]" />
      <span className="absolute size-36 rounded-full border border-primary/25" />
      <div className="relative z-10 grid size-28 place-items-center rounded-full border border-primary/60 bg-background text-center"
        style={{ boxShadow: "0 0 60px -10px var(--primary)" }}>
        <div className="px-3">
          <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-secondary">Decision</div>
          <div className="mt-1 text-[11px] font-semibold leading-tight text-foreground">{data.label}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!opacity-0" style={{ top: "50%" }} />
    </div>
  );
}

const nodeTypes = { dept: DeptNode, core: CoreNode };

export default function RippleGraph({ analysis, selected, onSelect }: { analysis: Analysis; selected: string | null; onSelect: (id: string | null) => void }) {
  const { nodes, edges } = useMemo(() => {
    const related = new Set<string>();
    if (selected) {
      related.add(selected);
      analysis.edges.forEach((e) => {
        if (e.from === selected) related.add(e.to);
        if (e.to === selected) related.add(e.from);
      });
    }
    const direct = analysis.impacts.filter((i) => i.relation === "direct");
    const indirect = analysis.impacts.filter((i) => i.relation === "indirect");
    const place = (list: typeof direct, r: number, offset: number) =>
      list.map((imp, i) => {
        const a = offset + (i / Math.max(list.length, 1)) * Math.PI * 2;
        return { imp, x: Math.cos(a) * r * 1.15 - 92, y: Math.sin(a) * r - 28 };
      });
    const placed = [...place(direct, 200, -Math.PI / 2), ...place(indirect, 340, -Math.PI / 2 + 0.5)];
    const nodes: Node[] = [
      { id: "decision", type: "core", position: { x: -56, y: -56 }, data: { label: analysis.nodeLabel, dim: !!selected && !related.has("decision") }, draggable: false },
      ...placed.map(({ imp, x, y }) => ({
        id: imp.id, type: "dept", position: { x, y },
        data: {
          label: imp.name, severity: imp.severity, relation: imp.relation, confidence: imp.confidence,
          selected: selected === imp.id, related: related.has(imp.id), dim: !!selected && !related.has(imp.id),
        },
      })),
    ];
    const sev = new Map(analysis.impacts.map((i) => [i.id, i.severity]));
    const edges: Edge[] = analysis.edges.map((e, i) => {
      const color = sevVar[sev.get(e.to) ?? "low"];
      const active = !selected || e.from === selected || e.to === selected;
      return {
        id: `e${i}`, source: e.from, target: e.to, label: active && selected ? e.label : undefined,
        animated: e.verified && sev.get(e.to) === "high",
        type: "default",
        style: { stroke: color, strokeWidth: active && selected ? 2.2 : 1.4, strokeDasharray: e.verified ? undefined : "6 5", opacity: active ? 0.9 : 0.12 },
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 14, height: 14 },
        labelStyle: { fill: "var(--foreground)", fontSize: 10 },
        labelBgStyle: { fill: "var(--card)" },
        labelBgPadding: [6, 3] as [number, number],
      };
    });
    return { nodes, edges };
  }, [analysis, selected]);

  return (
    <ReactFlow
      nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.15 }}
      minZoom={0.3} maxZoom={2} proOptions={{ hideAttribution: true }}
      onNodeClick={(_, n) => onSelect(n.id === "decision" ? null : n.id)}
      onPaneClick={() => onSelect(null)}
      style={{ background: "transparent" }}
    >
      <Background color="oklch(1 0 0 / 0.06)" gap={28} size={1} />
      <Controls showInteractive={false} position="bottom-left" />
    </ReactFlow>
  );
}

export type Severity = "high" | "medium" | "low";
export type EvidenceKind = "verified" | "inferred" | "unknown";
export type Priority = "Critical" | "High" | "Medium" | "Low";
export type ActionStatus = "Pending" | "In Progress" | "Completed" | "Needs Review";
export type DecisionStatus = "Analyzed" | "Approved" | "Reversed";

export interface Evidence {
  kind: EvidenceKind;
  text: string;
  source?: string;
}

export interface DepartmentImpact {
  id: string;
  name: string;
  severity: Severity;
  relation: "direct" | "indirect";
  confidence: number; // 0-100
  summary: string;
  evidence: Evidence[];
  consequences: string[];
  uncertainty: string;
  nextStep: string;
  stakeholders: string[];
}

export interface DependencyEdge {
  from: string; // department id or "decision"
  to: string;
  verified: boolean;
  label: string;
}

export interface Risk {
  id: string;
  title: string;
  department: string;
  likelihood: number; // 1-5
  impact: number; // 1-5
  mitigation: string;
}

export interface Analysis {
  engine: "demo-deterministic";
  nodeLabel: string;
  impacts: DepartmentImpact[];
  edges: DependencyEdge[];
  risks: Risk[];
  missingInfo: string[];
  generatedAt: string;
}

export interface Decision {
  id: string;
  title: string;
  description: string;
  category: string;
  department: string;
  date: string;
  priority: Priority;
  status: DecisionStatus;
  createdAt: string;
  analysis: Analysis;
}

export interface Action {
  id: string;
  title: string;
  department: string;
  owner: string;
  priority: Priority;
  due: string;
  status: ActionStatus;
  decisionId: string;
  detail: string;
}

export type HistoryKind = "created" | "analyzed" | "approved" | "assigned" | "changed" | "reversed";

export interface HistoryEvent {
  id: string;
  kind: HistoryKind;
  at: string;
  actor: string;
  decisionId: string;
  note: string;
}

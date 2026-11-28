/**
 * Deterministic demo analysis engine.
 * No AI model is called: impacts are derived from Nexus Technologies' synthetic
 * dependency graph plus keyword rules, so the same input always gives the same output.
 */
import type { Analysis, DepartmentImpact, DependencyEdge, Risk, Severity } from "./types";
import { deptLead } from "./org";

export interface DecisionInput {
  title: string;
  description: string;
  category: string;
  department: string;
}

/** Synthetic org dependency graph (who relies on whom). verified = documented in a system of record. */
export const ORG_EDGES: DependencyEdge[] = [
  { from: "engineering", to: "marketing", verified: true, label: "Release date drives campaign calendar" },
  { from: "engineering", to: "support", verified: true, label: "Release notes & KB articles" },
  { from: "engineering", to: "operations", verified: false, label: "Infra scaling window (undocumented)" },
  { from: "marketing", to: "sales", verified: true, label: "Launch pipeline & lead flow" },
  { from: "sales", to: "finance", verified: true, label: "Q4 bookings forecast" },
  { from: "finance", to: "management", verified: true, label: "Board revenue reporting" },
  { from: "support", to: "sales", verified: false, label: "Renewal sentiment (inferred from tickets)" },
  { from: "operations", to: "finance", verified: false, label: "Vendor contract timing" },
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const launchDelay: DepartmentImpact[] = [
  {
    id: "engineering", name: "Engineering", severity: "high", relation: "direct", confidence: 92,
    summary: "Origin of the delay; release train and QA freeze shift by 15 days.",
    evidence: [
      { kind: "verified", text: "Sprint 42 burndown shows 31% of launch-critical tickets still open.", source: "Jira · NEX-LAUNCH board" },
      { kind: "verified", text: "Code freeze originally scheduled Dec 8.", source: "Release calendar" },
      { kind: "inferred", text: "Holiday PTO overlap likely reduces capacity in the final week." },
    ],
    consequences: ["Code freeze moves to Dec 23", "QA regression cycle overlaps holiday PTO", "Hotfix window pushed into January"],
    uncertainty: "Remaining defect count could change after the next regression run.",
    nextStep: "Publish a revised release plan with a new code-freeze date.",
    stakeholders: [deptLead("engineering"), "QA Lead · Tomás Rivera"],
  },
  {
    id: "marketing", name: "Marketing", severity: "high", relation: "direct", confidence: 88,
    summary: "Paid campaigns, press embargo and launch webinar are pinned to Dec 15.",
    evidence: [
      { kind: "verified", text: "$184k paid media flight booked Dec 13–20.", source: "Media plan v3" },
      { kind: "verified", text: "Press embargo lifts Dec 15, 09:00 ET.", source: "PR agency brief" },
      { kind: "unknown", text: "Cancellation terms for the media flight are not on file." },
    ],
    consequences: ["Re-book or pause paid media", "Renegotiate press embargo", "Reschedule launch webinar"],
    uncertainty: "Media vendor penalty for rescheduling is unknown.",
    nextStep: "Confirm media cancellation terms with the agency within 48 hours.",
    stakeholders: [deptLead("marketing"), "PR Manager · Lina Park"],
  },
  {
    id: "sales", name: "Sales", severity: "medium", relation: "indirect", confidence: 74,
    summary: "Launch-dependent deals may slip out of Q4 via the marketing pipeline.",
    evidence: [
      { kind: "verified", text: "9 open opportunities ($1.2M) tagged 'needs new release'.", source: "CRM report" },
      { kind: "inferred", text: "Roughly a third of these could slip into Q1 based on past launch slips." },
    ],
    consequences: ["Q4 bookings at risk", "Customer commitments need re-confirmation", "Rep comp timing affected"],
    uncertainty: "Customer tolerance for a 15-day slip has not been surveyed.",
    nextStep: "Account owners contact the 9 tagged customers with the new date.",
    stakeholders: [deptLead("sales"), "Enterprise AE team"],
  },
  {
    id: "finance", name: "Finance", severity: "medium", relation: "indirect", confidence: 68,
    summary: "Revenue recognition and Q4 forecast depend on sales bookings.",
    evidence: [
      { kind: "verified", text: "Q4 forecast assumes $3.4M launch-attributed ARR.", source: "FP&A model" },
      { kind: "inferred", text: "Forecast variance of $0.3M–$0.5M if deals slip." },
    ],
    consequences: ["Forecast revision before board pack", "Possible marketing spend write-off"],
    uncertainty: "Depends on Sales' slip estimate, which is itself inferred.",
    nextStep: "Model a downside forecast scenario for the board pack.",
    stakeholders: [deptLead("finance")],
  },
  {
    id: "support", name: "Customer Support", severity: "low", relation: "direct", confidence: 81,
    summary: "Gains prep time, but must update customer-facing communication.",
    evidence: [
      { kind: "verified", text: "Training for 36 agents scheduled Dec 11–12.", source: "LMS schedule" },
      { kind: "inferred", text: "Inbound 'when is it launching?' tickets will rise after announcement." },
    ],
    consequences: ["Reschedule agent training", "Update help-center launch banner", "Prepare customer macro"],
    uncertainty: "Ticket volume increase is estimated, not measured.",
    nextStep: "Publish a support macro with the new launch date.",
    stakeholders: [deptLead("support")],
  },
  {
    id: "operations", name: "Operations", severity: "low", relation: "indirect", confidence: 52,
    summary: "Infra scaling window and a vendor contract may need to move.",
    evidence: [
      { kind: "unknown", text: "Relationship between launch and infra scaling window is undocumented." },
      { kind: "inferred", text: "CDN capacity reservation likely tied to launch week." },
    ],
    consequences: ["Shift capacity reservation", "Re-confirm on-call rota over holidays"],
    uncertainty: "Low confidence — dependency needs validation with Operations.",
    nextStep: "Validate infra dependency with the Operations lead.",
    stakeholders: [deptLead("operations")],
  },
  {
    id: "management", name: "Management", severity: "medium", relation: "indirect", confidence: 77,
    summary: "Board communication and public commitments need alignment.",
    evidence: [
      { kind: "verified", text: "Launch date was referenced in the November board update.", source: "Board deck · Nov" },
    ],
    consequences: ["Board notification required", "Exec talking points for analysts"],
    uncertainty: "Board reaction is not predictable from available data.",
    nextStep: "Approve decision and brief the board chair.",
    stakeholders: [deptLead("management")],
  },
];

const launchOnTime: DepartmentImpact[] = [
  {
    id: "engineering", name: "Engineering", severity: "high", relation: "direct", confidence: 86,
    summary: "Must ship with 31% of critical tickets open; overtime and scope cuts required.",
    evidence: [
      { kind: "verified", text: "Sprint 42 burndown shows 31% of launch-critical tickets open.", source: "Jira · NEX-LAUNCH board" },
      { kind: "inferred", text: "Scope cut of ~6 features needed to hit Dec 15." },
    ],
    consequences: ["Feature scope reduced", "Elevated defect risk at launch", "Team burnout risk"],
    uncertainty: "Defect escape rate under compressed QA is unknown.",
    nextStep: "Agree on a minimum launch scope with Product.",
    stakeholders: [deptLead("engineering")],
  },
  {
    id: "support", name: "Customer Support", severity: "high", relation: "direct", confidence: 79,
    summary: "Higher defect risk translates into ticket spike during launch week.",
    evidence: [
      { kind: "inferred", text: "Previous rushed release raised tickets by 2.4× for 10 days." },
      { kind: "verified", text: "Holiday staffing at 60% from Dec 20.", source: "WFM roster" },
    ],
    consequences: ["Ticket backlog over holidays", "CSAT drop risk"],
    uncertainty: "Spike size depends on final scope.",
    nextStep: "Plan surge staffing for Dec 15–31.",
    stakeholders: [deptLead("support")],
  },
  {
    id: "marketing", name: "Marketing", severity: "low", relation: "direct", confidence: 90,
    summary: "Campaign proceeds as planned; messaging must match reduced scope.",
    evidence: [{ kind: "verified", text: "Media flight already booked for Dec 13–20.", source: "Media plan v3" }],
    consequences: ["Adjust feature messaging"],
    uncertainty: "Final scope list not yet confirmed.",
    nextStep: "Align launch messaging to confirmed scope.",
    stakeholders: [deptLead("marketing")],
  },
  {
    id: "sales", name: "Sales", severity: "low", relation: "indirect", confidence: 70,
    summary: "Q4 deals stay on track, but cut features may affect 2 enterprise deals.",
    evidence: [{ kind: "inferred", text: "2 deals reference features at risk of being cut." }],
    consequences: ["Feature commitments to re-confirm"],
    uncertainty: "Which features get cut is unknown.",
    nextStep: "Map cut features against open opportunities.",
    stakeholders: [deptLead("sales")],
  },
  {
    id: "finance", name: "Finance", severity: "low", relation: "indirect", confidence: 72,
    summary: "Forecast holds; overtime adds cost.",
    evidence: [{ kind: "inferred", text: "Estimated $40k–$60k in overtime and contractor cost." }],
    consequences: ["Unplanned engineering spend"],
    uncertainty: "Overtime hours not yet approved.",
    nextStep: "Pre-approve contingency budget.",
    stakeholders: [deptLead("finance")],
  },
  {
    id: "operations", name: "Operations", severity: "medium", relation: "indirect", confidence: 58,
    summary: "Holiday on-call load rises with defect risk.",
    evidence: [{ kind: "unknown", text: "On-call coverage for Dec 24–Jan 1 not finalised." }],
    consequences: ["Extended on-call rota"],
    uncertainty: "Needs validation with Operations.",
    nextStep: "Confirm holiday on-call coverage.",
    stakeholders: [deptLead("operations")],
  },
];

const severityByCategory: Record<string, Severity[]> = {
  Product: ["high", "high", "medium", "medium", "low", "low", "medium"],
  Pricing: ["low", "high", "high", "high", "medium", "low", "medium"],
  Staffing: ["high", "low", "medium", "medium", "medium", "high", "medium"],
  Vendor: ["medium", "low", "low", "high", "medium", "high", "low"],
  Policy: ["medium", "medium", "medium", "medium", "high", "high", "high"],
  Infrastructure: ["high", "low", "low", "medium", "high", "high", "low"],
};

const ORDER = ["engineering", "marketing", "sales", "finance", "support", "operations", "management"] as const;
const NAMES: Record<string, string> = {
  engineering: "Engineering", marketing: "Marketing", sales: "Sales", finance: "Finance",
  support: "Customer Support", operations: "Operations", management: "Management",
};

function generic(input: DecisionInput): DepartmentImpact[] {
  const sev = severityByCategory[input.category] ?? severityByCategory["Product"]!;
  const h = hash(input.title + input.description);
  return ORDER.map((id, i) => {
    const severity = sev[i] ?? "low";
    const direct = id === input.department || severity === "high";
    const confidence = Math.min(90, 45 + ((h >> i) % 35) + (direct ? 10 : 0));
    return {
      id, name: NAMES[id] ?? id, severity, relation: direct ? "direct" : "indirect", confidence,
      summary: `${direct ? "Directly" : "Indirectly"} affected by "${input.title}" through ${input.category.toLowerCase()} dependencies.`,
      evidence: [
        { kind: "inferred", text: `Synthetic dependency graph links ${NAMES[input.department] ?? "the origin"} to ${NAMES[id]}.` },
        { kind: confidence > 70 ? "inferred" : "unknown", text: confidence > 70 ? "Historical decisions in this category affected this team." : "No documented evidence found; requires validation." },
      ],
      consequences: [`Review ${NAMES[id]} plans affected by this change`, "Update team priorities and timelines"],
      uncertainty: confidence < 65 ? "Low confidence — relationship not documented." : "Magnitude depends on implementation details.",
      nextStep: `Confirm impact with ${deptLead(id)}.`,
      stakeholders: [deptLead(id)],
    } satisfies DepartmentImpact;
  }).filter((d) => d.severity !== "low" || d.id === input.department || d.confidence > 60);
}

export function analyzeDecision(input: DecisionInput, now: string): Analysis {
  const text = `${input.title} ${input.description}`.toLowerCase();
  const isLaunch = text.includes("launch");
  const isDelay = /(delay|move|postpone|push|slip|30)/.test(text);
  const impacts = isLaunch ? (isDelay ? launchDelay : launchOnTime) : generic(input);
  const ids = new Set(impacts.map((i) => i.id));
  const origin = ids.has(input.department) ? input.department : (impacts[0]?.id ?? "engineering");
  const edges: DependencyEdge[] = [
    ...impacts.filter((i) => i.relation === "direct").map((i) => ({ from: "decision", to: i.id, verified: true, label: "Direct impact" })),
    ...ORG_EDGES.filter((e) => ids.has(e.from) && ids.has(e.to)),
  ];
  if (!edges.some((e) => e.from === "decision")) edges.push({ from: "decision", to: origin, verified: true, label: "Origin" });

  const risks: Risk[] = impacts
    .filter((i) => i.severity !== "low")
    .map((i, n) => ({
      id: `r-${i.id}`,
      title: i.consequences[0] ?? i.summary,
      department: i.name,
      likelihood: Math.max(1, Math.min(5, Math.round(i.confidence / 20))),
      impact: i.severity === "high" ? 5 - (n % 2) : 3,
      mitigation: i.nextStep,
    }));

  const missingInfo = impacts.flatMap((i) => i.evidence.filter((e) => e.kind === "unknown").map((e) => `${i.name}: ${e.text}`));

  return {
    engine: "demo-deterministic",
    nodeLabel: isLaunch ? (isDelay ? "PRODUCT LAUNCH DELAY" : "LAUNCH ON SCHEDULE") : input.title.toUpperCase().slice(0, 32),
    impacts, edges, risks, missingInfo, generatedAt: now,
  };
}

export function suggestActions(analysis: Analysis) {
  return analysis.impacts.map((i) => ({
    title: i.nextStep,
    department: i.name,
    owner: i.stakeholders[0] ?? deptLead(i.id),
    priority: i.severity === "high" ? ("High" as const) : i.severity === "medium" ? ("Medium" as const) : ("Low" as const),
    detail: i.summary,
  }));
}

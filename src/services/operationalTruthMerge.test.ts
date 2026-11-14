import { describe, expect, it } from "vitest";
import { mergeOperationalWorkspaces } from "./operationalTruthMerge";
import type { Investigation } from "./operationalTruthService";

const investigation: Investigation = { id: "case-1", title: "Stock check", question: "Do counts agree?", category: "Record reconciliation", scope: "", status: "open", evidence: [], findings: [], actions: [], reviews: [], createdAt: 1, updatedAt: 1 };

describe("cross-device investigation merging", () => {
  it("preserves evidence and findings added independently on two devices", () => {
    const remote = { ...investigation, updatedAt: 3, evidence: [{ id: "e-1", title: "Count sheet", sourceType: "System record" as const, reference: "", recordedAt: "2026-11-14", quality: "primary" as const, summary: "10 units", createdAt: 3 }] };
    const local = { ...investigation, updatedAt: 4, findings: [{ id: "f-1", statement: "Needs verification", status: "unverified" as const, explanation: "", evidenceIds: [], createdAt: 4 }] };
    const result = mergeOperationalWorkspaces({ investigations: [remote], updatedAt: 3 }, { investigations: [local], updatedAt: 4 });
    expect(result.investigations[0].evidence.map((r) => r.id)).toEqual(["e-1"]);
    expect(result.investigations[0].findings.map((r) => r.id)).toEqual(["f-1"]);
  });
  it("does not duplicate records or replace newer outcome updates with an older device copy", () => {
    const action = { id: "a-1", title: "Recount", owner: "", dueDate: "", status: "verified" as const, createdAt: 1, updatedAt: 9, outcomeNote: "Confirmed" };
    const remote = { ...investigation, actions: [action], updatedAt: 9 };
    const local = { ...investigation, actions: [{ ...action, status: "in_progress" as const, updatedAt: 2 }], updatedAt: 2 };
    const result = mergeOperationalWorkspaces({ investigations: [remote], updatedAt: 9 }, { investigations: [local], updatedAt: 2 });
    expect(result.investigations).toHaveLength(1);
    expect(result.investigations[0].actions).toHaveLength(1);
    expect(result.investigations[0].actions[0].status).toBe("verified");
  });
});
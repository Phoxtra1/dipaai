import type { Investigation, OperationalTruthWorkspace } from "./operationalTruthService";

function mergeRecords<T extends { id: string; createdAt: number; updatedAt?: number }>(remote: T[], local: T[]): T[] {
  const records = new Map(remote.map((record) => [record.id, record]));
  for (const record of local) {
    const existing = records.get(record.id);
    if (!existing || (record.updatedAt ?? record.createdAt) > (existing.updatedAt ?? existing.createdAt)) records.set(record.id, record);
  }
  return [...records.values()].sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt));
}

export function mergeOperationalWorkspaces(remote: OperationalTruthWorkspace, local: OperationalTruthWorkspace): OperationalTruthWorkspace {
  const records = new Map(remote.investigations.map((record) => [record.id, record]));
  for (const record of local.investigations) {
    const existing = records.get(record.id);
    if (!existing) { records.set(record.id, record); continue; }
    const next: Investigation = {
      ...(record.updatedAt > existing.updatedAt ? record : existing),
      evidence: mergeRecords(existing.evidence, record.evidence),
      findings: mergeRecords(existing.findings, record.findings),
      actions: mergeRecords(existing.actions, record.actions),
      reviews: mergeRecords(existing.reviews, record.reviews),
    };
    records.set(record.id, next);
  }
  return { investigations: [...records.values()].sort((a, b) => b.updatedAt - a.updatedAt), updatedAt: Math.max(remote.updatedAt, local.updatedAt) };
}
import { useCallback, useEffect, useRef, useState } from "react";
import { loadOperationalTruthWorkspace, loadRemoteOperationalTruthWorkspace, saveOperationalTruthWorkspace, saveRemoteOperationalTruthWorkspace, type OperationalTruthWorkspace } from "@/services/operationalTruthService";
import { mergeOperationalWorkspaces } from "@/services/operationalTruthMerge";

export function useOperationalWorkspace() {
  const [workspace, setWorkspace] = useState(loadOperationalTruthWorkspace);
  const latest = useRef(workspace);
  const revision = useRef(0);
  const dirty = useRef(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const [syncStatus, setSyncStatus] = useState<"connecting" | "synced" | "syncing" | "error">("connecting");
  const [syncError, setSyncError] = useState("");

  const sync = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const startedRevision = revision.current;
    if (mounted.current) setSyncStatus("syncing");
    try {
      const remote = await loadRemoteOperationalTruthWorkspace();
      if (!mounted.current) return;
      const merged = mergeOperationalWorkspaces(remote, latest.current);
      const needsSave = dirty.current || JSON.stringify(merged.investigations) !== JSON.stringify(remote.investigations);
      if (needsSave) await saveRemoteOperationalTruthWorkspace(merged);
      if (!mounted.current) return;
      const next = mergeOperationalWorkspaces(merged, latest.current);
      latest.current = next;
      setWorkspace(next);
      saveOperationalTruthWorkspace(next);
      dirty.current = revision.current !== startedRevision;
      setSyncStatus(dirty.current ? "syncing" : "synced");
      setSyncError("");
    } catch (error) {
      if (mounted.current) {
        setSyncStatus("error");
        const message = error instanceof Error ? error.message : "Cloud storage is unavailable.";
        setSyncError(/paused/i.test(message) ? "Appwrite is paused. Cloud saves will resume after the project is restored." : message);
      }
    } finally { busy.current = false; }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void sync();
    const timer = window.setInterval(() => { void sync(); }, 20000);
    const reconnect = () => { void sync(); };
    window.addEventListener("online", reconnect);
    window.addEventListener("focus", reconnect);
    return () => { mounted.current = false; window.clearInterval(timer); window.removeEventListener("online", reconnect); window.removeEventListener("focus", reconnect); };
  }, [sync]);

  useEffect(() => {
    if (!dirty.current) return;
    const timer = window.setTimeout(() => { void sync(); }, 700);
    return () => window.clearTimeout(timer);
  }, [workspace, sync]);

  const persist = useCallback((next: OperationalTruthWorkspace) => {
    const updated = { ...next, updatedAt: Date.now() };
    latest.current = updated;
    revision.current += 1;
    dirty.current = true;
    setWorkspace(updated);
    setSyncStatus("syncing");
    if (!saveOperationalTruthWorkspace(updated)) setSyncError("This device cannot save a local draft. Keep this page open until the cloud save succeeds.");
  }, []);
  return { workspace, persist, syncStatus, syncError, retrySync: sync };
}
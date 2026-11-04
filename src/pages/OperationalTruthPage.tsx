import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  FileCheck2,
  FilePlus2,
  FolderOpen,
  Home,
  ListChecks,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Workflow,
  X,
} from "lucide-react";
import { DipaIcon } from "@/components/DipaIcon";
import { sendMessage } from "@/services/aiService";
import { getSelectedModel } from "@/services/settingsService";
import { APP_VERSION } from "@/services/bootstrapService";
import { toast } from "sonner";
import {
  createInvestigation,
  loadOperationalTruthWorkspace,
  saveOperationalTruthWorkspace,
  loadRemoteOperationalTruthWorkspace,
  saveRemoteOperationalTruthWorkspace,
  type ActionStatus,
  type EvidenceItem,
  type EvidenceQuality,
  type EvidenceReview,
  type EvidenceSourceType,
  type FindingStatus,
  type Investigation,
  type InvestigationCategory,
  type InvestigationStatus,
  type OperationalAction,
  type OperationalFinding,
  type OperationalTruthWorkspace,
} from "@/services/operationalTruthService";

type View = "overview" | "investigations" | "evidence" | "verification" | "actions";
type CaseTab = "summary" | "evidence" | "findings" | "actions" | "review";
type Modal = "investigation" | "evidence" | "finding" | "action" | "outcome" | null;

const navigation: { id: View; label: string; icon: typeof Home }[] = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "investigations", label: "Investigations", icon: FolderOpen },
  { id: "evidence", label: "Evidence", icon: FileCheck2 },
  { id: "verification", label: "Verification", icon: ShieldCheck },
  { id: "actions", label: "Actions & outcomes", icon: ClipboardCheck },
];

const categoryOptions: InvestigationCategory[] = [
  "Record reconciliation",
  "Process and approval review",
  "Project or delivery verification",
  "Operational incident",
  "Other",
];

const sourceTypes: EvidenceSourceType[] = [
  "System record",
  "Document summary",
  "Communication",
  "Interview note",
  "Direct observation",
  "External source",
];

const findingStatuses: FindingStatus[] = [
  "supported",
  "conflicting",
  "unverified",
  "insufficient",
  "stale",
];

const findingLabels: Record<FindingStatus, string> = {
  supported: "Supported by evidence",
  conflicting: "Conflicting evidence",
  unverified: "Not yet verified",
  insufficient: "Insufficient evidence",
  stale: "Evidence may be outdated",
};

const actionLabels: Record<ActionStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed · awaiting verification",
  verified: "Outcome verified",
};

function dateLabel(value: string | number) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date not recorded"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function shortDate(value: number) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function statusTone(status: FindingStatus | ActionStatus | InvestigationStatus) {
  if (status === "supported" || status === "verified" || status === "resolved") {
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }
  if (status === "conflicting" || status === "stale" || status === "closed") {
    return "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300";
  }
  if (status === "insufficient" || status === "under_review" || status === "in_progress") {
    return "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300";
  }
  return "border-border bg-muted text-muted-foreground";
}

function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const tones = {
    neutral: "border-border bg-muted text-muted-foreground",
    good: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    warn: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    bad: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

function SectionTitle({ eyebrow, title, description, action }: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/70 px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <FolderOpen className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function MetricCard({ label, value, detail, icon: Icon, tone = "blue" }: {
  label: string;
  value: number;
  detail: string;
  icon: typeof Activity;
  tone?: "blue" | "amber" | "rose" | "green";
}) {
  const tones = {
    blue: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
    rose: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
    green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  };
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-black/[0.02]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm text-muted-foreground">{label}</div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-foreground">{value}</div>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-3 text-xs text-muted-foreground">{detail}</div>
    </div>
  );
}

function StatusTag({ status, children }: { status: FindingStatus | ActionStatus | InvestigationStatus; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusTone(status)}`}>{children}</span>;
}

export default function OperationalTruthPage() {
  // Temporary public mode: do not reuse a cached Appwrite identity. All guest
  // work stays local until sign-in and shared workspace access are re-enabled.
  const user: { id: string; name: string; email: string } | null = null;
  const [workspace, setWorkspace] = useState<OperationalTruthWorkspace>(loadOperationalTruthWorkspace);
  const [syncStatus, setSyncStatus] = useState<"connecting" | "synced" | "local" | "guest" | "syncing" | "error">(user?.id ? "connecting" : "guest");
  const remoteReady = useRef(false);
  const [view, setView] = useState<View>("overview");
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [caseTab, setCaseTab] = useState<CaseTab>("summary");
  const [searchTerm, setSearchTerm] = useState("");
  const [modal, setModal] = useState<Modal>(null);
  const [outcomeActionId, setOutcomeActionId] = useState<string | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewDraft, setReviewDraft] = useState("");
  const [selectedEvidenceIds, setSelectedEvidenceIds] = useState<string[]>([]);

  const [caseTitle, setCaseTitle] = useState("");
  const [caseQuestion, setCaseQuestion] = useState("");
  const [caseCategory, setCaseCategory] = useState<InvestigationCategory>("Record reconciliation");
  const [caseScope, setCaseScope] = useState("");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceType, setEvidenceType] = useState<EvidenceSourceType>("System record");
  const [evidenceReference, setEvidenceReference] = useState("");
  const [evidenceDate, setEvidenceDate] = useState(new Date().toISOString().slice(0, 10));
  const [evidenceQuality, setEvidenceQuality] = useState<EvidenceQuality>("unverified");
  const [evidenceSummary, setEvidenceSummary] = useState("");
  const [findingStatement, setFindingStatement] = useState("");
  const [findingStatus, setFindingStatus] = useState<FindingStatus>("unverified");
  const [findingExplanation, setFindingExplanation] = useState("");
  const [actionTitle, setActionTitle] = useState("");
  const [actionOwner, setActionOwner] = useState("");
  const [actionDueDate, setActionDueDate] = useState("");
  const [actionFindingId, setActionFindingId] = useState("");
  const [outcomeNote, setOutcomeNote] = useState("");

  const investigations = workspace.investigations;
  const activeCase = investigations.find((item) => item.id === activeCaseId) ?? null;
  const allEvidence = useMemo(
    () => investigations.flatMap((item) => item.evidence.map((evidence) => ({ ...evidence, investigationId: item.id, investigationTitle: item.title }))),
    [investigations],
  );
  const allFindings = useMemo(
    () => investigations.flatMap((item) => item.findings.map((finding) => ({ ...finding, investigationId: item.id, investigationTitle: item.title }))),
    [investigations],
  );
  const allActions = useMemo(
    () => investigations.flatMap((item) => item.actions.map((action) => ({ ...action, investigationId: item.id, investigationTitle: item.title }))),
    [investigations],
  );

  const activeInvestigations = investigations.filter((item) => item.status === "open" || item.status === "under_review").length;
  const itemsToVerify = allFindings.filter((item) => item.status !== "supported").length;
  const actionsAwaitingOutcome = allActions.filter((item) => item.status === "completed").length;
  const conflictingFindings = allFindings.filter((item) => item.status === "conflicting").length;

  useEffect(() => {
    let cancelled = false;
    remoteReady.current = false;

    // Public guest sessions have no Appwrite user JWT. Keep their records in
    // this browser and do not call the user-scoped persistence function.
    if (!user?.id) {
      setSyncStatus("guest");
      return () => { cancelled = true; };
    }

    const hydrate = async () => {
      try {
        const remote = await loadRemoteOperationalTruthWorkspace();
        if (cancelled) return;

        const local = loadOperationalTruthWorkspace();
        const merged = new Map(remote.investigations.map((item) => [item.id, item]));
        for (const item of local.investigations) {
          const current = merged.get(item.id);
          if (!current || item.updatedAt > current.updatedAt) merged.set(item.id, item);
        }
        const next: OperationalTruthWorkspace = {
          investigations: [...merged.values()].sort((a, b) => b.updatedAt - a.updatedAt),
          updatedAt: Date.now(),
        };

        setWorkspace(next);
        saveOperationalTruthWorkspace(next);
        remoteReady.current = true;
        setSyncStatus("synced");
      } catch {
        if (cancelled) return;
        remoteReady.current = true;
        setSyncStatus("local");
      }
    };

    void hydrate();
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !remoteReady.current) return;
    setSyncStatus("syncing");
    const timer = window.setTimeout(() => {
      void saveRemoteOperationalTruthWorkspace(workspace)
        .then(() => setSyncStatus("synced"))
        .catch(() => setSyncStatus("error"));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [workspace, user?.id]);

  const persist = (next: OperationalTruthWorkspace) => {
    setWorkspace(next);
    if (!saveOperationalTruthWorkspace(next)) {
      toast.error("Could not save this workspace in the browser. Export your records or free up storage space.");
    }
  };

  const updateCase = (id: string, updater: (item: Investigation) => Investigation) => {
    const next = {
      ...workspace,
      investigations: workspace.investigations.map((item) => item.id === id ? updater(item) : item),
    };
    persist(next);
  };

  const openCase = (id: string, tab: CaseTab = "summary") => {
    setActiveCaseId(id);
    setCaseTab(tab);
    setView("investigations");
  };

  const resetModal = () => {
    setModal(null);
    setSelectedEvidenceIds([]);
    setOutcomeActionId(null);
    setOutcomeNote("");
  };

  const handleCreateInvestigation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!caseTitle.trim() || !caseQuestion.trim()) return;
    const created = createInvestigation({
      title: caseTitle.trim(),
      question: caseQuestion.trim(),
      category: caseCategory,
      scope: caseScope.trim(),
    });
    persist({ ...workspace, investigations: [created, ...workspace.investigations] });
    setCaseTitle("");
    setCaseQuestion("");
    setCaseScope("");
    setModal(null);
    openCase(created.id);
    toast.success("Investigation created");
  };

  const handleAddEvidence = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeCase || !evidenceTitle.trim() || !evidenceSummary.trim()) return;
    const record: EvidenceItem = {
      id: crypto.randomUUID(),
      title: evidenceTitle.trim(),
      sourceType: evidenceType,
      reference: evidenceReference.trim(),
      recordedAt: evidenceDate,
      quality: evidenceQuality,
      summary: evidenceSummary.trim(),
      createdAt: Date.now(),
    };
    updateCase(activeCase.id, (item) => ({
      ...item,
      status: item.status === "open" ? "under_review" : item.status,
      evidence: [record, ...item.evidence],
      updatedAt: Date.now(),
    }));
    setEvidenceTitle("");
    setEvidenceReference("");
    setEvidenceSummary("");
    setEvidenceQuality("unverified");
    resetModal();
    toast.success("Evidence record added");
  };

  const handleAddFinding = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeCase || !findingStatement.trim()) return;
    const finding: OperationalFinding = {
      id: crypto.randomUUID(),
      statement: findingStatement.trim(),
      status: findingStatus,
      explanation: findingExplanation.trim(),
      evidenceIds: selectedEvidenceIds,
      createdAt: Date.now(),
    };
    updateCase(activeCase.id, (item) => ({
      ...item,
      findings: [finding, ...item.findings],
      updatedAt: Date.now(),
    }));
    setFindingStatement("");
    setFindingExplanation("");
    setFindingStatus("unverified");
    resetModal();
    toast.success("Finding recorded");
  };

  const handleAddAction = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeCase || !actionTitle.trim()) return;
    const action: OperationalAction = {
      id: crypto.randomUUID(),
      title: actionTitle.trim(),
      owner: actionOwner.trim(),
      dueDate: actionDueDate,
      findingId: actionFindingId || undefined,
      status: "not_started",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    updateCase(activeCase.id, (item) => ({
      ...item,
      actions: [action, ...item.actions],
      updatedAt: Date.now(),
    }));
    setActionTitle("");
    setActionOwner("");
    setActionDueDate("");
    setActionFindingId("");
    resetModal();
    toast.success("Corrective action added");
  };

  const setActionStatus = (caseId: string, actionId: string, status: ActionStatus) => {
    updateCase(caseId, (item) => ({
      ...item,
      actions: item.actions.map((action) => action.id === actionId
        ? { ...action, status, updatedAt: Date.now() }
        : action),
      updatedAt: Date.now(),
    }));
  };

  const handleVerifyOutcome = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeCase || !outcomeActionId || !outcomeNote.trim()) return;
    updateCase(activeCase.id, (item) => ({
      ...item,
      actions: item.actions.map((action) => action.id === outcomeActionId
        ? { ...action, status: "verified", outcomeNote: outcomeNote.trim(), updatedAt: Date.now() }
        : action),
      updatedAt: Date.now(),
    }));
    resetModal();
    toast.success("Outcome verification recorded");
  };

  const runEvidenceReview = async () => {
    if (!activeCase) return;
    if (activeCase.evidence.length === 0) {
      toast.error("Add at least one evidence record before requesting a review.");
      return;
    }
    setIsReviewing(true);
    setReviewDraft("");
    let response = "";
    const model = getSelectedModel();
    const context = {
      investigation: {
        title: activeCase.title,
        question: activeCase.question,
        category: activeCase.category,
        scope: activeCase.scope,
      },
      evidence: activeCase.evidence.map((item) => ({
        title: item.title,
        sourceType: item.sourceType,
        reference: item.reference,
        recordedAt: item.recordedAt,
        quality: item.quality,
        summary: item.summary,
      })),
      existingFindings: activeCase.findings.map((item) => ({
        statement: item.statement,
        status: item.status,
        explanation: item.explanation,
        linkedEvidenceIds: item.evidenceIds,
      })),
    };
    try {
      await sendMessage({
        model,
        appVersion: APP_VERSION,
        userPlan: "free",
        platform: "web",
        userId: user?.id,
        messages: [
          {
            role: "user",
            content: [
              "You are an evidence-review assistant inside an Operational Truth workbench.",
              "Review only the supplied records. Do not invent sources, events, numbers, people, causes, motives, or missing facts.",
              "Separate what a source explicitly records from interpretation. Identify corroboration, contradictions, gaps, date/scope mismatches, and records that may be outdated.",
              "Do not accuse a person or organisation. Do not present an AI interpretation as a verified finding.",
              "Use the headings: What the records show; Agreements and conflicts; What remains unverified; Evidence needed next; Suggested checks.",
              "State plainly when the available evidence is insufficient. Keep every conclusion traceable to the supplied record titles.",
              "\n\nRecords:\n" + JSON.stringify(context, null, 2),
            ].join(" "),
          },
        ],
        onDelta: (chunk) => {
          response += chunk;
          setReviewDraft(response);
        },
        onDone: () => undefined,
      });
      const review: EvidenceReview = {
        id: crypto.randomUUID(),
        content: response || "The review returned no text.",
        createdAt: Date.now(),
        model,
      };
      updateCase(activeCase.id, (item) => ({
        ...item,
        reviews: [review, ...item.reviews],
        status: item.status === "open" ? "under_review" : item.status,
        updatedAt: Date.now(),
      }));
      setReviewDraft("");
      toast.success("Evidence review saved. Treat it as analysis, not a verified finding.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The evidence review could not be completed.");
    } finally {
      setIsReviewing(false);
    }
  };

  const filteredInvestigations = investigations.filter((item) =>
    [item.title, item.question, item.category, item.scope].join(" ").toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const openInvestigationModal = () => {
    setCaseTitle("");
    setCaseQuestion("");
    setCaseCategory("Record reconciliation");
    setCaseScope("");
    setModal("investigation");
  };

  const openEvidenceModal = () => {
    setEvidenceTitle("");
    setEvidenceReference("");
    setEvidenceSummary("");
    setEvidenceDate(new Date().toISOString().slice(0, 10));
    setModal("evidence");
  };

  const openFindingModal = () => {
    setFindingStatement("");
    setFindingExplanation("");
    setFindingStatus("unverified");
    setSelectedEvidenceIds([]);
    setModal("finding");
  };

  const openActionModal = () => {
    setActionTitle("");
    setActionOwner("");
    setActionDueDate("");
    setActionFindingId("");
    setModal("action");
  };

  const navButton = (item: typeof navigation[number]) => {
    const Icon = item.icon;
    const selected = view === item.id;
    return (
      <button
        key={item.id}
        onClick={() => { setView(item.id); setActiveCaseId(null); }}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${selected ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{item.label}</span>
        {item.id === "verification" && itemsToVerify > 0 && (
          <span className="ml-auto rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">{itemsToVerify}</span>
        )}
      </button>
    );
  };

  const renderCaseList = () => (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {filteredInvestigations.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title={searchTerm ? "No matching investigations" : "No investigations yet"}
            description={searchTerm ? "Try a different search term." : "Start with a clear operational question. Add records, compare what they show, and track what still needs to be resolved."}
            action={!searchTerm ? <button onClick={openInvestigationModal} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><Plus className="mr-2 inline h-4 w-4" />Start an investigation</button> : undefined}
          />
        </div>
      ) : (
        <div className="divide-y divide-border">
          {filteredInvestigations.map((item) => (
            <button key={item.id} onClick={() => openCase(item.id)} className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">{item.title}</span>
                  <StatusTag status={item.status}>{item.status.replace("_", " ")}</StatusTag>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.question}</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span>{item.category}</span><span>{item.evidence.length} evidence records</span><span>{item.findings.length} findings</span><span>Updated {shortDate(item.updatedAt)}</span>
                </div>
              </div>
              <ChevronRight className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderEvidenceList = (items: Array<EvidenceItem & { investigationId: string; investigationTitle: string }>) => (
    items.length === 0 ? (
      <EmptyState title="No evidence records" description="Evidence records added to investigations will appear here. Record the source, date, reference and what it contains." />
    ) : (
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-foreground">{item.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">{item.sourceType} · {dateLabel(item.recordedAt)}</div>
              </div>
              <Pill tone={item.quality === "primary" ? "good" : item.quality === "secondary" ? "warn" : "neutral"}>{item.quality} source</Pill>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{item.summary}</p>
            {item.reference && <div className="mt-3 break-all text-xs text-muted-foreground">Reference: {item.reference}</div>}
            <button onClick={() => openCase(item.investigationId, "evidence")} className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
              {item.investigationTitle}<ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    )
  );

  const renderFindingsList = (items: Array<OperationalFinding & { investigationId: string; investigationTitle: string }>) => (
    items.length === 0 ? (
      <EmptyState title="Nothing has been classified yet" description="Record a finding only after reviewing the available evidence. A finding can remain unverified or conflicting; it does not have to be forced into a conclusion." />
    ) : (
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="divide-y divide-border">
          {items.map((item) => (
            <div key={item.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="max-w-3xl font-medium leading-6 text-foreground">{item.statement}</p>
                <StatusTag status={item.status}>{findingLabels[item.status]}</StatusTag>
              </div>
              {item.explanation && <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.explanation}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span>{item.evidenceIds.length} linked evidence records</span>
                <button onClick={() => openCase(item.investigationId, "findings")} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                  {item.investigationTitle}<ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  );

  const renderActionsList = (items: Array<OperationalAction & { investigationId: string; investigationTitle: string }>) => (
    items.length === 0 ? (
      <EmptyState title="No corrective actions recorded" description="When a review identifies a required check or correction, assign an action, record who owns it and track whether the intended outcome was actually achieved." />
    ) : (
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-foreground">{item.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {item.owner ? `Owner: ${item.owner}` : "Owner not assigned"}
                  {item.dueDate ? ` · Due ${dateLabel(item.dueDate)}` : ""}
                </div>
              </div>
              <StatusTag status={item.status}>{actionLabels[item.status]}</StatusTag>
            </div>
            {item.outcomeNote && <div className="mt-3 rounded-xl bg-emerald-500/5 p-3 text-sm text-foreground"><span className="font-semibold">Outcome record: </span>{item.outcomeNote}</div>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button onClick={() => openCase(item.investigationId, "actions")} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">{item.investigationTitle}<ArrowRight className="h-3 w-3" /></button>
              <div className="flex flex-wrap gap-2">
                {item.status === "not_started" && <button onClick={() => setActionStatus(item.investigationId, item.id, "in_progress")} className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted">Start action</button>}
                {item.status === "in_progress" && <button onClick={() => setActionStatus(item.investigationId, item.id, "completed")} className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted">Mark completed</button>}
                {item.status === "completed" && <button onClick={() => { setActiveCaseId(item.investigationId); setOutcomeActionId(item.id); setOutcomeNote(""); setModal("outcome"); }} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Verify outcome</button>}
                {item.status === "verified" && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"><BadgeCheck className="h-3.5 w-3.5" />Recorded as verified</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  );

  const renderCaseDetail = (item: Investigation) => {
    const tabs: { id: CaseTab; label: string; count?: number }[] = [
      { id: "summary", label: "Summary" },
      { id: "evidence", label: "Evidence", count: item.evidence.length },
      { id: "findings", label: "Findings", count: item.findings.length },
      { id: "actions", label: "Actions", count: item.actions.length },
      { id: "review", label: "Dipa review", count: item.reviews.length },
    ];
    return (
      <div className="space-y-5">
        <button onClick={() => setActiveCaseId(null)} className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">← All investigations</button>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">{item.category}</div>
              <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{item.title}</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{item.question}</p>
            </div>
            <select
              value={item.status}
              onChange={(event) => updateCase(item.id, (current) => ({ ...current, status: event.target.value as InvestigationStatus, updatedAt: Date.now() }))}
              className="rounded-lg border border-border bg-background px-3 py-2 text-xs capitalize text-foreground"
              aria-label="Investigation status"
            >
              <option value="open">Open</option><option value="under_review">Under review</option><option value="resolved">Resolved</option><option value="closed">Closed</option>
            </select>
          </div>
          {item.scope && <div className="mt-4 rounded-xl bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Scope: </span>{item.scope}</div>}
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span>{item.evidence.length} evidence records</span><span>{item.findings.length} findings</span><span>{item.actions.length} actions</span><span>Created {dateLabel(item.createdAt)}</span>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b border-border">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setCaseTab(tab.id)} className={`shrink-0 border-b-2 px-3 py-3 text-xs font-semibold transition-colors ${caseTab === tab.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
              {tab.label}{tab.count !== undefined && <span className="ml-1.5 text-[10px] opacity-70">{tab.count}</span>}
            </button>
          ))}
        </div>

        {caseTab === "summary" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Target className="h-4 w-4 text-primary" />Investigation question</div>
              <p className="text-sm leading-6 text-muted-foreground">{item.question}</p>
              <div className="mt-4 text-xs text-muted-foreground">This question defines what the review is trying to establish. Keep the scope specific enough to compare records fairly.</div>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Activity className="h-4 w-4 text-primary" />Current record</div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-muted/60 p-3"><div className="text-xl font-semibold tabular-nums">{item.evidence.length}</div><div className="mt-1 text-[10px] text-muted-foreground">Evidence</div></div>
                <div className="rounded-xl bg-muted/60 p-3"><div className="text-xl font-semibold tabular-nums">{item.findings.length}</div><div className="mt-1 text-[10px] text-muted-foreground">Findings</div></div>
                <div className="rounded-xl bg-muted/60 p-3"><div className="text-xl font-semibold tabular-nums">{item.actions.length}</div><div className="mt-1 text-[10px] text-muted-foreground">Actions</div></div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={openEvidenceModal} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"><FilePlus2 className="mr-1 inline h-3.5 w-3.5" />Add evidence</button>
                <button onClick={openFindingModal} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">Record finding</button>
                <button onClick={openActionModal} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">Add action</button>
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 md:col-span-2">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Workflow className="h-4 w-4 text-primary" />The investigation sequence</div>
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  ["1", "Map the question", "Define the issue, period, people or processes in scope."],
                  ["2", "Record evidence", "Register source, date, reference and what each record shows."],
                  ["3", "Check consistency", "Compare records and mark supported, conflicting or unresolved points."],
                  ["4", "Verify outcomes", "Assign corrective actions and record whether the intended result occurred."],
                ].map(([number, title, description]) => <div key={number} className="rounded-xl bg-muted/50 p-3"><div className="mb-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">{number}</div><div className="text-xs font-semibold text-foreground">{title}</div><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div>)}
              </div>
            </div>
          </div>
        )}

        {caseTab === "evidence" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Register records and their source details. Do not treat a summary as the original document.</p><button onClick={openEvidenceModal} className="rounded-xl bg-primary px-3.5 py-2.5 text-xs font-semibold text-primary-foreground"><Plus className="mr-1 inline h-4 w-4" />Add evidence</button></div>
            {renderEvidenceList(item.evidence.map((evidence) => ({ ...evidence, investigationId: item.id, investigationTitle: item.title })))}
          </div>
        )}

        {caseTab === "findings" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Findings are human-recorded assessments linked to evidence. Unresolved is a valid state.</p><button onClick={openFindingModal} className="rounded-xl bg-primary px-3.5 py-2.5 text-xs font-semibold text-primary-foreground"><Plus className="mr-1 inline h-4 w-4" />Record finding</button></div>
            {renderFindingsList(item.findings.map((finding) => ({ ...finding, investigationId: item.id, investigationTitle: item.title })))}
          </div>
        )}

        {caseTab === "actions" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Track assigned work separately from proof that the outcome was achieved.</p><button onClick={openActionModal} className="rounded-xl bg-primary px-3.5 py-2.5 text-xs font-semibold text-primary-foreground"><Plus className="mr-1 inline h-4 w-4" />Add action</button></div>
            {renderActionsList(item.actions.map((action) => ({ ...action, investigationId: item.id, investigationTitle: item.title })))}
          </div>
        )}

        {caseTab === "review" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><div className="flex items-center gap-2 font-semibold text-foreground"><Sparkles className="h-4 w-4 text-primary" />Evidence review with Dipa</div><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Dipa can organise supplied evidence, point out inconsistencies and identify gaps. Its analysis is advisory and does not verify a finding or establish responsibility.</p></div>
                <button onClick={runEvidenceReview} disabled={isReviewing || item.evidence.length === 0} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{isReviewing ? "Reviewing…" : "Review this evidence"}</button>
              </div>
              {item.evidence.length === 0 && <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">Add evidence records to enable a review.</p>}
            </div>
            {isReviewing && <div className="rounded-2xl border border-border bg-card p-5"><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary"><Activity className="h-4 w-4 animate-pulse" />Dipa is reviewing the supplied records</div><p className="whitespace-pre-wrap text-sm leading-6 text-foreground">{reviewDraft || "Organising source details and checking for gaps…"}</p></div>}
            {item.reviews.length === 0 && !isReviewing ? <EmptyState title="No evidence reviews yet" description="Run a review after adding source records. The response will be stored here as an AI-generated analysis for this investigation." /> : (
              <div className="space-y-3">
                {item.reviews.map((review) => <div key={review.id} className="rounded-2xl border border-border bg-card p-5"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-xs font-semibold"><Sparkles className="h-4 w-4 text-primary" />AI-generated evidence review</div><span className="text-[11px] text-muted-foreground">{dateLabel(review.createdAt)} · {review.model}</span></div><div className="prose-chat max-w-none whitespace-pre-wrap text-sm leading-6 text-foreground">{review.content}</div><div className="mt-4 border-t border-border pt-3 text-[11px] text-muted-foreground">Advisory analysis only. Confirm every material point against its original source before recording a finding.</div></div>)}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const content = () => {
    if (view === "overview") {
      return (
        <>
          <SectionTitle
            eyebrow="Operational Truth Infrastructure"
            title="Understand what is happening. Verify what is known."
            description="Bring operational records into one investigation, identify what agrees or conflicts, and track whether decisions and corrective actions produced the intended result."
            action={<button onClick={openInvestigationModal} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:brightness-105"><Plus className="mr-2 inline h-4 w-4" />New investigation</button>}
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Active investigations" value={activeInvestigations} detail="Open or under review" icon={FolderOpen} tone="blue" />
            <MetricCard label="Items needing verification" value={itemsToVerify} detail="Not yet supported or still unresolved" icon={ShieldAlert} tone="amber" />
            <MetricCard label="Conflicting findings" value={conflictingFindings} detail="Evidence requires reconciliation" icon={CircleAlert} tone="rose" />
            <MetricCard label="Actions awaiting outcome" value={actionsAwaitingOutcome} detail="Marked complete, not yet verified" icon={CalendarClock} tone="green" />
          </div>
          <div className="mt-6 grid gap-5 xl:grid-cols-[1.45fr_0.85fr]">
            <section>
              <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-foreground">Recent investigations</h2><button onClick={() => setView("investigations")} className="text-xs font-semibold text-primary hover:underline">View all</button></div>
              {investigations.length === 0 ? (
                <EmptyState title="Start with one operational question" description="For example: Why do the stock records and the physical count differ? Keep the scope clear, register the sources and allow the evidence to determine what can be concluded." action={<button onClick={openInvestigationModal} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><Plus className="mr-2 inline h-4 w-4" />Create first investigation</button>} />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="divide-y divide-border">
                    {investigations.slice(0, 5).map((item) => <button key={item.id} onClick={() => openCase(item.id)} className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-muted/40 sm:px-5"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="truncate text-sm font-semibold text-foreground">{item.title}</span><StatusTag status={item.status}>{item.status.replace("_", " ")}</StatusTag></div><p className="mt-1 truncate text-xs text-muted-foreground">{item.question}</p><div className="mt-2 text-[11px] text-muted-foreground">{item.evidence.length} evidence · {item.findings.length} findings · Updated {shortDate(item.updatedAt)}</div></div><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /></button>)}
                  </div>
                </div>
              )}
            </section>
            <section className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4 text-primary" />Evidence before conclusions</div>
                <p className="text-sm leading-6 text-muted-foreground">A system record, a document, an interview and a physical observation can describe different parts of the same event. This workspace keeps their sources and context visible before a finding is accepted.</p>
                <div className="mt-4 flex items-start gap-2 rounded-xl bg-muted/60 p-3 text-xs leading-5 text-muted-foreground"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />An AI-generated explanation is not an operational finding. A finding must be reviewed against evidence.</div>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><ListChecks className="h-4 w-4 text-primary" />How the work moves</div>
                <ol className="space-y-3">
                  {[
                    ["Define", "State the question and scope."],
                    ["Collect", "Register sources and evidence."],
                    ["Compare", "Record agreements, conflicts and gaps."],
                    ["Act", "Assign corrections and verify outcomes."],
                  ].map(([title, description], index) => <li key={title} className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">{index + 1}</span><div><div className="text-xs font-semibold text-foreground">{title}</div><div className="text-xs text-muted-foreground">{description}</div></div></li>)}
                </ol>
              </div>
            </section>
          </div>
        </>
      );
    }

    if (view === "investigations") {
      return (
        <>
          {activeCase ? renderCaseDetail(activeCase) : (
            <>
              <SectionTitle eyebrow="Case workspace" title="Investigations" description="Each investigation starts with a question and a defined scope. Build the evidence record before accepting conclusions." action={<button onClick={openInvestigationModal} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><Plus className="mr-2 inline h-4 w-4" />New investigation</button>} />
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-card px-3"><Search className="h-4 w-4 text-muted-foreground" /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search by title, question, category or scope" className="h-11 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" /></div>
              {renderCaseList()}
            </>
          )}
        </>
      );
    }

    if (view === "evidence") {
      return <><SectionTitle eyebrow="Source register" title="Evidence" description="A record of what was consulted, where it came from, when it applies and what it contains." />{renderEvidenceList(allEvidence)}</>;
    }
    if (view === "verification") {
      return <><SectionTitle eyebrow="Consistency and confidence" title="Verification" description="Review what is supported, what conflicts, what is unverified and where evidence is not sufficient or may be outdated." />{renderFindingsList(allFindings)}</>;
    }
    return <><SectionTitle eyebrow="Follow-through" title="Actions & outcomes" description="An action being marked complete is not the same as its intended outcome being achieved. Keep completion and outcome verification separate." />{renderActionsList(allActions)}</>;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <DipaIcon src="/dipa-icon.png" size="sm" />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight">Dipa <span className="font-normal text-muted-foreground">/ Operational Truth</span></div>
            <div className="hidden text-[10px] text-muted-foreground sm:block">Evidence-led operational workbench</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <nav className="flex items-center gap-2">
            <a href="/chat" className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted">Chat</a>
            <a href="/developer" className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted">Developer API</a>
          </nav>
          <span className="hidden max-w-[220px] truncate text-xs text-muted-foreground md:inline">Guest workspace · no account required</span>
        </div>
      </header>

      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1600px]">
        <aside className="hidden w-64 shrink-0 border-r border-border bg-card/50 p-4 lg:flex lg:flex-col">
          <div className="px-2 pb-4 pt-2"><div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Workspace</div><div className="mt-1 text-sm font-semibold text-foreground">Operational truth</div></div>
          <nav className="space-y-1">{navigation.map(navButton)}</nav>
          <div className="mt-auto rounded-2xl border border-border bg-background p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" />Evidence-led review</div>
            <p className="text-[11px] leading-5 text-muted-foreground">Keep source, context and uncertainty visible. Do not convert AI analysis into fact without verification.</p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-5 flex gap-1 overflow-x-auto pb-1 lg:hidden">{navigation.map((item) => { const Icon = item.icon; return <button key={item.id} onClick={() => { setView(item.id); setActiveCaseId(null); }} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${view === item.id ? "bg-primary/10 text-primary" : "bg-card text-muted-foreground"}`}><Icon className="h-3.5 w-3.5" />{item.label}</button>; })}</div>

          <div className="mx-auto max-w-6xl">{content()}</div>

          <div className="mx-auto mt-8 max-w-6xl rounded-xl border border-dashed border-border bg-card/50 px-4 py-3 text-[11px] leading-5 text-muted-foreground">
            <span className="font-semibold text-foreground">Workspace storage:</span>{" "}
            {syncStatus === "synced" ? "Operational records are synchronised with the secure Appwrite workspace." : syncStatus === "syncing" ? "Synchronising operational records…" : syncStatus === "connecting" ? "Connecting to the secure operational workspace…" : syncStatus === "guest" ? "Public guest access is enabled. No sign-in or account is required. Records are saved only in this browser on this device; remote account synchronisation is paused." : syncStatus === "error" ? "Remote synchronisation failed. Your latest changes remain saved in this browser; check the function deployment and retry." : "The remote workspace is unavailable. Your records remain saved in this browser and will be synchronised after the connection is restored."}
            {" "}Evidence entries currently store source details and summaries; direct file ingestion and live system connections are not enabled in this release.
          </div>
        </main>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) resetModal(); }}>
          <div className="my-6 w-full max-w-xl rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-semibold text-foreground">
                  {modal === "investigation" ? "Start an investigation" : modal === "evidence" ? "Add an evidence record" : modal === "finding" ? "Record a finding" : modal === "action" ? "Add a corrective action" : "Verify the outcome"}
                </div>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {modal === "investigation" ? "Define the operational question before reviewing the records." : modal === "evidence" ? "Register the source and its contents. This does not upload or parse a file." : modal === "finding" ? "Record what the current evidence supports and what remains uncertain." : modal === "action" ? "Assign the next step. Completion and outcome verification are separate." : "Record the evidence that demonstrates whether the intended result was achieved."}
                </p>
              </div>
              <button onClick={resetModal} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>

            {modal === "investigation" && <form onSubmit={handleCreateInvestigation} className="space-y-4">
              <Field label="Investigation title"><input autoFocus required value={caseTitle} onChange={(e) => setCaseTitle(e.target.value)} placeholder="e.g. Monthly stock discrepancy" className="form-control" /></Field>
              <Field label="What needs to be established?"><textarea required value={caseQuestion} onChange={(e) => setCaseQuestion(e.target.value)} rows={3} placeholder="State the specific question this investigation must answer." className="form-control resize-y" /></Field>
              <Field label="Investigation type"><select value={caseCategory} onChange={(e) => setCaseCategory(e.target.value as InvestigationCategory)} className="form-control">{categoryOptions.map((option) => <option key={option}>{option}</option>)}</select></Field>
              <Field label="Scope (optional)"><input value={caseScope} onChange={(e) => setCaseScope(e.target.value)} placeholder="Period, location, department, project or process" className="form-control" /></Field>
              <ModalButtons onCancel={resetModal} submit="Create investigation" />
            </form>}

            {modal === "evidence" && <form onSubmit={handleAddEvidence} className="space-y-4">
              <Field label="Source or record title"><input autoFocus required value={evidenceTitle} onChange={(e) => setEvidenceTitle(e.target.value)} placeholder="e.g. Warehouse count sheet — 31 October" className="form-control" /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Source type"><select value={evidenceType} onChange={(e) => setEvidenceType(e.target.value as EvidenceSourceType)} className="form-control">{sourceTypes.map((option) => <option key={option}>{option}</option>)}</select></Field>
                <Field label="Source quality"><select value={evidenceQuality} onChange={(e) => setEvidenceQuality(e.target.value as EvidenceQuality)} className="form-control"><option value="primary">Primary source</option><option value="secondary">Secondary source</option><option value="unverified">Not yet assessed</option></select></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Record date"><input type="date" value={evidenceDate} onChange={(e) => setEvidenceDate(e.target.value)} className="form-control" /></Field>
                <Field label="Reference (optional)"><input value={evidenceReference} onChange={(e) => setEvidenceReference(e.target.value)} placeholder="Record ID, URL or location" className="form-control" /></Field>
              </div>
              <Field label="What does this source show?"><textarea required value={evidenceSummary} onChange={(e) => setEvidenceSummary(e.target.value)} rows={4} placeholder="Enter the relevant figures, statements or observations and keep the source context." className="form-control resize-y" /></Field>
              <ModalButtons onCancel={resetModal} submit="Save evidence record" />
            </form>}

            {modal === "finding" && <form onSubmit={handleAddFinding} className="space-y-4">
              <Field label="Finding or statement"><textarea autoFocus required value={findingStatement} onChange={(e) => setFindingStatement(e.target.value)} rows={3} placeholder="State the point being assessed without assigning blame." className="form-control resize-y" /></Field>
              <Field label="Assessment status"><select value={findingStatus} onChange={(e) => setFindingStatus(e.target.value as FindingStatus)} className="form-control">{findingStatuses.map((status) => <option key={status} value={status}>{findingLabels[status]}</option>)}</select></Field>
              <Field label="Reasoning and context (optional)"><textarea value={findingExplanation} onChange={(e) => setFindingExplanation(e.target.value)} rows={3} placeholder="Explain the evidence supporting this status and any remaining uncertainty." className="form-control resize-y" /></Field>
              <div><div className="mb-2 text-xs font-semibold text-foreground">Link evidence records</div>{activeCase?.evidence.length ? <div className="max-h-36 space-y-2 overflow-y-auto rounded-xl border border-border p-3">{activeCase.evidence.map((evidence) => <label key={evidence.id} className="flex items-start gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={selectedEvidenceIds.includes(evidence.id)} onChange={(e) => setSelectedEvidenceIds((current) => e.target.checked ? [...current, evidence.id] : current.filter((id) => id !== evidence.id))} className="mt-0.5 accent-primary" /><span><span className="font-medium text-foreground">{evidence.title}</span><span className="block">{evidence.sourceType} · {dateLabel(evidence.recordedAt)}</span></span></label>)}</div> : <p className="text-xs text-muted-foreground">No evidence records are available yet. This finding will have no linked sources.</p>}</div>
              <ModalButtons onCancel={resetModal} submit="Save finding" />
            </form>}

            {modal === "action" && <form onSubmit={handleAddAction} className="space-y-4">
              <Field label="Action required"><textarea autoFocus required value={actionTitle} onChange={(e) => setActionTitle(e.target.value)} rows={3} placeholder="Describe the check, correction or follow-up required." className="form-control resize-y" /></Field>
              <div className="grid gap-4 sm:grid-cols-2"><Field label="Owner (optional)"><input value={actionOwner} onChange={(e) => setActionOwner(e.target.value)} placeholder="Person or team responsible" className="form-control" /></Field><Field label="Due date (optional)"><input type="date" value={actionDueDate} onChange={(e) => setActionDueDate(e.target.value)} className="form-control" /></Field></div>
              <Field label="Related finding (optional)"><select value={actionFindingId} onChange={(e) => setActionFindingId(e.target.value)} className="form-control"><option value="">No linked finding</option>{activeCase?.findings.map((finding) => <option key={finding.id} value={finding.id}>{finding.statement.slice(0, 90)}</option>)}</select></Field>
              <ModalButtons onCancel={resetModal} submit="Save action" />
            </form>}

            {modal === "outcome" && <form onSubmit={handleVerifyOutcome} className="space-y-4">
              <div className="rounded-xl bg-muted/60 p-3 text-sm text-foreground">{activeCase?.actions.find((action) => action.id === outcomeActionId)?.title}</div>
              <Field label="What evidence demonstrates the outcome?"><textarea autoFocus required value={outcomeNote} onChange={(e) => setOutcomeNote(e.target.value)} rows={4} placeholder="Describe the observed result and the evidence used to confirm it. Do not mark as verified if the result has not been checked." className="form-control resize-y" /></Field>
              <ModalButtons onCancel={resetModal} submit="Record verified outcome" />
            </form>}
          </div>
        </div>
      )}

      <style>{`
        .form-control {
          display: block;
          width: 100%;
          min-height: 42px;
          border: 1px solid hsl(var(--border));
          border-radius: 0.75rem;
          background: hsl(var(--background));
          color: hsl(var(--foreground));
          padding: 0.65rem 0.8rem;
          font-size: 0.8125rem;
          outline: none;
        }
        .form-control:focus {
          border-color: hsl(var(--ring));
          box-shadow: 0 0 0 2px hsl(var(--ring) / 0.18);
        }
        .form-control::placeholder { color: hsl(var(--muted-foreground)); }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-xs font-semibold text-foreground">{label}</span>{children}</label>;
}

function ModalButtons({ onCancel, submit }: { onCancel: () => void; submit: string }) {
  return <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" onClick={onCancel} className="rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted">Cancel</button><button type="submit" className="rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground">{submit}</button></div>;
}

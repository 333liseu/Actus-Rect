/**
 * DECISIUM — cliente de API do front-end.
 *
 * Camada fina sobre o fetch, sempre contra /api/*. Todo o trabalho de IA
 * acontece no servidor: o front-end nunca vê a chave do Gemini.
 *
 * As rotas, os nomes de campo e os formatos abaixo são contrato com o backend
 * e não acompanham a mudança de marca — só o texto visível ao usuário mudou.
 */

export interface ApiError {
  status: number;
  message: string;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    ...init,
  });
  if (!res.ok) {
    let message = `O servidor recusou a solicitação (código ${res.status}). Tente novamente em instantes.`;
    try {
      const data = await res.json();
      message = data?.error ?? message;
    } catch {
      /* ignore */
    }
    const err: ApiError = { status: res.status, message };
    throw err;
  }
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) return (await res.json()) as T;
  return (await res.text()) as unknown as T;
}

export interface CaseFileRecord {
  id: string;
  caseId: string;
  type: string;
  name: string;
  path: string;
  mimeType?: string | null;
  size?: number | null;
  uploadedAt: string;
}

export interface PhaseOutputRecord {
  id: string;
  caseId: string;
  phaseNumber: number;
  executivePanelJson: string | null;
  technicalRecordJson: string | null;
  rawText: string | null;
  approved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageRecord {
  id: string;
  caseId: string;
  role: "user" | "assistant" | "system";
  content: string;
  phaseNumber: number | null;
  createdAt: string;
}

export interface ComparisonRecord {
  id: string;
  caseId: string | null;
  textA: string;
  textB: string;
  resultJson: string;
  createdAt: string;
}

export interface ExportArtifactRecord {
  id: string;
  caseId: string;
  type: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface PipelineRunRecord {
  id: string;
  caseId: string;
  status: "started" | "success" | "failed";
  startedAt: string;
  finishedAt: string | null;
  logsJson: string | null;
}

export interface CaseRecord {
  id: string;
  processNumber: string;
  court: string;
  district: string;
  caseClass: string;
  plaintiff: string;
  defendant: string;
  caseValue: string | null;
  mode: "automatic" | "copilot";
  currentPhase: number;
  status: "in_progress" | "pending_review" | "completed";
  riskLevel: "low" | "medium" | "high";
  maturityLevel: "low" | "medium" | "high";
  summary: string | null;
  permissions: string | null;
  createdAt: string;
  updatedAt: string;
  files?: CaseFileRecord[];
  phaseOutputs?: PhaseOutputRecord[];
  chatMessages?: ChatMessageRecord[];
  comparisons?: ComparisonRecord[];
  exports?: ExportArtifactRecord[];
  pipelineRuns?: PipelineRunRecord[];
}

export interface SystemStatus {
  aiEnabled: boolean;
  model: string;
  stats: { cases: number; phaseOutputs: number; chatMessages: number; comparisons: number };
  uptimeSeconds: number;
  now: string;
}

export const api = {
  listCases: () => request<CaseRecord[]>("/api/cases"),
  getCase: (id: string) => request<CaseRecord>(`/api/cases/${id}`),
  createCase: (body: Partial<CaseRecord>) =>
    request<CaseRecord>("/api/cases", { method: "POST", body: JSON.stringify(body) }),
  updateCase: (id: string, body: Partial<CaseRecord>) =>
    request<CaseRecord>(`/api/cases/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteCase: (id: string) => request<{ success: true }>(`/api/cases/${id}`, { method: "DELETE" }),
  duplicateCase: (id: string) => request<CaseRecord>(`/api/cases/${id}/duplicate`, { method: "POST" }),
  addFile: (id: string, body: Partial<CaseFileRecord>) =>
    request<CaseFileRecord>(`/api/cases/${id}/files`, { method: "POST", body: JSON.stringify(body) }),
  removeFile: (id: string, fileId: string) =>
    request<{ success: true }>(`/api/cases/${id}/files/${fileId}`, { method: "DELETE" }),

  runPhase: (id: string, phase: number) =>
    request<PhaseOutputRecord>(`/api/cases/${id}/phases/${phase}`, { method: "POST" }),
  regeneratePhase: (id: string, phase: number) =>
    request<PhaseOutputRecord>(`/api/cases/${id}/phases/${phase}/regenerate`, { method: "POST" }),
  approvePhase: (id: string, phase: number) =>
    request<{ success: true }>(`/api/cases/${id}/phases/${phase}/approve`, { method: "PATCH" }),
  runPipeline: (id: string, target = 5) =>
    request<{ success: true; runId: string; outputs: Array<{ phase: number; usedFallback: boolean }> }>(
      `/api/cases/${id}/pipeline`,
      { method: "POST", body: JSON.stringify({ target }) },
    ),

  listChat: (id: string) => request<ChatMessageRecord[]>(`/api/cases/${id}/chat`),
  sendChat: (id: string, content: string, phaseNumber: number | null) =>
    request<{ messages: ChatMessageRecord[]; usedFallback: boolean; error: string | null }>(
      `/api/cases/${id}/chat`,
      { method: "POST", body: JSON.stringify({ content, phaseNumber }) },
    ),
  clearChat: (id: string) => request<{ success: true }>(`/api/cases/${id}/chat`, { method: "DELETE" }),

  compareSentences: (textA: string, textB: string, caseId?: string) =>
    request<ComparisonRecord>("/api/comparisons", {
      method: "POST",
      body: JSON.stringify({ textA, textB, caseId: caseId ?? null }),
    }),
  listComparisons: (caseId?: string) =>
    request<ComparisonRecord[]>(`/api/comparisons${caseId ? `?caseId=${caseId}` : ""}`),
  deleteComparison: (id: string) =>
    request<{ success: true }>(`/api/comparisons/${id}`, { method: "DELETE" }),

  systemStatus: () => request<SystemStatus>("/api/system/status"),
  seedDemo: () => request<{ success: true; caseId: string }>("/api/demo/seed", { method: "POST" }),
  resetDemo: () => request<{ success: true; caseId: string }>("/api/demo/reset", { method: "POST" }),

  reportHtmlUrl: (id: string) => `/api/cases/${id}/report.html`,
  reportDownloadUrl: (id: string) => `/api/cases/${id}/report.html?download=1`,
  sentenceTxtUrl: (id: string) => `/api/cases/${id}/sentence.txt`,
  sentenceDocxUrl: (id: string) => `/api/cases/${id}/sentence.docx-mock`,
};

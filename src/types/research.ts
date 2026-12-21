export type ResearchType =
  | 'Riset Akademik/Jurnal'
  | 'Riset Terapan/Lapangan'
  | 'Policy Brief / Kajian Kebijakan'
  | 'Riset R&D Produk';

export type AgentId = 'semua' | 'agen1' | 'agen2' | 'agen3' | 'agen4';
export type SpecialistAgentId = 'agen1' | 'agen2' | 'agen3' | 'agen4';

export type SourceKind = 'Abstrak Jurnal' | 'Catatan Lapangan' | 'Kutipan Dokumen' | 'Data CSV/Tabel';

export interface SourceNote {
  id: string;
  title: string;
  kind: SourceKind;
  content: string;
  fileName?: string;
  createdAt: string;
}

export interface MatrixEntry {
  id: string;
  citationKey: string;
  authorSource: string;
  year: string;
  method: string;
  keyFindings: string;
  limitationsGap: string;
}

export interface VariableItem {
  name: string;
  role: string;
  indicators: string;
}

export interface RoadmapStep {
  phase: string;
  duration: string;
  activities: string;
  output: string;
}

export interface MethodologyArtifact {
  summary: string;
  methodologyType: string;
  methodologyRationale: string;
  researchQuestions: string[];
  objectives: string[];
  conceptualFramework: string;
  variables: VariableItem[];
  roadmap: RoadmapStep[];
  updatedAt?: string;
}

export interface SynthesisArtifact {
  consensus: string[];
  contradictions: string[];
  researchGaps: string[];
  hypotheses: string[];
  criticalAnalysis: string;
  updatedAt?: string;
}

export interface StageChecklist {
  problem: boolean;
  literature: boolean;
  synthesis: boolean;
  draft: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  agentId?: SpecialistAgentId;
  targetMention?: AgentId;
  content: string;
  timestamp: string;
  appliedArtifact?: 'methodology' | 'matrix' | 'synthesis' | 'draft';
  usedProvider?: 'gemini' | 'local';
  isError?: boolean;
}

export interface ProviderConfig {
  mode: 'gemini' | 'local';
  localEndpoint: string;
  localModel: string;
  localApiKey: string;
}

export interface ResearchProjectState {
  title: string;
  researchType: ResearchType;
  sources: SourceNote[];
  matrix: MatrixEntry[];
  methodology: MethodologyArtifact | null;
  synthesis: SynthesisArtifact | null;
  draftMarkdown: string;
  draftUpdatedAt?: string;
  checklist: StageChecklist;
  messages: ChatMessage[];
}

export interface AgentTurnPayload {
  targetAgent: AgentId;
  userMessage: string;
  project: {
    title: string;
    researchType: ResearchType;
    sources: SourceNote[];
    matrix: MatrixEntry[];
    methodology: MethodologyArtifact | null;
    synthesis: SynthesisArtifact | null;
    draftMarkdown: string;
  };
  history: Array<{
    role: 'user' | 'assistant';
    agentId?: SpecialistAgentId;
    content: string;
  }>;
}

export interface SingleAgentReply {
  agentId: SpecialistAgentId;
  reply: string;
  methodology?: MethodologyArtifact | null;
  matrixEntries?: MatrixEntry[] | null;
  synthesis?: SynthesisArtifact | null;
  draftMarkdown?: string | null;
}

export interface AgentTurnResponse {
  replies: SingleAgentReply[];
  usedProvider: 'gemini' | 'local';
  modelName: string;
}

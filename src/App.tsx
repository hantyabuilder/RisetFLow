import { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from './components/TopBar.tsx';
import { LeftSidebar } from './components/LeftSidebar.tsx';
import { ChatWorkspace } from './components/ChatWorkspace.tsx';
import { ArtifactPanel } from './components/ArtifactPanel.tsx';
import type { ArtifactTab } from './components/ArtifactPanel.tsx';
import { LocalEndpointModal } from './components/LocalEndpointModal.tsx';
import { AGENTS } from './constants/agents.ts';
import {
  createInitialEmptyProject,
  SAMPLE_PROJECT_DATA,
} from './data/sampleProject.ts';
import {
  buildResearchPackageMarkdown,
  matrixToCsv,
  slugifyFilename,
  triggerFileDownload,
} from './lib/exportUtils.ts';
import { runLocalMultiAgentTurn } from './lib/localLlm.ts';
import type {
  AgentId,
  AgentTurnPayload,
  AgentTurnResponse,
  ChatMessage,
  MatrixEntry,
  ProviderConfig,
  ResearchProjectState,
  ResearchType,
  SourceNote,
  SpecialistAgentId,
  StageChecklist,
} from './types/research.ts';

const PROJECT_STORAGE_KEY = 'risetflow_project_v1';
const PROVIDER_STORAGE_KEY = 'risetflow_provider_v1';

const DEFAULT_PROVIDER: ProviderConfig = {
  mode: 'gemini',
  localEndpoint: 'http://localhost:11434/v1',
  localModel: 'qwen2.5:7b-instruct',
  localApiKey: '',
};

function loadInitialProject(): ResearchProjectState {
  try {
    const raw = window.localStorage.getItem(PROJECT_STORAGE_KEY);
    if (!raw) return createInitialEmptyProject();
    const parsed = JSON.parse(raw) as ResearchProjectState;
    if (parsed && Array.isArray(parsed.messages) && Array.isArray(parsed.sources)) {
      return parsed;
    }
  } catch {
    // ignore corrupted local storage
  }
  return createInitialEmptyProject();
}

function loadInitialProvider(): ProviderConfig {
  try {
    const raw = window.localStorage.getItem(PROVIDER_STORAGE_KEY);
    if (!raw) return DEFAULT_PROVIDER;
    const parsed = JSON.parse(raw) as Partial<ProviderConfig>;
    return {
      mode: parsed.mode === 'local' ? 'local' : 'gemini',
      localEndpoint:
        typeof parsed.localEndpoint === 'string' && parsed.localEndpoint.trim()
          ? parsed.localEndpoint
          : DEFAULT_PROVIDER.localEndpoint,
      localModel:
        typeof parsed.localModel === 'string'
          ? parsed.localModel
          : DEFAULT_PROVIDER.localModel,
      // Keep optional local bearer token strictly in memory
      localApiKey: '',
    };
  } catch {
    return DEFAULT_PROVIDER;
  }
}

export default function App() {
  const [project, setProject] = useState<ResearchProjectState>(() =>
    loadInitialProject()
  );
  const [provider, setProvider] = useState<ProviderConfig>(() =>
    loadInitialProvider()
  );
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<AgentId>('semua');
  const [activeTab, setActiveTab] = useState<ArtifactTab>('matrix');
  const [artifactExpanded, setArtifactExpanded] = useState(false);
  const [mobilePane, setMobilePane] = useState<'project' | 'chat' | 'artifact'>('chat');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState('Tim agen sedang bekerja...');
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Persist project locally for offline continuity
  useEffect(() => {
    try {
      window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(project));
    } catch {
      // storage quota guard
    }
  }, [project]);

  // Persist non-secret provider preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(
        PROVIDER_STORAGE_KEY,
        JSON.stringify({
          mode: provider.mode,
          localEndpoint: provider.localEndpoint,
          localModel: provider.localModel,
        })
      );
    } catch {
      // ignore
    }
  }, [provider.mode, provider.localEndpoint, provider.localModel]);

  // Check Gemini backend health once on boot
  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { geminiConfigured?: boolean } | null) => {
        if (data && typeof data.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => setGeminiConfigured(null));
  }, []);

  const handleLoadSample = useCallback(() => {
    const introMsg: ChatMessage = {
      id: `sample-msg-${Date.now()}`,
      role: 'assistant',
      agentId: 'agen2',
      content:
        'Contoh proyek **"Efektivitas Sistem Irigasi Tetes Otomatis Berbasis Sensor Kelembapan Tanah"** beserta **4 sumber referensi** (3 abstrak jurnal dan 1 catatan lapangan demplot) telah dimuat.\n\nMatriks Pustaka awal sudah siap di panel kanan. Anda dapat langsung mencoba:\n- Klik **Susun Desain & Metodologi** agar Agen 1 menyusun RQ dan peta jalan.\n- Klik **Cari Research Gap & Kontradiksi** agar Agen 3 memetakan perbedaan temuan antar-sumber.\n- Klik **Tulis Draf Laporan IMRAD** agar Agen 4 menyusun naskah lengkap bersitasi ketat.',
      timestamp: new Date().toISOString(),
      appliedArtifact: 'matrix',
    };

    setProject({
      ...SAMPLE_PROJECT_DATA,
      messages: [...project.messages.slice(0, 1), introMsg],
    });
    setActiveTab('matrix');
    setMobilePane('chat');
    showToast('Contoh proyek & 4 sumber referensi berhasil dimuat.');
  }, [project.messages, showToast]);

  const handleConfirmReset = useCallback(() => {
    abortRef.current?.abort();
    setIsBusy(false);
    setProject(createInitialEmptyProject());
    setConfirmResetOpen(false);
    setMobilePane('chat');
    showToast('Proyek riset telah direset.');
  }, [showToast]);

  const handleAddSource = useCallback(
    (source: Omit<SourceNote, 'id' | 'createdAt'>) => {
      const nextSource: SourceNote = {
        ...source,
        id: `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setProject((prev) => ({
        ...prev,
        sources: [...prev.sources, nextSource],
      }));
      showToast(`Sumber "${nextSource.title}" ditambahkan ke Bank Referensi.`);
    },
    [showToast]
  );

  const handleRemoveSource = useCallback((id: string) => {
    setProject((prev) => ({
      ...prev,
      sources: prev.sources.filter((s) => s.id !== id),
    }));
  }, []);

  const handleToggleChecklist = useCallback((key: keyof StageChecklist) => {
    setProject((prev) => ({
      ...prev,
      checklist: {
        ...prev.checklist,
        [key]: !prev.checklist[key],
      },
    }));
  }, []);

  const handleAddMatrixEntry = useCallback(
    (entry: Omit<MatrixEntry, 'id'>) => {
      const row: MatrixEntry = {
        ...entry,
        id: `mx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setProject((prev) => ({
        ...prev,
        matrix: [...prev.matrix, row],
        checklist: { ...prev.checklist, literature: true },
      }));
      showToast('Entri baru ditambahkan ke Matriks Pustaka.');
    },
    [showToast]
  );

  const handleDeleteMatrixEntry = useCallback((id: string) => {
    setProject((prev) => ({
      ...prev,
      matrix: prev.matrix.filter((m) => m.id !== id),
    }));
  }, []);

  const handleDownloadCsv = useCallback(() => {
    if (project.matrix.length === 0) {
      showToast('Matriks Pustaka masih kosong.');
      return;
    }
    const csv = matrixToCsv(project.matrix);
    triggerFileDownload(
      `${slugifyFilename(project.title)}-matriks-pustaka.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
    showToast('Tabel Matriks Pustaka berhasil diekspor ke CSV.');
  }, [project.matrix, project.title, showToast]);

  const handleDownloadPackage = useCallback(() => {
    const md = buildResearchPackageMarkdown(project);
    triggerFileDownload(
      `${slugifyFilename(project.title)}-paket-riset.md`,
      md,
      'text/markdown;charset=utf-8;'
    );
    showToast('Paket Manajemen Riset (.md) berhasil diunduh.');
  }, [project, showToast]);

  const handleJumpToArtifact = useCallback(
    (artifact: 'methodology' | 'matrix' | 'synthesis' | 'draft') => {
      if (artifact === 'matrix') setActiveTab('matrix');
      else if (artifact === 'draft') setActiveTab('draft');
      else setActiveTab('methodology');
      setMobilePane('artifact');
    },
    []
  );

  const handleSendMessage = useCallback(
    async (rawText: string, agentOverride?: AgentId) => {
      const trimmed = rawText.trim();
      if (!trimmed || isBusy) return;

      const targetAgent = agentOverride ?? selectedAgent;
      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        targetMention: targetAgent,
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      const historySnapshot = project.messages
        .filter((m) => !m.isError && (m.role === 'user' || m.role === 'assistant'))
        .slice(-10)
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          agentId: m.agentId,
          content: m.content,
        }));

      setProject((prev) => ({
        ...prev,
        messages: [...prev.messages, userMsg],
      }));
      setMobilePane('chat');
      setIsBusy(true);
      setBusyLabel(
        targetAgent === 'semua'
          ? 'Tim agen sedang berkolaborasi menyusun respons...'
          : `${AGENTS[targetAgent].fullName} sedang menganalisis...`
      );

      const controller = new AbortController();
      abortRef.current = controller;

      const payload: AgentTurnPayload = {
        targetAgent,
        userMessage: trimmed,
        project: {
          title: project.title,
          researchType: project.researchType,
          sources: project.sources,
          matrix: project.matrix,
          methodology: project.methodology,
          synthesis: project.synthesis,
          draftMarkdown: project.draftMarkdown,
        },
        history: historySnapshot,
      };

      try {
        let data: AgentTurnResponse;

        if (provider.mode === 'local') {
          data = await runLocalMultiAgentTurn(provider, payload, controller.signal);
        } else {
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal,
          });
          const body = (await response.json().catch(() => ({}))) as
            | (AgentTurnResponse & { error?: string })
            | { error?: string };

          if (!response.ok) {
            throw new Error(body?.error || `HTTP ${response.status}: Gagal menghubungi server.`);
          }
          data = body as AgentTurnResponse;
        }

        const newMessages: ChatMessage[] = [];
        let lastTab: ArtifactTab | null = null;

        setProject((prev) => {
          let nextMethodology = prev.methodology;
          let nextMatrix = prev.matrix;
          let nextSynthesis = prev.synthesis;
          let nextDraft = prev.draftMarkdown;
          let nextDraftUpdatedAt = prev.draftUpdatedAt;
          const nextChecklist = { ...prev.checklist };

          data.replies.forEach((rep, idx) => {
            let appliedArtifact: ChatMessage['appliedArtifact'];

            if (rep.methodology) {
              nextMethodology = {
                ...rep.methodology,
                updatedAt: new Date().toISOString(),
              };
              nextChecklist.problem = true;
              appliedArtifact = 'methodology';
              lastTab = 'methodology';
            }

            if (rep.matrixEntries && rep.matrixEntries.length > 0) {
              nextMatrix = rep.matrixEntries.map((entry, eIdx) => ({
                id: entry.id || `mx-${Date.now()}-${eIdx}`,
                citationKey: entry.citationKey || entry.authorSource || `Sumber ${eIdx + 1}`,
                authorSource: entry.authorSource || '-',
                year: entry.year || '-',
                method: entry.method || '-',
                keyFindings: entry.keyFindings || '-',
                limitationsGap: entry.limitationsGap || '-',
              }));
              nextChecklist.literature = true;
              appliedArtifact = 'matrix';
              lastTab = 'matrix';
            }

            if (rep.synthesis) {
              nextSynthesis = {
                ...rep.synthesis,
                updatedAt: new Date().toISOString(),
              };
              nextChecklist.synthesis = true;
              appliedArtifact = 'synthesis';
              lastTab = 'methodology';
            }

            if (rep.draftMarkdown && rep.draftMarkdown.trim()) {
              nextDraft = rep.draftMarkdown.trim();
              nextDraftUpdatedAt = new Date().toISOString();
              nextChecklist.draft = true;
              appliedArtifact = 'draft';
              lastTab = 'draft';
            }

            newMessages.push({
              id: `ast-${Date.now()}-${idx}`,
              role: 'assistant',
              agentId: rep.agentId,
              content: rep.reply,
              timestamp: new Date().toISOString(),
              appliedArtifact,
              usedProvider: data.usedProvider,
            });
          });

          return {
            ...prev,
            methodology: nextMethodology,
            matrix: nextMatrix,
            synthesis: nextSynthesis,
            draftMarkdown: nextDraft,
            draftUpdatedAt: nextDraftUpdatedAt,
            checklist: nextChecklist,
            messages: [...prev.messages, ...newMessages],
          };
        });

        if (lastTab) {
          setActiveTab(lastTab);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          showToast('Permintaan dihentikan.');
        } else {
          const message =
            err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses pesan.';
          const fallbackAgent: SpecialistAgentId =
            targetAgent === 'semua' ? 'agen1' : targetAgent;
          setProject((prev) => ({
            ...prev,
            messages: [
              ...prev.messages,
              {
                id: `err-${Date.now()}`,
                role: 'assistant',
                agentId: fallbackAgent,
                content: `**Tidak dapat memproses permintaan:** ${message}`,
                timestamp: new Date().toISOString(),
                isError: true,
              },
            ],
          }));
        }
      } finally {
        setIsBusy(false);
        abortRef.current = null;
      }
    },
    [isBusy, project, provider, selectedAgent, showToast]
  );

  const handleTriggerAgent = useCallback(
    (agentId: SpecialistAgentId, prompt: string) => {
      setSelectedAgent(agentId);
      handleSendMessage(prompt, agentId);
    },
    [handleSendMessage]
  );

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-[#F8F7F4] text-slate-800">
      <TopBar
        provider={provider}
        geminiConfigured={geminiConfigured}
        onOpenSettings={() => setSettingsOpen(true)}
        onLoadSample={handleLoadSample}
        onResetProject={() => setConfirmResetOpen(true)}
        onDownloadPackage={handleDownloadPackage}
      />

      {/* Mobile / Tablet Pane Switcher */}
      <div className="lg:hidden shrink-0 flex border-b border-stone-200 bg-white px-2">
        {(
          [
            { id: 'project', label: 'Proyek & Sumber' },
            { id: 'chat', label: 'Chat Tim' },
            { id: 'artifact', label: 'Artefak' },
          ] as const
        ).map((pane) => (
          <button
            key={pane.id}
            type="button"
            onClick={() => setMobilePane(pane.id)}
            className={`flex-1 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              mobilePane === pane.id
                ? 'border-indigo-900 text-indigo-950'
                : 'border-transparent text-slate-500'
            }`}
          >
            {pane.label}
          </button>
        ))}
      </div>

      {/* Main 3-Column Chat-First Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Column 1: Left Sidebar */}
        <div
          className={`${
            mobilePane === 'project' ? 'flex' : 'hidden'
          } lg:flex w-full lg:w-[272px] xl:w-[288px] shrink-0 h-full flex-col overflow-hidden`}
        >
          <LeftSidebar
            title={project.title}
            researchType={project.researchType}
            sources={project.sources}
            checklist={project.checklist}
            onTitleChange={(title: string) =>
              setProject((prev) => ({ ...prev, title }))
            }
            onResearchTypeChange={(researchType: ResearchType) =>
              setProject((prev) => ({ ...prev, researchType }))
            }
            onAddSource={handleAddSource}
            onRemoveSource={handleRemoveSource}
            onToggleChecklist={handleToggleChecklist}
            onLoadSample={handleLoadSample}
          />
        </div>

        {/* Column 2: Wide Center Interactive Chatbox */}
        <div
          className={`${
            mobilePane === 'chat' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 h-full flex-col overflow-hidden`}
        >
          <ChatWorkspace
            messages={project.messages}
            projectTitle={project.title}
            selectedAgent={selectedAgent}
            provider={provider}
            isBusy={isBusy}
            busyLabel={busyLabel}
            onSelectAgent={setSelectedAgent}
            onSendMessage={handleSendMessage}
            onStopRequest={() => abortRef.current?.abort()}
            onClearChat={() =>
              setProject((prev) => ({
                ...prev,
                messages: createInitialEmptyProject().messages,
              }))
            }
            onJumpToArtifact={handleJumpToArtifact}
          />
        </div>

        {/* Column 3: Right Artifact Workspace */}
        <div
          className={`${
            mobilePane === 'artifact' ? 'flex' : 'hidden'
          } lg:flex w-full ${
            artifactExpanded
              ? 'lg:w-[460px] xl:w-[620px]'
              : 'lg:w-[340px] xl:w-[420px]'
          } shrink-0 h-full flex-col overflow-hidden transition-[width] duration-200`}
        >
          <ArtifactPanel
            activeTab={activeTab}
            onTabChange={setActiveTab}
            expanded={artifactExpanded}
            onToggleExpand={() => setArtifactExpanded((p) => !p)}
            matrix={project.matrix}
            methodology={project.methodology}
            synthesis={project.synthesis}
            draftMarkdown={project.draftMarkdown}
            isBusy={isBusy}
            onAddMatrixEntry={handleAddMatrixEntry}
            onDeleteMatrixEntry={handleDeleteMatrixEntry}
            onUpdateDraft={(draftMarkdown) =>
              setProject((prev) => ({
                ...prev,
                draftMarkdown,
                draftUpdatedAt: new Date().toISOString(),
                checklist: {
                  ...prev.checklist,
                  draft: Boolean(draftMarkdown.trim()),
                },
              }))
            }
            onDownloadCsv={handleDownloadCsv}
            onDownloadPackage={handleDownloadPackage}
            onTriggerAgent={handleTriggerAgent}
          />
        </div>
      </div>

      {/* Settings Modal */}
      <LocalEndpointModal
        open={settingsOpen}
        config={provider}
        geminiConfigured={geminiConfigured}
        onClose={() => setSettingsOpen(false)}
        onSave={(next) => {
          setProvider(next);
          showToast(
            next.mode === 'local'
              ? `Beralih ke Endpoint Lokal (${next.localModel || 'OpenAI-compatible'}).`
              : 'Beralih ke mode Gemini Cloud.'
          );
        }}
      />

      {/* Lightweight Reset Confirmation Dialog (avoids window.confirm) */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="w-full max-w-sm rounded-lg border border-stone-200 bg-white p-5 shadow-xl space-y-4">
            <h2
              id="reset-dialog-title"
              className="font-editorial text-lg font-semibold text-slate-900"
            >
              Reset proyek riset?
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Seluruh sumber referensi, tabel matriks, peta metodologi, draf naskah, dan riwayat chat di browser ini akan dihapus. Pastikan Anda sudah mengunduh paket riset bila diperlukan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
              >
                Ya, Reset Semua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 rounded-md bg-slate-900 text-white px-4 py-2 text-xs font-medium shadow-lg pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

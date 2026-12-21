import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowRight,
  Loader2,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import {
  AGENTS,
  MENTION_ORDER,
  QUICK_CHIPS,
} from '../constants/agents.ts';
import type {
  AgentId,
  ChatMessage,
  ProviderConfig,
  SpecialistAgentId,
} from '../types/research.ts';

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  projectTitle: string;
  selectedAgent: AgentId;
  provider: ProviderConfig;
  isBusy: boolean;
  busyLabel: string;
  onSelectAgent: (id: AgentId) => void;
  onSendMessage: (text: string, agentOverride?: AgentId) => void;
  onStopRequest: () => void;
  onClearChat: () => void;
  onJumpToArtifact: (artifact: 'methodology' | 'matrix' | 'synthesis' | 'draft') => void;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

const ARTIFACT_LABELS: Record<'methodology' | 'matrix' | 'synthesis' | 'draft', string> = {
  methodology: 'Buka Peta Metodologi',
  matrix: 'Buka Matriks Pustaka',
  synthesis: 'Buka Analisis Sintesis',
  draft: 'Buka Draf Naskah Riset',
};

export function ChatWorkspace({
  messages,
  projectTitle,
  selectedAgent,
  provider,
  isBusy,
  busyLabel,
  onSelectAgent,
  onSendMessage,
  onStopRequest,
  onClearChat,
  onJumpToArtifact,
}: ChatWorkspaceProps) {
  const [inputText, setInputText] = useState('');
  const [showMentionPopup, setShowMentionPopup] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isBusy]);

  function handleInputChange(value: string) {
    setInputText(value);
    const cursorPos = textareaRef.current?.selectionStart ?? value.length;
    const beforeCursor = value.slice(0, cursorPos);
    const match = beforeCursor.match(/(?:^|\s)@([^\s]*)$/);
    if (match) {
      setShowMentionPopup(true);
      setMentionQuery(match[1].toLowerCase());
    } else {
      setShowMentionPopup(false);
      setMentionQuery('');
    }
  }

  function applyMentionSelection(agentId: AgentId) {
    onSelectAgent(agentId);
    const cursorPos = textareaRef.current?.selectionStart ?? inputText.length;
    const beforeCursor = inputText.slice(0, cursorPos);
    const afterCursor = inputText.slice(cursorPos);
    const replacedBefore = beforeCursor.replace(/(?:^|\s)@([^\s]*)$/, (full) =>
      full.startsWith(' ') ? ' ' : ''
    );
    const nextValue = (replacedBefore + afterCursor).replace(/^\s+/, '');
    setInputText(nextValue);
    setShowMentionPopup(false);
    setMentionQuery('');
    textareaRef.current?.focus();
  }

  function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (!inputText.trim() || isBusy) return;
    const text = inputText.trim();
    // Parse explicit leading @mention if user typed one
    let effectiveAgent: AgentId = selectedAgent;
    let cleanedText = text;
    for (const id of MENTION_ORDER) {
      const m = AGENTS[id].mention.toLowerCase();
      if (text.toLowerCase().startsWith(m)) {
        effectiveAgent = id;
        cleanedText = text.slice(AGENTS[id].mention.length).trim() || text;
        onSelectAgent(id);
        break;
      }
    }
    setInputText('');
    setShowMentionPopup(false);
    onSendMessage(cleanedText, effectiveAgent);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    } else if (e.key === 'Escape' && showMentionPopup) {
      setShowMentionPopup(false);
    }
  }

  const filteredMentions = MENTION_ORDER.filter((id) => {
    if (!mentionQuery) return true;
    const meta = AGENTS[id];
    return (
      meta.mention.toLowerCase().includes(mentionQuery) ||
      meta.shortName.toLowerCase().includes(mentionQuery) ||
      meta.fullName.toLowerCase().includes(mentionQuery)
    );
  });

  const providerCaption =
    provider.mode === 'local'
      ? `Endpoint Lokal · ${provider.localModel || 'model belum dipilih'}`
      : 'Gemini Cloud · gemini-helium';

  return (
    <main className="flex flex-col h-full min-w-0 bg-white">
      {/* Sub-header inside Chat Workspace */}
      <div className="shrink-0 h-11 px-4 lg:px-6 border-b border-stone-200 bg-[#FBFAF8] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0 truncate">
          <span className="font-semibold text-slate-900 truncate max-w-[260px] lg:max-w-[380px]">
            {projectTitle.trim() || 'Ruang Kolaborasi 4 Agen'}
          </span>
          <span aria-hidden="true" className="text-stone-300 shrink-0">
            ·
          </span>
          <span className="truncate font-mono text-[11px] text-slate-500">
            {providerCaption}
          </span>
        </div>
        <button
          type="button"
          onClick={onClearChat}
          title="Bersihkan percakapan"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Hapus Chat</span>
        </button>
      </div>

      {/* Scrollable Chat Thread */}
      <div className="flex-1 overflow-y-auto studio-scroll px-4 lg:px-8 py-6">
        <div className="mx-auto max-w-3xl space-y-6">
          {messages.map((msg) => {
            if (msg.role === 'user') {
              const targetMeta = msg.targetMention ? AGENTS[msg.targetMention] : null;
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-lg bg-indigo-900 text-white px-4 py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-4 text-[11px] text-indigo-200">
                      <span className="font-medium">
                        Anda {targetMeta ? `→ ${targetMeta.mention}` : ''}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {msg.content}
                    </p>
                  </div>
                </div>
              );
            }

            const agentId: SpecialistAgentId = msg.agentId ?? 'agen1';
            const meta = AGENTS[agentId];

            return (
              <article
                key={msg.id}
                className={`rounded-lg border px-4 py-3.5 space-y-2.5 ${
                  msg.isError
                    ? 'border-red-200 bg-red-50/70'
                    : 'border-stone-200 bg-[#FBFAF8]'
                }`}
              >
                <header className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border text-[11px] font-mono font-semibold ${meta.accentBg} ${meta.accentText} ${meta.accentBorder}`}
                    >
                      {meta.badgeText}
                    </span>
                    <div className="flex items-baseline gap-2 min-w-0 truncate">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {meta.fullName}
                      </span>
                      <span aria-hidden="true" className="text-stone-300 hidden sm:inline">
                        ·
                      </span>
                      <span className="text-[11px] text-slate-500 hidden sm:inline truncate">
                        {meta.mention}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {formatTime(msg.timestamp)}
                  </span>
                </header>

                <div className={`academic-prose ${msg.isError ? 'text-red-800' : ''}`}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.content}
                  </ReactMarkdown>
                </div>

                {msg.appliedArtifact && !msg.isError && (
                  <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      Artefak panel kanan telah diperbarui.
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToArtifact(msg.appliedArtifact!)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-800 hover:text-indigo-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{ARTIFACT_LABELS[msg.appliedArtifact]}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}

          {isBusy && (
            <div className="rounded-lg border border-stone-200 bg-[#FBFAF8] px-4 py-3.5 flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-800 shrink-0" />
              <span className="text-sm text-slate-700">{busyLabel}</span>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </div>

      {/* Bottom Composer Dock */}
      <div className="shrink-0 border-t border-stone-200 bg-[#F8F7F4] px-4 lg:px-8 pt-3 pb-4">
        <div className="mx-auto max-w-3xl space-y-2.5">
          {/* 4 Quick Command Chips */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 studio-scroll"
            aria-label="Perintah cepat"
          >
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                disabled={isBusy}
                onClick={() => {
                  onSelectAgent(chip.targetAgent);
                  onSendMessage(chip.prompt, chip.targetAgent);
                }}
                className="px-3 py-1.5 rounded-md border border-stone-300 bg-white hover:border-indigo-300 hover:bg-indigo-50/50 text-xs font-medium text-slate-700 hover:text-indigo-900 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Composer Card */}
          <div className="relative rounded-lg border border-stone-300 bg-white focus-within:border-indigo-700 focus-within:ring-1 focus-within:ring-indigo-700 transition-colors">
            {/* Inline @Mention Autocomplete Popover */}
            {showMentionPopup && filteredMentions.length > 0 && (
              <div
                role="listbox"
                aria-label="Pilih agen tujuan"
                className="absolute bottom-full left-2 mb-2 w-72 rounded-md border border-stone-200 bg-white shadow-lg py-1 z-20"
              >
                {filteredMentions.map((id) => {
                  const meta = AGENTS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applyMentionSelection(id)}
                      className="w-full px-3 py-2 text-left hover:bg-indigo-50 transition-colors flex items-start gap-2.5 cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 inline-flex h-5 w-7 shrink-0 items-center justify-center rounded border text-[10px] font-mono font-semibold ${meta.accentBg} ${meta.accentText} ${meta.accentBorder}`}
                      >
                        {meta.badgeText}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-slate-900">
                          {meta.mention}
                        </span>
                        <span className="block text-[11px] text-slate-500 truncate">
                          {meta.fullName}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* @Mention Selector Bar */}
            <div className="flex items-center gap-1 px-2.5 pt-2 pb-1.5 border-b border-stone-100 overflow-x-auto studio-scroll">
              {MENTION_ORDER.map((id) => {
                const meta = AGENTS[id];
                const active = selectedAgent === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectAgent(id)}
                    title={meta.summary}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-indigo-900 text-white'
                        : 'text-slate-600 hover:bg-stone-100 hover:text-slate-900'
                    }`}
                  >
                    {meta.mention}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="flex items-end gap-2 p-2.5">
              <textarea
                ref={textareaRef}
                rows={2}
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Kirim instruksi ke ${AGENTS[selectedAgent].mention} (ketik @ untuk berganti agen)...`}
                aria-label="Pesan untuk agen riset"
                className="flex-1 resize-none bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none max-h-40 py-1 px-1"
              />
              {isBusy ? (
                <button
                  type="button"
                  onClick={onStopRequest}
                  title="Hentikan proses"
                  aria-label="Hentikan proses"
                  className="inline-flex items-center justify-center h-9 w-9 shrink-0 rounded-md bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  title="Kirim pesan"
                  aria-label="Kirim pesan"
                  className="inline-flex items-center justify-center h-9 w-9 shrink-0 rounded-md bg-indigo-900 hover:bg-indigo-800 disabled:bg-stone-200 disabled:text-stone-400 text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </form>
          </div>

          <p className="text-[11px] text-slate-500 text-center">
            Tekan <span className="font-mono">Enter</span> untuk kirim · <span className="font-mono">Shift+Enter</span> untuk baris baru · Sitasi naskah merujuk ketat pada Matriks Pustaka.
          </p>
        </div>
      </div>
    </main>
  );
}

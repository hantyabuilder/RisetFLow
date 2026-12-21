import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  copyTextToClipboard,
  findVerifiedCitationsInDraft,
} from '../lib/exportUtils.ts';
import type {
  MatrixEntry,
  MethodologyArtifact,
  SpecialistAgentId,
  SynthesisArtifact,
} from '../types/research.ts';

export type ArtifactTab = 'matrix' | 'methodology' | 'draft';

interface ArtifactPanelProps {
  activeTab: ArtifactTab;
  onTabChange: (tab: ArtifactTab) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  matrix: MatrixEntry[];
  methodology: MethodologyArtifact | null;
  synthesis: SynthesisArtifact | null;
  draftMarkdown: string;
  isBusy: boolean;
  onAddMatrixEntry: (entry: Omit<MatrixEntry, 'id'>) => void;
  onDeleteMatrixEntry: (id: string) => void;
  onUpdateDraft: (markdown: string) => void;
  onDownloadCsv: () => void;
  onDownloadPackage: () => void;
  onTriggerAgent: (agentId: SpecialistAgentId, prompt: string) => void;
}

export function ArtifactPanel({
  activeTab,
  onTabChange,
  expanded,
  onToggleExpand,
  matrix,
  methodology,
  synthesis,
  draftMarkdown,
  isBusy,
  onAddMatrixEntry,
  onDeleteMatrixEntry,
  onUpdateDraft,
  onDownloadCsv,
  onDownloadPackage,
  onTriggerAgent,
}: ArtifactPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddMatrix, setShowAddMatrix] = useState(false);
  const [newEntry, setNewEntry] = useState<Omit<MatrixEntry, 'id'>>({
    citationKey: '',
    authorSource: '',
    year: '',
    method: '',
    keyFindings: '',
    limitationsGap: '',
  });
  const [draftView, setDraftView] = useState<'preview' | 'edit'>('preview');
  const [copied, setCopied] = useState(false);

  const filteredMatrix = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matrix;
    return matrix.filter(
      (item) =>
        item.citationKey.toLowerCase().includes(q) ||
        item.authorSource.toLowerCase().includes(q) ||
        item.year.toLowerCase().includes(q) ||
        item.method.toLowerCase().includes(q) ||
        item.keyFindings.toLowerCase().includes(q) ||
        item.limitationsGap.toLowerCase().includes(q)
    );
  }, [matrix, searchQuery]);

  const citationAudit = useMemo(
    () => findVerifiedCitationsInDraft(draftMarkdown, matrix),
    [draftMarkdown, matrix]
  );

  function handleSaveMatrixEntry(e: FormEvent) {
    e.preventDefault();
    if (!newEntry.authorSource.trim() || !newEntry.keyFindings.trim()) return;
    const key =
      newEntry.citationKey.trim() ||
      `${newEntry.authorSource.split(',')[0].trim()} (${newEntry.year.trim() || 'n.d.'})`;
    onAddMatrixEntry({
      ...newEntry,
      citationKey: key,
      authorSource: newEntry.authorSource.trim(),
      year: newEntry.year.trim() || '-',
      method: newEntry.method.trim() || '-',
      keyFindings: newEntry.keyFindings.trim(),
      limitationsGap: newEntry.limitationsGap.trim() || '-',
    });
    setNewEntry({
      citationKey: '',
      authorSource: '',
      year: '',
      method: '',
      keyFindings: '',
      limitationsGap: '',
    });
    setShowAddMatrix(false);
  }

  async function handleCopyDraft() {
    if (!draftMarkdown.trim()) return;
    const ok = await copyTextToClipboard(draftMarkdown);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <aside className="flex flex-col h-full bg-[#F8F7F4] border-l border-stone-200 overflow-hidden">
      {/* Tab Navigation */}
      <div className="shrink-0 h-11 px-3 border-b border-stone-200 bg-white flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Workspace artefak riset"
          className="flex items-center gap-1 overflow-x-auto studio-scroll"
        >
          {(
            [
              { id: 'matrix', label: 'Matriks Pustaka', count: matrix.length },
              { id: 'methodology', label: 'Peta Metodologi', count: null },
              { id: 'draft', label: 'Draf Naskah Riset', count: null },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`px-2.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-indigo-900 text-indigo-950'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== null && tab.count > 0 && (
                  <span className="ml-1.5 font-mono text-[11px] font-normal text-slate-400 tabular-nums">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleExpand}
          title={expanded ? 'Perkecil panel artefak' : 'Perluas panel artefak'}
          aria-label={expanded ? 'Perkecil panel artefak' : 'Perluas panel artefak'}
          className="hidden xl:inline-flex p-1.5 text-slate-400 hover:text-slate-800 rounded transition-colors shrink-0 cursor-pointer"
        >
          {expanded ? (
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4">
        {activeTab === 'matrix' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari penulis, metode, temuan..."
                  className="w-full rounded-md border border-stone-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddMatrix((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Baris Baru</span>
              </button>
            </div>

            {showAddMatrix && (
              <form
                onSubmit={handleSaveMatrixEntry}
                className="rounded-md border border-stone-300 bg-white p-3 space-y-2"
              >
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={newEntry.authorSource}
                    onChange={(e) =>
                      setNewEntry((p) => ({ ...p, authorSource: e.target.value }))
                    }
                    placeholder="Penulis / Sumber"
                    className="col-span-2 rounded border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newEntry.year}
                    onChange={(e) =>
                      setNewEntry((p) => ({ ...p, year: e.target.value }))
                    }
                    placeholder="Tahun"
                    className="rounded border border-stone-300 px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:border-indigo-700 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={newEntry.citationKey}
                  onChange={(e) =>
                    setNewEntry((p) => ({ ...p, citationKey: e.target.value }))
                  }
                  placeholder="Kode sitasi (opsional, misal: Santoso et al. (2024))"
                  className="w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={newEntry.method}
                  onChange={(e) =>
                    setNewEntry((p) => ({ ...p, method: e.target.value }))
                  }
                  placeholder="Metode penelitian"
                  className="w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                />
                <textarea
                  rows={2}
                  required
                  value={newEntry.keyFindings}
                  onChange={(e) =>
                    setNewEntry((p) => ({ ...p, keyFindings: e.target.value }))
                  }
                  placeholder="Temuan kunci..."
                  className="w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={newEntry.limitationsGap}
                  onChange={(e) =>
                    setNewEntry((p) => ({ ...p, limitationsGap: e.target.value }))
                  }
                  placeholder="Keterbatasan / Gap penelitian..."
                  className="w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddMatrix(false)}
                    className="px-2.5 py-1 text-xs text-slate-600 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-semibold text-white bg-teal-800 hover:bg-teal-700 rounded cursor-pointer"
                  >
                    Simpan Entri
                  </button>
                </div>
              </form>
            )}

            {matrix.length === 0 ? (
              <div className="rounded-md border border-dashed border-stone-300 bg-white/70 p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-800">
                  Matriks Pustaka masih kosong
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Tambahkan potongan abstrak jurnal di Bank Referensi kiri, lalu minta Agen 2 mengekstraknya ke tabel bukti ini.
                </p>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    onTriggerAgent(
                      'agen2',
                      'Ekstrak seluruh sumber di Bank Referensi ke dalam tabel Matriks Pustaka terstruktur.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-800 hover:bg-teal-700 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                >
                  <span>Ekstrak dengan @Agen2-Pustaka</span>
                </button>
              </div>
            ) : (
              <div className="rounded-md border border-stone-200 bg-white overflow-x-auto">
                <table className="w-full min-w-[560px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8F7F4] border-b border-stone-200 text-slate-600">
                      <th className="py-2.5 px-3 font-semibold">Penulis / Sumber</th>
                      <th className="py-2.5 px-2.5 font-semibold w-14">Tahun</th>
                      <th className="py-2.5 px-3 font-semibold">Metode</th>
                      <th className="py-2.5 px-3 font-semibold">Temuan Kunci</th>
                      <th className="py-2.5 px-3 font-semibold">Keterbatasan / Gap</th>
                      <th className="py-2.5 px-2 w-8" aria-label="Aksi" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredMatrix.map((row) => (
                      <tr key={row.id} className="hover:bg-stone-50/70 align-top">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {row.citationKey}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {row.authorSource}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 font-mono tabular-nums text-slate-700">
                          {row.year}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 leading-relaxed">
                          {row.method}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800 leading-relaxed">
                          {row.keyFindings}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 leading-relaxed">
                          {row.limitationsGap}
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteMatrixEntry(row.id)}
                            title="Hapus baris"
                            aria-label={`Hapus ${row.citationKey}`}
                            className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredMatrix.length === 0 && (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    Tidak ada baris matriks yang cocok dengan pencarian.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'methodology' && (
          <div className="space-y-6">
            {!methodology ? (
              <div className="rounded-md border border-dashed border-stone-300 bg-white/70 p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-800">
                  Peta Metodologi belum disusun
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Minta Agen 1 menyusun rumusan masalah, variabel, pemilihan metodologi, dan peta jalan riset dari topik Anda.
                </p>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    onTriggerAgent(
                      'agen1',
                      'Susun proposal mini lengkap mencakup rumusan masalah, tujuan, kerangka konseptual, variabel, pilihan metodologi, dan peta jalan tahapan riset.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-900 hover:bg-indigo-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                >
                  <span>Susun dengan @Agen1-Metodologi</span>
                </button>
              </div>
            ) : (
              <div className="space-y-5 rounded-md border border-stone-200 bg-white p-4">
                <div className="space-y-1.5 pb-3 border-b border-stone-100">
                  <div className="text-[11px] font-medium text-indigo-800">
                    Proposal Mini &amp; Desain · {methodology.methodologyType}
                  </div>
                  <h3 className="font-editorial text-base font-semibold text-slate-900">
                    Ringkasan Rancangan
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {methodology.summary}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    Rasional Pemilihan Metodologi
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {methodology.methodologyRationale}
                  </p>
                </div>

                {methodology.researchQuestions.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Pertanyaan Penelitian (Research Questions)
                    </h4>
                    <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                      {methodology.researchQuestions.map((rq, idx) => (
                        <li key={idx}>{rq}</li>
                      ))}
                    </ol>
                  </div>
                )}

                {methodology.objectives.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Tujuan Riset
                    </h4>
                    <ul className="list-disc list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                      {methodology.objectives.map((obj, idx) => (
                        <li key={idx}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    Kerangka Konseptual
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {methodology.conceptualFramework}
                  </p>
                </div>

                {methodology.variables.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Variabel &amp; Indikator Pengamatan
                    </h4>
                    <div className="overflow-x-auto border border-stone-200 rounded">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#F8F7F4] border-b border-stone-200 text-slate-600">
                            <th className="py-2 px-2.5 font-semibold">Variabel</th>
                            <th className="py-2 px-2.5 font-semibold">Peran</th>
                            <th className="py-2 px-2.5 font-semibold">Indikator</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {methodology.variables.map((v, idx) => (
                            <tr key={idx} className="align-top">
                              <td className="py-2 px-2.5 font-medium text-slate-900">
                                {v.name}
                              </td>
                              <td className="py-2 px-2.5 text-slate-600">
                                {v.role}
                              </td>
                              <td className="py-2 px-2.5 text-slate-700">
                                {v.indicators}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {methodology.roadmap.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Peta Jalan Tahapan Riset
                    </h4>
                    <div className="divide-y divide-stone-100 border border-stone-200 rounded">
                      {methodology.roadmap.map((step, idx) => (
                        <div key={idx} className="p-2.5 space-y-0.5">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-900">
                              {step.phase}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                              {step.duration}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">
                            {step.activities}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Luaran: {step.output}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Sintesis, Research Gap & Hipotesis */}
            <section className="space-y-3 pt-2 border-t border-stone-200">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-editorial text-base font-semibold text-slate-900">
                  Peta Sintesis &amp; Hipotesis
                </h3>
                {!synthesis && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      onTriggerAgent(
                        'agen3',
                        'Bandingkan temuan antar-sumber di Matriks Pustaka untuk memetakan konsensus, kontradiksi, research gap, dan hipotesis utama.'
                      )
                    }
                    className="text-xs font-semibold text-amber-800 hover:underline underline-offset-4 cursor-pointer disabled:opacity-50"
                  >
                    Analisis dengan Agen 3
                  </button>
                )}
              </div>

              {!synthesis ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Belum ada hasil sintesis lintas-sumber. Jalankan <span className="font-medium text-slate-700">@Agen3-Sintesis</span> setelah Matriks Pustaka terisi.
                </p>
              ) : (
                <div className="rounded-md border border-stone-200 bg-white p-4 space-y-4">
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {synthesis.criticalAnalysis}
                  </p>

                  {synthesis.consensus.length > 0 && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-semibold text-teal-800">
                        Konsensus Ilmiah
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                        {synthesis.consensus.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {synthesis.contradictions.length > 0 && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-semibold text-amber-800">
                        Perdebatan &amp; Kontradiksi Antar-Sumber
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                        {synthesis.contradictions.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {synthesis.researchGaps.length > 0 && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-semibold text-indigo-900">
                        Research Gap Strategis
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                        {synthesis.researchGaps.map((g, idx) => (
                          <li key={idx}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {synthesis.hypotheses.length > 0 && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-semibold text-slate-900">
                        Hipotesis / Argumen Utama
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                        {synthesis.hypotheses.map((h, idx) => (
                          <li key={idx}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'draft' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center rounded-md bg-stone-200/80 p-0.5">
                <button
                  type="button"
                  onClick={() => setDraftView('preview')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    draftView === 'preview'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3 h-3" aria-hidden="true" />
                  <span>Pratinjau</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDraftView('edit')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    draftView === 'edit'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Edit3 className="w-3 h-3" aria-hidden="true" />
                  <span>Sunting</span>
                </button>
              </div>

              {matrix.length > 0 && draftMarkdown.trim() && (
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {citationAudit.cited.length}/{matrix.length} sumber matriks tersitasi
                </span>
              )}
            </div>

            {!draftMarkdown.trim() && draftView === 'preview' ? (
              <div className="rounded-md border border-dashed border-stone-300 bg-white/70 p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-800">
                  Draf Naskah IMRAD belum tersedia
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Minta Agen 4 menyusun laporan formal Bahasa Indonesia dengan sitasi ketat merujuk hanya pada sumber yang terdaftar di Matriks Pustaka.
                </p>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    onTriggerAgent(
                      'agen4',
                      'Susun draf naskah laporan riset formal struktur IMRAD dalam Bahasa Indonesia dengan menyematkan sitasi inline HANYA dari Matriks Pustaka.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                >
                  <span>Tulis dengan @Agen4-PenulisNaskah</span>
                </button>
              </div>
            ) : draftView === 'edit' ? (
              <textarea
                value={draftMarkdown}
                onChange={(e) => onUpdateDraft(e.target.value)}
                rows={22}
                placeholder="# Judul Naskah..."
                className="w-full rounded-md border border-stone-300 bg-white p-3.5 text-xs font-mono leading-relaxed text-slate-900 focus:border-indigo-700 focus:outline-none resize-y"
              />
            ) : (
              <article className="rounded-md border border-stone-200 bg-white p-5 academic-prose">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {draftMarkdown}
                </ReactMarkdown>
              </article>
            )}
          </div>
        )}
      </div>

      {/* Bottom Export Footer */}
      <div className="shrink-0 border-t border-stone-200 bg-white p-3 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!draftMarkdown.trim()}
            onClick={handleCopyDraft}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                <span className="text-teal-800">Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Salin Naskah</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={matrix.length === 0}
            onClick={onDownloadCsv}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onDownloadPackage}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-indigo-900 hover:bg-indigo-800 px-3 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Unduh Paket Manajemen Riset (.md)</span>
        </button>
      </div>
    </aside>
  );
}

import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { RESEARCH_TYPES } from '../constants/agents.ts';
import type {
  ResearchType,
  SourceKind,
  SourceNote,
  StageChecklist,
} from '../types/research.ts';

interface LeftSidebarProps {
  title: string;
  researchType: ResearchType;
  sources: SourceNote[];
  checklist: StageChecklist;
  onTitleChange: (title: string) => void;
  onResearchTypeChange: (type: ResearchType) => void;
  onAddSource: (source: Omit<SourceNote, 'id' | 'createdAt'>) => void;
  onRemoveSource: (id: string) => void;
  onToggleChecklist: (key: keyof StageChecklist) => void;
  onLoadSample: () => void;
}

const SOURCE_KINDS: SourceKind[] = [
  'Abstrak Jurnal',
  'Catatan Lapangan',
  'Kutipan Dokumen',
  'Data CSV/Tabel',
];

const STAGES: Array<{ key: keyof StageChecklist; label: string; desc: string }> = [
  { key: 'problem', label: '1. Rumusan Masalah', desc: 'RQ, variabel & desain metode' },
  { key: 'literature', label: '2. Kumpul Pustaka', desc: 'Bank sumber & matriks bukti' },
  { key: 'synthesis', label: '3. Analisis Sintesis', desc: 'Konsensus, gap & hipotesis' },
  { key: 'draft', label: '4. Draf Laporan', desc: 'Naskah IMRAD bersitasi ketat' },
];

export function LeftSidebar({
  title,
  researchType,
  sources,
  checklist,
  onTitleChange,
  onResearchTypeChange,
  onAddSource,
  onRemoveSource,
  onToggleChecklist,
  onLoadSample,
}: LeftSidebarProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceKind, setSourceKind] = useState<SourceKind>('Abstrak Jurnal');
  const [sourceContent, setSourceContent] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const completedCount = Object.values(checklist).filter(Boolean).length;

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    if (!sourceContent.trim()) return;
    const cleanTitle =
      sourceTitle.trim() || `${sourceKind} #${sources.length + 1}`;
    onAddSource({
      title: cleanTitle,
      kind: sourceKind,
      content: sourceContent.trim(),
    });
    setSourceTitle('');
    setSourceContent('');
    setShowAddForm(false);
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedExt = /\.(txt|md|csv)$/i;
    if (!allowedExt.test(file.name)) {
      setUploadError('Format yang didukung hanya .txt, .md, atau .csv.');
      e.target.value = '';
      return;
    }

    if (file.size > 1024 * 1024) {
      setUploadError('Ukuran file maksimal 1 MB agar tetap ringan diproses.');
      e.target.value = '';
      return;
    }

    try {
      const text = await file.text();
      if (!text.trim()) {
        setUploadError('File yang dipilih kosong.');
      } else {
        const inferredKind: SourceKind = /\.csv$/i.test(file.name)
          ? 'Data CSV/Tabel'
          : 'Kutipan Dokumen';
        onAddSource({
          title: file.name.replace(/\.(txt|md|csv)$/i, ''),
          kind: inferredKind,
          content: text.trim().slice(0, 12000),
          fileName: file.name,
        });
      }
    } catch {
      setUploadError('Gagal membaca isi file. Pastikan file berupa teks UTF-8.');
    } finally {
      e.target.value = '';
    }
  }

  return (
    <aside className="flex flex-col h-full bg-[#F3F2EE] border-r border-stone-200 overflow-hidden">
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-6">
        {/* Identitas Proyek */}
        <section aria-labelledby="project-meta-heading" className="space-y-3">
          <h2
            id="project-meta-heading"
            className="font-sans text-xs font-semibold tracking-wide text-slate-500"
          >
            Proyek Riset
          </h2>

          <div className="space-y-1.5">
            <label
              htmlFor="research-title"
              className="block text-xs font-medium text-slate-700"
            >
              Judul / Topik Riset
            </label>
            <textarea
              id="research-title"
              rows={2}
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Contoh: Efektivitas irigasi tetes otomatis berbasis sensor kelembapan..."
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-1 focus:ring-indigo-700 resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="research-type"
              className="block text-xs font-medium text-slate-700"
            >
              Jenis Riset
            </label>
            <select
              id="research-type"
              value={researchType}
              onChange={(e) => onResearchTypeChange(e.target.value as ResearchType)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-700 focus:outline-none focus:ring-1 focus:ring-indigo-700"
            >
              {RESEARCH_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </div>
        </section>

        <hr className="border-stone-200" />

        {/* Checklist Progres Tahapan */}
        <section aria-labelledby="progress-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="progress-heading"
              className="font-sans text-xs font-semibold tracking-wide text-slate-500"
            >
              Tahapan Riset
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {completedCount}/4 selesai
            </span>
          </div>

          <div className="h-1 w-full bg-stone-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-700 transition-[width] duration-200 ease-out"
              style={{ width: `${(completedCount / 4) * 100}%` }}
            />
          </div>

          <ul className="space-y-1.5">
            {STAGES.map((stage) => {
              const checked = checklist[stage.key];
              return (
                <li key={stage.key}>
                  <button
                    type="button"
                    onClick={() => onToggleChecklist(stage.key)}
                    className="w-full flex items-start gap-2.5 text-left px-2 py-1.5 rounded-md hover:bg-stone-200/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        checked
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-stone-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-xs font-semibold leading-tight ${
                          checked ? 'text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        {stage.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {stage.desc}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <hr className="border-stone-200" />

        {/* Bank Catatan & Sumber Referensi */}
        <section aria-labelledby="sources-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="sources-heading"
              className="font-sans text-xs font-semibold tracking-wide text-slate-500"
            >
              Bank Referensi
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {sources.length} sumber
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onLoadSample}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/70 px-3 py-2 text-xs font-semibold text-indigo-900 transition-colors cursor-pointer whitespace-nowrap truncate"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Muat Contoh &amp; 4 Sumber</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-2 text-xs font-medium text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Tambah</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-2 text-xs font-medium text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Unggah File</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv"
                onChange={handleFileUpload}
                className="hidden"
                aria-label="Unggah file referensi txt, md, atau csv"
              />
            </div>
          </div>

          {uploadError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-2.5 py-1.5">
              {uploadError}
            </p>
          )}

          {showAddForm && (
            <form
              onSubmit={handleAddSubmit}
              className="rounded-md border border-stone-300 bg-white p-3 space-y-2.5"
            >
              <input
                type="text"
                value={sourceTitle}
                onChange={(e) => setSourceTitle(e.target.value)}
                placeholder="Judul / Penulis (Tahun)"
                className="w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
              />
              <select
                value={sourceKind}
                onChange={(e) => setSourceKind(e.target.value as SourceKind)}
                className="w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900 bg-white focus:border-indigo-700 focus:outline-none"
              >
                {SOURCE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <textarea
                rows={4}
                required
                value={sourceContent}
                onChange={(e) => setSourceContent(e.target.value)}
                placeholder="Tempel abstrak jurnal, kutipan dokumen, atau catatan observasi lapangan..."
                className="w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none resize-y"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-900 hover:bg-indigo-800 rounded transition-colors cursor-pointer"
                >
                  Simpan Sumber
                </button>
              </div>
            </form>
          )}

          {sources.length === 0 ? (
            <p className="text-xs text-slate-500 leading-relaxed py-2">
              Belum ada sumber referensi. Tambahkan potongan abstrak, catatan lapangan, atau unggah file <span className="font-mono">.txt/.md/.csv</span>.
            </p>
          ) : (
            <ul className="space-y-2">
              {sources.map((src, idx) => {
                const isExpanded = expandedId === src.id;
                return (
                  <li
                    key={src.id}
                    className="rounded-md border border-stone-200 bg-white overflow-hidden"
                  >
                    <div className="flex items-start gap-2 px-2.5 py-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : src.id)}
                        className="flex-1 flex items-start gap-1.5 text-left min-w-0 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-800 leading-snug line-clamp-2">
                            {src.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                            <span className="font-mono tabular-nums">S{idx + 1}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{src.kind}</span>
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSource(src.id)}
                        title="Hapus sumber"
                        aria-label={`Hapus sumber ${src.title}`}
                        className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="px-3 pb-2.5 pt-1 border-t border-stone-100 text-xs text-slate-600 leading-relaxed whitespace-pre-wrap max-h-44 overflow-y-auto studio-scroll">
                        {src.content}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
}

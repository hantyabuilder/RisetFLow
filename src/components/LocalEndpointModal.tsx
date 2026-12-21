import { useEffect, useState } from 'react';
import { CheckCircle2, Globe, Lock, RefreshCw, X, AlertCircle } from 'lucide-react';
import { testLocalEndpointConnection } from '../lib/localLlm.ts';
import type { ProviderConfig } from '../types/research.ts';

interface LocalEndpointModalProps {
  open: boolean;
  config: ProviderConfig;
  geminiConfigured: boolean | null;
  onClose: () => void;
  onSave: (next: ProviderConfig) => void;
}

export function LocalEndpointModal({
  open,
  config,
  geminiConfigured,
  onClose,
  onSave,
}: LocalEndpointModalProps) {
  const [draft, setDraft] = useState<ProviderConfig>(config);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    models: string[];
  } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(config);
      setTestResult(null);
    }
  }, [open, config]);

  if (!open) return null;

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    const result = await testLocalEndpointConnection(draft);
    setTestResult(result);
    if (result.ok && result.models.length > 0 && !draft.localModel.trim()) {
      setDraft((prev) => ({ ...prev, localModel: result.models[0] }));
    }
    setTesting(false);
  }

  function handleSave() {
    onSave(draft);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="provider-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-stone-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <h2
            id="provider-modal-title"
            className="font-editorial text-lg font-semibold text-slate-900"
          >
            Pengaturan Mesin AI
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto studio-scroll">
          {/* Mode selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, mode: 'gemini' }))}
              className={`text-left rounded-md border p-3.5 transition-colors cursor-pointer ${
                draft.mode === 'gemini'
                  ? 'border-indigo-700 bg-indigo-50/60'
                  : 'border-stone-200 bg-white hover:bg-stone-50'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Globe className="w-4 h-4 text-indigo-800" aria-hidden="true" />
                <span>Gemini Cloud</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Diproses melalui server aplikasi tanpa perlu mengatur kunci di browser.
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-500">
                {geminiConfigured === false
                  ? 'Belum aktif di environment server'
                  : 'Siap digunakan (Default)'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, mode: 'local' }))}
              className={`text-left rounded-md border p-3.5 transition-colors cursor-pointer ${
                draft.mode === 'local'
                  ? 'border-teal-700 bg-teal-50/60'
                  : 'border-stone-200 bg-white hover:bg-stone-50'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Lock className="w-4 h-4 text-teal-800" aria-hidden="true" />
                <span>Endpoint Lokal</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Terhubung langsung dari browser ke Ollama atau llama-server untuk dokumen sensitif.
              </p>
              <p className="mt-2 text-[11px] font-medium text-teal-800">
                OpenAI-compatible · Offline
              </p>
            </button>
          </div>

          {draft.mode === 'local' ? (
            <div className="space-y-4 pt-2 border-t border-stone-200">
              <div className="space-y-1.5">
                <label
                  htmlFor="local-endpoint-url"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Base URL Endpoint Lokal
                </label>
                <input
                  id="local-endpoint-url"
                  type="url"
                  value={draft.localEndpoint}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, localEndpoint: e.target.value }))
                  }
                  placeholder="http://localhost:11434/v1"
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700"
                />
                <p className="text-[11px] text-slate-500">
                  Ollama: <span className="font-mono">http://localhost:11434/v1</span> · llama-server:{' '}
                  <span className="font-mono">http://127.0.0.1:8080/v1</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="local-model-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nama Model Lokal
                </label>
                <input
                  id="local-model-name"
                  type="text"
                  value={draft.localModel}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, localModel: e.target.value }))
                  }
                  placeholder="Contoh: llama3.2:latest atau qwen2.5:7b-instruct"
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="local-api-token"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Token Lokal Opsional (kosongkan untuk Ollama / llama-server default)
                </label>
                <input
                  id="local-api-token"
                  type="password"
                  value={draft.localApiKey}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, localApiKey: e.target.value }))
                  }
                  placeholder="Opsional"
                  autoComplete="off"
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700"
                />
              </div>

              <div className="rounded-md border border-stone-200 bg-stone-50 p-3 text-xs text-slate-600 leading-relaxed">
                <strong>Catatan Privasi &amp; CORS:</strong> Saat mode ini aktif, data proyek dan abstrak jurnal dikirim langsung dari browser Anda ke server lokal tanpa melewati backend RisetFlow. Untuk Ollama, jalankan dengan <span className="font-mono text-slate-800">OLLAMA_ORIGINS=&quot;*&quot;</span> agar akses browser diizinkan.
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={testing}
                  className="inline-flex items-center gap-2 rounded-md border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-60 px-3 py-2 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                  <span>{testing ? 'Menguji...' : 'Uji Koneksi'}</span>
                </button>
              </div>

              {testResult && (
                <div
                  className={`rounded-md border px-3 py-2.5 text-xs space-y-1.5 ${
                    testResult.ok
                      ? 'border-teal-200 bg-teal-50 text-teal-900'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    {testResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{testResult.message}</span>
                  </div>
                  {testResult.models.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {testResult.models.slice(0, 6).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, localModel: m }))}
                          className="rounded border border-teal-300 bg-white px-2 py-0.5 font-mono text-[11px] text-teal-900 hover:bg-teal-100 cursor-pointer"
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-md border border-stone-200 bg-stone-50 p-3.5 text-xs text-slate-600 leading-relaxed">
              Mode <strong>Gemini Cloud</strong> menggunakan rute server internal aplikasi dengan model <span className="font-mono text-slate-800">gemini-helium</span> untuk menggerakkan ke-4 agen secara cepat dan terstruktur. Tidak ada data percakapan yang disimpan permanen di server Gemini.
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-stone-200 bg-[#F8F7F4]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-900 hover:bg-indigo-800 rounded-md transition-colors cursor-pointer"
          >
            Simpan Pengaturan
          </button>
        </div>
      </div>
    </div>
  );
}

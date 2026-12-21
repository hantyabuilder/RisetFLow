import { Download } from 'lucide-react';
import type { ProviderConfig } from '../types/research.ts';

interface TopBarProps {
  provider: ProviderConfig;
  geminiConfigured: boolean | null;
  onOpenSettings: () => void;
  onLoadSample: () => void;
  onResetProject: () => void;
  onDownloadPackage: () => void;
}

export function TopBar({
  provider,
  geminiConfigured,
  onOpenSettings,
  onLoadSample,
  onResetProject,
  onDownloadPackage,
}: TopBarProps) {
  const modeLabel =
    provider.mode === 'local'
      ? 'Lokal Offline'
      : geminiConfigured === false
        ? 'Gemini Belum Aktif'
        : 'Pengaturan AI';

  return (
    <header className="h-14 shrink-0 border-b border-stone-200 bg-white px-4 lg:px-6 flex items-center justify-between gap-4 lg:gap-8">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center shrink-0">
        <a
          href="#workspace"
          onClick={(e) => e.preventDefault()}
          className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          RisetFlow
        </a>
      </div>

      {/* Zone 2: Concise single-line navigation/workspace actions */}
      <nav
        aria-label="Kontrol utama studio"
        className="flex items-center gap-4 lg:gap-6 text-sm font-medium text-slate-600 min-w-0"
      >
        <button
          type="button"
          onClick={onOpenSettings}
          className="hover:text-indigo-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded"
        >
          {modeLabel}
        </button>
        <button
          type="button"
          onClick={onLoadSample}
          className="hidden sm:inline-block hover:text-indigo-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded"
        >
          Contoh Proyek
        </button>
        <button
          type="button"
          onClick={onResetProject}
          className="hidden md:inline-block hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded"
        >
          Reset
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onDownloadPackage}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-900 hover:bg-indigo-800 active:bg-indigo-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Unduh Paket</span>
        </button>
      </div>
    </header>
  );
}

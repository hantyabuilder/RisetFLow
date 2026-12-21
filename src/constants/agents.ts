import type { AgentId, ResearchType, SpecialistAgentId } from '../types/research.ts';

export const RESEARCH_TYPES: ResearchType[] = [
  'Riset Akademik/Jurnal',
  'Riset Terapan/Lapangan',
  'Policy Brief / Kajian Kebijakan',
  'Riset R&D Produk',
];

export interface AgentMeta {
  id: AgentId;
  mention: string;
  shortName: string;
  fullName: string;
  englishRole: string;
  summary: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  badgeText: string;
}

export const AGENTS: Record<AgentId, AgentMeta> = {
  semua: {
    id: 'semua',
    mention: '@SemuaTim',
    shortName: 'Semua Tim',
    fullName: 'Kolaborasi 4 Agen Riset',
    englishRole: 'Full Research Team',
    summary: 'Mengorkestrasi agen yang relevan secara berurutan untuk menyelesaikan permintaan.',
    accentText: 'text-indigo-800',
    accentBg: 'bg-indigo-50',
    accentBorder: 'border-indigo-200',
    badgeText: 'Tim',
  },
  agen1: {
    id: 'agen1',
    mention: '@Agen1-Metodologi',
    shortName: 'Agen 1 · Metodologi',
    fullName: 'Arsitek Desain & Metodologi Riset',
    englishRole: 'Research Design & Methodology Architect',
    summary: 'Merumuskan RQ, tujuan, kerangka konseptual, variabel, dan peta jalan riset.',
    accentText: 'text-indigo-800',
    accentBg: 'bg-indigo-50',
    accentBorder: 'border-indigo-200',
    badgeText: 'A1',
  },
  agen2: {
    id: 'agen2',
    mention: '@Agen2-Pustaka',
    shortName: 'Agen 2 · Pustaka',
    fullName: 'Pengelola Pustaka & Matriks Bukti',
    englishRole: 'Literature & Evidence Matrix Organizer',
    summary: 'Mengekstrak abstrak dan catatan ke tabel Matriks Pustaka terstruktur.',
    accentText: 'text-teal-800',
    accentBg: 'bg-teal-50',
    accentBorder: 'border-teal-200',
    badgeText: 'A2',
  },
  agen3: {
    id: 'agen3',
    mention: '@Agen3-Sintesis',
    shortName: 'Agen 3 · Sintesis',
    fullName: 'Analis Sintesis & Perumus Hipotesis',
    englishRole: 'Synthesis, Gap & Hypothesis Analyst',
    summary: 'Memetakan konsensus, kontradiksi antar-sumber, celah riset, dan hipotesis.',
    accentText: 'text-amber-800',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
    badgeText: 'A3',
  },
  agen4: {
    id: 'agen4',
    mention: '@Agen4-PenulisNaskah',
    shortName: 'Agen 4 · Penulis Naskah',
    fullName: 'Penyusun Naskah Riset & Sitasi',
    englishRole: 'Academic & Technical Report Drafter',
    summary: 'Menyusun draf naskah IMRAD formal Bahasa Indonesia dengan sitasi ketat.',
    accentText: 'text-slate-800',
    accentBg: 'bg-slate-100',
    accentBorder: 'border-slate-300',
    badgeText: 'A4',
  },
};

export const SPECIALIST_ORDER: SpecialistAgentId[] = ['agen1', 'agen2', 'agen3', 'agen4'];
export const MENTION_ORDER: AgentId[] = ['semua', 'agen1', 'agen2', 'agen3', 'agen4'];

export interface QuickChip {
  id: string;
  label: string;
  targetAgent: SpecialistAgentId;
  prompt: string;
}

export const QUICK_CHIPS: QuickChip[] = [
  {
    id: 'methodology',
    label: 'Susun Desain & Metodologi',
    targetAgent: 'agen1',
    prompt:
      'Susun proposal mini lengkap mencakup rumusan masalah (Research Questions), tujuan riset, kerangka konseptual, variabel dan indikator pengamatan, pilihan metodologi beserta alasannya, serta peta jalan tahapan riset.',
  },
  {
    id: 'matrix',
    label: 'Buat Tabel Matriks Pustaka',
    targetAgent: 'agen2',
    prompt:
      'Ekstrak seluruh abstrak jurnal dan catatan lapangan di Bank Referensi saya ke dalam tabel Matriks Pustaka terstruktur (Penulis/Sumber, Tahun, Metode, Temuan Kunci, Keterbatasan/Gap) dan soroti celah penelitian awalnya.',
  },
  {
    id: 'synthesis',
    label: 'Cari Research Gap & Kontradiksi',
    targetAgent: 'agen3',
    prompt:
      'Bandingkan seluruh temuan antar-sumber di Matriks Pustaka untuk memetakan konsensus ilmiah, perdebatan/kontradiksi antar-peneliti, research gap yang paling strategis, serta rumuskan hipotesis atau argumen utama riset.',
  },
  {
    id: 'draft',
    label: 'Tulis Draf Laporan IMRAD',
    targetAgent: 'agen4',
    prompt:
      'Susun draf naskah laporan ilmiah lengkap dalam Bahasa Indonesia dengan struktur IMRAD (Pendahuluan, Tinjauan Pustaka, Metodologi, Hasil & Pembahasan, Kesimpulan, Daftar Pustaka). Wajib menyematkan sitasi inline HANYA dari sumber yang terdaftar di Matriks Pustaka.',
  },
];

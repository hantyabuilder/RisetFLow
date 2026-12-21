import type { MatrixEntry, ResearchProjectState } from '../types/research.ts';

function sanitizeSpreadsheetCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ').trim();
  const guarded = /^[=+\-@\t\r]/.test(safe) ? `'${safe}` : safe;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function matrixToCsv(matrix: MatrixEntry[]): string {
  const header = [
    'Kode Sitasi',
    'Penulis / Sumber',
    'Tahun',
    'Metode',
    'Temuan Kunci',
    'Keterbatasan / Gap Penelitian',
  ];
  const rows = matrix.map((item) =>
    [
      sanitizeSpreadsheetCell(item.citationKey),
      sanitizeSpreadsheetCell(item.authorSource),
      sanitizeSpreadsheetCell(item.year),
      sanitizeSpreadsheetCell(item.method),
      sanitizeSpreadsheetCell(item.keyFindings),
      sanitizeSpreadsheetCell(item.limitationsGap),
    ].join(',')
  );
  return '\uFEFF' + [header.map(sanitizeSpreadsheetCell).join(','), ...rows].join('\n');
}

export function buildResearchPackageMarkdown(state: ResearchProjectState): string {
  const sections: string[] = [];
  const title = state.title.trim() || 'Proyek Riset Tanpa Judul';
  const today = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  sections.push(`# Paket Manajemen Riset: ${title}`);
  sections.push(`- **Jenis Riset:** ${state.researchType}`);
  sections.push(`- **Tanggal Ekspor:** ${today}`);
  sections.push(
    `- **Status Tahapan:** Rumusan Masalah (${state.checklist.problem ? 'Selesai' : 'Belum'}), Kumpul Pustaka (${state.checklist.literature ? 'Selesai' : 'Belum'}), Analisis Sintesis (${state.checklist.synthesis ? 'Selesai' : 'Belum'}), Draf Laporan (${state.checklist.draft ? 'Selesai' : 'Belum'})`
  );
  sections.push('');

  if (state.methodology) {
    sections.push(`## 1. Peta Metodologi & Proposal Mini`);
    sections.push(state.methodology.summary);
    sections.push('');
    sections.push(`**Pilihan Metodologi:** ${state.methodology.methodologyType}`);
    sections.push(`**Rasional:** ${state.methodology.methodologyRationale}`);
    sections.push('');
    sections.push(`### Pertanyaan Penelitian (Research Questions)`);
    state.methodology.researchQuestions.forEach((rq, idx) => {
      sections.push(`${idx + 1}. ${rq}`);
    });
    sections.push('');
    sections.push(`### Tujuan Riset`);
    state.methodology.objectives.forEach((obj, idx) => {
      sections.push(`${idx + 1}. ${obj}`);
    });
    sections.push('');
    sections.push(`### Kerangka Konseptual`);
    sections.push(state.methodology.conceptualFramework);
    sections.push('');
    if (state.methodology.variables.length > 0) {
      sections.push(`### Variabel & Indikator Pengamatan`);
      sections.push(`| Variabel | Peran | Indikator |`);
      sections.push(`| :--- | :--- | :--- |`);
      state.methodology.variables.forEach((v) => {
        sections.push(`| ${v.name} | ${v.role} | ${v.indicators} |`);
      });
      sections.push('');
    }
    if (state.methodology.roadmap.length > 0) {
      sections.push(`### Peta Jalan Tahapan Riset`);
      sections.push(`| Tahap | Durasi | Aktivitas Utama | Output |`);
      sections.push(`| :--- | :--- | :--- | :--- |`);
      state.methodology.roadmap.forEach((r) => {
        sections.push(`| ${r.phase} | ${r.duration} | ${r.activities} | ${r.output} |`);
      });
      sections.push('');
    }
  }

  if (state.matrix.length > 0) {
    sections.push(`## 2. Matriks Pustaka (Literature Review Matrix)`);
    sections.push(`| Kode Sitasi | Penulis / Sumber | Tahun | Metode | Temuan Kunci | Keterbatasan / Gap |`);
    sections.push(`| :--- | :--- | :--- | :--- | :--- | :--- |`);
    state.matrix.forEach((m) => {
      const clean = (t: string) => t.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
      sections.push(
        `| ${clean(m.citationKey)} | ${clean(m.authorSource)} | ${clean(m.year)} | ${clean(m.method)} | ${clean(m.keyFindings)} | ${clean(m.limitationsGap)} |`
      );
    });
    sections.push('');
  }

  if (state.synthesis) {
    sections.push(`## 3. Sintesis, Research Gap & Hipotesis`);
    sections.push(state.synthesis.criticalAnalysis);
    sections.push('');
    sections.push(`### Konsensus Ilmiah`);
    state.synthesis.consensus.forEach((c) => sections.push(`- ${c}`));
    sections.push('');
    sections.push(`### Kontradiksi & Perdebatan Antar-Peneliti`);
    state.synthesis.contradictions.forEach((c) => sections.push(`- ${c}`));
    sections.push('');
    sections.push(`### Celah Penelitian (Research Gap)`);
    state.synthesis.researchGaps.forEach((g) => sections.push(`- ${g}`));
    sections.push('');
    sections.push(`### Hipotesis / Argumen Utama`);
    state.synthesis.hypotheses.forEach((h) => sections.push(`- ${h}`));
    sections.push('');
  }

  if (state.draftMarkdown.trim()) {
    sections.push(`## 4. Draf Naskah Riset (IMRAD)`);
    sections.push('');
    sections.push(state.draftMarkdown.trim());
    sections.push('');
  }

  if (state.sources.length > 0) {
    sections.push(`## Lampiran: Bank Catatan & Sumber Referensi`);
    state.sources.forEach((s, idx) => {
      sections.push(`### ${idx + 1}. ${s.title} (${s.kind})`);
      sections.push(s.content);
      sections.push('');
    });
  }

  return sections.join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function slugifyFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'risetflow-proyek';
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function findVerifiedCitationsInDraft(
  draftMarkdown: string,
  matrix: MatrixEntry[]
): { cited: string[]; missing: string[] } {
  if (!draftMarkdown.trim() || matrix.length === 0) {
    return { cited: [], missing: [] };
  }
  const cited: string[] = [];
  const missing: string[] = [];
  const draftLower = draftMarkdown.toLowerCase();

  for (const entry of matrix) {
    const surnameToken = entry.authorSource
      .split(/[,;&\s]/)[0]
      ?.replace(/[^a-zA-Z0-9]/g, '')
      .toLowerCase();
    const yearToken = entry.year.trim().toLowerCase();
    const keyMatch =
      entry.citationKey && draftLower.includes(entry.citationKey.toLowerCase().replace(/\s+/g, ' '));
    const looseMatch =
      surnameToken &&
      surnameToken.length >= 3 &&
      yearToken.length === 4 &&
      draftLower.includes(surnameToken) &&
      draftLower.includes(yearToken);

    if (keyMatch || looseMatch) {
      cited.push(entry.citationKey);
    } else {
      missing.push(entry.citationKey);
    }
  }
  return { cited, missing };
}

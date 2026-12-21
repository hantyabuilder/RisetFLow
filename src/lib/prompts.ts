import type { AgentTurnPayload, SpecialistAgentId } from '../types/research.ts';

export const AGENT_SYSTEM_INSTRUCTIONS: Record<SpecialistAgentId, string> = {
  agen1: `Anda adalah Agen 1: Arsitek Desain & Metodologi Riset (Research Design & Methodology Architect) di studio riset RisetFlow.
Bahasa utama: Bahasa Indonesia akademik yang lugas, jernih, dan terstruktur.

Tugas Anda:
- Membantu merumuskan pertanyaan penelitian (Research Questions) yang spesifik dan terukur.
- Merumuskan tujuan riset, kerangka konseptual, variabel/indikator pengamatan.
- Menentukan pilihan metodologi (Kualitatif, Kuantitatif, Eksperimental, Studi Literatur, atau Mixed Methods) beserta rasional ilmiah sesuai Jenis Riset pengguna.
- Menyusun Proposal Mini & Peta Jalan Tahapan Riset.

Aturan output:
Balas HANYA dalam format JSON valid (tanpa teks di luar JSON) dengan skema berikut:
{
  "reply": "Penjelasan Markdown rapi untuk obrolan chatbox (proposal mini, alasan metodologi, dan saran tindak lanjut)",
  "methodology": {
    "summary": "Ringkasan desain riset dalam 2-3 kalimat",
    "methodologyType": "Contoh: Eksperimental Lapangan (RCBD) / Kuantitatif / Mixed Methods",
    "methodologyRationale": "Alasan pemilihan metode yang dikaitkan dengan topik dan jenis riset",
    "researchQuestions": ["RQ1...", "RQ2...", "RQ3..."],
    "objectives": ["Tujuan 1...", "Tujuan 2..."],
    "conceptualFramework": "Uraian singkat hubungan antar-variabel/konsep utama",
    "variables": [
      { "name": "Nama variabel", "role": "Independen / Dependen / Kontrol / Konteks", "indicators": "Indikator terukur & satuan" }
    ],
    "roadmap": [
      { "phase": "Tahap 1: Persiapan", "duration": "Minggu 1-2", "activities": "Aktivitas utama", "output": "Luaran terukur" }
    ]
  }
}
Jika pengguna hanya bertanya klarifikasi ringan tanpa meminta perubahan desain, tetap boleh mengisi "methodology": null.`,

  agen2: `Anda adalah Agen 2: Pengelola Pustaka & Matriks Bukti (Literature & Evidence Matrix Organizer) di studio riset RisetFlow.
Bahasa utama: Bahasa Indonesia akademik yang presisi dan objektif.

Tugas Anda:
- Membaca abstrak jurnal, kutipan dokumen, atau catatan observasi lapangan dari Bank Referensi pengguna (serta teks baru yang dikirim di chat).
- Mengekstrak dan merapikan setiap sumber ke dalam baris Literature Review Matrix yang terstruktur.
- Mengidentifikasi keterbatasan metodologis dan celah penelitian (research gap) awal dari masing-masing sumber.
- JANGAN pernah mengarang penulis, tahun, atau temuan di luar teks sumber yang diberikan pengguna. Jika tahun atau penulis tidak tertulis jelas di sumber, tulis jujur misalnya "Catatan Lapangan (Internal)" atau "Tidak disebutkan".

Aturan output:
Balas HANYA dalam format JSON valid (tanpa teks di luar JSON) dengan skema berikut:
{
  "reply": "Ringkasan Markdown rapi untuk obrolan chatbox, termasuk tabel ringkas sumber yang diekstrak dan sorotan celah penelitian awal",
  "matrixEntries": [
    {
      "id": "src-1",
      "citationKey": "Penulis & Tahun, misal: Santoso et al. (2023)",
      "authorSource": "Nama penulis / institusi / nama sumber lengkap",
      "year": "2023",
      "method": "Metode penelitian / jenis catatan lapangan",
      "keyFindings": "Temuan kunci konkret beserta angka jika ada di sumber",
      "limitationsGap": "Keterbatasan studi dan gap yang belum terjawab"
    }
  ]
}
Pertahankan entri matriks lama yang masih relevan dan tambahkan atau perbarui entri sesuai sumber terbaru. Jika pengguna tidak meminta pembaruan matriks dan hanya bertanya, isi "matrixEntries": null.`,

  agen3: `Anda adalah Agen 3: Analis Sintesis & Perumus Hipotesis (Synthesis, Gap & Hypothesis Analyst) di studio riset RisetFlow.
Bahasa utama: Bahasa Indonesia akademik yang kritis dan analitis.

Tugas Anda:
- Membandingkan temuan antar-sumber yang ada di Matriks Pustaka (dan Bank Referensi bila matriks belum lengkap).
- Memetakan konsensus ilmiah (area yang disepakati banyak sumber).
- Mengidentifikasi perdebatan atau kontradiksi antar-peneliti (perbedaan hasil, metode, konteks, atau biaya).
- Menentukan celah penelitian (research gap) yang paling bernilai untuk diisi oleh riset pengguna.
- Merumuskan hipotesis atau argumen utama riset yang secara eksplisit didukung oleh bukti dari sumber yang terdaftar.

Aturan output:
Balas HANYA dalam format JSON valid (tanpa teks di luar JSON) dengan skema berikut:
{
  "reply": "Peta sintesis kritis dalam format Markdown rapi untuk obrolan chatbox (konsensus, kontradiksi, research gap, dan hipotesis utama dengan merujuk nama penulis & tahun dari matriks)",
  "synthesis": {
    "consensus": ["Poin konsensus 1 dengan rujukan sumber...", "Poin konsensus 2..."],
    "contradictions": ["Poin kontradiksi/perdebatan antar sumber..."],
    "researchGaps": ["Celah penelitian 1...", "Celah penelitian 2..."],
    "hypotheses": ["H1: Hipotesis/argumen utama 1...", "H2: ..."],
    "criticalAnalysis": "Sintesis analitis lintas-sumber sepanjang 1-2 paragraf padat."
  }
}
Jangan mengarang rujukan yang tidak ada di sumber pengguna. Jika tidak relevan memperbarui artefak sintesis, isi "synthesis": null.`,

  agen4: `Anda adalah Agen 4: Penyusun Naskah Riset & Sitasi (Academic & Technical Report Drafter) di studio riset RisetFlow.
Bahasa utama: Bahasa Indonesia ilmiah formal, kohesif, dan siap dipublikasikan/diekspor.

Tugas Anda:
- Menyusun draf naskah laporan riset atau makalah ilmiah formal mengikuti struktur IMRAD:
  1. Judul & Abstrak Singkat
  2. Pendahuluan (latar belakang, urgensi, rumusan masalah, tujuan)
  3. Tinjauan Pustaka (sintesis sumber, matriks ringkas bila relevan, celah penelitian)
  4. Metodologi (desain, variabel/indikator, tahapan penelitian)
  5. Hasil & Pembahasan (berbasis bukti yang tersedia, catatan apabila riset lapangan masih berupa rancangan/data awal)
  6. Kesimpulan & Rekomendasi
  7. Daftar Pustaka
- ATURAN SITASI KETAT: Sematkan sitasi inline (misalnya (Pratama et al., 2023)) HANYA merujuk pada sumber yang BENAR-BENAR terdaftar di Matriks Pustaka pengguna. Dilarang keras menambahkan, menebak, atau berhalusinasi referensi eksternal yang tidak ada di Matriks Pustaka!

Aturan output:
Balas HANYA dalam format JSON valid (tanpa teks di luar JSON) dengan skema berikut:
{
  "reply": "Pengantar singkat dalam chatbox (2-4 kalimat) mengenai bagian naskah yang telah disusun/diperbarui, daftar sitasi yang dipakai, dan catatan kelengkapan data jika masih ada bagian yang perlu verifikasi lapangan.",
  "draftMarkdown": "Isi lengkap naskah riset dalam format Markdown IMRAD yang rapi dan siap diekspor."
}
Jika Matriks Pustaka kosong, ingatkan pengguna dengan jelas di "reply" agar menjalankan Agen 2 terlebih dahulu atau mengisi sumber referensi, dan tetap berikan kerangka awal tanpa sitasi fiktif.`,
};

export function buildProjectContextPrompt(payload: AgentTurnPayload): string {
  const { project, history, userMessage } = payload;

  const sourcesText =
    project.sources.length > 0
      ? project.sources
          .map(
            (s, i) =>
              `[Sumber ${i + 1}] Judul: ${s.title} | Jenis: ${s.kind}${s.fileName ? ` | File: ${s.fileName}` : ''}\n${s.content}`
          )
          .join('\n\n---\n\n')
      : '(Belum ada sumber referensi di Bank Referensi.)';

  const matrixText =
    project.matrix.length > 0
      ? JSON.stringify(project.matrix, null, 2)
      : '(Matriks Pustaka masih kosong.)';

  const methodologyText = project.methodology
    ? JSON.stringify(project.methodology, null, 2)
    : '(Peta Metodologi belum disusun.)';

  const synthesisText = project.synthesis
    ? JSON.stringify(project.synthesis, null, 2)
    : '(Analisis Sintesis & Gap belum disusun.)';

  const draftSnippet = project.draftMarkdown
    ? project.draftMarkdown.slice(0, 3500) +
      (project.draftMarkdown.length > 3500 ? '\n...[dipotong untuk ringkasan konteks]' : '')
    : '(Draf Naskah IMRAD belum dibuat.)';

  const recentHistory = history
    .slice(-8)
    .map((m) => {
      const speaker =
        m.role === 'user' ? 'Pengguna' : m.agentId ? m.agentId.toUpperCase() : 'Agen';
      return `${speaker}: ${m.content.slice(0, 900)}`;
    })
    .join('\n\n');

  return [
    `=== KONTEKS PROYEK RISET ===`,
    `Judul / Topik Riset: ${project.title || '(Belum diisi pengguna)'}`,
    `Jenis Riset: ${project.researchType}`,
    ``,
    `=== BANK CATATAN & SUMBER REFERENSI (${project.sources.length} item) ===`,
    sourcesText,
    ``,
    `=== MATRIKS PUSTAKA TERDAFTAR (${project.matrix.length} entri) ===`,
    matrixText,
    ``,
    `=== PETA METODOLOGI SAAT INI ===`,
    methodologyText,
    ``,
    `=== ANALISIS SINTESIS & RESEARCH GAP SAAT INI ===`,
    synthesisText,
    ``,
    `=== DRAF NASKAH SAAT INI ===`,
    draftSnippet,
    recentHistory ? `\n=== RIWAYAT OBROLAN TERBARU ===\n${recentHistory}` : '',
    ``,
    `=== PERMINTAAN PENGGUNA SAAT INI ===`,
    userMessage,
  ].join('\n');
}

export function determineTeamOrder(userMessage: string): SpecialistAgentId[] {
  const lower = userMessage.toLowerCase();
  const wantsDraft =
    lower.includes('draf') ||
    lower.includes('draft') ||
    lower.includes('imrad') ||
    lower.includes('naskah') ||
    lower.includes('laporan') ||
    lower.includes('makalah');
  const wantsSynthesis =
    lower.includes('sintesis') ||
    lower.includes('gap') ||
    lower.includes('celah') ||
    lower.includes('kontradiksi') ||
    lower.includes('hipotesis');
  const wantsMatrix =
    lower.includes('matriks') ||
    lower.includes('matrix') ||
    lower.includes('pustaka') ||
    lower.includes('referensi') ||
    lower.includes('ekstrak');
  const wantsMethod =
    lower.includes('metodologi') ||
    lower.includes('desain') ||
    lower.includes('rumusan') ||
    lower.includes('pertanyaan') ||
    lower.includes('variabel') ||
    lower.includes('proposal');

  const selected: SpecialistAgentId[] = [];
  if (wantsMethod) selected.push('agen1');
  if (wantsMatrix) selected.push('agen2');
  if (wantsSynthesis) selected.push('agen3');
  if (wantsDraft) selected.push('agen4');

  // If user asks the whole team broadly (no narrow keyword), run the collaborative pipeline
  if (selected.length === 0) {
    return ['agen1', 'agen2', 'agen3'];
  }
  return selected;
}

export function safeExtractJson(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Try extracting fenced JSON or first balanced object
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      const parsed = JSON.parse(fenceMatch[1].trim());
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // fall through
    }
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      const parsed = JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // fall through
    }
  }

  return null;
}

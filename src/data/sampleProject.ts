import type { ResearchProjectState } from '../types/research.ts';

export const SAMPLE_PROJECT_DATA: Omit<ResearchProjectState, 'messages'> = {
  title:
    'Efektivitas Sistem Irigasi Tetes Otomatis Berbasis Sensor Kelembapan Tanah terhadap Efisiensi Air dan Produktivitas Cabai Rawit',
  researchType: 'Riset Terapan/Lapangan',
  sources: [
    {
      id: 'sample-1',
      title: 'Pratama & Nugroho (2023) — Jurnal Irigasi Presisi Nusantara',
      kind: 'Abstrak Jurnal',
      content:
        'Penulis: Pratama, R. & Nugroho, D. (2023). Judul: Otomatisasi Irigasi Tetes Berbasis Sensor Kelembapan Kapasitif pada Budidaya Cabai Rawit di Lahan Kering Gunungkidul. Metode: Eksperimen lapangan Rancangan Acak Kelompok (RAK) selama 1 musim tanam (95 hari) membandingkan irigasi manual vs otomatis pada ambang batas kelembapan 45%. Temuan kunci: Penghematan penggunaan air mencapai 38,4% dan kenaikan bobot panen segar 14,2% per tanaman dibandingkan penyiraman manual dua kali sehari. Keterbatasan: Sensor kapasitif memerlukan kalibrasi ulang setiap 3 minggu akibat perubahan salinitas tanah lempung berpasir, dan penelitian belum menghitung biaya pemeliharaan baterai panel surya selama 2 tahun.',
      createdAt: '2026-12-20T09:00:00.000Z',
    },
    {
      id: 'sample-2',
      title: 'Sari et al. (2024) — Agritech Terapan Indonesia',
      kind: 'Abstrak Jurnal',
      content:
        'Penulis: Sari, M., Hidayat, A., & Kusuma, W. (2024). Judul: Evaluasi Ekonomi dan Teknis Irigasi Tetes IoT Berbiaya Rendah pada Kelompok Tani Hortikultura di Magelang. Metode: Studi kasus campuran (survei biaya-manfaat kepada 18 petani dan pengukuran debit air selama 60 hari). Temuan kunci: Efisiensi air hanya berkisar 21,5% pada lahan miring akibat ketidakseragaman tekanan pipa lateral; periode balik modal (payback period) diperkirakan 2,4 musim tanam, namun petani kecil menilai biaya awal perangkat Rp3,8 juta per 500 m² masih memberatkan tanpa subsidi. Keterbatasan: Tidak memisahkan pengaruh varietas benih dan jenis mulsa plastik terhadap hasil panen.',
      createdAt: '2026-12-20T09:05:00.000Z',
    },
    {
      id: 'sample-3',
      title: 'Wibowo & Lestari (2022) — Prosiding Teknik Pertanian Tropika',
      kind: 'Abstrak Jurnal',
      content:
        'Penulis: Wibowo, T. & Lestari, N. (2022). Judul: Stabilitas Sensor Kelembapan Tanah Resistif vs Kapasitif pada Lingkungan Tropis Lembap. Metode: Uji laboratorium terkendali pada tiga jenis tekstur tanah (pasir, lempung, liat) dengan siklus pembasahan-pengeringan selama 45 hari. Temuan kunci: Sensor resistif mengalami korosi elektroda dan deviasi pembacaan >18% setelah 28 hari, sedangkan sensor kapasitif berlapis epoksi menjaga akurasi dengan galat <4,5% jika dikalibrasi spesifik per tekstur tanah. Keterbatasan: Uji belum mencakup kondisi fluktuasi suhu lapangan ekstrem serta gangguan pemupukan NPK cair pekat.',
      createdAt: '2026-12-20T09:10:00.000Z',
    },
    {
      id: 'sample-4',
      title: 'Catatan Observasi Lapangan — Demplot Lahan Uji Kulon Progo (2025)',
      kind: 'Catatan Lapangan',
      content:
        'Sumber: Tim Riset Lapangan (2025), Catatan Observasi Demplot Kulon Progo. Metode: Pengamatan partisipatif dan pengukuran awal pada 4 bedeng uji cabai rawit (tanah lempung berdebu, kemiringan 6%) selama 21 hari fase vegetatif. Temuan kunci: Pada hari ke-12, dua titik sensor pada bedeng atas terbaca 12% lebih kering dari bedeng bawah meski volume air pompa sama, memicu penyiraman berlebih pada bagian bawah. Petani juga mengusulkan mode jadwal cadangan manual saat sinyal nirkabel lokal terganggu. Keterbatasan: Data masih terbatas pada fase vegetatif awal (belum masuk fase pembungaan dan panen raya).',
      createdAt: '2026-12-20T09:15:00.000Z',
    },
  ],
  matrix: [
    {
      id: 'm-1',
      citationKey: 'Pratama & Nugroho (2023)',
      authorSource: 'Pratama, R. & Nugroho, D.',
      year: '2023',
      method: 'Eksperimen lapangan RAK (1 musim tanam, 95 hari)',
      keyFindings: 'Penghematan air 38,4% dan peningkatan bobot panen segar 14,2% dengan ambang kelembapan 45%.',
      limitationsGap: 'Perlu kalibrasi ulang sensor tiap 3 minggu; belum ada analisis biaya pemeliharaan jangka panjang.',
    },
    {
      id: 'm-2',
      citationKey: 'Sari et al. (2024)',
      authorSource: 'Sari, M., Hidayat, A., & Kusuma, W.',
      year: '2024',
      method: 'Studi kasus campuran (18 petani, pengukuran debit 60 hari)',
      keyFindings: 'Penghematan air 21,5% di lahan miring; payback period 2,4 musim; biaya awal Rp3,8 juta/500 m² dirasa berat.',
      limitationsGap: 'Tidak mengontrol pengaruh varietas benih dan mulsa; tekanan pipa lateral tidak seragam.',
    },
    {
      id: 'm-3',
      citationKey: 'Wibowo & Lestari (2022)',
      authorSource: 'Wibowo, T. & Lestari, N.',
      year: '2022',
      method: 'Uji laboratorium terkendali (3 tekstur tanah, 45 hari)',
      keyFindings: 'Sensor kapasitif berlapis epoksi stabil (galat <4,5%) dibanding resistif (>18% setelah 28 hari korosi).',
      limitationsGap: 'Belum diuji pada fluktuasi suhu lapangan ekstrem dan paparan pupuk NPK cair pekat.',
    },
    {
      id: 'm-4',
      citationKey: 'Tim Riset Lapangan (2025)',
      authorSource: 'Catatan Observasi Demplot Kulon Progo',
      year: '2025',
      method: 'Observasi partisipatif & pengukuran awal 4 bedeng (21 hari)',
      keyFindings: 'Perbedaan kelembapan 12% antara bedeng atas dan bawah memicu over-watering; petani butuh mode cadangan manual.',
      limitationsGap: 'Terbatas pada fase vegetatif awal, belum mencapai fase generatif dan panen.',
    },
  ],
  methodology: null,
  synthesis: null,
  draftMarkdown: '',
  checklist: {
    problem: false,
    literature: true,
    synthesis: false,
    draft: false,
  },
};

export function createInitialEmptyProject(): ResearchProjectState {
  return {
    title: '',
    researchType: 'Riset Akademik/Jurnal',
    sources: [],
    matrix: [],
    methodology: null,
    synthesis: null,
    draftMarkdown: '',
    checklist: {
      problem: false,
      literature: false,
      synthesis: false,
      draft: false,
    },
    messages: [
      {
        id: 'welcome-1',
        role: 'assistant',
        agentId: 'agen1',
        content:
          'Selamat datang di **RisetFlow**. Saya bersama 3 agen riset lainnya siap berkolaborasi mengelola proyek Anda langsung di ruang chat ini:\n\n- **@Agen1-Metodologi** — merancang rumusan masalah, variabel, metode, dan peta jalan riset.\n- **@Agen2-Pustaka** — mengekstrak abstrak & catatan lapangan ke **Matriks Pustaka**.\n- **@Agen3-Sintesis** — memetakan konsensus, kontradiksi antar-sumber, *research gap*, dan hipotesis.\n- **@Agen4-PenulisNaskah** — menyusun draf laporan **IMRAD** dengan sitasi ketat dari Matriks Pustaka.\n\nMulai dengan mengisi judul riset dan menambahkan sumber di kolom kiri — atau klik **"Muat Contoh Proyek"** di atas untuk langsung mencoba alur kerja lengkap.',
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

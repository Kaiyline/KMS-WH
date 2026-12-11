import type {
  CodeRecord,
  CustomCodeRecord,
  LiveCodeRecord,
  LocationInfo,
  NavKey,
  RoleKey,
  RuleParams,
  SegmenMeta,
  SisaClassification,
  SpkCheckResult,
  StockComputation,
  StockRow,
  TransactionRecord,
} from '../types/sigb';

export const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

export function kg(v: number | null | undefined): string {
  return nf.format(Math.round(((v || 0) * 100)) / 100);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export const ROLES: Record<RoleKey, [string, string]> = {
  admin: ['Admin / Kepala Gudang', 'Kelola master, akun, parameter; setujui opname'],
  gudang: ['Petugas Gudang', 'Catat masuk, keluar, retur sisa, mutasi; input opname'],
  finance: ['Finance / Pembelian', 'Antrean restock & usulan pembelian'],
  proyek: ['Admin Proyek', 'Cek ketersediaan benang per SPK'],
  owner: ['Owner / Manajemen', 'Dasbor, laporan, dead stock'],
};

export const ALL_ROLES = Object.keys(ROLES) as RoleKey[];

export const NAV: Array<[NavKey, string, RoleKey[]]> = [
  ['dasbor', 'Dasbor', ALL_ROLES],
  ['peta', 'Peta rak', ALL_ROLES],
  ['stok', 'Stok & kartu stok', ALL_ROLES],
  ['trx', 'Transaksi harian', ['admin', 'gudang']],
  ['opname', 'Opname & verifikasi', ['admin', 'gudang']],
  ['rekom', 'Rekomendasi & tugas', ['admin', 'gudang', 'finance', 'owner']],
  ['spk', 'Cek kebutuhan SPK', ['admin', 'proyek', 'finance', 'gudang']],
  ['seg', 'Segmentasi & EDA', ['admin', 'owner', 'finance']],
  ['kms', 'Basis pengetahuan', ALL_ROLES],
  ['akses', 'Pengguna & kode', ['admin']],
];

export const SEGC: Record<string, string> = {
  A1: '#7c8ce0',
  A2: '#23306b',
  A3: '#4a5bc4',
  D1: '#c9a227',
  D2: '#c8412b',
  B: '#9aa0b8',
  H: '#5b6080',
  V: '#e07a5f',
};

export const PAR0: RuleParams = {
  ambWool: 3,
  ambLain: 2,
  waste: 0.5,
  restock: 5,
  buffer: 10,
  cari: 15,
  lead: '2–3 minggu',
};

export const PERAN_MAP: Record<string, RoleKey> = {
  Gudang: 'gudang',
  Finance: 'finance',
  Admin: 'admin',
  Owner: 'owner',
};

export const RULES: Array<[string, string, string, string]> = [
  ['R1', 'Kode tidak terdaftar di master', 'Kode baru: pesan celup, daftarkan kode, alokasikan alamat rak', 'Pohon keputusan'],
  ['R2', 'Alamat rak belum terpetakan', 'Petakan bersama SME; cari manual maks. 15 menit', 'Pohon keputusan'],
  ['R3', 'Stok ≥ kebutuhan + buffer, ketemu, warna & batch cocok', 'Ambil, timbang, catat keluar, perbarui kartu stok', 'Pohon keputusan'],
  ['R4', 'Benang ketemu di area lain ≤ 15 menit', 'Koreksi lokasi, kembalikan ke lokasi tetap, catat insiden', 'Pohon keputusan'],
  ['R5', 'Tidak ketemu dalam 15 menit', 'Selisih / phantom stock: lapor admin, usul restock', 'Pohon keputusan'],
  ['R6', 'Stok kurang', 'Ambil dari box sisa bila cukup; bila tidak, usul restock, proyek menunggu bahan', 'Pohon keputusan'],
  ['R7', 'Warna tidak cocok dengan sampel (uji cahaya matahari)', 'Jangan dipakai; konsultasi SME / cari kode alternatif', 'Pohon keputusan'],
  ['R8', 'Satu batch tidak cukup dan bidang warna > 2 m²', 'Jangan campur lot; usul restock lot yang sama', 'Pohon keputusan'],
  ['R9', 'Satu batch tidak cukup dan bidang warna ≤ 2 m²', 'Boleh gabung lot; catat kedua lot di kartu', 'Pohon keputusan'],
  ['R10', 'Sisa ≥ ambang aktif (3 kg wool / 2 kg lainnya)', 'Kembalikan ke stok aktif', 'Kodifikasi KMS 11'],
  ['R11', 'Cone tanpa identitas kode/batch', 'Karantina untuk identifikasi', 'Kodifikasi KMS 11'],
  ['R12', '0,5 kg ≤ sisa < ambang aktif', 'Box sisa berlabel (label mini)', 'Kodifikasi KMS 11'],
  ['R13', 'Sisa < 0,5 kg', 'Sampel/tambalan warna rutin, selain itu waste', 'Kodifikasi KMS 11'],
  ['R14', 'Warna rutin dengan stok < 5 kg', 'Usulan pembelian; perhitungkan lead time 2–3 minggu & buffer 10%', 'NGT & konsensus KMS 9'],
  ['R16', 'Kode termasuk pasangan warna mirip (jarak grid ≤ 4)', 'Wajib uji cahaya matahari & bandingkan cone referensi', 'Repertory grid KMS 9'],
  ['R17', 'Benang ditemukan setelah lewat 15 menit', 'Koreksi lokasi, batalkan usulan restock yang telanjur dibuat', 'Observasi KMS 9'],
  ['R18', 'Benang diambil langsung tanpa orang gudang', 'Wajib dicatat lewat form cepat sebelum keluar area gudang', 'Observasi KMS 9'],
  ['SEG-A1/A3/D2', 'Label dari klaster K-Means', 'Beli hanya bila ada SPK · Tahan pembelian · Tawarkan ke Sales/Designer', 'Segmentasi TA'],
];

export const TREE: Record<string, [string, string, string]> = {
  start: ['Kode terdaftar di master data warna?', 'lok', 'R1'],
  lok: ['Alamat rak kode ini sudah terpetakan?', 'cukup', 'R2'],
  cukup: ['Sisa tercatat ≥ kebutuhan + 10%?', 'ketemu', 'box'],
  box: ['Box sisa warna sama mencukupi?', 'R6a', 'R6'],
  ketemu: ['Benang ketemu di alamat tercatat?', 'warna', 'area'],
  area: ['Ketemu di area lain dalam ≤ 15 menit? (rak sisa, meja tufting, keranjang sisa, proyek lain)', 'warna', 'R5'],
  warna: ['Warna cocok dengan sampel di bawah cahaya matahari?', 'batch', 'R7'],
  batch: ['Satu batch celup mencukupi?', 'R3', 'luas'],
  luas: ['Bidang warna pada pola > 2 m²?', 'R8', 'R9'],
};

export const LEAF: Record<string, string> = {
  R1: 'KODE BARU (R1): pesan celup, daftarkan kode & alokasikan alamat rak.',
  R2: 'PETAKAN DULU BERSAMA SME (R2): pencarian manual maks. 15 menit.',
  R6a: 'AMBIL DARI BOX SISA (R6): prioritaskan sisa sebelum cone baru.',
  R6: 'USUL RESTOCK (R6): proyek ditandai menunggu bahan.',
  R5: 'SELISIH / PHANTOM STOCK (R5): lapor admin + usul restock; jika kemudian ketemu, R17 membatalkan usulan.',
  R7: 'JANGAN DIPAKAI (R7): konsultasi SME / cari kode alternatif.',
  R3: 'AMBIL (R3): timbang, catat keluar, perbarui kartu stok.',
  R8: 'JANGAN CAMPUR LOT (R8): usul restock lot yang sama.',
  R9: 'BOLEH GABUNG LOT (R9): catat kedua lot di kartu.',
};

export function buildIndex(
  codes: CodeRecord[],
  rows: StockRow[],
  kodeBaru: CustomCodeRecord[]
): { idx: Record<string, CodeRecord>; loks: Record<string, LocationInfo>; lokList: string[] } {
  const idx: Record<string, CodeRecord> = {};
  for (const c of codes) {
    idx[c.m + '|' + c.k] = c;
  }
  for (const r of kodeBaru) {
    if (!idx[r.m + '|' + r.k]) {
      idx[r.m + '|' + r.k] = {
        m: r.m,
        k: r.k,
        sp: r.ket,
        q: 0,
        nl: 0,
        seg: 'B',
        fk: 0,
        tk: 0,
        h: [],
        baru: 1,
      };
    }
  }
  const loks: Record<string, LocationInfo> = {};
  for (const r of rows) {
    if (r[1] && r[1] !== '—') {
      loks[r[1]] = { rak: r[2], pos: r[3], lv: r[4] };
    }
  }
  const lokList = Object.keys(loks).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return { idx, loks, lokList };
}

export function recomputeStock(
  codes: CodeRecord[],
  rows: StockRow[],
  trx: TransactionRecord[],
  kodeBaru: CustomCodeRecord[]
): StockComputation {
  const { idx, loks, lokList } = buildIndex(codes, rows, kodeBaru);
  const stok: Record<string, number> = {};
  const add = (m: string, k: string, l: string, v: number) => {
    const key = m + '|' + k + '|' + l;
    stok[key] = (stok[key] || 0) + v;
  };

  for (const r of rows) {
    if (r[6]) {
      add(r[5], r[6], r[1], r[8] || 0);
    }
  }

  for (const t of trx) {
    if (t.tipe === 'MASUK' && t.lok) {
      add(t.m, t.k, t.lok, t.kg);
    } else if (t.tipe === 'KELUAR' && t.lok) {
      add(t.m, t.k, t.lok, -t.kg);
    } else if (t.tipe === 'RETUR' && t.tujuan) {
      add(t.m, t.k, t.tujuan, t.kg);
    } else if (t.tipe === 'MUTASI' && t.lok && t.lok2) {
      add(t.m, t.k, t.lok, -t.kg);
      add(t.m, t.k, t.lok2, t.kg);
    } else if (t.tipe === 'OPNAME' && t.status === 'disetujui' && t.lok) {
      add(t.m, t.k, t.lok, (t.fisik ?? 0) - (t.sistem ?? 0));
    }
  }

  const codeQ: Record<string, number> = {};
  for (const [key, v] of Object.entries(stok)) {
    const [m, k, l] = key.split('|');
    if (l === 'KARANTINA') continue;
    codeQ[m + '|' + k] = (codeQ[m + '|' + k] || 0) + v;
  }

  return { idx, loks, lokList, stok, codeQ };
}

export function locsOf(
  stok: Record<string, number>,
  m: string,
  k: string
): Array<{ lok: string; kg: number }> {
  return Object.entries(stok)
    .filter(([key, v]) => key.startsWith(m + '|' + k + '|') && !key.endsWith('|KARANTINA') && v > 0.0001)
    .map(([key, v]) => ({ lok: key.split('|')[2], kg: v }))
    .sort((a, b) => b.kg - a.kg);
}

export function qOf(codeQ: Record<string, number>, c: Pick<CodeRecord, 'm' | 'k'>): number {
  return Math.max(0, codeQ[c.m + '|' + c.k] || 0);
}

export function rekom(
  c: CodeRecord,
  q: number,
  P: RuleParams
): [string, string, string, string] {
  const amb = c.m === 'Wool' ? P.ambWool : P.ambLain;
  const f = (v: number) => nf.format(v);

  const sisa = (): [string, string, string, string] | null =>
    q < P.waste
      ? ['Jadikan sampel / waste', 'Gudang', 'R13', `stok ${f(q)} kg < ${f(P.waste)} kg`]
      : q < amb
        ? [
            'Pindah ke box sisa berlabel',
            'Gudang',
            'R12',
            `${f(P.waste)} ≤ stok ${f(q)} kg < ambang aktif ${f(amb)} kg (${c.m})`,
          ]
        : null;

  if (c.seg === 'V' && q <= 0) {
    return ['Timbang & isi qty', 'Gudang', 'R5', 'qty seluruh baris kosong pada data stok'];
  }
  if (q <= 0) {
    return c.fk > 0
      ? ['Evaluasi pesan ulang', 'Finance', 'R14', `stok 0 kg; pernah keluar ${c.fk}× di riwayat`]
      : ['Cek fisik lalu nonaktifkan kode', 'Admin', 'R5', 'stok 0 kg dan tidak pernah keluar di riwayat'];
  }

  switch (c.seg) {
    case 'B':
      return [
        'Verifikasi kode & lengkapi kartu',
        'Admin',
        'R1',
        'kode tidak ditemukan pada riwayat transaksi as-is',
      ];
    case 'A2':
      return q < P.restock
        ? [
            'Buat usulan pembelian',
            'Finance',
            'R14',
            `warna rutin (klaster perputaran tinggi) dan stok ${f(q)} kg < ${f(P.restock)} kg; lead time celup ${P.lead}`,
          ]
        : [
            'Jaga stok minimum, taruh di level mudah dijangkau',
            'Gudang',
            'R14',
            `warna rutin; stok ${f(q)} kg ≥ ${f(P.restock)} kg`,
          ];
    case 'A3':
      return [
        'Tahan pembelian',
        'Finance',
        'SEG-A3',
        `stok ${f(q)} kg jauh di atas pemakaian (${f(c.tk)} kg keluar di riwayat)`,
      ];
    case 'A1':
      return sisa() || ['Beli hanya bila ada SPK', 'Finance', 'SEG-A1', 'dipakai sesekali; bukan warna rutin'];
    case 'D2':
      return [
        'Tawarkan ke Sales/Designer',
        'Owner',
        'SEG-D2',
        `${f(q)} kg tidak pernah keluar di riwayat; prioritaskan sebelum beli baru`,
      ];
    case 'D1':
      return (
        sisa() || [
          'Pantau, tinjau ulang 4 minggu',
          'Gudang',
          'R10',
          `stok ${f(q)} kg ≥ ambang aktif ${f(amb)} kg, belum bergerak`,
        ]
      );
    default:
      return sisa() || ['Pantau stok', 'Gudang', 'R10', 'stok baru tercatat setelah data awal'];
  }
}

export function klasSisa(
  c: Pick<CodeRecord, 'm'>,
  w: number,
  cone: 'ya' | 'tidak' | string,
  P: RuleParams
): SisaClassification {
  const amb = c.m === 'Wool' ? P.ambWool : P.ambLain;
  if (cone === 'tidak') {
    return {
      aturan: 'R11',
      kat: 'Karantina',
      tujuan: 'KARANTINA',
      cls: 'warn',
      why: 'cone tanpa identitas kode/batch harus diidentifikasi dulu, tidak masuk stok',
    };
  }
  if (w >= amb) {
    return {
      aturan: 'R10',
      kat: 'Kembali ke stok aktif',
      tujuan: null,
      cls: 'okbox',
      why: `${nf.format(w)} kg ≥ ambang aktif ${nf.format(amb)} kg (${c.m}); kembalikan ke alamat tetapnya`,
    };
  }
  if (w >= P.waste) {
    return {
      aturan: 'R12',
      kat: 'Box sisa berlabel',
      tujuan: 'BOX-SISA',
      cls: 'ambbox',
      why: `${nf.format(P.waste)} ≤ ${nf.format(w)} kg < ${nf.format(amb)} kg; cetak label mini (kode, batch, berat, tanggal)`,
    };
  }
  return {
    aturan: 'R13',
    kat: 'Sampel / waste',
    tujuan: null,
    cls: 'warn',
    why: `${nf.format(w)} kg < ${nf.format(P.waste)} kg; tambalan untuk warna rutin, selain itu catat sebagai waste`,
  };
}

export function cekSpk(
  txt: string,
  idx: Record<string, CodeRecord>,
  stok: Record<string, number>,
  codeQ: Record<string, number>,
  P: RuleParams
): SpkCheckResult[] {
  const out: SpkCheckResult[] = [];
  for (const line of txt
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const p = line.split(/\s+/);
    const need = parseFloat((p.pop() || '').replace(',', '.'));
    const rawMat = p[0] || '';
    const m = rawMat.charAt(0).toUpperCase() + rawMat.slice(1).toLowerCase();
    const k = p.slice(1).join(' ').toUpperCase();
    const c = idx[m + '|' + k];
    if (!c || !(need > 0)) {
      out.push({
        k: line,
        at: 'R1',
        hasil: 'Kode baru / format salah',
        cls: 'red',
        ket: 'Kode tidak ada di master. Pesan celup, daftarkan kode dan alokasikan alamat rak.',
      });
      continue;
    }
    const locs = locsOf(stok, m, k);
    const q = qOf(codeQ, c);
    const req = need * (1 + P.buffer / 100);
    if (!locs.length && q <= 0) {
      out.push({
        k: m + ' ' + k,
        at: 'R6',
        hasil: 'Usul restock',
        cls: 'red',
        ket: `Stok 0 kg. Proyek ditandai menunggu bahan; lead time celup ${P.lead}.`,
      });
      continue;
    }
    if (q >= req) {
      out.push({
        k: m + ' ' + k,
        at: 'R3',
        hasil: 'Ambil',
        cls: 'ok',
        ket: `Butuh ${nf.format(need)} kg + ${P.buffer}% = ${nf.format(req)} kg; tersedia ${kg(q)} kg di ${locs
          .map((l) => `${l.lok} (${kg(l.kg)})`)
          .join(', ')}. Timbang, catat keluar, uji warna di cahaya matahari (R7).`,
      });
    } else {
      out.push({
        k: m + ' ' + k,
        at: 'R6',
        hasil: 'Kurang',
        cls: 'amb',
        ket: `Butuh ${nf.format(req)} kg, tersedia ${kg(q)} kg. Cek box sisa warna sama dulu; bila tetap kurang, usul restock satu lot (R8: jangan campur lot untuk bidang > 2 m²).`,
      });
    }
  }
  return out;
}

export function segNama(segmenList: SegmenMeta[], id: string): string {
  const found = segmenList.find((s) => s.id === id);
  if (found) return found.nama;
  return id === 'B' ? 'Belum ada riwayat' : id;
}

export function taskKey(c: Pick<CodeRecord, 'm' | 'k'> & { aksi: string }): string {
  return `${c.m}|${c.k}|${c.aksi}`;
}

export function computeLiveCodes(
  idx: Record<string, CodeRecord>,
  codeQ: Record<string, number>,
  P: RuleParams
): LiveCodeRecord[] {
  return Object.values(idx).map((c) => {
    const q = qOf(codeQ, c);
    const [aksi, peran, at, why] = rekom(c, q, P);
    return {
      ...c,
      ql: q,
      aksi,
      peran,
      at,
      why,
    };
  });
}

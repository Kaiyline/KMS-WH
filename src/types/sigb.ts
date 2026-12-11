export type RoleKey = 'admin' | 'gudang' | 'finance' | 'proyek' | 'owner';

export type NavKey =
  | 'dasbor'
  | 'peta'
  | 'stok'
  | 'trx'
  | 'opname'
  | 'rekom'
  | 'spk'
  | 'seg'
  | 'kms'
  | 'akses';

export type TrxType = 'KELUAR' | 'MASUK' | 'RETUR' | 'MUTASI' | 'OPNAME';

// [no, alamat, rak, posisi, level, material, kode, kode_asli, qty_kg, keterangan, flag, masalah]
export type StockRow = [
  number,
  string,
  number | null,
  string | null,
  number | null,
  string,
  string | null,
  string,
  number | null,
  string,
  'MERAH' | 'KUNING' | null,
  string | null
];

// [tanggal, masuk, keluar, keterangan, ada_bukti]
export type LedgerHistoryItem = [string, number | null, number | null, string, number];

export interface CodeRecord {
  m: string;
  k: string;
  sp: string | null;
  q: number;
  nl: number;
  nb?: number;
  fl?: number;
  seg: string;
  fk: number;
  tk: number;
  lk?: string | null;
  hk?: number | null;
  np_?: number;
  al?: number;
  amb?: number;
  aksi?: string;
  peran?: string;
  at?: string;
  why?: string;
  sb?: number | null;
  h: LedgerHistoryItem[];
  baru?: number;
}

export interface LiveCodeRecord extends CodeRecord {
  ql: number;
  aksi: string;
  peran: string;
  at: string;
  why: string;
}

export interface SegmenMeta {
  id: string;
  nama: string;
  grup: string;
  n: number;
  kg: number;
  stok_med: number;
  frek_med: number;
  keluar_med: number;
  hari_med: number | null;
  lok_mean: number;
}

export interface KMeansMetric {
  fitur: string[];
  k_uji: Record<string, { silhouette: number; dbi: number }>;
  k_terpilih: number;
  ari_rata: number;
  profil: Array<Record<string, number | null>>;
}

export interface SigbMeta {
  sumber: string;
  log: Record<string, string | number>;
  metrics: Record<string, KMeansMetric>;
  segmen: SegmenMeta[];
  aksi: Array<{ aksi: string; peran: string; aturan: string; n: number; kg: number }>;
  n_proyek_anon: number;
}

export interface SigbData {
  meta: SigbMeta;
  rows: StockRow[];
  codes: CodeRecord[];
}

export interface RuleParams {
  ambWool: number;
  ambLain: number;
  waste: number;
  restock: number;
  buffer: number;
  cari: number;
  lead: string;
}

export interface TransactionRecord {
  id: string;
  t: string;
  tipe: TrxType;
  m: string;
  k: string;
  kg: number;
  lok: string | null;
  lok2?: string;
  tujuan?: string | null;
  bukti?: string;
  proyek?: string;
  metode: 'timbang' | 'estimasi';
  kat?: string;
  sistem?: number;
  fisik?: number;
  status?: 'menunggu' | 'disetujui' | 'ditolak';
  disetujui?: string;
  no?: number | null;
  catatan?: string;
  by: string;
  uid?: string | null;
}

export interface TaskDoneRecord {
  key: string;
  t: string;
  by: string;
}

export interface CustomCodeRecord {
  m: string;
  k: string;
  ket: string;
  t: string;
  by: string;
}

export interface LocalStoreState {
  trx: TransactionRecord[];
  tugas: Record<string, TaskDoneRecord>;
  kodeBaru: CustomCodeRecord[];
  P: RuleParams;
}

export interface LoginSession {
  role: RoleKey;
  nama: string;
}

export interface SisaClassification {
  aturan: 'R10' | 'R11' | 'R12' | 'R13';
  kat: string;
  tujuan: string | null;
  cls: 'warn' | 'okbox' | 'ambbox';
  why: string;
}

export interface SpkCheckResult {
  k: string;
  at: 'R1' | 'R3' | 'R6';
  hasil: string;
  cls: 'red' | 'ok' | 'amb';
  ket: string;
}

export interface LocationInfo {
  rak: number | null;
  pos: string | null;
  lv: number | null;
}

export interface StockComputation {
  idx: Record<string, CodeRecord>;
  loks: Record<string, LocationInfo>;
  lokList: string[];
  stok: Record<string, number>;
  codeQ: Record<string, number>;
}

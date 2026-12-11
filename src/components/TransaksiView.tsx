import React, { useMemo, useState } from 'react';
import {
  kg,
  klasSisa,
  locsOf,
  qOf,
  ROLES,
  segNama,
  todayISO,
} from '../lib/rules';
import { downloadCsv, saveDoc, uidNew } from '../lib/store';
import type {
  CodeRecord,
  RoleKey,
  RuleParams,
  SegmenMeta,
  TransactionRecord,
  TrxType,
} from '../types/sigb';
import { TrxTable } from './SharedWidgets';

export interface TrxDraft {
  tipe: TrxType;
  kode: string;
  lok: string;
  lok2: string;
  kg: string;
  bukti: string;
  proyek: string;
  metode: 'timbang' | 'estimasi';
  cone: 'ya' | 'tidak';
}

interface TransaksiViewProps {
  role: RoleKey;
  nama: string;
  idx: Record<string, CodeRecord>;
  lokList: string[];
  stok: Record<string, number>;
  codeQ: Record<string, number>;
  trx: TransactionRecord[];
  params: RuleParams;
  segmenList: SegmenMeta[];
  draft: TrxDraft;
  onChangeDraft: (next: TrxDraft) => void;
  onToast: (msg: string) => void;
}

const TAB_LABELS: Array<{ key: TrxType; label: string }> = [
  { key: 'KELUAR', label: 'Keluar untuk SPK' },
  { key: 'MASUK', label: 'Masuk (PO / celup)' },
  { key: 'RETUR', label: 'Retur sisa setelah tufting' },
  { key: 'MUTASI', label: 'Pindah alamat' },
];

export const TransaksiView: React.FC<TransaksiViewProps> = ({
  role,
  nama,
  idx,
  lokList,
  stok,
  codeQ,
  trx,
  params,
  segmenList,
  draft,
  onChangeDraft,
  onToast,
}) => {
  const [logDate, setLogDate] = useState(todayISO());
  const [errors, setErrors] = useState<string[]>([]);

  const T = draft.tipe;
  const ck = idx[draft.kode];
  const locs = useMemo(
    () => (ck ? locsOf(stok, ck.m, ck.k) : []),
    [ck, stok]
  );

  const masukLocations = useMemo(
    () => Array.from(new Set([...locs.map((l) => l.lok), ...lokList])),
    [locs, lokList]
  );

  const effectiveLok =
    T === 'MASUK'
      ? draft.lok && masukLocations.includes(draft.lok)
        ? draft.lok
        : masukLocations[0] || ''
      : draft.lok;

  const effectiveLok2 =
    T === 'MUTASI'
      ? draft.lok2 && lokList.includes(draft.lok2)
        ? draft.lok2
        : lokList[0] || ''
      : '';

  const parsedWeight = parseFloat(String(draft.kg || '').replace(',', '.'));
  const returPreview =
    T === 'RETUR' && ck && parsedWeight > 0
      ? klasSisa(ck, parsedWeight, draft.cone, params)
      : null;

  const dayTrx = useMemo(
    () =>
      trx
        .filter((t) => t.t.slice(0, 10) === logDate)
        .sort((a, b) => b.t.localeCompare(a.t)),
    [trx, logDate]
  );

  const codeOptions = useMemo(() => Object.keys(idx).slice(0, 2000), [idx]);

  const setField = <K extends keyof TrxDraft>(key: K, val: TrxDraft[K]) => {
    setErrors([]);
    onChangeDraft({ ...draft, [key]: val });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: string[] = [];
    const w = parseFloat(String(draft.kg || '').replace(',', '.'));

    if (!ck) err.push('Kode harus dipilih dari master (R1).');
    if (!(w > 0)) err.push('Berat harus lebih dari 0 kg.');
    if ((T === 'KELUAR' || T === 'MASUK') && !draft.bukti.trim()) {
      err.push('Nomor bukti wajib diisi.');
    }
    if (T !== 'RETUR' && !effectiveLok) {
      err.push('Pilih alamat rak.');
    }
    if (ck && (T === 'KELUAR' || T === 'MUTASI') && effectiveLok) {
      const have = stok[`${ck.m}|${ck.k}|${effectiveLok}`] || 0;
      if (w > have + 1e-6) {
        err.push(
          `Stok di ${effectiveLok} hanya ${kg(have)} kg — tidak boleh minus. Jika fisik berbeda, lakukan opname.`
        );
      }
    }
    if (T === 'MUTASI' && effectiveLok === effectiveLok2) {
      err.push('Alamat asal dan tujuan sama.');
    }

    if (err.length) {
      setErrors(err);
      return;
    }

    if (!ck) return;

    const record: TransactionRecord = {
      id: uidNew(),
      t: new Date().toISOString(),
      tipe: T,
      m: ck.m,
      k: ck.k,
      kg: w,
      lok: T === 'RETUR' ? null : effectiveLok || null,
      bukti: draft.bukti.trim(),
      proyek: draft.proyek.trim(),
      metode: draft.metode || 'timbang',
      by: `${nama} · ${ROLES[role][0]}`,
      uid: null,
    };

    if (T === 'MUTASI') {
      record.lok2 = effectiveLok2;
    }

    if (T === 'RETUR') {
      const s = klasSisa(ck, w, draft.cone || 'ya', params);
      record.kat = `${s.aturan} ${s.kat}`;
      record.tujuan =
        s.tujuan === null && s.aturan === 'R10'
          ? locs[0]?.lok || 'BOX-SISA'
          : s.tujuan;
      if (s.aturan === 'R13') {
        record.tujuan = null;
      }
    }

    if (record.metode === 'estimasi') {
      record.kat =
        (record.kat ? `${record.kat} · ` : '') + 'berat estimasi, timbang ulang';
    }

    const ok = await saveDoc('trx', record.id, record);
    if (ok) {
      onToast(`Transaksi ${T} ${ck.k} ${kg(w)} kg tersimpan.`);
      setErrors([]);
      setLogDate(todayISO());
      onChangeDraft({
        tipe: T,
        kode: draft.kode,
        lok: '',
        lok2: '',
        kg: '',
        bukti: '',
        proyek: '',
        metode: draft.metode,
        cone: 'ya',
      });
    }
  };

  const handleDownloadLogCsv = () => {
    downloadCsv(
      `transaksi_${logDate}.csv`,
      [
        'waktu',
        'tipe',
        'material',
        'kode',
        'alamat',
        'alamat_tujuan',
        'kg',
        'bukti',
        'proyek',
        'metode',
        'kategori',
        'status',
        'oleh',
      ],
      dayTrx.map((t) => [
        t.t,
        t.tipe,
        t.m,
        t.k,
        t.lok,
        t.lok2 || t.tujuan || '',
        t.kg,
        t.bukti,
        t.proyek,
        t.metode,
        t.kat || '',
        t.status || '',
        t.by,
      ])
    );
  };

  return (
    <div>
      <h1>Transaksi harian</h1>
      <p className="lead">
        Setiap perubahan stok dicatat di sini — waktu dan pencatat terisi otomatis, nomor bukti wajib. Sesuai SOP KMS: ambil → timbang → kembalikan → catat.
      </p>

      <div
        className="grid"
        style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.2fr)' }}
      >
        <form className="card" onSubmit={handleSubmit} noValidate>
          <div className="seg" role="tablist">
            {TAB_LABELS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={T === tab.key ? 'on' : ''}
                onClick={() => {
                  setErrors([]);
                  onChangeDraft({
                    tipe: tab.key,
                    kode: draft.kode,
                    lok: '',
                    lok2: '',
                    kg: '',
                    bukti: '',
                    proyek: '',
                    metode: 'timbang',
                    cone: 'ya',
                  });
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <label className="f" htmlFor="t_kode">
            Kode benang
          </label>
          <input
            className="i mono"
            id="t_kode"
            list="dl_kode"
            value={draft.kode}
            onChange={(e) => setField('kode', e.target.value)}
            placeholder="Material|Kode, mis. Wool|N-266"
            autoComplete="off"
          />
          <datalist id="dl_kode">
            {codeOptions.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>

          {ck ? (
            <div className="note">
              Stok {kg(qOf(codeQ, ck))} kg · {segNama(segmenList, ck.seg)}
            </div>
          ) : draft.kode ? (
            <div className="warn">
              Kode belum terdaftar (R1). Daftarkan dulu di menu Pengguna &amp; kode.
            </div>
          ) : null}

          {T === 'MASUK' && (
            <>
              <label className="f" htmlFor="t_lok">
                Simpan ke alamat
              </label>
              <select
                className="i"
                id="t_lok"
                value={effectiveLok}
                onChange={(e) => setField('lok', e.target.value)}
              >
                {masukLocations.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </>
          )}

          {(T === 'KELUAR' || T === 'MUTASI') && (
            <>
              <label className="f" htmlFor="t_lok">
                {T === 'MUTASI' ? 'Dari alamat' : 'Ambil dari alamat'}
              </label>
              <select
                className="i"
                id="t_lok"
                value={draft.lok}
                onChange={(e) => setField('lok', e.target.value)}
              >
                <option value="">— pilih —</option>
                {locs.map((l) => (
                  <option key={l.lok} value={l.lok}>
                    {l.lok} · {kg(l.kg)} kg
                  </option>
                ))}
              </select>
            </>
          )}

          {T === 'MUTASI' && (
            <>
              <label className="f" htmlFor="t_lok2">
                Ke alamat
              </label>
              <select
                className="i"
                id="t_lok2"
                value={effectiveLok2}
                onChange={(e) => setField('lok2', e.target.value)}
              >
                {lokList.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </>
          )}

          <label className="f" htmlFor="t_kg">
            Berat (kg)
          </label>
          <input
            className="i mono"
            id="t_kg"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            value={draft.kg}
            onChange={(e) => setField('kg', e.target.value)}
          />

          {(T === 'KELUAR' || T === 'MASUK') && (
            <>
              <label className="f" htmlFor="t_bukti">
                {T === 'KELUAR' ? 'No. SPK' : 'No. PO / surat jalan'}{' '}
                <span style={{ color: 'var(--red)' }}>*</span>
              </label>
              <input
                className="i mono"
                id="t_bukti"
                value={draft.bukti}
                onChange={(e) => setField('bukti', e.target.value)}
                placeholder={
                  T === 'KELUAR' ? 'mis. 018/SPK/I/2026' : 'mis. PO-2026-031'
                }
              />
            </>
          )}

          {T !== 'MUTASI' && (
            <>
              <label className="f" htmlFor="t_pr">
                Proyek
              </label>
              <input
                className="i"
                id="t_pr"
                value={draft.proyek}
                onChange={(e) => setField('proyek', e.target.value)}
                placeholder="kode proyek, mis. PRJ-022"
              />
            </>
          )}

          <div className="f">Metode berat</div>
          <div className="seg">
            {(['timbang', 'estimasi'] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={draft.metode === m ? 'on' : ''}
                onClick={() => setField('metode', m)}
              >
                {m === 'timbang' ? 'Ditimbang' : 'Estimasi'}
              </button>
            ))}
          </div>

          {T === 'RETUR' && (
            <>
              <div className="f">
                Identitas kode/batch pada cone masih terbaca?
              </div>
              <div className="seg">
                {(['ya', 'tidak'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={draft.cone === c ? 'on' : ''}
                    onClick={() => setField('cone', c)}
                  >
                    {c === 'ya' ? 'Ya, terbaca' : 'Tidak / label hilang'}
                  </button>
                ))}
              </div>
            </>
          )}

          {returPreview && (
            <div className={`${returPreview.cls} mt`}>
              <b>
                {returPreview.aturan} · {returPreview.kat}
              </b>
              <br />
              {returPreview.why}
            </div>
          )}

          {errors.length > 0 && (
            <div className="warn mt">
              {errors.map((er, i) => (
                <div key={i}>{er}</div>
              ))}
            </div>
          )}

          <button type="submit" className="btn pri mt w-full">
            Simpan transaksi
          </button>
        </form>

        <div className="card">
          <div className="row justify-between">
            <h2 className="m-0">Log harian</h2>
            <div className="row">
              <input
                className="i"
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                style={{ width: 'auto' }}
              />
              <button
                type="button"
                className="btn sm"
                onClick={handleDownloadLogCsv}
              >
                Unduh CSV
              </button>
            </div>
          </div>

          <p className="note">
            {dayTrx.length} transaksi · keluar{' '}
            {kg(
              dayTrx
                .filter((t) => t.tipe === 'KELUAR')
                .reduce((a, t) => a + t.kg, 0)
            )}{' '}
            kg · masuk{' '}
            {kg(
              dayTrx
                .filter((t) => t.tipe === 'MASUK')
                .reduce((a, t) => a + t.kg, 0)
            )}{' '}
            kg
          </p>

          <TrxTable list={dayTrx} />
        </div>
      </div>
    </div>
  );
};

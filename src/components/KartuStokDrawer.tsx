import React, { useEffect, useRef } from 'react';
import { kg, locsOf, nf, qOf, rekom, segNama } from '../lib/rules';
import type {
  CodeRecord,
  RuleParams,
  SegmenMeta,
  TransactionRecord,
} from '../types/sigb';
import { KpiCard, TrxTable } from './SharedWidgets';

interface KartuStokDrawerProps {
  codeKey: string | null;
  idx: Record<string, CodeRecord>;
  stok: Record<string, number>;
  codeQ: Record<string, number>;
  trx: TransactionRecord[];
  params: RuleParams;
  segmenList: SegmenMeta[];
  onClose: () => void;
}

export const KartuStokDrawer: React.FC<KartuStokDrawerProps> = ({
  codeKey,
  idx,
  stok,
  codeQ,
  trx,
  params,
  segmenList,
  onClose,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!codeKey) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [codeKey, onClose]);

  if (!codeKey) return null;
  const c = idx[codeKey];
  if (!c) return null;

  const q = qOf(codeQ, c);
  const [aksi, peran, aturan, why] = rekom(c, q, params);
  const locs = locsOf(stok, c.m, c.k);
  const nt = trx
    .filter((t) => t.m === c.m && t.k === c.k)
    .sort((a, b) => b.t.localeCompare(a.t));
  const amb = c.m === 'Wool' ? params.ambWool : params.ambLain;

  return (
    <div
      className="drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="in" role="dialog" aria-label={`Kartu stok ${c.k}`}>
        <div className="row justify-between">
          <div>
            <h1 className="mono m-0">{c.k}</h1>
            <div className="note">
              {c.m}
              {c.sp ? ` · ${c.sp}` : ''} · ambang stok aktif {nf.format(amb)} kg
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn"
            onClick={onClose}
          >
            Tutup
          </button>
        </div>

        <div className="grid g3 mt">
          <KpiCard
            label="Stok terkini"
            value={`${kg(q)} kg`}
            sub={`${locs.length} alamat`}
          />
          <KpiCard
            label="Keluar di riwayat"
            value={`${c.fk}×`}
            sub={`${kg(c.tk)} kg${c.lk ? ` · terakhir ${c.lk}` : ''}`}
          />
          <KpiCard
            label="Segmen"
            value={
              <span className="block text-[16px] leading-[1.3]">
                {segNama(segmenList, c.seg)}
              </span>
            }
            sub={
              c.seg.startsWith('A') || c.seg.startsWith('D')
                ? 'hasil K-Means'
                : 'hasil pre-split aturan'
            }
          />
        </div>

        <div className="card mt" style={{ borderColor: 'var(--indigo2)' }}>
          <h3>Rekomendasi: {aksi}</h3>
          <p className="m-0">
            Penanggung jawab <b>{peran}</b> · aturan{' '}
            <span className="pill">{aturan}</span>
          </p>
          <p className="note mt-[6px] mb-0">
            Jejak keputusan: {why}.
            {c.sb && aksi === 'Buat usulan pembelian'
              ? ` Saran beli minimal ${nf.format(c.sb)} kg (rata-rata keluar × 1,1 − stok).`
              : ''}
          </p>
        </div>

        {locs.length >= 3 && (
          <div className="ambbox mt">
            Tersebar di {locs.length} alamat. SOP: satu benang satu lokasi tetap, konsolidasikan lewat transaksi Pindah.
          </div>
        )}

        <h3 className="mt">Lokasi</h3>
        <table>
          <thead>
            <tr>
              <th>Alamat</th>
              <th className="n">kg</th>
            </tr>
          </thead>
          <tbody>
            {locs.length ? (
              locs.map((l) => (
                <tr key={l.lok}>
                  <td className="mono">{l.lok}</td>
                  <td className="n">{kg(l.kg)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={2} className="note">
                  Tidak ada stok.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <h3 className="mt">Transaksi di sistem</h3>
        <TrxTable list={nt} />

        <h3 className="mt">Riwayat ledger Excel lama</h3>
        <p className="note">
          Nama proyek disamarkan (PRJ-xxx). Tanda ✗ = baris tanpa nomor bukti.
        </p>
        <div className="tbl">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th className="n">Masuk</th>
                <th className="n">Keluar</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {c.h && c.h.length ? (
                c.h.map((h, i) => (
                  <tr key={i}>
                    <td className="mono">{h[0] || '—'}</td>
                    <td className="n">{h[1] ? kg(h[1]) : ''}</td>
                    <td className="n">{h[2] ? kg(h[2]) : ''}</td>
                    <td>
                      {h[3]}
                      {h[4] ? '' : ' ✗'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="note">
                    Kode ini tidak ditemukan di ledger lama.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

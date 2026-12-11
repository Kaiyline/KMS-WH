import React from 'react';
import { kg, SEGC, segNama } from '../lib/rules';
import type { SegmenMeta, TransactionRecord } from '../types/sigb';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  sub: React.ReactNode;
}

export const KpiCard: React.FC<KpiCardProps> = ({ label, value, sub }) => (
  <div className="card kpi">
    <div className="l">{label}</div>
    <div className="v">{value}</div>
    <div className="s">{sub}</div>
  </div>
);

interface SegPillProps {
  segmenList: SegmenMeta[];
  id: string;
}

export const SegPill: React.FC<SegPillProps> = ({ segmenList, id }) => {
  const color = SEGC[id] || '#5b6080';
  return (
    <span
      className="pill"
      style={{
        backgroundColor: `${color}22`,
        color,
      }}
    >
      {segNama(segmenList, id)}
    </span>
  );
};

interface TrxTableProps {
  list: TransactionRecord[];
}

export const TrxTable: React.FC<TrxTableProps> = ({ list }) => {
  if (!list.length) {
    return <p className="note">Belum ada transaksi.</p>;
  }

  return (
    <div className="scroll">
      <table className="stack">
        <thead>
          <tr>
            <th>Waktu</th>
            <th>Tipe</th>
            <th>Kode</th>
            <th>Alamat</th>
            <th className="n">kg</th>
            <th>Bukti / proyek</th>
            <th>Oleh</th>
          </tr>
        </thead>
        <tbody>
          {list.map((t) => (
            <tr key={t.id}>
              <td className="mono">{t.t.slice(0, 16).replace('T', ' ')}</td>
              <td>
                <span
                  className={`pill ${
                    t.tipe === 'KELUAR' ? 'red' : t.tipe === 'MASUK' ? 'ok' : ''
                  }`}
                >
                  {t.tipe}
                </span>
                {t.status && t.tipe === 'OPNAME' ? ` ${t.status}` : ''}
              </td>
              <td className="mono">
                {t.k}
                <div className="note">{t.m}</div>
              </td>
              <td className="mono">
                {t.lok || ''}
                {t.lok2 ? ` → ${t.lok2}` : ''}
                {t.tujuan ? ` → ${t.tujuan}` : ''}
              </td>
              <td className="n">
                {t.tipe === 'OPNAME'
                  ? `${kg(t.sistem)} → ${kg(t.fisik)}`
                  : kg(t.kg)}
              </td>
              <td>
                {t.bukti || ''}
                {t.proyek ? ` · ${t.proyek}` : ''}
                {t.kat ? <div className="note">{t.kat}</div> : null}
              </td>
              <td>
                {t.by || ''}
                <div className="note">{t.metode || ''}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

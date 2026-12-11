import React, { useMemo, useState } from 'react';
import { kg, locsOf, segNama, todayISO } from '../lib/rules';
import { downloadCsv } from '../lib/store';
import type { LiveCodeRecord, SegmenMeta } from '../types/sigb';
import { SegPill } from './SharedWidgets';

interface StokViewProps {
  liveCodes: LiveCodeRecord[];
  stok: Record<string, number>;
  segmenList: SegmenMeta[];
  onOpenKartu: (codeKey: string) => void;
}

export const StokView: React.FC<StokViewProps> = ({
  liveCodes,
  stok,
  segmenList,
  onOpenKartu,
}) => {
  const [q, setQ] = useState('');
  const [m, setM] = useState('');
  const [seg, setSeg] = useState('');
  const [flag, setFlag] = useState('');
  const [aksi, setAksi] = useState('');
  const [page, setPage] = useState(0);

  const aksiOptions = useMemo(
    () => Array.from(new Set(liveCodes.map((c) => c.aksi))).sort(),
    [liveCodes]
  );

  const filtered = useMemo(() => {
    const query = q.trim().toUpperCase();
    return liveCodes
      .filter(
        (c) =>
          (!query ||
            c.k.toUpperCase().includes(query) ||
            (c.sp || '').toUpperCase().includes(query)) &&
          (!m || c.m === m) &&
          (!seg || c.seg === seg) &&
          (!aksi || c.aksi === aksi) &&
          (!flag ||
            (flag === 'flag'
              ? (c.fl || 0) > 0
              : flag === 'sebar'
                ? c.nl >= 3
                : c.ql <= 0))
      )
      .sort((a, b) => b.ql - a.ql);
  }, [liveCodes, q, m, seg, aksi, flag]);

  const perPage = 60;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pg = Math.min(page, totalPages - 1);
  const show = filtered.slice(pg * perPage, pg * perPage + perPage);
  const totalKg = filtered.reduce((acc, c) => acc + c.ql, 0);

  const handleDownloadCsv = () => {
    downloadCsv(
      `stok_benang_${todayISO()}.csv`,
      [
        'material',
        'kode',
        'stok_kg',
        'alamat',
        'segmen',
        'rekomendasi',
        'peran',
        'aturan',
        'alasan',
      ],
      filtered.map((c) => [
        c.m,
        c.k,
        c.ql.toFixed(2),
        locsOf(stok, c.m, c.k)
          .map((l) => l.lok)
          .join(' '),
        segNama(segmenList, c.seg),
        c.aksi,
        c.peran,
        c.at,
        c.why,
      ])
    );
  };

  return (
    <div>
      <h1>Stok &amp; kartu stok digital</h1>
      <p className="lead">
        Satu baris per kode warna per material. Klik baris untuk membuka kartu stok: lokasi, riwayat, segmen, dan alasan rekomendasinya.
      </p>

      <div className="card">
        <div className="grid g5 items-end">
          <div style={{ gridColumn: 'span 2' }}>
            <label className="f" htmlFor="fq">
              Cari kode / spesifikasi
            </label>
            <input
              className="i"
              id="fq"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              placeholder="mis. N-266"
            />
          </div>

          <div>
            <label className="f" htmlFor="f_m">
              Material
            </label>
            <select
              className="i"
              id="f_m"
              value={m}
              onChange={(e) => {
                setM(e.target.value);
                setPage(0);
              }}
            >
              {['', 'Wool', 'Bamboo', 'Acrylic', 'Viscose'].map((opt) => (
                <option key={opt || 'all'} value={opt}>
                  {opt || 'Semua'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="f" htmlFor="f_seg">
              Segmen
            </label>
            <select
              className="i"
              id="f_seg"
              value={seg}
              onChange={(e) => {
                setSeg(e.target.value);
                setPage(0);
              }}
            >
              <option value="">Semua</option>
              {segmenList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="f" htmlFor="f_flag">
              Kondisi
            </label>
            <select
              className="i"
              id="f_flag"
              value={flag}
              onChange={(e) => {
                setFlag(e.target.value);
                setPage(0);
              }}
            >
              <option value="">Semua</option>
              <option value="flag">Perlu dicek</option>
              <option value="sebar">Tersebar ≥3 alamat</option>
              <option value="habis">Stok 0</option>
            </select>
          </div>
        </div>

        <div className="grid g2 items-end">
          <div>
            <label className="f" htmlFor="f_aksi">
              Label rekomendasi
            </label>
            <select
              className="i"
              id="f_aksi"
              value={aksi}
              onChange={(e) => {
                setAksi(e.target.value);
                setPage(0);
              }}
            >
              <option value="">Semua</option>
              {aksiOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="row justify-end">
            <span className="note">
              {filtered.length} kode · {kg(totalKg)} kg
            </span>
            <button type="button" className="btn" onClick={handleDownloadCsv}>
              Unduh CSV
            </button>
          </div>
        </div>
      </div>

      <div className="tbl mt">
        <table className="stack">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Material</th>
              <th className="n">Stok kg</th>
              <th className="n">Alamat</th>
              <th>Segmen</th>
              <th>Rekomendasi</th>
              <th>Peran</th>
            </tr>
          </thead>
          <tbody>
            {show.map((c) => {
              const codeKey = `${c.m}|${c.k}`;
              return (
                <tr
                  key={codeKey}
                  className="click"
                  onClick={() => onOpenKartu(codeKey)}
                >
                  <td className="mono">
                    {c.k}
                    {(c.fl || 0) > 0 ? (
                      <>
                        {' '}
                        <span className="pill red">cek</span>
                      </>
                    ) : null}
                  </td>
                  <td>{c.m}</td>
                  <td className="n">{kg(c.ql)}</td>
                  <td className="n">{locsOf(stok, c.m, c.k).length}</td>
                  <td>
                    <SegPill segmenList={segmenList} id={c.seg} />
                  </td>
                  <td>
                    {c.aksi} <span className="pill">{c.at}</span>
                  </td>
                  <td>{c.peran}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="row mt">
        <button
          type="button"
          className="btn sm"
          disabled={pg <= 0}
          onClick={() => setPage(Math.max(0, pg - 1))}
        >
          Sebelumnya
        </button>
        <span className="note">
          Halaman {pg + 1} dari {totalPages}
        </span>
        <button
          type="button"
          className="btn sm"
          disabled={(pg + 1) * perPage >= filtered.length}
          onClick={() => setPage(pg + 1)}
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
};

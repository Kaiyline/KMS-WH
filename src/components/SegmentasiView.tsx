import React from 'react';
import { kg, nf } from '../lib/rules';
import type { LiveCodeRecord, SigbData } from '../types/sigb';
import { SegPill } from './SharedWidgets';

interface SegmentasiViewProps {
  data: SigbData;
  liveCodes: LiveCodeRecord[];
}

const LOG_LABELS: Record<string, string> = {
  baris_awal: 'Baris data stok',
  kode_dinormalisasi: 'Kode dinormalisasi (spasi, spesifikasi, nol depan)',
  kode_kosong: 'Baris tanpa kode',
  qty_kosong: 'Qty kosong',
  qty_nol: 'Qty 0',
  baris_flag_merah: 'Flag merah',
  baris_flag_kuning: 'Flag kuning',
  baris_ket_alokasi_proyek: 'Keterangan alokasi proyek',
  baris_ket_sisa_proyek: 'Keterangan sisa proyek',
  baris_ket_sampel: 'Keterangan sampel',
  kode_unik_material: 'Kode unik × material',
  tx_asis: 'Baris ledger as-is',
  tx_tanggal_awal: 'Riwayat mulai',
  tx_tanggal_acuan_riwayat: 'Riwayat terakhir',
  tx_tanggal_gagal_parse: 'Tanggal tak terbaca',
  tx_tanggal_di_luar_rentang: 'Tanggal di luar rentang (dibuang)',
  kode_cocok_riwayat: 'Kode cocok dengan riwayat',
  kode_tanpa_riwayat: 'Kode tanpa riwayat',
  kode_pernah_keluar: 'Kode pernah keluar',
};

const BUCKETS: Array<[number, number]> = [
  [0, 0.5],
  [0.5, 2],
  [2, 5],
  [5, 10],
  [10, 25],
  [25, 1e9],
];

export const SegmentasiView: React.FC<SegmentasiViewProps> = ({
  data,
  liveCodes,
}) => {
  const M = data.meta;
  const lg = M.log;
  const mt = M.metrics;

  const counts = BUCKETS.map(
    ([a, b]) => liveCodes.filter((c) => c.ql > 0 && c.ql >= a && c.ql < b).length
  );
  const mx = Math.max(1, ...counts);
  const underTwoCount = liveCodes.filter((c) => c.ql > 0 && c.ql < 2).length;

  return (
    <div>
      <h1>Segmentasi &amp; EDA</h1>
      <p className="lead">
        Dua tahap: pre-split berbasis aturan (HABIS, BELUM ADA RIWAYAT, AKTIF, TIDAK BERGERAK), lalu K-Means per kelompok. Label rekomendasi menggantikan peringkat TOPSIS.
      </p>

      <div className="grid g2">
        <div className="card">
          <h2>Pembersihan data</h2>
          <table>
            <tbody>
              {Object.entries(lg)
                .filter(([k]) => Boolean(LOG_LABELS[k]))
                .map(([k, v]) => (
                  <tr key={k}>
                    <td>{LOG_LABELS[k]}</td>
                    <td className="n">{v}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="note">
            Tanggal ISO di ledger lama ditukar bulan/hari (hasil konversi otomatis Excel). Riwayat pergerakan hanya Des 2025–Jun 2026; Jul–Nov 2026 tidak tercatat.
          </p>
        </div>

        <div className="card">
          <h2>Sebaran stok per kode</h2>
          {BUCKETS.map(([a, b], i) => (
            <div
              key={`${a}-${b}`}
              className="row flex-nowrap mb-[6px]"
            >
              <span className="mono w-[90px] shrink-0">
                {b > 1e8 ? `≥ ${a}` : `${nf.format(a)}–${nf.format(b)}`} kg
              </span>
              <div className="bar flex-1">
                <i style={{ width: `${(counts[i] / mx) * 100}%` }} />
              </div>
              <span className="mono w-[40px] text-right shrink-0 tabular-nums">
                {counts[i]}
              </span>
            </div>
          ))}
          <p className="note">
            {underTwoCount} kode berstok di bawah 2 kg — kandidat box sisa sesuai ambang KMS.
          </p>
        </div>
      </div>

      {Object.entries(mt).map(([g, m]) => (
        <div key={g} className="card mt">
          <h2>
            K-Means · {g === 'AKTIF' ? 'AKTIF' : 'TIDAK BERGERAK'} (k ={' '}
            {m.k_terpilih})
          </h2>
          <p className="note">
            Fitur: {m.fitur.join(', ')} (distandardisasi). Stabilitas ARI rata-rata 10 seed: {nf.format(m.ari_rata)}.
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>k</th>
                  {Object.keys(m.k_uji).map((k) => (
                    <th key={k} className="n">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Silhouette</td>
                  {Object.values(m.k_uji).map((v, i) => (
                    <td key={i} className="n">
                      {nf.format(v.silhouette)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>DBI</td>
                  {Object.values(m.k_uji).map((v, i) => (
                    <td key={i} className="n">
                      {nf.format(v.dbi)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <div className="card mt">
        <h2>Profil segmen &amp; label rekomendasi</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Segmen</th>
                <th className="n">Kode</th>
                <th className="n">kg</th>
                <th className="n">Stok median</th>
                <th className="n">Keluar median</th>
                <th className="n">Hari sejak keluar</th>
                <th className="n">Alamat rata²</th>
                <th>Rekomendasi utama</th>
              </tr>
            </thead>
            <tbody>
              {M.segmen.map((s) => {
                const countsByAksi: Record<string, number> = {};
                for (const c of liveCodes.filter((c) => c.seg === s.id)) {
                  countsByAksi[c.aksi] = (countsByAksi[c.aksi] || 0) + 1;
                }
                const topAksi = Object.entries(countsByAksi)
                  .sort((a, b) => b[1] - a[1])
                  .map(([a, n]) => `${a} (${n})`)
                  .join('; ');

                return (
                  <tr key={s.id}>
                    <td>
                      <SegPill segmenList={M.segmen} id={s.id} />
                    </td>
                    <td className="n">{s.n}</td>
                    <td className="n">{kg(s.kg)}</td>
                    <td className="n">{kg(s.stok_med)}</td>
                    <td className="n">{kg(s.keluar_med)}</td>
                    <td className="n">{s.hari_med ?? '—'}</td>
                    <td className="n">{kg(s.lok_mean)}</td>
                    <td>{topAksi}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note">
          Silhouette kelompok AKTIF rendah (struktur klaster lemah); kelompok ini dibedakan terutama oleh volume stok dan frekuensi keluar. Klaster &quot;perputaran tinggi&quot; dipakai sebagai definisi objektif <i>warna rutin</i> pada aturan restock R14.
        </p>
      </div>
    </div>
  );
};

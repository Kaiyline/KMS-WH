import React from 'react';
import {
  kg,
  nf,
  PERAN_MAP,
  ROLES,
  SEGC,
  taskKey,
  todayISO,
} from '../lib/rules';
import type {
  LiveCodeRecord,
  RoleKey,
  RuleParams,
  SigbData,
  TaskDoneRecord,
  TransactionRecord,
} from '../types/sigb';
import { KpiCard, TrxTable } from './SharedWidgets';

interface DasborViewProps {
  role: RoleKey;
  data: SigbData;
  liveCodes: LiveCodeRecord[];
  stok: Record<string, number>;
  trx: TransactionRecord[];
  tugas: Record<string, TaskDoneRecord>;
  params: RuleParams;
  pendingOpnameCount: number;
  onGoRekom: (aksi: string) => void;
}

export const DasborView: React.FC<DasborViewProps> = ({
  role,
  data,
  liveCodes,
  stok,
  trx,
  tugas,
  params,
  pendingOpnameCount,
  onGoRekom,
}) => {
  const tot = liveCodes.reduce((a, c) => a + c.ql, 0);
  const aktif = liveCodes.filter((c) => c.ql > 0).length;
  const lokTerisi = new Set(
    Object.entries(stok)
      .filter(([, v]) => v > 0.0001)
      .map(([k]) => k.split('|')[2])
  ).size;

  const today = todayISO();
  const t0 = trx.filter((t) => t.t.slice(0, 10) === today);
  const kel = t0.filter((t) => t.tipe === 'KELUAR').reduce((a, t) => a + t.kg, 0);
  const mas = t0.filter((t) => t.tipe === 'MASUK').reduce((a, t) => a + t.kg, 0);

  const doneNo = new Set(
    trx.filter((t) => t.tipe === 'OPNAME' && t.no).map((t) => t.no)
  );
  const flags = data.rows.filter((r) => r[10] && !doneNo.has(r[0])).length;

  const beli = liveCodes.filter((c) => c.aksi === 'Buat usulan pembelian');
  const mine = liveCodes.filter(
    (c) => PERAN_MAP[c.peran] === role || role === 'admin'
  );

  const grp: Record<
    string,
    { n: number; kg: number; peran: string; at: string }
  > = {};
  for (const c of mine) {
    if (tugas[taskKey(c)]) continue;
    if (!grp[c.aksi]) {
      grp[c.aksi] = { n: 0, kg: 0, peran: c.peran, at: c.at };
    }
    grp[c.aksi].n++;
    grp[c.aksi].kg += c.ql;
  }

  const segs = data.meta.segmen.map((s) => ({
    ...s,
    n: liveCodes.filter((c) => c.seg === s.id).length,
  }));
  const nT = liveCodes.length;

  const mats = ['Wool', 'Bamboo', 'Acrylic', 'Viscose'].map((m) => ({
    m,
    kgVal: liveCodes
      .filter((c) => c.m === m)
      .reduce((a, c) => a + c.ql, 0),
  }));
  const mx = Math.max(1, ...mats.map((x) => x.kgVal));

  const latestTrx = trx
    .slice()
    .sort((a, b) => b.t.localeCompare(a.t))
    .slice(0, 8);

  return (
    <div>
      <h1>
        {kg(tot)} kg benang di {lokTerisi} alamat rak — {beli.length} warna rutin perlu dibeli
      </h1>
      <p className="lead">
        Stok dihitung langsung dari saldo awal pendataan November 2026 ditambah setiap transaksi yang dicatat di sistem. Tidak ada lagi tanggal acuan.
      </p>

      <div className="grid g5">
        <KpiCard
          label="Stok di gudang"
          value={`${kg(tot)} kg`}
          sub={`${aktif} kode berstok dari ${nT}`}
        />
        <KpiCard
          label="Alamat rak terisi"
          value={lokTerisi}
          sub="rak 1–16 · kiri/kanan · level 1–10"
        />
        <KpiCard
          label="Keluar hari ini"
          value={`${kg(kel)} kg`}
          sub={`masuk ${kg(mas)} kg · ${t0.length} transaksi`}
        />
        <KpiCard
          label="Perlu verifikasi"
          value={flags}
          sub={`baris data awal · ${pendingOpnameCount} opname menunggu`}
        />
        <KpiCard
          label="Usulan pembelian"
          value={`${beli.length} kode`}
          sub={
            beli.length
              ? `warna rutin < ${nf.format(params.restock)} kg`
              : 'tidak ada'
          }
        />
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <h2>
            Antrean tindakan{' '}
            {role === 'admin' ? 'semua peran' : `untuk ${ROLES[role][0]}`}
          </h2>
          {Object.keys(grp).length ? (
            <table>
              <thead>
                <tr>
                  <th>Tindakan</th>
                  <th>Aturan</th>
                  <th className="n">Kode</th>
                  <th className="n">kg</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(grp)
                  .sort((a, b) => b[1].n - a[1].n)
                  .map(([aksi, g]) => (
                    <tr
                      key={aksi}
                      className="click"
                      onClick={() => onGoRekom(aksi)}
                    >
                      <td>
                        {aksi}
                        <div className="note">{g.peran}</div>
                      </td>
                      <td>
                        <span className="pill">{g.at}</span>
                      </td>
                      <td className="n">{g.n}</td>
                      <td className="n">{kg(g.kg)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          ) : (
            <p className="note">Tidak ada tindakan terbuka untuk peran ini.</p>
          )}
        </div>

        <div className="card">
          <h2>Komposisi segmen benang</h2>
          <div className="segbar">
            {segs.map((s) => (
              <i
                key={s.id}
                title={`${s.nama}: ${s.n}`}
                style={{
                  width: `${(s.n / Math.max(1, nT)) * 100}%`,
                  background: SEGC[s.id],
                }}
              />
            ))}
          </div>
          <div className="legend">
            {segs.map((s) => (
              <span key={s.id}>
                <b style={{ background: SEGC[s.id] }} />
                {s.nama} · {s.n}
              </span>
            ))}
          </div>

          <h3 className="mt">Stok per material</h3>
          <div className="flex flex-col gap-[6px]">
            {mats.map((x) => (
              <div key={x.m} className="row flex-nowrap">
                <span className="w-[70px] shrink-0">{x.m}</span>
                <div className="bar flex-1">
                  <i style={{ width: `${(x.kgVal / mx) * 100}%` }} />
                </div>
                <span className="mono w-[90px] text-right shrink-0 tabular-nums">
                  {kg(x.kgVal)} kg
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card mt">
        <h2>Transaksi terakhir</h2>
        <TrxTable list={latestTrx} />
      </div>
    </div>
  );
};

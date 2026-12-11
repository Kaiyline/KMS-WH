import React, { useMemo } from 'react';
import {
  kg,
  nf,
  PERAN_MAP,
  ROLES,
  segNama,
  taskKey,
  todayISO,
} from '../lib/rules';
import { downloadCsv, saveDoc } from '../lib/store';
import type {
  LiveCodeRecord,
  RoleKey,
  SegmenMeta,
  TaskDoneRecord,
} from '../types/sigb';
import { SegPill } from './SharedWidgets';

interface RekomendasiViewProps {
  role: RoleKey;
  nama: string;
  liveCodes: LiveCodeRecord[];
  tugas: Record<string, TaskDoneRecord>;
  segmenList: SegmenMeta[];
  selectedAksi: string;
  onSelectAksi: (aksi: string) => void;
  onOpenKartu: (codeKey: string) => void;
}

export const RekomendasiView: React.FC<RekomendasiViewProps> = ({
  role,
  nama,
  liveCodes,
  tugas,
  segmenList,
  selectedAksi,
  onSelectAksi,
  onOpenKartu,
}) => {
  const { groups, order, activeAksi, list } = useMemo(() => {
    const mine =
      role === 'admin' || role === 'owner'
        ? liveCodes
        : liveCodes.filter((c) => PERAN_MAP[c.peran] === role);

    const grp: Record<string, LiveCodeRecord[]> = {};
    for (const c of mine) {
      if (!grp[c.aksi]) grp[c.aksi] = [];
      grp[c.aksi].push(c);
    }

    const ord = Object.keys(grp).sort((a, b) => grp[b].length - grp[a].length);
    const active = selectedAksi && grp[selectedAksi] ? selectedAksi : ord[0] || '';
    const sortedList = (grp[active] || []).slice().sort((a, b) => b.ql - a.ql);

    return { groups: grp, order: ord, activeAksi: active, list: sortedList };
  }, [liveCodes, role, selectedAksi]);

  const nDone = list.filter((c) => Boolean(tugas[taskKey(c)])).length;

  const handleMarkDone = async (c: LiveCodeRecord) => {
    const kFull = taskKey(c);
    const docId = `${c.m}_${c.k}_${c.aksi}`.replace(/[^A-Za-z0-9_\-.]/g, '_');
    await saveDoc('tugas', docId, {
      key: kFull,
      t: new Date().toISOString(),
      by: `${nama} · ${ROLES[role][0]}`,
    });
  };

  const handleDownloadCsv = () => {
    if (!activeAksi) return;
    downloadCsv(
      `rekomendasi_${todayISO()}.csv`,
      [
        'material',
        'kode',
        'stok_kg',
        'segmen',
        'rekomendasi',
        'peran',
        'aturan',
        'alasan',
        'saran_beli_kg',
        'status',
      ],
      list.map((c) => [
        c.m,
        c.k,
        c.ql.toFixed(2),
        segNama(segmenList, c.seg),
        c.aksi,
        c.peran,
        c.at,
        c.why,
        c.sb ?? '',
        tugas[taskKey(c)] ? 'selesai' : 'terbuka',
      ])
    );
  };

  return (
    <div>
      <h1>Rekomendasi &amp; tugas</h1>
      <p className="lead">
        Setiap kode punya satu label rekomendasi: segmen K-Means menentukan perilaku benang, aturan pakar (KMS) menentukan ambang dan tindakan, lalu tugas diteruskan ke peran yang bertanggung jawab. Tandai selesai agar antrean berkurang.
      </p>

      <div className="seg mb">
        {order.map((a) => (
          <button
            key={a}
            type="button"
            className={a === activeAksi ? 'on' : ''}
            onClick={() => onSelectAksi(a)}
          >
            {a} · {groups[a].length}
          </button>
        ))}
      </div>

      {activeAksi ? (
        <div className="card">
          <div className="row justify-between">
            <div>
              <h2 className="m-0">{activeAksi}</h2>
              <div className="note">
                Penanggung jawab {list[0]?.peran || ''} · aturan{' '}
                {list[0]?.at || ''} · {nDone} dari {list.length} selesai
              </div>
            </div>
            <button type="button" className="btn" onClick={handleDownloadCsv}>
              Unduh CSV
            </button>
          </div>

          <div className="tbl mt">
            <table className="stack">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th className="n">Stok kg</th>
                  <th>Segmen</th>
                  <th>Alasan</th>
                  {activeAksi === 'Buat usulan pembelian' && (
                    <th className="n">Saran beli</th>
                  )}
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const done = tugas[taskKey(c)];
                  const codeKey = `${c.m}|${c.k}`;
                  const canComplete =
                    PERAN_MAP[c.peran] === role || role === 'admin';
                  return (
                    <tr key={codeKey}>
                      <td className="mono">
                        <a
                          href="#stok"
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenKartu(codeKey);
                          }}
                        >
                          {c.k}
                        </a>
                        <div className="note">{c.m}</div>
                      </td>
                      <td className="n">{kg(c.ql)}</td>
                      <td>
                        <SegPill segmenList={segmenList} id={c.seg} />
                      </td>
                      <td>{c.why}</td>
                      {activeAksi === 'Buat usulan pembelian' && (
                        <td className="n">
                          {c.sb ? `${nf.format(c.sb)} kg` : '—'}
                        </td>
                      )}
                      <td>
                        {done ? (
                          <>
                            <span className="pill ok">Selesai</span>
                            <div className="note">{done.by}</div>
                          </>
                        ) : canComplete ? (
                          <button
                            type="button"
                            className="btn sm"
                            onClick={() => handleMarkDone(c)}
                          >
                            Tandai selesai
                          </button>
                        ) : (
                          <span className="note">terbuka</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="note">Tidak ada rekomendasi untuk peran ini.</p>
      )}
    </div>
  );
};

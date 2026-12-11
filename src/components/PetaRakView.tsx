import React, { useState } from 'react';
import { kg } from '../lib/rules';
import type {
  CodeRecord,
  LocationInfo,
  RoleKey,
  SigbData,
  TrxType,
} from '../types/sigb';
import { SegPill } from './SharedWidgets';

interface PetaRakViewProps {
  role: RoleKey;
  data: SigbData;
  stok: Record<string, number>;
  idx: Record<string, CodeRecord>;
  loks: Record<string, LocationInfo>;
  selectedLok: string | null;
  onSelectLok: (lok: string) => void;
  onOpenKartu: (codeKey: string) => void;
  onQuickTrx: (tipe: TrxType, codeKey: string, lok: string) => void;
  onAjukanOpname: (
    m: string,
    k: string,
    lok: string,
    fisik: number,
    no: number | null,
    catatan: string
  ) => Promise<void>;
}

export const PetaRakView: React.FC<PetaRakViewProps> = ({
  role,
  data,
  stok,
  idx,
  loks,
  selectedLok,
  onSelectLok,
  onOpenKartu,
  onQuickTrx,
  onAjukanOpname,
}) => {
  const [quickOpn, setQuickOpn] = useState<{
    m: string;
    k: string;
    lok: string;
    sistem: number;
  } | null>(null);
  const [qoFisik, setQoFisik] = useState('');
  const [qoCat, setQoCat] = useState('');

  const cell: Record<string, number> = {};
  for (const [k, v] of Object.entries(stok)) {
    if (v <= 0.0001) continue;
    const l = k.split('|')[2];
    cell[l] = (cell[l] || 0) + v;
  }

  const flag: Record<string, boolean> = {};
  for (const r of data.rows) {
    if (r[10] && r[1]) flag[r[1]] = true;
  }

  const mx = Math.max(1, ...Object.values(cell));
  const matOf: Record<number, string> = {};
  for (const r of data.rows) {
    if (r[2]) matOf[r[2]] = r[5];
  }

  const canEdit = role === 'admin' || role === 'gudang';

  const selectedItems = selectedLok
    ? Object.entries(stok)
        .filter(([k, v]) => k.endsWith('|' + selectedLok) && v > 0.0001)
        .map(([k, v]) => {
          const [m, c] = k.split('|');
          return { m, k: c, kg: v };
        })
        .sort((a, b) => b.kg - a.kg)
    : [];

  const selectedFlags = selectedLok
    ? data.rows.filter((r) => r[1] === selectedLok && r[10])
    : [];

  const handleQuickOpnameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickOpn) return;
    const v = parseFloat(qoFisik.replace(',', '.'));
    if (!(v >= 0)) return;
    const target = quickOpn;
    const cat = qoCat;
    setQuickOpn(null);
    setQoFisik('');
    setQoCat('');
    await onAjukanOpname(target.m, target.k, target.lok, v, null, cat);
  };

  return (
    <div>
      <h1>Peta rak gudang benang</h1>
      <p className="lead">
        Warna sel = kg benang di alamat itu (makin gelap makin banyak). Titik merah = ada baris yang perlu dicek fisik. Format alamat{' '}
        <span className="mono">R{'{rak}'}-{'{KI/KA}'}-L{'{level}'}</span>, level 10 paling atas.
      </p>

      <div
        className="grid"
        style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(260px,340px)' }}
      >
        <div className="racks">
          {Array.from({ length: 16 }, (_, idxRak) => {
            const rk = idxRak + 1;
            if (rk === 15) {
              return (
                <div className="rack" key={rk}>
                  <h4>
                    Rak 15 <span>tidak tercatat</span>
                  </h4>
                  <p className="note">
                    Belum ada baris stok di rak ini pada data awal.
                  </p>
                </div>
              );
            }

            let tot = 0;
            const levels = Array.from({ length: 10 }, (_, i) => 10 - i);
            for (const lv of levels) {
              for (const p of ['KI', 'KA']) {
                tot += cell[`R${rk}-${p}-L${lv}`] || 0;
              }
            }

            return (
              <div className="rack" key={rk}>
                <h4>
                  Rak {rk}{' '}
                  <span>
                    {matOf[rk] || ''} · {kg(tot)} kg
                  </span>
                </h4>
                <div className="cells">
                  <span />
                  <span className="note">Kiri</span>
                  <span className="note">Kanan</span>
                  {levels.map((lv) => (
                    <React.Fragment key={lv}>
                      <div className="lv">L{lv}</div>
                      {(['KI', 'KA'] as const).map((p) => {
                        const id = `R${rk}-${p}-L${lv}`;
                        const v = cell[id] || 0;
                        const a = v ? 0.12 + 0.78 * Math.sqrt(v / mx) : 0;
                        return (
                          <button
                            key={id}
                            type="button"
                            className={`cell ${flag[id] ? 'flag' : ''} ${
                              selectedLok === id ? 'sel' : ''
                            }`}
                            aria-label={`${id} ${kg(v)} kg`}
                            onClick={() => onSelectLok(id)}
                            style={{
                              background: v
                                ? `rgb(35 48 107 / ${a})`
                                : 'transparent',
                              color: a > 0.5 ? '#fff' : 'inherit',
                            }}
                          >
                            {v ? Math.round(v) : ''}
                          </button>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="card"
          style={{ alignSelf: 'start', position: 'sticky', top: '76px' }}
        >
          {selectedLok ? (
            <div>
              <h2 className="mono">{selectedLok}</h2>
              <p className="note">
                Rak {loks[selectedLok]?.rak ?? '?'} ·{' '}
                {loks[selectedLok]?.pos || ''} · level{' '}
                {loks[selectedLok]?.lv ?? '?'}
              </p>

              {selectedItems.length ? (
                selectedItems.map((it) => {
                  const codeKey = `${it.m}|${it.k}`;
                  const segId = idx[codeKey]?.seg || 'B';
                  return (
                    <div
                      key={codeKey}
                      className="border-t border-[var(--line)] py-[10px]"
                    >
                      <div className="row justify-between">
                        <b className="mono">{it.k}</b>
                        <span className="mono tabular-nums">
                          {kg(it.kg)} kg
                        </span>
                      </div>
                      <div className="note mt-1 flex items-center gap-2 flex-wrap">
                        <span>{it.m}</span>
                        <span>·</span>
                        <SegPill segmenList={data.meta.segmen} id={segId} />
                      </div>
                      <div className="row mt gap-[6px]">
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => onOpenKartu(codeKey)}
                        >
                          Kartu stok
                        </button>
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() =>
                                onQuickTrx('KELUAR', codeKey, selectedLok)
                              }
                            >
                              Keluar
                            </button>
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() =>
                                onQuickTrx('MASUK', codeKey, selectedLok)
                              }
                            >
                              Masuk
                            </button>
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() =>
                                onQuickTrx('MUTASI', codeKey, selectedLok)
                              }
                            >
                              Pindah
                            </button>
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() => {
                                setQuickOpn({
                                  m: it.m,
                                  k: it.k,
                                  lok: selectedLok,
                                  sistem: it.kg,
                                });
                                setQoFisik('');
                                setQoCat('');
                              }}
                            >
                              Opname
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="note">Alamat kosong.</p>
              )}

              {selectedFlags.length > 0 && (
                <div className="warn mt">
                  {selectedFlags.map((r, i) => (
                    <div key={i}>
                      {(r[6] || '(tanpa kode)') + ': ' + (r[11] || '')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="note">
              Klik satu alamat rak untuk melihat isi dan mencatat keluar, masuk, opname, atau pindah.
            </p>
          )}
        </div>
      </div>

      {quickOpn && (
        <div
          className="drawer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickOpn(null);
          }}
        >
          <form
            className="in"
            style={{ width: 'min(420px,100%)' }}
            onSubmit={handleQuickOpnameSubmit}
          >
            <h2>
              Opname {quickOpn.k} di {quickOpn.lok}
            </h2>
            <p className="note">Stok sistem {kg(quickOpn.sistem)} kg</p>
            <label className="f" htmlFor="qo">
              Berat fisik (kg)
            </label>
            <input
              className="i mono"
              id="qo"
              type="number"
              step="0.01"
              min="0"
              required
              autoFocus
              value={qoFisik}
              onChange={(e) => setQoFisik(e.target.value)}
            />
            <label className="f" htmlFor="qoc">
              Catatan
            </label>
            <input
              className="i"
              id="qoc"
              value={qoCat}
              onChange={(e) => setQoCat(e.target.value)}
            />
            <div className="row mt">
              <button type="submit" className="btn pri">
                Ajukan
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setQuickOpn(null)}
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

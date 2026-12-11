import React, { useState } from 'react';
import { cekSpk } from '../lib/rules';
import type { CodeRecord, RuleParams, SpkCheckResult } from '../types/sigb';

interface SpkViewProps {
  idx: Record<string, CodeRecord>;
  stok: Record<string, number>;
  codeQ: Record<string, number>;
  params: RuleParams;
}

export const SpkView: React.FC<SpkViewProps> = ({
  idx,
  stok,
  codeQ,
  params,
}) => {
  const [spkNo, setSpkNo] = useState('');
  const [spkTxt, setSpkTxt] = useState('');
  const [results, setResults] = useState<SpkCheckResult[] | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResults(cekSpk(spkTxt, idx, stok, codeQ, params));
  };

  return (
    <div>
      <h1>Cek kebutuhan benang per SPK</h1>
      <p className="lead">
        Admin Proyek menulis kebutuhan per kode; sistem menjalankan pohon keputusan KMS: kode terdaftar? (R1) → alamat terpetakan? (R2) → stok ≥ kebutuhan + buffer {params.buffer}%? → ambil (R3) / pakai box sisa atau usul restock (R6).
      </p>

      <div className="grid g2">
        <form className="card" onSubmit={handleSubmit}>
          <label className="f" htmlFor="spk_no">
            No. SPK / proyek
          </label>
          <input
            className="i mono"
            id="spk_no"
            value={spkNo}
            onChange={(e) => setSpkNo(e.target.value)}
            placeholder="mis. 021/SPK/XI/2026"
          />

          <label className="f" htmlFor="spk_t">
            Kebutuhan (satu baris: material kode kg)
          </label>
          <textarea
            className="i mono"
            id="spk_t"
            rows={7}
            value={spkTxt}
            onChange={(e) => setSpkTxt(e.target.value)}
            placeholder={'Wool N-266 4\nAcrylic A-17 2,5\nBamboo N-1199 6'}
          />

          <button type="submit" className="btn pri mt">
            Periksa ketersediaan
          </button>
        </form>

        <div className="card">
          {results ? (
            results.map((x, i) => (
              <div
                key={`${x.k}-${i}`}
                className="border-b border-[var(--line)] py-[10px]"
              >
                <div className="row justify-between">
                  <b className="mono">{x.k}</b>
                  <span className={`pill ${x.cls}`}>
                    {x.at} · {x.hasil}
                  </span>
                </div>
                <div className="note">{x.ket}</div>
              </div>
            ))
          ) : (
            <p className="note">
              Hasil pengecekan muncul di sini. Kebutuhan dihitung dengan buffer {params.buffer}%.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

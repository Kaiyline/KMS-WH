import React, { useEffect, useState } from 'react';
import { LEAF, RULES, TREE } from '../lib/rules';
import { saveDoc } from '../lib/store';
import type { RoleKey, RuleParams } from '../types/sigb';

interface BasisPengetahuanViewProps {
  role: RoleKey;
  params: RuleParams;
  onToast: (msg: string) => void;
}

const PARAM_FIELDS: Array<[keyof Pick<RuleParams, 'ambWool' | 'ambLain' | 'waste' | 'restock' | 'buffer'>, string]> = [
  ['ambWool', 'Ambang aktif wool (kg)'],
  ['ambLain', 'Ambang aktif lainnya (kg)'],
  ['waste', 'Batas waste (kg)'],
  ['restock', 'Pemicu restock (kg)'],
  ['buffer', 'Buffer kebutuhan (%)'],
];

const SIMILAR_COLORS: Array<[string, number, string]> = [
  ['Warm Grey – Greige', 2, 'Sangat tinggi'],
  ['Ivory – Cream', 4, 'Tinggi'],
  ['Off-White – Light Grey', 4, 'Tinggi'],
  ['Cream – Off-White', 5, 'Sedang'],
  ['Cream – Light Grey', 5, 'Sedang'],
];

export const BasisPengetahuanView: React.FC<BasisPengetahuanViewProps> = ({
  role,
  params,
  onToast,
}) => {
  const [treePath, setTreePath] = useState<string[]>(['start']);
  const [treeAns, setTreeAns] = useState<string[]>([]);
  const [draftParams, setDraftParams] = useState({
    ambWool: String(params.ambWool),
    ambLain: String(params.ambLain),
    waste: String(params.waste),
    restock: String(params.restock),
    buffer: String(params.buffer),
  });

  useEffect(() => {
    setDraftParams({
      ambWool: String(params.ambWool),
      ambLain: String(params.ambLain),
      waste: String(params.waste),
      restock: String(params.restock),
      buffer: String(params.buffer),
    });
  }, [params]);

  const isAdmin = role === 'admin';
  const curNode = treePath[treePath.length - 1];
  const nodeData = TREE[curNode];

  const handleSaveParams = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const nextVals: Partial<RuleParams> = {};
    for (const [k] of PARAM_FIELDS) {
      const v = parseFloat(String(draftParams[k]).replace(',', '.'));
      if (!(v >= 0)) {
        onToast('Parameter tidak valid.');
        return;
      }
      nextVals[k] = v;
    }
    await saveDoc('config', 'param', { ...params, ...nextVals });
    onToast('Parameter disimpan.');
  };

  return (
    <div>
      <h1>Basis pengetahuan gudang</h1>
      <p className="lead">
        Hasil knowledge capture &amp; kodifikasi (Tugas Besar KMS, pertemuan 9 dan 11) yang dijalankan langsung oleh sistem: SOP, pohon keputusan, aturan IF–THEN, parameter, dan panduan warna.
      </p>

      <div className="grid g2">
        <div className="card">
          <h2>Asisten keputusan permintaan benang</h2>
          <div className="tree">
            {treePath.slice(0, -1).map((p, i) => (
              <p key={`${p}-${i}`} className="note my-1">
                {i + 1}. {TREE[p][0]} → <b>{treeAns[i]}</b>
              </p>
            ))}

            {nodeData ? (
              <>
                <p>
                  <b>{nodeData[0]}</b>
                </p>
                <button
                  type="button"
                  className="btn pri"
                  onClick={() => {
                    setTreePath((prev) => [...prev, nodeData[1]]);
                    setTreeAns((prev) => [...prev, 'Ya']);
                  }}
                >
                  Ya
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setTreePath((prev) => [...prev, nodeData[2]]);
                    setTreeAns((prev) => [...prev, 'Tidak']);
                  }}
                >
                  Tidak
                </button>
              </>
            ) : (
              <div
                className={
                  ['R3', 'R6a', 'R9'].includes(curNode) ? 'okbox' : 'warn'
                }
              >
                {LEAF[curNode]}
              </div>
            )}

            {treePath.length > 1 && (
              <p>
                <button
                  type="button"
                  className="btn sm ghost"
                  onClick={() => {
                    setTreePath(['start']);
                    setTreeAns([]);
                  }}
                >
                  Mulai ulang
                </button>
              </p>
            )}
          </div>
        </div>

        <div className="card">
          <h2>SOP ambil – timbang – kembalikan – catat</h2>
          <ol className="m-0 pl-5">
            <li>Cari kode di sistem; buka alamat tetapnya di peta rak.</li>
            <li>
              Pastikan identitas dari kode cetak di bawah cone, bukan label tulisan tangan.
            </li>
            <li>
              Uji warna di cahaya matahari; untuk pasangan warna mirip bandingkan dengan cone referensi (R16).
            </li>
            <li>
              Timbang, lalu catat <b>Keluar</b> dengan No. SPK sebelum benang meninggalkan gudang (R18).
            </li>
            <li>
              Setelah tufting, timbang sisa dan catat <b>Retur sisa</b>; sistem menentukan stok aktif, box sisa, sampel/waste, atau karantina.
            </li>
            <li>
              Kembalikan ke alamat tetap. Jika ditemukan di tempat lain, catat <b>Pindah</b> sebagai koreksi lokasi.
            </li>
          </ol>

          <h3 className="mt">Urutan pencarian bila tidak di alamat</h3>
          <p className="note m-0">
            Rak utama → rak sisa → meja tufting → keranjang sisa → proyek lain. Batas {params.cari} menit, lalu catat selisih (R5).
          </p>
        </div>
      </div>

      <div className="card mt">
        <h2>Parameter aturan</h2>
        <p className="note">
          Disepakati lewat NGT &amp; consensus (KMS 9), ditinjau ulang setelah 4 minggu pemakaian.{' '}
          {isAdmin
            ? 'Admin dapat mengubahnya; rekomendasi di seluruh sistem langsung menyesuaikan.'
            : 'Hanya Admin yang dapat mengubah.'}
        </p>

        <form onSubmit={handleSaveParams} className="grid g5">
          {PARAM_FIELDS.map(([k, label]) => (
            <div key={k}>
              <label className="f" htmlFor={`p_${k}`}>
                {label}
              </label>
              <input
                className="i mono"
                id={`p_${k}`}
                type="number"
                step="0.1"
                value={draftParams[k]}
                disabled={!isAdmin}
                onChange={(e) =>
                  setDraftParams((prev) => ({ ...prev, [k]: e.target.value }))
                }
              />
            </div>
          ))}
          {isAdmin && (
            <div>
              <button type="submit" className="btn pri">
                Simpan parameter
              </button>
            </div>
          )}
        </form>
      </div>

      <div className="card mt">
        <h2>Aturan IF–THEN</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Jika</th>
                <th>Maka</th>
                <th>Sumber</th>
              </tr>
            </thead>
            <tbody>
              {RULES.map((r) => (
                <tr key={r[0]}>
                  <td>
                    <span className="pill">{r[0]}</span>
                  </td>
                  <td>{r[1]}</td>
                  <td>{r[2]}</td>
                  <td className="note">{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">
          R1–R9 dari pohon keputusan Tugas Besar; R10–R13 aturan penanganan sisa (layar 2 prototipe KMS); R16–R18 hasil capture pertemuan 9.
        </p>
      </div>

      <div className="card mt">
        <h2>Panduan warna mirip (repertory grid)</h2>
        <table>
          <thead>
            <tr>
              <th>Pasangan</th>
              <th className="n">Jarak</th>
              <th>Risiko</th>
            </tr>
          </thead>
          <tbody>
            {SIMILAR_COLORS.map(([pair, dist, risk]) => (
              <tr key={pair}>
                <td>{pair}</td>
                <td className="n">{dist}</td>
                <td>
                  <span className={`pill ${dist <= 4 ? 'red' : 'amb'}`}>
                    {risk}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">
          Langkah: cocokkan dengan sampel di bawah matahari → tentukan hangat/dingin → bandingkan terang-gelap dengan cone referensi → beda ≥ 1 tingkat pada ≥ 2 konstruk berarti kode berbeda (R7).
        </p>
      </div>
    </div>
  );
};

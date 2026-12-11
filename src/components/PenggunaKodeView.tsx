import React, { useState } from 'react';
import { ALL_ROLES, NAV, ROLES } from '../lib/rules';
import { saveDoc } from '../lib/store';
import type { CodeRecord, CustomCodeRecord, RoleKey } from '../types/sigb';

interface PenggunaKodeViewProps {
  role: RoleKey;
  nama: string;
  idx: Record<string, CodeRecord>;
  kodeBaru: CustomCodeRecord[];
  onToast: (msg: string) => void;
}

export const PenggunaKodeView: React.FC<PenggunaKodeViewProps> = ({
  role,
  nama,
  idx,
  kodeBaru,
  onToast,
}) => {
  const [material, setMaterial] = useState('Wool');
  const [kode, setKode] = useState('');
  const [ket, setKet] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const normalized = kode.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9][A-Z0-9\-]{0,24}$/.test(normalized)) {
      setErr('Kode hanya huruf, angka, dan tanda hubung.');
      return;
    }
    if (idx[`${material}|${normalized}`]) {
      setErr('Kode sudah ada di master.');
      return;
    }
    const docId = `${material}_${normalized}`.replace(/[^A-Za-z0-9_\-]/g, '_');
    const ok = await saveDoc('kode', docId, {
      m: material,
      k: normalized,
      ket: ket.trim(),
      t: new Date().toISOString(),
      by: `${nama} · ${ROLES[role][0]}`,
    });
    if (ok) {
      onToast(`Kode ${normalized} terdaftar.`);
      setKode('');
      setKet('');
    }
  };

  return (
    <div>
      <h1>Pengguna &amp; kode</h1>
      <p className="lead">
        Matriks hak akses per peran dan registrasi kode benang baru sesuai R1.
      </p>

      <div className="card">
        <h2>Hak akses</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Modul</th>
                {ALL_ROLES.map((r) => (
                  <th key={r}>{ROLES[r][0]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NAV.map(([key, label, allowed]) => (
                <tr key={key}>
                  <td>{label}</td>
                  {ALL_ROLES.map((r) => (
                    <td key={r}>{allowed.includes(r) ? '✓' : ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid g2 mt">
        <form className="card" onSubmit={handleSubmit}>
          <h2>Daftarkan kode baru</h2>
          <p className="note">Wajib sebelum benang custom dicatat masuk (R1).</p>

          <label className="f" htmlFor="r_m">
            Material
          </label>
          <select
            className="i"
            id="r_m"
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
          >
            {['Wool', 'Bamboo', 'Acrylic', 'Viscose'].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <label className="f" htmlFor="r_k">
            Kode
          </label>
          <input
            className="i mono"
            id="r_k"
            required
            value={kode}
            onChange={(e) => setKode(e.target.value)}
            placeholder="mis. FS-512-C3"
          />

          <label className="f" htmlFor="r_ket">
            Nama warna / spesifikasi
          </label>
          <input
            className="i"
            id="r_ket"
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder="mis. Terracotta muda, 240/2"
          />

          {err && <div className="warn mt">{err}</div>}

          <button type="submit" className="btn pri mt">
            Daftarkan
          </button>
        </form>

        <div className="card">
          <h2>Kode terdaftar di sistem · {kodeBaru.length}</h2>
          {kodeBaru.length ? (
            <table>
              <tbody>
                {kodeBaru.map((r) => (
                  <tr key={`${r.m}|${r.k}`}>
                    <td className="mono">{r.k}</td>
                    <td>{r.m}</td>
                    <td>{r.ket || ''}</td>
                    <td className="note">{r.by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="note">Belum ada kode baru.</p>
          )}
        </div>
      </div>
    </div>
  );
};

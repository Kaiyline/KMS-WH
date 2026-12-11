import React, { useMemo, useState } from 'react';
import { kg } from '../lib/rules';
import { downloadCsv, saveDoc } from '../lib/store';
import type { RoleKey, SigbData, TransactionRecord } from '../types/sigb';

interface OpnameViewProps {
  role: RoleKey;
  nama: string;
  data: SigbData;
  trx: TransactionRecord[];
  onAjukanOpname: (
    m: string,
    k: string,
    lok: string,
    fisik: number,
    no: number | null,
    catatan: string
  ) => Promise<void>;
  onToast: (msg: string) => void;
}

export const OpnameView: React.FC<OpnameViewProps> = ({
  role,
  nama,
  data,
  trx,
  onAjukanOpname,
  onToast,
}) => {
  const [inputs, setInputs] = useState<Record<number, string>>({});

  const flaggedRows = useMemo(
    () => data.rows.filter((r) => Boolean(r[10])),
    [data.rows]
  );

  const pending = useMemo(
    () => trx.filter((t) => t.tipe === 'OPNAME' && t.status === 'menunggu'),
    [trx]
  );

  const doneNo = useMemo(
    () =>
      new Set(
        trx
          .filter((t) => t.tipe === 'OPNAME' && t.no != null)
          .map((t) => t.no as number)
      ),
    [trx]
  );

  const openRows = useMemo(
    () => flaggedRows.filter((r) => !doneNo.has(r[0])),
    [flaggedRows, doneNo]
  );

  const handleApprove = async (
    t: TransactionRecord,
    status: 'disetujui' | 'ditolak'
  ) => {
    await saveDoc('trx', t.id, {
      ...t,
      status,
      disetujui: nama,
    });
  };

  const handleRowSubmit = async (row: SigbData['rows'][number]) => {
    const raw = inputs[row[0]] ?? '';
    const val = parseFloat(raw.replace(',', '.'));
    if (!(val >= 0)) {
      onToast('Isi berat fisik dulu.');
      return;
    }
    if (!row[6]) return;
    await onAjukanOpname(row[5], row[6], row[1], val, row[0], row[11] || '');
  };

  const handleDownloadCsv = () => {
    downloadCsv(
      'daftar_cek_fisik.csv',
      [
        'no',
        'material',
        'kode',
        'alamat',
        'qty_data',
        'status',
        'masalah',
        'berat_fisik',
      ],
      flaggedRows.map((r) => [r[0], r[5], r[6], r[1], r[8], r[10], r[11], ''])
    );
  };

  return (
    <div>
      <h1>Opname &amp; verifikasi</h1>
      <p className="lead">
        Petugas mengisi berat fisik hasil timbang; selisih baru mengubah stok setelah disetujui Admin. Daftar awal berasal dari {flaggedRows.length} baris data November yang perlu dicek (sebelumnya lembar Perlu Dicek).
      </p>

      {role === 'admin' && (
        <div className="card mb">
          <h2>Menunggu persetujuan · {pending.length}</h2>
          {pending.length ? (
            <table className="stack">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Alamat</th>
                  <th className="n">Sistem</th>
                  <th className="n">Fisik</th>
                  <th className="n">Selisih</th>
                  <th>Oleh</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pending.map((t) => {
                  const sis = t.sistem ?? 0;
                  const fis = t.fisik ?? 0;
                  return (
                    <tr key={t.id}>
                      <td className="mono">
                        {t.k}
                        <div className="note">{t.m}</div>
                      </td>
                      <td className="mono">{t.lok}</td>
                      <td className="n">{kg(sis)}</td>
                      <td className="n">{kg(fis)}</td>
                      <td
                        className="n"
                        style={{
                          color: fis < sis ? 'var(--red)' : 'var(--ok)',
                        }}
                      >
                        {kg(fis - sis)}
                      </td>
                      <td>
                        {t.by}
                        <div className="note">{t.catatan || ''}</div>
                      </td>
                      <td>
                        <div className="row" style={{ gap: '4px' }}>
                          <button
                            type="button"
                            className="btn sm pri"
                            onClick={() => handleApprove(t, 'disetujui')}
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            className="btn sm"
                            onClick={() => handleApprove(t, 'ditolak')}
                          >
                            Tolak
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="note">Tidak ada opname yang menunggu.</p>
          )}
        </div>
      )}

      <div className="card">
        <div className="row justify-between">
          <h2 className="m-0">Daftar cek fisik · {openRows.length} terbuka</h2>
          <button
            type="button"
            className="btn sm"
            onClick={handleDownloadCsv}
          >
            Unduh daftar cetak (CSV)
          </button>
        </div>

        <div className="tbl mt">
          <table className="stack">
            <thead>
              <tr>
                <th>No</th>
                <th>Kode</th>
                <th>Alamat</th>
                <th className="n">Qty data</th>
                <th>Masalah</th>
                <th>Berat fisik (kg)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {openRows.map((r) => (
                <tr key={r[0]}>
                  <td>{r[0]}</td>
                  <td className="mono">
                    {r[6] || '(kosong)'}
                    <div className="note">{r[5]}</div>
                  </td>
                  <td className="mono">{r[1]}</td>
                  <td className="n">{r[8] == null ? '—' : kg(r[8])}</td>
                  <td>
                    <span
                      className={`pill ${r[10] === 'MERAH' ? 'red' : 'amb'}`}
                    >
                      {r[10]}
                    </span>{' '}
                    {r[11]}
                  </td>
                  <td>
                    {r[6] ? (
                      <input
                        className="i mono"
                        type="number"
                        step="0.01"
                        min="0"
                        value={inputs[r[0]] ?? ''}
                        onChange={(e) =>
                          setInputs((prev) => ({
                            ...prev,
                            [r[0]]: e.target.value,
                          }))
                        }
                        style={{ minWidth: '90px' }}
                      />
                    ) : (
                      <span className="note">isi kode dulu</span>
                    )}
                  </td>
                  <td>
                    {r[6] ? (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => handleRowSubmit(r)}
                      >
                        Ajukan
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

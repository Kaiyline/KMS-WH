import React, { useState } from 'react';
import { ALL_ROLES, ROLES } from '../lib/rules';
import type { RoleKey } from '../types/sigb';

interface LoginViewProps {
  initialName: string;
  initialRole: RoleKey | null;
  onLogin: (role: RoleKey, nama: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  initialName,
  initialRole,
  onLogin,
}) => {
  const [nama, setNama] = useState(initialName);
  const [role, setRole] = useState<RoleKey>(initialRole || 'gudang');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = nama.trim() || ROLES[role][0];
    onLogin(role, finalName);
  };

  return (
    <div className="login">
      <form className="card" onSubmit={handleSubmit}>
        <h1>Masuk ke gudang benang</h1>
        <p className="lead">
          Pilih peran untuk mencoba hak akses. Pada mode penuh, peran ini berasal dari akun dan{' '}
          <i>role</i> pengguna.
        </p>

        <label className="f" htmlFor="nm">
          Nama
        </label>
        <input
          className="i"
          id="nm"
          required
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="mis. Lenny"
        />

        <div className="f">Peran</div>
        <div className="roles">
          {ALL_ROLES.map((r) => (
            <label key={r}>
              <input
                type="radio"
                name="role"
                value={r}
                checked={role === r}
                onChange={() => setRole(r)}
              />
              <span>
                <b>{ROLES[r][0]}</b>
                <small>{ROLES[r][1]}</small>
              </span>
            </label>
          ))}
        </div>

        <button className="btn pri mt w-full" type="submit">
          Masuk
        </button>
      </form>
    </div>
  );
};

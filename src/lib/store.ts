import type {
  CustomCodeRecord,
  LocalStoreState,
  LoginSession,
  RuleParams,
  TaskDoneRecord,
  TransactionRecord,
} from '../types/sigb';
import { PAR0, ROLES } from './rules';

export type StoreCollection = 'trx' | 'tugas' | 'kode' | 'config';

const LOCAL_KEY = 'sigb-local';
const LOGIN_KEY = 'sigb-login';

const listeners = new Set<(state: LocalStoreState) => void>();

export function uidNew(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function loadLocalState(): LocalStoreState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalStoreState>;
      return {
        trx: Array.isArray(parsed.trx) ? parsed.trx : [],
        tugas: parsed.tugas && typeof parsed.tugas === 'object' ? parsed.tugas : {},
        kodeBaru: Array.isArray(parsed.kodeBaru) ? parsed.kodeBaru : [],
        P: { ...PAR0, ...(parsed.P || {}) },
      };
    }
  } catch {
    // ignore corrupted localStorage
  }
  return {
    trx: [],
    tugas: {},
    kodeBaru: [],
    P: { ...PAR0 },
  };
}

function persistLocalState(state: LocalStoreState): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function subscribe(callback: (state: LocalStoreState) => void): () => void {
  listeners.add(callback);
  callback(loadLocalState());

  const onStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_KEY) {
      callback(loadLocalState());
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function notify(state: LocalStoreState): void {
  for (const cb of listeners) {
    cb(state);
  }
}

export async function saveDoc(
  koleksi: 'trx',
  id: string,
  data: TransactionRecord
): Promise<boolean>;
export async function saveDoc(
  koleksi: 'tugas',
  id: string,
  data: TaskDoneRecord
): Promise<boolean>;
export async function saveDoc(
  koleksi: 'kode',
  id: string,
  data: CustomCodeRecord
): Promise<boolean>;
export async function saveDoc(
  koleksi: 'config',
  id: string,
  data: Partial<RuleParams>
): Promise<boolean>;
export async function saveDoc(
  koleksi: StoreCollection,
  id: string,
  data: TransactionRecord | TaskDoneRecord | CustomCodeRecord | Partial<RuleParams>
): Promise<boolean> {
  const cur = loadLocalState();
  const next: LocalStoreState = {
    trx: [...cur.trx],
    tugas: { ...cur.tugas },
    kodeBaru: [...cur.kodeBaru],
    P: { ...cur.P },
  };

  if (koleksi === 'trx') {
    const trxData = data as TransactionRecord;
    const idx = next.trx.findIndex((t) => t.id === id);
    if (idx >= 0) {
      next.trx[idx] = trxData;
    } else {
      next.trx.push(trxData);
    }
  } else if (koleksi === 'tugas') {
    next.tugas[id] = data as TaskDoneRecord;
  } else if (koleksi === 'kode') {
    const codeData = data as CustomCodeRecord;
    const exists = next.kodeBaru.some((c) => c.m === codeData.m && c.k === codeData.k);
    if (!exists) {
      next.kodeBaru.push(codeData);
    }
  } else if (koleksi === 'config') {
    next.P = { ...PAR0, ...(data as Partial<RuleParams>) };
  }

  persistLocalState(next);
  notify(next);
  return true;
}

export function loadLoginSession(): LoginSession | null {
  try {
    const raw = localStorage.getItem(LOGIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LoginSession;
    if (parsed && parsed.role && ROLES[parsed.role]) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveLoginSession(session: LoginSession): void {
  try {
    localStorage.setItem(LOGIN_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
}

export function clearLoginSession(): void {
  try {
    localStorage.removeItem(LOGIN_KEY);
  } catch {
    // ignore
  }
}

export function downloadCsv(
  name: string,
  head: Array<string | number>,
  rows: Array<Array<string | number | null | undefined>>
): void {
  const q = (v: string | number | null | undefined): string => {
    const s = String(v ?? '');
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const text = [head, ...rows].map((r) => r.map(q).join(',')).join('\n');
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BasisPengetahuanView } from './components/BasisPengetahuanView';
import { DasborView } from './components/DasborView';
import { KartuStokDrawer } from './components/KartuStokDrawer';
import { LoginView } from './components/LoginView';
import { OpnameView } from './components/OpnameView';
import { PenggunaKodeView } from './components/PenggunaKodeView';
import { PetaRakView } from './components/PetaRakView';
import { RekomendasiView } from './components/RekomendasiView';
import { SegmentasiView } from './components/SegmentasiView';
import { SpkView } from './components/SpkView';
import { StokView } from './components/StokView';
import { TransaksiView, type TrxDraft } from './components/TransaksiView';
import {
  computeLiveCodes,
  NAV,
  PAR0,
  recomputeStock,
  ROLES,
} from './lib/rules';
import {
  clearLoginSession,
  loadLocalState,
  loadLoginSession,
  saveDoc,
  saveLoginSession,
  subscribe,
  uidNew,
} from './lib/store';
import type {
  LocalStoreState,
  NavKey,
  RoleKey,
  SigbData,
  TransactionRecord,
  TrxType,
} from './types/sigb';

function getHashView(): NavKey | null {
  const h = window.location.hash.slice(1) as NavKey;
  return NAV.some(([key]) => key === h) ? h : null;
}

export default function App() {
  const [data, setData] = useState<SigbData | null>(null);
  const [loadError, setLoadError] = useState(false);

  const [storeState, setStoreState] = useState<LocalStoreState>(() =>
    loadLocalState()
  );

  const initialSession = useMemo(() => loadLoginSession(), []);
  const [role, setRole] = useState<RoleKey | null>(
    initialSession?.role ?? null
  );
  const [nama, setNama] = useState<string>(initialSession?.nama ?? '');
  const [view, setView] = useState<NavKey>(() => getHashView() || 'dasbor');

  const [selectedLok, setSelectedLok] = useState<string | null>(null);
  const [kartuKey, setKartuKey] = useState<string | null>(null);
  const [rekomAksi, setRekomAksi] = useState<string>('');
  const [trxDraft, setTrxDraft] = useState<TrxDraft>({
    tipe: 'KELUAR',
    kode: '',
    lok: '',
    lok2: '',
    kg: '',
    bukti: '',
    proyek: '',
    metode: 'timbang',
    cone: 'ya',
  });

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3200);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/data.json')
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json() as Promise<SigbData>;
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return subscribe((nextState) => {
      setStoreState(nextState);
    });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hv = getHashView();
      if (hv) setView(hv);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextView: NavKey) => {
    setView(nextView);
    if (window.location.hash.slice(1) !== nextView) {
      window.location.hash = nextView;
    }
    window.scrollTo(0, 0);
  }, []);

  const stockComp = useMemo(() => {
    if (!data) {
      return {
        idx: {},
        loks: {},
        lokList: [],
        stok: {},
        codeQ: {},
      };
    }
    return recomputeStock(
      data.codes,
      data.rows,
      storeState.trx,
      storeState.kodeBaru
    );
  }, [data, storeState.trx, storeState.kodeBaru]);

  const params = storeState.P || PAR0;

  const liveCodes = useMemo(
    () => computeLiveCodes(stockComp.idx, stockComp.codeQ, params),
    [stockComp.idx, stockComp.codeQ, params]
  );

  const pendingOpnameCount = useMemo(
    () =>
      storeState.trx.filter(
        (t) => t.tipe === 'OPNAME' && t.status === 'menunggu'
      ).length,
    [storeState.trx]
  );

  const handleLogin = (selectedRole: RoleKey, enteredName: string) => {
    setRole(selectedRole);
    setNama(enteredName);
    saveLoginSession({ role: selectedRole, nama: enteredName });
    setView('dasbor');
    if (window.location.hash !== '#dasbor') {
      window.location.hash = 'dasbor';
    }
  };

  const handleLogout = () => {
    setRole(null);
    setKartuKey(null);
    clearLoginSession();
  };

  const handleAjukanOpname = useCallback(
    async (
      m: string,
      k: string,
      lok: string,
      fisik: number,
      no: number | null,
      catatan: string
    ) => {
      if (!role) return;
      const sis = stockComp.stok[`${m}|${k}|${lok}`] || 0;
      const record: TransactionRecord = {
        id: uidNew(),
        t: new Date().toISOString(),
        tipe: 'OPNAME',
        m,
        k,
        lok,
        sistem: Math.round(sis * 100) / 100,
        fisik,
        kg: Math.abs(fisik - sis),
        status: role === 'admin' ? 'disetujui' : 'menunggu',
        no: no ?? null,
        catatan: catatan || '',
        metode: 'timbang',
        by: `${nama} · ${ROLES[role][0]}`,
        uid: null,
      };
      const ok = await saveDoc('trx', record.id, record);
      if (ok) {
        showToast(
          record.status === 'disetujui'
            ? 'Opname disetujui dan stok disesuaikan.'
            : 'Opname diajukan, menunggu persetujuan Admin.'
        );
      }
    },
    [role, nama, stockComp.stok, showToast]
  );

  const handleQuickTrx = useCallback(
    (tipe: TrxType, codeKey: string, lok: string) => {
      setTrxDraft({
        tipe,
        kode: codeKey,
        lok,
        lok2: '',
        kg: '',
        bukti: '',
        proyek: '',
        metode: 'timbang',
        cone: 'ya',
      });
      navigate('trx');
    },
    [navigate]
  );

  if (!data) {
    return (
      <div className="login">
        <div className="card">
          <h1>{loadError ? 'Data gagal dimuat' : 'Memuat data gudang…'}</h1>
          <p className="lead">
            {loadError
              ? 'Pastikan public/data.json tersedia.'
              : 'Mengambil master stok dan riwayat.'}
          </p>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <LoginView
        initialName={nama}
        initialRole={initialSession?.role ?? null}
        onLogin={handleLogin}
      />
    );
  }

  const allowedNav = NAV.filter(([, , roles]) => roles.includes(role));
  const activeView: NavKey = allowedNav.some(([k]) => k === view)
    ? view
    : 'dasbor';

  return (
    <>
      <header className="top">
        <div className="brand">
          FloorStudio · Sistem Informasi Gudang Benang
          <small>Prototipe KMS · React + Firestore · data awal stok Nov 2026</small>
        </div>
        <div className="sp" />
        <div className="sync">
          <span className="dot" />
          Mode lokal (tanpa sinkron)
        </div>
        <div className="who">
          {nama}
          <br />
          <small>{ROLES[role][0]}</small>
        </div>
        <button type="button" className="btn sm" onClick={handleLogout}>
          Ganti peran
        </button>
      </header>

      <div className="wrap">
        <nav className="side" aria-label="Menu">
          {allowedNav.map(([navKey, label]) => (
            <button
              key={navKey}
              type="button"
              className={`nav-link ${activeView === navKey ? 'on' : ''}`}
              onClick={() => navigate(navKey)}
            >
              <span>{label}</span>
              {navKey === 'opname' && (
                <span className="n">{pendingOpnameCount || ''}</span>
              )}
            </button>
          ))}
        </nav>

        <main id="main">
          {activeView === 'dasbor' && (
            <DasborView
              role={role}
              data={data}
              liveCodes={liveCodes}
              stok={stockComp.stok}
              trx={storeState.trx}
              tugas={storeState.tugas}
              params={params}
              pendingOpnameCount={pendingOpnameCount}
              onGoRekom={(aksi) => {
                setRekomAksi(aksi);
                navigate('rekom');
              }}
            />
          )}

          {activeView === 'peta' && (
            <PetaRakView
              role={role}
              data={data}
              stok={stockComp.stok}
              idx={stockComp.idx}
              loks={stockComp.loks}
              selectedLok={selectedLok}
              onSelectLok={setSelectedLok}
              onOpenKartu={(codeKey) => setKartuKey(codeKey)}
              onQuickTrx={handleQuickTrx}
              onAjukanOpname={handleAjukanOpname}
            />
          )}

          {activeView === 'stok' && (
            <StokView
              liveCodes={liveCodes}
              stok={stockComp.stok}
              segmenList={data.meta.segmen}
              onOpenKartu={(codeKey) => setKartuKey(codeKey)}
            />
          )}

          {activeView === 'trx' && (
            <TransaksiView
              role={role}
              nama={nama}
              idx={stockComp.idx}
              lokList={stockComp.lokList}
              stok={stockComp.stok}
              codeQ={stockComp.codeQ}
              trx={storeState.trx}
              params={params}
              segmenList={data.meta.segmen}
              draft={trxDraft}
              onChangeDraft={setTrxDraft}
              onToast={showToast}
            />
          )}

          {activeView === 'opname' && (
            <OpnameView
              role={role}
              nama={nama}
              data={data}
              trx={storeState.trx}
              onAjukanOpname={handleAjukanOpname}
              onToast={showToast}
            />
          )}

          {activeView === 'rekom' && (
            <RekomendasiView
              role={role}
              nama={nama}
              liveCodes={liveCodes}
              tugas={storeState.tugas}
              segmenList={data.meta.segmen}
              selectedAksi={rekomAksi}
              onSelectAksi={setRekomAksi}
              onOpenKartu={(codeKey) => setKartuKey(codeKey)}
            />
          )}

          {activeView === 'spk' && (
            <SpkView
              idx={stockComp.idx}
              stok={stockComp.stok}
              codeQ={stockComp.codeQ}
              params={params}
            />
          )}

          {activeView === 'seg' && (
            <SegmentasiView data={data} liveCodes={liveCodes} />
          )}

          {activeView === 'kms' && (
            <BasisPengetahuanView
              role={role}
              params={params}
              onToast={showToast}
            />
          )}

          {activeView === 'akses' && (
            <PenggunaKodeView
              role={role}
              nama={nama}
              idx={stockComp.idx}
              kodeBaru={storeState.kodeBaru}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      <KartuStokDrawer
        codeKey={kartuKey}
        idx={stockComp.idx}
        stok={stockComp.stok}
        codeQ={stockComp.codeQ}
        trx={storeState.trx}
        params={params}
        segmenList={data.meta.segmen}
        onClose={() => setKartuKey(null)}
      />

      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}

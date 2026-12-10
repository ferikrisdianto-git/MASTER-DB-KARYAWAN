import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Code2,
  Database,
  Download,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
  Users,
  Wallet,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  EmployeeRecord,
  MASTER_HEADERS,
  formatRupiah,
  mapMatrixToEmployees,
  parseCsvRows,
  parseRupiah,
} from './types/employee';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/workspaceAuth';
import {
  DriveSpreadsheetFile,
  SheetTabInfo,
  appendEmployeeToSheet,
  createMasterSpreadsheet,
  deleteEmployeeRowInSheet,
  getSpreadsheetTabs,
  listUserSpreadsheets,
  readEmployeesFromSheet,
  updateEmployeeRowInSheet,
} from './lib/googleWorkspaceApi';
import { EmployeeAvatar } from './components/EmployeeAvatar';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ConfirmDialog } from './components/ConfirmDialog';
import { EmployeeDetailModal } from './components/EmployeeDetailModal';
import { EmployeeFormModal } from './components/EmployeeFormModal';
import { GoogleSheetsPanel } from './components/GoogleSheetsPanel';
import { PayrollView } from './components/PayrollView';
import { DeployBundleView } from './components/DeployBundleView';

type ActiveTab = 'directory' | 'payroll' | 'sheets' | 'deploy';

const LOCAL_DATA_KEY = 'db_karyawan_local_records_v1';
const LINKED_SHEET_META_KEY = 'db_karyawan_linked_sheet_meta_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('directory');
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [headers, setHeaders] = useState<string[]>(MASTER_HEADERS);
  const [loadingData, setLoadingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [divisiFilter, setDivisiFilter] = useState('');
  const [golFilter, setGolFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeRecord | null>(null);

  // Google Workspace Auth & Sheets State
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [spreadsheets, setSpreadsheets] = useState<DriveSpreadsheetFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState('');
  const [selectedSpreadsheetName, setSelectedSpreadsheetName] = useState('');
  const [selectedSpreadsheetUrl, setSelectedSpreadsheetUrl] = useState('');
  const [sheetTabs, setSheetTabs] = useState<SheetTabInfo[]>([]);
  const [selectedTabTitle, setSelectedTabTitle] = useState('');
  const [syncingSheet, setSyncingSheet] = useState(false);

  // Confirmation Dialog State
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    variant: 'default' | 'danger';
    action: (() => Promise<void>) | null;
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Ya, Lanjutkan',
    variant: 'default',
    action: null,
  });
  const [confirmLoading, setConfirmLoading] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  // Load saved sheet metadata (not tokens)
  useEffect(() => {
    try {
      const savedMeta = localStorage.getItem(LINKED_SHEET_META_KEY);
      if (savedMeta) {
        const parsed = JSON.parse(savedMeta);
        if (parsed.spreadsheetId) setSelectedSpreadsheetId(parsed.spreadsheetId);
        if (parsed.spreadsheetName) setSelectedSpreadsheetName(parsed.spreadsheetName);
        if (parsed.spreadsheetUrl) setSelectedSpreadsheetUrl(parsed.spreadsheetUrl);
        if (parsed.tabTitle) setSelectedTabTitle(parsed.tabTitle);
      }
    } catch {
      // ignore invalid saved metadata
    }
  }, []);

  // Load initial data from localStorage or bundled Master CSV
  useEffect(() => {
    let mounted = true;
    async function initDataset() {
      setLoadingData(true);
      try {
        const cached = localStorage.getItem(LOCAL_DATA_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0 && mounted) {
            setEmployees(parsed);
            setLoadingData(false);
            return;
          }
        }

        const res = await fetch('/assets/aistudio/MASTER_DB_KARYAWAN_f21678c0');
        if (!res.ok) {
          throw new Error('Gagal memuat berkas data induk karyawan.');
        }
        const csvText = await res.text();
        const matrix = parseCsvRows(csvText);
        const mapped = mapMatrixToEmployees(matrix);
        if (mounted) {
          setHeaders(mapped.headers);
          setEmployees(mapped.employees);
          localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(mapped.employees));
        }
      } catch (err: any) {
        if (mounted) setErrorMsg(err?.message || 'Gagal memuat data awal.');
      } finally {
        if (mounted) setLoadingData(false);
      }
    }
    initDataset();
    return () => {
      mounted = false;
    };
  }, []);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsub = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
      },
      () => {
        setAccessToken(null);
      }
    );
    return () => unsub();
  }, []);

  // Load Drive spreadsheets when access token becomes available
  useEffect(() => {
    if (!accessToken) return;
    refreshDriveFiles(accessToken);
  }, [accessToken]);

  const refreshDriveFiles = async (tokenArg?: string) => {
    const token = tokenArg || (await getAccessToken());
    if (!token) return;
    setLoadingFiles(true);
    try {
      const files = await listUserSpreadsheets(token);
      setSpreadsheets(files);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal memuat daftar Google Sheets.');
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMsg('');
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setAccessToken(result.accessToken);
      showToast('Berhasil terhubung ke Google Drive & Google Sheets.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal masuk dengan Google.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setSpreadsheets([]);
    showToast('Sesi Google Workspace telah diputus.');
  };

  const saveSheetMeta = (
    spreadsheetId: string,
    spreadsheetName: string,
    spreadsheetUrl: string,
    tabTitle: string
  ) => {
    localStorage.setItem(
      LINKED_SHEET_META_KEY,
      JSON.stringify({ spreadsheetId, spreadsheetName, spreadsheetUrl, tabTitle })
    );
  };

  const handleSelectSpreadsheet = async (file: DriveSpreadsheetFile) => {
    if (!accessToken) return;
    setErrorMsg('');
    setSelectedSpreadsheetId(file.id);
    setSelectedSpreadsheetName(file.name);
    setSelectedSpreadsheetUrl(
      file.webViewLink || `https://docs.google.com/spreadsheets/d/${file.id}/edit`
    );
    try {
      const meta = await getSpreadsheetTabs(accessToken, file.id);
      setSheetTabs(meta.tabs);
      setSelectedSpreadsheetUrl(meta.spreadsheetUrl);
      const firstTab = meta.tabs[0]?.title || '';
      setSelectedTabTitle(firstTab);
      saveSheetMeta(file.id, file.name, meta.spreadsheetUrl, firstTab);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal membaca tab pada Google Sheets.');
    }
  };

  const handlePullFromSheet = async () => {
    if (!accessToken || !selectedSpreadsheetId || !selectedTabTitle) return;
    setSyncingSheet(true);
    setErrorMsg('');
    try {
      const res = await readEmployeesFromSheet(
        accessToken,
        selectedSpreadsheetId,
        selectedTabTitle
      );
      setHeaders(res.headers);
      setEmployees(res.employees);
      localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(res.employees));
      showToast(
        `Berhasil memuat ${res.employees.length} karyawan dari "${selectedSpreadsheetName || selectedTabTitle}".`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal membaca data dari Google Sheets.');
    } finally {
      setSyncingSheet(false);
    }
  };

  const handleCreateMasterSheet = (title: string) => {
    if (!accessToken) return;
    setConfirmState({
      open: true,
      title: 'Buat Spreadsheet Induk di Google Drive?',
      description: `Aplikasi akan membuat file Google Sheets baru bernama "${title}" di Google Drive Anda dan menuliskan ${employees.length} data karyawan beserta 54 kolom induk.`,
      confirmLabel: 'Buat Spreadsheet',
      variant: 'default',
      action: async () => {
        setSyncingSheet(true);
        try {
          const created = await createMasterSpreadsheet(
            accessToken,
            title,
            employees,
            headers
          );
          setSelectedSpreadsheetId(created.spreadsheetId);
          setSelectedSpreadsheetName(title);
          setSelectedSpreadsheetUrl(created.spreadsheetUrl);
          setSheetTabs([{ sheetId: created.sheetId, title: created.sheetTitle }]);
          setSelectedTabTitle(created.sheetTitle);
          saveSheetMeta(
            created.spreadsheetId,
            title,
            created.spreadsheetUrl,
            created.sheetTitle
          );
          await refreshDriveFiles(accessToken);
          showToast(`Spreadsheet "${title}" berhasil dibuat di Google Drive.`);
        } finally {
          setSyncingSheet(false);
        }
      },
    });
  };

  const handleSaveEmployee = (formData: EmployeeRecord, isEdit: boolean) => {
    const isSheetConnected = Boolean(
      accessToken && selectedSpreadsheetId && selectedTabTitle
    );

    const persistRecord = async () => {
      const nextList = [...employees];
      const recordToSave = { ...formData };

      if (!String(recordToSave['USER_ID_KARYAWAN'] || '').trim()) {
        const prefix = String(recordToSave['NAMA'] || 'USR')
          .toUpperCase()
          .replace(/[^A-Z]/g, '')
          .slice(0, 3)
          .padEnd(3, '_');
        recordToSave['USER_ID_KARYAWAN'] = `${prefix}${nextList.length + 1}`;
      }

      if (isEdit && editingEmployee) {
        const targetIdx = nextList.findIndex(
          (e) =>
            (e.USER_ID_KARYAWAN &&
              e.USER_ID_KARYAWAN === editingEmployee.USER_ID_KARYAWAN) ||
            (e._rowIndex && e._rowIndex === editingEmployee._rowIndex)
        );
        if (isSheetConnected && editingEmployee._rowIndex) {
          await updateEmployeeRowInSheet(
            accessToken!,
            selectedSpreadsheetId,
            selectedTabTitle,
            headers,
            editingEmployee._rowIndex,
            recordToSave
          );
        }
        if (targetIdx >= 0) {
          nextList[targetIdx] = {
            ...recordToSave,
            _rowIndex: editingEmployee._rowIndex,
          };
        }
        showToast(`Data "${recordToSave.NAMA}" berhasil diperbarui.`);
      } else {
        if (!String(recordToSave.NO || '').trim()) {
          recordToSave.NO = String(nextList.length + 1);
        }
        if (isSheetConnected) {
          await appendEmployeeToSheet(
            accessToken!,
            selectedSpreadsheetId,
            selectedTabTitle,
            headers,
            recordToSave
          );
          const refreshed = await readEmployeesFromSheet(
            accessToken!,
            selectedSpreadsheetId,
            selectedTabTitle
          );
          setEmployees(refreshed.employees);
          localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(refreshed.employees));
          setFormOpen(false);
          setEditingEmployee(null);
          showToast(`Karyawan "${recordToSave.NAMA}" ditambahkan ke Google Sheets.`);
          return;
        }
        recordToSave._rowIndex = nextList.length + 2;
        nextList.push(recordToSave);
        showToast(`Karyawan baru "${recordToSave.NAMA}" berhasil ditambahkan.`);
      }

      setEmployees(nextList);
      localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(nextList));
      setFormOpen(false);
      setEditingEmployee(null);
    };

    if (isSheetConnected) {
      setConfirmState({
        open: true,
        title: isEdit ? 'Perbarui Baris di Google Sheets?' : 'Tambah Baris ke Google Sheets?',
        description: isEdit
          ? `Perubahan data untuk "${formData.NAMA}" akan langsung ditulis ke spreadsheet "${selectedSpreadsheetName || selectedTabTitle}".`
          : `Karyawan baru "${formData.NAMA}" akan ditambahkan ke spreadsheet "${selectedSpreadsheetName || selectedTabTitle}".`,
        confirmLabel: 'Simpan ke Google Sheets',
        variant: 'default',
        action: persistRecord,
      });
    } else {
      persistRecord().catch((err) =>
        setErrorMsg(err?.message || 'Gagal menyimpan data karyawan.')
      );
    }
  };

  const handleDeleteEmployee = (emp: EmployeeRecord) => {
    const isSheetConnected = Boolean(
      accessToken && selectedSpreadsheetId && selectedTabTitle
    );

    setConfirmState({
      open: true,
      title: 'Hapus Data Karyawan?',
      description: isSheetConnected
        ? `Apakah Anda yakin ingin menghapus "${emp.NAMA}" dari Google Sheets "${selectedSpreadsheetName || selectedTabTitle}"? Tindakan ini tidak dapat dibatalkan.`
        : `Apakah Anda yakin ingin menghapus "${emp.NAMA}" dari daftar karyawan?`,
      confirmLabel: 'Ya, Hapus Data',
      variant: 'danger',
      action: async () => {
        if (isSheetConnected && emp._rowIndex) {
          const activeTabObj = sheetTabs.find((t) => t.title === selectedTabTitle);
          const sheetId = activeTabObj?.sheetId ?? 0;
          await deleteEmployeeRowInSheet(
            accessToken!,
            selectedSpreadsheetId,
            sheetId,
            emp._rowIndex
          );
          const refreshed = await readEmployeesFromSheet(
            accessToken!,
            selectedSpreadsheetId,
            selectedTabTitle
          );
          setEmployees(refreshed.employees);
          localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(refreshed.employees));
        } else {
          const nextList = employees.filter(
            (e) =>
              !(
                (e.USER_ID_KARYAWAN &&
                  e.USER_ID_KARYAWAN === emp.USER_ID_KARYAWAN) ||
                (e._rowIndex && e._rowIndex === emp._rowIndex)
              )
          );
          setEmployees(nextList);
          localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(nextList));
        }
        setSelectedEmployee(null);
        showToast(`Data "${emp.NAMA}" telah dihapus.`);
      },
    });
  };

  const handleExportCsv = () => {
    const normalizedHeaders = headers.map((h) => (h.startsWith('__COL_') ? '' : h));
    const escapeCell = (val: unknown) => {
      const s = String(val ?? '');
      if (/[",\n\r]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const lines = [
      normalizedHeaders.map(escapeCell).join(','),
      ...employees.map((emp) =>
        headers
          .map((h, idx) => {
            const key = h === '' ? `__COL_${idx + 1}` : h;
            return escapeCell(emp[key]);
          })
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MASTER_DB_KARYAWAN_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const filterOptions = useMemo(() => {
    const divisi = new Set<string>();
    const gol = new Set<string>();
    const status = new Set<string>();
    employees.forEach((e) => {
      if (e.DIVISI) divisi.add(String(e.DIVISI));
      if (e.GOL) gol.add(String(e.GOL));
      if (e['STATUS KARYAWAN']) status.add(String(e['STATUS KARYAWAN']));
    });
    return {
      divisi: Array.from(divisi).sort(),
      gol: Array.from(gol).sort(),
      status: Array.from(status).sort(),
    };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((e) => {
      if (divisiFilter && String(e.DIVISI || '') !== divisiFilter) return false;
      if (golFilter && String(e.GOL || '') !== golFilter) return false;
      if (statusFilter && String(e['STATUS KARYAWAN'] || '') !== statusFilter)
        return false;
      if (q) {
        const hay = [
          e.NAMA,
          e.USER_ID_KARYAWAN,
          e.JABATAN,
          e.DIVISI,
          e.KEAHLIAN,
          e.EMAIL,
          e['NO HP'],
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [employees, searchQuery, divisiFilter, golFilter, statusFilter]);

  const kpis = useMemo(() => {
    const aktif = filteredEmployees.filter(
      (e) => String(e['STATUS KARYAWAN'] || '').toUpperCase() === 'AKTIF'
    ).length;
    const pimpinan = filteredEmployees.filter((e) => {
      const j = String(e.JABATAN || '').toUpperCase();
      return j.includes('MANAGER') || j.includes('LEADER');
    }).length;
    const totalGaji = filteredEmployees.reduce(
      (acc, e) => acc + parseRupiah(e['GAJI DASAR']),
      0
    );
    return { aktif, pimpinan, totalGaji };
  }, [filteredEmployees]);

  const navItems: Array<{ key: ActiveTab; label: string; icon: React.ReactNode }> = [
    { key: 'directory', label: 'Direktori', icon: <Users className="w-5 h-5" /> },
    { key: 'payroll', label: 'Penggajian', icon: <Wallet className="w-5 h-5" /> },
    { key: 'sheets', label: 'Google Sheets', icon: <FileSpreadsheet className="w-5 h-5" /> },
    { key: 'deploy', label: 'Deploy GitHub', icon: <Code2 className="w-5 h-5" /> },
  ];

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-10">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('directory');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Database Karyawan
          </a>

          {/* Zone 2: 4 single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-teal-800 border-teal-700 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingEmployee(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-teal-700 text-white text-xs sm:text-sm font-medium hover:bg-teal-800 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Karyawan</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        <OfflineIndicator />

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Workspace Toolbar (Google Workspace + PWA Install + CSV Export) */}
        <div className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600">
            <Database className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-medium text-slate-900">
              {accessToken && selectedSpreadsheetId
                ? `Terhubung ke Sheet: ${selectedSpreadsheetName || selectedTabTitle}`
                : 'Sumber Data: Master Induk (55 Karyawan)'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {employees.length} baris
            </span>
            {user?.email && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-xs text-slate-500">{user.email}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton />
            {!accessToken ? (
              <GoogleSignInButton
                onClick={handleGoogleLogin}
                disabled={isLoggingIn}
              />
            ) : (
              selectedSpreadsheetId && (
                <button
                  type="button"
                  onClick={handlePullFromSheet}
                  disabled={syncingSheet}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${syncingSheet ? 'animate-spin' : ''}`}
                  />
                  <span>Sinkronkan Sheet</span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Unduh CSV</span>
            </button>
          </div>
        </div>

        {activeTab === 'directory' && (
          <div className="space-y-5">
            {/* 4-column KPI strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="text-xs font-medium text-slate-500">Total Karyawan</div>
                <div className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  {employees.length}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Menampilkan <span className="font-mono">{filteredEmployees.length}</span> data
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="text-xs font-medium text-slate-500">Status Aktif</div>
                <div className="mt-1 text-2xl font-bold font-mono text-emerald-700 tabular-nums">
                  {kpis.aktif}
                </div>
                <div className="mt-1 text-xs text-slate-500">Karyawan bekerja aktif</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="text-xs font-medium text-slate-500">Manager &amp; Co.Leader</div>
                <div className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  {kpis.pimpinan}
                </div>
                <div className="mt-1 text-xs text-slate-500">Pimpinan divisi &amp; unit</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="text-xs font-medium text-slate-500">Total Gaji Dasar</div>
                <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-slate-900 tabular-nums truncate">
                  {formatRupiah(kpis.totalGaji)}
                </div>
                <div className="mt-1 text-xs text-slate-500">Akumulasi data tampil</div>
              </div>
            </section>

            {/* Filter Toolbar */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, ID, jabatan, divisi, keahlian..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>

              <select
                value={divisiFilter}
                onChange={(e) => setDivisiFilter(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-800"
              >
                <option value="">Semua Divisi</option>
                {filterOptions.divisi.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={golFilter}
                onChange={(e) => setGolFilter(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-800"
              >
                <option value="">Semua Golongan</option>
                {filterOptions.gol.map((g) => (
                  <option key={g} value={g}>
                    Golongan {g}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-800"
                >
                  <option value="">Semua Status</option>
                  {filterOptions.status.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {(searchQuery || divisiFilter || golFilter || statusFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDivisiFilter('');
                      setGolFilter('');
                      setStatusFilter('');
                    }}
                    className="h-10 px-3 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>
            </section>

            {/* Populated / Loading / Empty states */}
            {loadingData ? (
              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="p-4 flex items-center gap-4 animate-pulse">
                    <div className="w-10 h-10 rounded-full bg-slate-200" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-48 bg-slate-200 rounded" />
                      <div className="h-3 w-32 bg-slate-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  Tidak ada data karyawan yang sesuai dengan filter
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Ubah kata kunci pencarian atau tampilkan seluruh data karyawan.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDivisiFilter('');
                    setGolFilter('');
                    setStatusFilter('');
                  }}
                  className="mt-4 h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Tampilkan Semua Data
                </button>
              </div>
            ) : (
              <>
                {/* Desktop High-Density Data Grid */}
                <section className="hidden md:block rounded-xl border border-slate-200 bg-white overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-4 w-12">No</th>
                        <th className="py-3 px-4">Karyawan</th>
                        <th className="py-3 px-4">Jabatan &amp; Divisi</th>
                        <th className="py-3 px-4">Gol</th>
                        <th className="py-3 px-4">Masa Kerja</th>
                        <th className="py-3 px-4 text-right">Gaji Dasar</th>
                        <th className="py-3 px-4">Atasan Langsung</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredEmployees.map((emp, idx) => {
                        const statusText = String(emp['STATUS KARYAWAN'] || 'AKTIF');
                        const isAktif = statusText.toUpperCase() === 'AKTIF';
                        return (
                          <tr
                            key={`${emp.USER_ID_KARYAWAN || emp.NAMA}-${idx}`}
                            onClick={() => setSelectedEmployee(emp)}
                            className="hover:bg-slate-50 cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums">
                              {emp.NO || idx + 1}
                            </td>
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-3">
                                <EmployeeAvatar
                                  name={String(emp.NAMA || '')}
                                  linkfoto={String(emp.linkfoto || '')}
                                  accessToken={accessToken}
                                />
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 truncate max-w-[230px]">
                                    {emp.NAMA}
                                  </div>
                                  <div className="text-xs font-mono text-slate-500">
                                    {emp.USER_ID_KARYAWAN || '-'} · {emp['NO HP'] || '-'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-4">
                              <div className="font-medium text-slate-800">
                                {emp.JABATAN || '-'}
                              </div>
                              <div className="text-xs text-slate-500 truncate max-w-[240px]">
                                {emp.DIVISI || '-'}
                              </div>
                            </td>
                            <td className="py-2.5 px-4 font-mono text-slate-700">
                              {emp.GOL || '-'}
                            </td>
                            <td className="py-2.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                              {emp['LAMA BEKERJA HINGGA KINI'] || '-'}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                              {emp['GAJI DASAR'] || '-'}
                            </td>
                            <td className="py-2.5 px-4 text-xs text-slate-600">
                              {emp['ATASAN LANGSUNG'] || '-'}
                            </td>
                            <td className="py-2.5 px-4">
                              <span
                                className={`text-xs font-semibold whitespace-nowrap ${
                                  isAktif ? 'text-emerald-700' : 'text-red-600'
                                }`}
                              >
                                {statusText}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </section>

                {/* Mobile Touch-First List Rows */}
                <section className="md:hidden space-y-2.5">
                  {filteredEmployees.map((emp, idx) => {
                    const statusText = String(emp['STATUS KARYAWAN'] || 'AKTIF');
                    const isAktif = statusText.toUpperCase() === 'AKTIF';
                    return (
                      <button
                        key={`${emp.USER_ID_KARYAWAN || emp.NAMA}-${idx}`}
                        type="button"
                        onClick={() => setSelectedEmployee(emp)}
                        className="w-full text-left rounded-2xl border border-slate-200 bg-white p-3.5 min-h-[68px] flex items-center justify-between gap-3 active:bg-slate-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <EmployeeAvatar
                            name={String(emp.NAMA || '')}
                            linkfoto={String(emp.linkfoto || '')}
                            accessToken={accessToken}
                            sizeClass="w-11 h-11 text-xs"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-slate-900 truncate">
                              {emp.NAMA}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {emp.JABATAN || '-'} · {emp.DIVISI || '-'}
                            </div>
                            <div className="mt-0.5 text-xs font-mono text-slate-600 tabular-nums">
                              {emp.USER_ID_KARYAWAN || '-'} · {emp['GAJI DASAR'] || '-'} ·{' '}
                              <span
                                className={
                                  isAktif
                                    ? 'text-emerald-700 font-semibold'
                                    : 'text-red-600 font-semibold'
                                }
                              >
                                {statusText}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    );
                  })}
                </section>
              </>
            )}
          </div>
        )}

        {activeTab === 'payroll' && (
          <PayrollView
            employees={filteredEmployees}
            onSelectEmployee={(emp) => setSelectedEmployee(emp)}
          />
        )}

        {activeTab === 'sheets' && (
          <GoogleSheetsPanel
            user={user}
            accessToken={accessToken}
            isLoggingIn={isLoggingIn}
            onLogin={handleGoogleLogin}
            onLogout={handleGoogleLogout}
            spreadsheets={spreadsheets}
            loadingFiles={loadingFiles}
            onRefreshFiles={() => refreshDriveFiles()}
            selectedSpreadsheetId={selectedSpreadsheetId}
            selectedSpreadsheetUrl={selectedSpreadsheetUrl}
            tabs={sheetTabs}
            selectedTab={selectedTabTitle}
            onSelectSpreadsheet={handleSelectSpreadsheet}
            onSelectTab={(tab) => {
              setSelectedTabTitle(tab);
              saveSheetMeta(
                selectedSpreadsheetId,
                selectedSpreadsheetName,
                selectedSpreadsheetUrl,
                tab
              );
            }}
            onPullFromSheet={handlePullFromSheet}
            onCreateMasterSheet={handleCreateMasterSheet}
            syncing={syncingSheet}
            employeeCount={employees.length}
          />
        )}

        {activeTab === 'deploy' && <DeployBundleView />}
      </main>

      {/* Mobile Bottom Tab Bar (56px height, keeping total sticky <= 15% of viewport) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 pb-safe"
        aria-label="Navigasi Utama"
      >
        {navItems.map((item) => {
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-teal-700 font-semibold' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span className="text-[10px] tracking-tight whitespace-nowrap">
                {item.label === 'Google Sheets'
                  ? 'Sheets'
                  : item.label === 'Deploy GitHub'
                  ? 'Deploy'
                  : item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <EmployeeDetailModal
        employee={selectedEmployee}
        accessToken={accessToken}
        onClose={() => setSelectedEmployee(null)}
        onEdit={(emp) => {
          setSelectedEmployee(null);
          setEditingEmployee(emp);
          setFormOpen(true);
        }}
        onDelete={handleDeleteEmployee}
      />

      <EmployeeFormModal
        open={formOpen}
        employee={editingEmployee}
        nextNo={employees.length + 1}
        accessToken={accessToken}
        onClose={() => {
          setFormOpen(false);
          setEditingEmployee(null);
        }}
        onSubmit={handleSaveEmployee}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        loading={confirmLoading}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false, action: null }))}
        onConfirm={async () => {
          const fn = confirmState.action;
          if (!fn) return;
          setConfirmLoading(true);
          try {
            await fn();
            setConfirmState((s) => ({ ...s, open: false, action: null }));
          } catch (err: any) {
            setErrorMsg(err?.message || 'Gagal memproses tindakan.');
            setConfirmState((s) => ({ ...s, open: false, action: null }));
          } finally {
            setConfirmLoading(false);
          }
        }}
      />

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-medium max-w-[90vw] text-center"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

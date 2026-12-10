import React, { useState } from 'react';
import {
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  LogOut,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  DriveSpreadsheetFile,
  SheetTabInfo,
} from '../lib/googleWorkspaceApi';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleSheetsPanelProps {
  user: User | null;
  accessToken: string | null;
  isLoggingIn: boolean;
  onLogin: () => void;
  onLogout: () => void;
  spreadsheets: DriveSpreadsheetFile[];
  loadingFiles: boolean;
  onRefreshFiles: () => void;
  selectedSpreadsheetId: string;
  selectedSpreadsheetUrl: string;
  tabs: SheetTabInfo[];
  selectedTab: string;
  onSelectSpreadsheet: (file: DriveSpreadsheetFile) => void;
  onSelectTab: (tabTitle: string) => void;
  onPullFromSheet: () => void;
  onCreateMasterSheet: (title: string) => void;
  syncing: boolean;
  employeeCount: number;
}

export const GoogleSheetsPanel: React.FC<GoogleSheetsPanelProps> = ({
  user,
  accessToken,
  isLoggingIn,
  onLogin,
  onLogout,
  spreadsheets,
  loadingFiles,
  onRefreshFiles,
  selectedSpreadsheetId,
  selectedSpreadsheetUrl,
  tabs,
  selectedTab,
  onSelectSpreadsheet,
  onSelectTab,
  onPullFromSheet,
  onCreateMasterSheet,
  syncing,
  employeeCount,
}) => {
  const [newSheetTitle, setNewSheetTitle] = useState('MASTER_DB_KARYAWAN');

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Koneksi Google Sheets &amp; Google Drive
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Hubungkan akun Google Anda untuk membuat Spreadsheet Induk baru berisi{' '}
              <span className="font-mono font-medium">{employeeCount}</span> data karyawan,
              membaca sheet yang sudah ada di Google Drive, serta melakukan sinkronisasi dua arah.
            </p>
          </div>
          {!accessToken ? (
            <GoogleSignInButton onClick={onLogin} disabled={isLoggingIn} />
          ) : (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-sm font-semibold text-slate-900">
                  {user?.displayName || 'Akun Google Terhubung'}
                </div>
                <div className="text-xs text-slate-500">{user?.email}</div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {accessToken && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Buat Spreadsheet Induk Baru */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-teal-800 font-semibold text-sm">
                <Plus className="w-4 h-4" />
                <span>Buat Spreadsheet Induk Baru di Google Drive</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Membuat file Google Sheets baru di Google Drive Anda lengkap dengan 54 header
                kolom asli dan seluruh data karyawan yang sedang dimuat.
              </p>
              <div className="mt-4">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama File Spreadsheet
                </label>
                <input
                  value={newSheetTitle}
                  onChange={(e) => setNewSheetTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>
            <div className="mt-5">
              <button
                type="button"
                disabled={syncing || !newSheetTitle.trim()}
                onClick={() => onCreateMasterSheet(newSheetTitle.trim())}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 cursor-pointer disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>
                  {syncing ? 'Memproses...' : 'Buat & Ekspor ke Google Sheets'}
                </span>
              </button>
            </div>
          </div>

          {/* Pilih Spreadsheet yang Sudah Ada di Drive */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                  <FolderOpen className="w-4 h-4 text-teal-700" />
                  <span>Pilih Spreadsheet Induk dari Google Drive</span>
                </div>
                <button
                  type="button"
                  onClick={onRefreshFiles}
                  disabled={loadingFiles}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
                  <span>Segarkan</span>
                </button>
              </div>

              <div className="mt-3 max-h-52 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-200">
                {loadingFiles ? (
                  <div className="p-4 text-sm text-slate-500">
                    Memuat daftar spreadsheet dari Google Drive...
                  </div>
                ) : spreadsheets.length === 0 ? (
                  <div className="p-4 text-sm text-slate-500">
                    Belum ada file Google Sheets ditemukan. Klik tombol di samping kiri untuk membuat baru.
                  </div>
                ) : (
                  spreadsheets.map((file) => {
                    const active = file.id === selectedSpreadsheetId;
                    return (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => onSelectSpreadsheet(file)}
                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          active ? 'bg-teal-50 text-teal-900' : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{file.name}</div>
                          <div className="text-xs text-slate-500 font-mono truncate">
                            {file.id}
                          </div>
                        </div>
                        {active && (
                          <span className="text-xs font-semibold text-teal-700 shrink-0">
                            Terpilih
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {selectedSpreadsheetId && (
                <div className="mt-4 flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Pilih Tab Sheet
                    </label>
                    <select
                      value={selectedTab}
                      onChange={(e) => onSelectTab(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
                    >
                      {tabs.map((t) => (
                        <option key={t.sheetId} value={t.title}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      disabled={syncing || !selectedTab}
                      onClick={onPullFromSheet}
                      className="h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {syncing ? 'Memuat...' : 'Muat dari Sheet'}
                    </button>
                    {selectedSpreadsheetUrl && (
                      <a
                        href={selectedSpreadsheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Buka Sheet</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { EmployeeRecord, createEmptyEmployee } from '../types/employee';
import { uploadEmployeePhotoToDrive } from '../lib/googleWorkspaceApi';

interface EmployeeFormModalProps {
  open: boolean;
  employee: EmployeeRecord | null;
  nextNo: number;
  accessToken: string | null;
  onClose: () => void;
  onSubmit: (data: EmployeeRecord, isEdit: boolean) => void;
}

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  open,
  employee,
  nextNo,
  accessToken,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState<EmployeeRecord>(() => createEmptyEmployee(nextNo));
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (open) {
      setUploadError('');
      setForm(employee ? { ...employee } : createEmptyEmployee(nextNo));
    }
  }, [open, employee, nextNo]);

  if (!open) return null;

  const isEdit = Boolean(employee);

  const setField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const getField = (key: string) => String(form[key] ?? '');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !accessToken) return;
    setUploadingPhoto(true);
    setUploadError('');
    try {
      const uploaded = await uploadEmployeePhotoToDrive(
        accessToken,
        file,
        getField('NAMA')
      );
      setField('linkfoto', uploaded.webViewLink);
    } catch (err: any) {
      setUploadError(err?.message || 'Gagal mengunggah foto ke Google Drive.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!getField('NAMA').trim()) return;
    onSubmit(form, isEdit);
  };

  const inputCls =
    'w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-900/50 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-t-2xl md:rounded-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="form-modal-title" className="text-base font-semibold text-slate-900">
            {isEdit ? `Edit Karyawan: ${getField('NAMA')}` : 'Tambah Karyawan Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form id="employee-editor-form" onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-6">
          <section>
            <h3 className="text-xs font-semibold text-teal-800 pb-2 border-b border-slate-200 mb-3">
              Identitas &amp; Kepegawaian
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  required
                  value={getField('NAMA')}
                  onChange={(e) => setField('NAMA', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  User ID Karyawan
                </label>
                <input
                  value={getField('USER_ID_KARYAWAN')}
                  onChange={(e) => setField('USER_ID_KARYAWAN', e.target.value)}
                  placeholder="Otomatis jika kosong"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ID Fingerspot IO
                </label>
                <input
                  value={getField('ID FINGERSPOT IO')}
                  onChange={(e) => setField('ID FINGERSPOT IO', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  No. KTP
                </label>
                <input
                  value={getField('NO.KTP')}
                  onChange={(e) => setField('NO.KTP', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={getField('JENIS KELAMIN')}
                  onChange={(e) => setField('JENIS KELAMIN', e.target.value)}
                  className={inputCls}
                >
                  <option value="Laki - Laki">Laki - Laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Status Pernikahan
                </label>
                <select
                  value={getField('STATUS PERNIKAHAN')}
                  onChange={(e) => setField('STATUS PERNIKAHAN', e.target.value)}
                  className={inputCls}
                >
                  <option value="BELUM MENIKAH">BELUM MENIKAH</option>
                  <option value="MENIKAH">MENIKAH</option>
                  <option value="DUDA">DUDA</option>
                  <option value="JANDA">JANDA</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kota Kelahiran
                </label>
                <input
                  value={getField('KOTA KELAHIRAN')}
                  onChange={(e) => setField('KOTA KELAHIRAN', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  value={getField('TGL LAHIR')}
                  onChange={(e) => setField('TGL LAHIR', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Pendidikan
                </label>
                <input
                  value={getField('PENDIDIKAN')}
                  onChange={(e) => setField('PENDIDIKAN', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Jenjang Pendidikan
                </label>
                <input
                  value={getField('JENJANG PENDIDIKAN')}
                  onChange={(e) => setField('JENJANG PENDIDIKAN', e.target.value)}
                  placeholder="SMK / D3 / S1 / S2"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Alamat Lengkap
                </label>
                <input
                  value={getField('ALAMAT')}
                  onChange={(e) => setField('ALAMAT', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Jabatan
                </label>
                <input
                  value={getField('JABATAN')}
                  onChange={(e) => setField('JABATAN', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Divisi
                </label>
                <input
                  value={getField('DIVISI')}
                  onChange={(e) => setField('DIVISI', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Golongan (GOL)
                </label>
                <input
                  value={getField('GOL')}
                  onChange={(e) => setField('GOL', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Status Karyawan
                </label>
                <select
                  value={getField('STATUS KARYAWAN')}
                  onChange={(e) => setField('STATUS KARYAWAN', e.target.value)}
                  className={inputCls}
                >
                  <option value="AKTIF">AKTIF</option>
                  <option value="NON AKTIF">NON AKTIF</option>
                  <option value="RESIGN">RESIGN</option>
                  <option value="MAGANG">MAGANG</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Atasan Langsung
                </label>
                <input
                  value={getField('ATASAN LANGSUNG')}
                  onChange={(e) => setField('ATASAN LANGSUNG', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Keahlian
                </label>
                <input
                  value={getField('KEAHLIAN')}
                  onChange={(e) => setField('KEAHLIAN', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-xs font-semibold text-teal-800 pb-2 border-b border-slate-200 mb-3">
              Kontak, Foto Google Drive &amp; Masa Kerja
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  No. HP / WhatsApp
                </label>
                <input
                  value={getField('NO HP')}
                  onChange={(e) => setField('NO HP', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={getField('EMAIL')}
                  onChange={(e) => setField('EMAIL', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tautan Foto Google Drive
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={getField('linkfoto')}
                    onChange={(e) => setField('linkfoto', e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                    className={`${inputCls} flex-1`}
                  />
                  {accessToken && (
                    <label className="inline-flex items-center justify-center gap-2 h-10 px-3.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>{uploadingPhoto ? 'Mengunggah...' : 'Unggah ke Drive'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingPhoto}
                        onChange={handlePhotoUpload}
                      />
                    </label>
                  )}
                </div>
                {uploadError && (
                  <p className="mt-1 text-xs text-red-600">{uploadError}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tanggal Mulai Kerja
                </label>
                <input
                  type="date"
                  value={getField('TGL MULAI KERJA')}
                  onChange={(e) => setField('TGL MULAI KERJA', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Akhir Kontrak / Daftar BPJS
                </label>
                <input
                  type="date"
                  value={getField('TGL AKHIR KONTRAK KERJA / PENDAFTARAN BPJS')}
                  onChange={(e) =>
                    setField('TGL AKHIR KONTRAK KERJA / PENDAFTARAN BPJS', e.target.value)
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tanggal Resign
                </label>
                <input
                  type="date"
                  value={getField('TANGGAL_RESIGN')}
                  onChange={(e) => setField('TANGGAL_RESIGN', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Lama Bekerja Hingga Kini
                </label>
                <input
                  value={getField('LAMA BEKERJA HINGGA KINI')}
                  onChange={(e) => setField('LAMA BEKERJA HINGGA KINI', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-xs font-semibold text-teal-800 pb-2 border-b border-slate-200 mb-3">
              Penggajian, Tunjangan &amp; BPJS TK
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Gaji Dasar
                </label>
                <input
                  value={getField('GAJI DASAR')}
                  onChange={(e) => setField('GAJI DASAR', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Besar Gaji Harian
                </label>
                <input
                  value={getField('BESAR GAJI HARIAN')}
                  onChange={(e) => setField('BESAR GAJI HARIAN', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Gaji Saat Ini
                </label>
                <input
                  value={getField('GAJI SAAT INI')}
                  onChange={(e) => setField('GAJI SAAT INI', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  THR
                </label>
                <input
                  value={getField('THR')}
                  onChange={(e) => setField('THR', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Status Tunjangan BBM
                </label>
                <select
                  value={getField('STATUS TUNJANGAN BBM')}
                  onChange={(e) => setField('STATUS TUNJANGAN BBM', e.target.value)}
                  className={inputCls}
                >
                  <option value="NON AKTIF">NON AKTIF</option>
                  <option value="AKTIF">AKTIF</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tunjangan Makan
                </label>
                <input
                  value={getField('TUNJANGAN MAKAN')}
                  onChange={(e) => setField('TUNJANGAN MAKAN', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Besaran TPD
                </label>
                <input
                  value={getField('BESARAN TPD (TUNJANGAN PERJALANAN DINAS)')}
                  onChange={(e) =>
                    setField('BESARAN TPD (TUNJANGAN PERJALANAN DINAS)', e.target.value)
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  CV BPJS TK
                </label>
                <input
                  value={getField('CV BPJS TK')}
                  onChange={(e) => setField('CV BPJS TK', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nomor BPJS
                </label>
                <input
                  value={getField('NOMOR BPJS')}
                  onChange={(e) => setField('NOMOR BPJS', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tanggal Pendaftaran BPJS TK
                </label>
                <input
                  type="date"
                  value={getField('TGL PENDAFTARAN BPJS TK')}
                  onChange={(e) => setField('TGL PENDAFTARAN BPJS TK', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-xs font-semibold text-teal-800 pb-2 border-b border-slate-200 mb-3">
              Riwayat Karir, Sikap &amp; Kesehatan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Riwayat Karir
                </label>
                <textarea
                  rows={2}
                  value={getField('RIWAYAT KARIR')}
                  onChange={(e) => setField('RIWAYAT KARIR', e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Catatan Sikap
                </label>
                <textarea
                  rows={2}
                  value={getField('CATATAN SIKAP')}
                  onChange={(e) => setField('CATATAN SIKAP', e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Riwayat Kesehatan
                </label>
                <input
                  value={getField('RIWAYAT KESEHATAN')}
                  onChange={(e) => setField('RIWAYAT KESEHATAN', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Status Umroh
                </label>
                <input
                  value={getField('STATUS UMROH')}
                  onChange={(e) => setField('STATUS UMROH', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </section>
        </form>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="employee-editor-form"
            className="h-10 px-5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 cursor-pointer"
          >
            Simpan Data
          </button>
        </div>
      </div>
    </div>
  );
};

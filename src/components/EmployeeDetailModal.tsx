import React from 'react';
import { ExternalLink, Pencil, Trash2, X } from 'lucide-react';
import { EmployeeRecord } from '../types/employee';
import { EmployeeAvatar } from './EmployeeAvatar';

interface EmployeeDetailModalProps {
  employee: EmployeeRecord | null;
  accessToken: string | null;
  onClose: () => void;
  onEdit: (emp: EmployeeRecord) => void;
  onDelete: (emp: EmployeeRecord) => void;
}

export const EmployeeDetailModal: React.FC<EmployeeDetailModalProps> = ({
  employee,
  accessToken,
  onClose,
  onEdit,
  onDelete,
}) => {
  if (!employee) return null;

  const val = (key: string) => {
    const v = employee[key];
    return v !== undefined && String(v).trim() !== '' ? String(v) : '-';
  };

  const sections: Array<{ title: string; items: Array<[string, string]> }> = [
    {
      title: 'Identitas Pribadi & Pendidikan',
      items: [
        ['No. Urut', val('NO')],
        ['User ID Karyawan', val('USER_ID_KARYAWAN')],
        ['ID Fingerspot IO', val('ID FINGERSPOT IO')],
        ['No. KTP', val('NO.KTP')],
        ['Jenis Kelamin', val('JENIS KELAMIN')],
        [
          'Tempat, Tanggal Lahir',
          [employee['KOTA KELAHIRAN'], employee['TGL LAHIR']]
            .filter(Boolean)
            .join(', ') || '-',
        ],
        ['Usia Sekarang', val('USIA SEKARANG')],
        ['Status Pernikahan', val('STATUS PERNIKAHAN')],
        ['Pendidikan', val('PENDIDIKAN')],
        ['Jenjang Pendidikan', val('JENJANG PENDIDIKAN')],
        ['Alamat Lengkap', val('ALAMAT')],
        ['No. HP / WhatsApp', val('NO HP')],
        ['Email', val('EMAIL')],
      ],
    },
    {
      title: 'Kepegawaian & Masa Kerja',
      items: [
        ['Jabatan', val('JABATAN')],
        ['Divisi', val('DIVISI')],
        ['Golongan (GOL)', val('GOL')],
        ['Status Karyawan', val('STATUS KARYAWAN')],
        ['Keahlian', val('KEAHLIAN')],
        ['Atasan Langsung', val('ATASAN LANGSUNG')],
        ['Tanggal Mulai Kerja', val('TGL MULAI KERJA')],
        [
          'Akhir Kontrak / Daftar BPJS',
          val('TGL AKHIR KONTRAK KERJA / PENDAFTARAN BPJS'),
        ],
        ['Tanggal Resign', val('TANGGAL_RESIGN')],
        ['Lama Bekerja Hingga Kini', val('LAMA BEKERJA HINGGA KINI')],
        ['Bobot Lama Kerja', val('BOBOT LAMA KERJA')],
      ],
    },
    {
      title: 'Penggajian & Tunjangan',
      items: [
        ['Gaji Dasar', val('GAJI DASAR')],
        ['Besar Gaji Harian', val('BESAR GAJI HARIAN')],
        ['Gaji Saat Ini', val('GAJI SAAT INI')],
        ['THR', val('THR')],
        ['Status Tunjangan BBM', val('STATUS TUNJANGAN BBM')],
        ['Tunjangan BBM', val('TUNJANGAN BBM')],
        ['Tunjangan Makan', val('TUNJANGAN MAKAN')],
        ['Besaran TPD', val('BESARAN TPD (TUNJANGAN PERJALANAN DINAS)')],
        ['Penyesuaian Lokasi Dinas', val('TUNJANGAN PENYESUAIAN LOKASI DINAS')],
        ['Tunjangan Sertifikasi Jalan', val('TUNJANGAN SERTIFIKASI JALAN')],
        ['Tunjangan Sertifikasi Gedung', val('TUNJANGAN SERTIFIKASI GEDUNG')],
        ['Tunjangan Sertifikasi Keairan', val('TUNJANGAN SERTIFIKASI KEAIRAN')],
        ['UMR Kabupaten Malang', val('UMR KABUPATEN MALANG')],
        ['Simulasi Realisasi 75%', val('SIMULASI REALISASI SALARY 75%')],
        ['Simulasi Tunjangan', val('SIMULASI TUNJANGAN')],
      ],
    },
    {
      title: 'BPJS Ketenagakerjaan, Karir & Catatan',
      items: [
        ['Tunjangan BPJSTK', val('TUNJANGAN BPJSTK')],
        ['CV BPJS TK', val('CV BPJS TK')],
        ['Nomor BPJS', val('NOMOR BPJS')],
        ['Tanggal Pendaftaran BPJS TK', val('TGL PENDAFTARAN BPJS TK')],
        ['Pembiayaan', val('PEMBIAYAAN')],
        ['Riwayat Karir', val('RIWAYAT KARIR')],
        ['Catatan Sikap', val('CATATAN SIKAP')],
        ['Riwayat Kesehatan', val('RIWAYAT KESEHATAN')],
        ['Status Umroh', val('STATUS UMROH')],
      ],
    },
  ];

  const isAktif = String(employee['STATUS KARYAWAN'] || '').toUpperCase() === 'AKTIF';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-900/50 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-t-2xl md:rounded-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2
            id="detail-modal-title"
            className="text-base font-semibold text-slate-900 truncate"
          >
            Profil Lengkap Karyawan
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

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-200">
            <EmployeeAvatar
              name={val('NAMA')}
              linkfoto={String(employee.linkfoto || '')}
              accessToken={accessToken}
              sizeClass="w-20 h-20 text-xl"
            />
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-slate-900 truncate">
                {val('NAMA')}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                <span>{val('JABATAN')}</span>
                <span aria-hidden="true">·</span>
                <span>{val('DIVISI')}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-500">
                <span>ID {val('USER_ID_KARYAWAN')}</span>
                <span aria-hidden="true">·</span>
                <span>Golongan {val('GOL')}</span>
                <span aria-hidden="true">·</span>
                <span className={isAktif ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                  {val('STATUS KARYAWAN')}
                </span>
              </div>
            </div>
            {employee.linkfoto && (
              <a
                href={String(employee.linkfoto)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka Foto Drive</span>
              </a>
            )}
          </div>

          {sections.map((section) => (
            <section key={section.title}>
              <h4 className="text-xs font-semibold text-teal-800 pb-2 border-b border-slate-200 mb-3">
                {section.title}
              </h4>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {section.items.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-slate-900 break-words tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onDelete(employee)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-red-200 bg-white text-red-700 text-sm font-medium hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hapus Data</span>
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => onEdit(employee)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit Karyawan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

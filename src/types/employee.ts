export const MASTER_HEADERS: string[] = [
  'NO',
  'NAMA',
  'USER_ID_KARYAWAN',
  'ID FINGERSPOT IO',
  'NO.KTP',
  'JENIS KELAMIN',
  'KOTA KELAHIRAN',
  'TGL LAHIR',
  'USIA SEKARANG',
  'STATUS PERNIKAHAN',
  'PENDIDIKAN',
  'JENJANG PENDIDIKAN',
  'ALAMAT',
  'JABATAN',
  'DIVISI',
  'KEAHLIAN',
  'GOL',
  'STATUS KARYAWAN',
  'linkfoto',
  'NO HP',
  'EMAIL',
  'LINK_APLIKASI_PORTAL',
  'TGL MULAI KERJA',
  'TGL AKHIR KONTRAK KERJA / PENDAFTARAN BPJS',
  'TANGGAL_RESIGN',
  'LAMA BEKERJA HINGGA KINI',
  'BOBOT LAMA KERJA',
  'GAJI DASAR',
  'BESAR GAJI HARIAN',
  'GAJI SAAT INI',
  'THR',
  'STATUS TUNJANGAN BBM',
  'TUNJANGAN BBM',
  'TUNJANGAN MAKAN',
  'BESARAN TPD (TUNJANGAN PERJALANAN DINAS)',
  'TUNJANGAN PENYESUAIAN LOKASI DINAS',
  'TUNJANGAN SERTIFIKASI JALAN',
  'TUNJANGAN SERTIFIKASI GEDUNG',
  'TUNJANGAN SERTIFIKASI KEAIRAN',
  'TUNJANGAN BPJSTK',
  'CV BPJS TK',
  'NOMOR BPJS',
  'TGL PENDAFTARAN BPJS TK',
  'PASSWORD',
  'PEMBIAYAAN',
  'RIWAYAT KARIR',
  'CATATAN SIKAP',
  'RIWAYAT KESEHATAN',
  'STATUS UMROH',
  'ATASAN LANGSUNG',
  '',
  'UMR KABUPATEN MALANG',
  'SIMULASI REALISASI SALARY 75%',
  'SIMULASI TUNJANGAN'
];

export interface EmployeeRecord {
  _rowIndex?: number;
  [key: string]: string | number | undefined;
}

export function createEmptyEmployee(nextNo: number): EmployeeRecord {
  const emp: EmployeeRecord = {};
  MASTER_HEADERS.forEach((h, idx) => {
    const key = h === '' ? `__COL_${idx + 1}` : h;
    emp[key] = '';
  });
  emp['NO'] = String(nextNo);
  emp['JENIS KELAMIN'] = 'Laki - Laki';
  emp['STATUS PERNIKAHAN'] = 'BELUM MENIKAH';
  emp['STATUS KARYAWAN'] = 'AKTIF';
  emp['STATUS TUNJANGAN BBM'] = 'NON AKTIF';
  emp['GAJI DASAR'] = 'Rp 3.000.000';
  emp['BESAR GAJI HARIAN'] = 'Rp 75.000';
  emp['TUNJANGAN BBM'] = 'Rp 0';
  emp['TUNJANGAN MAKAN'] = 'Rp 0';
  emp['BESARAN TPD (TUNJANGAN PERJALANAN DINAS)'] = 'Rp 150.000';
  emp['RIWAYAT KESEHATAN'] = 'SEHAT';
  emp['UMR KABUPATEN MALANG'] = 'Rp3.802.862';
  emp['SIMULASI REALISASI SALARY 75%'] = 'Rp2.852.147';
  emp['SIMULASI TUNJANGAN'] = 'Rp950.716';
  return emp;
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(current);
        current = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(current);
        rows.push(row);
        row = [];
        current = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(current);
        rows.push(row);
        row = [];
        current = '';
      } else {
        current += ch;
      }
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }

  return rows;
}

export function mapMatrixToEmployees(matrix: string[][]): {
  headers: string[];
  employees: EmployeeRecord[];
} {
  if (!matrix || matrix.length === 0) {
    return { headers: MASTER_HEADERS, employees: [] };
  }

  const rawHeaders = matrix[0];
  const headers = rawHeaders.map((h, idx) => {
    const clean = String(h || '').trim();
    return clean === '' ? `__COL_${idx + 1}` : clean;
  });

  const employees: EmployeeRecord[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const cells = matrix[r];
    if (!cells || cells.every((c) => String(c || '').trim() === '')) continue;

    const record: EmployeeRecord = { _rowIndex: r + 1 };
    for (let c = 0; c < headers.length; c++) {
      record[headers[c]] = cells[c] !== undefined ? String(cells[c]) : '';
    }
    employees.push(record);
  }

  return { headers, employees };
}

export function parseRupiah(value: unknown): number {
  if (typeof value === 'number') return value;
  const digits = String(value || '').replace(/[^0-9]/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

export function formatRupiah(amount: number): string {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

export function extractDriveFileId(rawUrl: unknown): string | null {
  const s = String(rawUrl || '').trim();
  if (!s) return null;
  const match1 = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match1?.[1]) return match1[1];
  const match2 = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (match2?.[1]) return match2[1];
  return null;
}

export function getDriveThumbnailUrl(rawUrl: unknown): string {
  const id = extractDriveFileId(rawUrl);
  if (id) {
    return `https://drive.google.com/thumbnail?id=${id}&sz=w300`;
  }
  return String(rawUrl || '').trim();
}

export function getInitials(name: unknown): string {
  const parts = String(name || '?')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

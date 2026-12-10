import {
  EmployeeRecord,
  MASTER_HEADERS,
  mapMatrixToEmployees,
} from '../types/employee';

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetTabInfo {
  sheetId: number;
  title: string;
}

export async function listUserSpreadsheets(
  accessToken: string
): Promise<DriveSpreadsheetFile[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=modifiedTime desc&pageSize=30`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal memuat daftar Google Sheets dari Drive (${res.status}).`);
  }
  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

export async function fetchDriveImageBlobUrl(
  accessToken: string,
  fileId: string
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function uploadEmployeePhotoToDrive(
  accessToken: string,
  file: File,
  employeeName: string
): Promise<{ id: string; webViewLink: string }> {
  const safeName = (employeeName || 'karyawan').replace(/[^a-zA-Z0-9_-]/g, '_');
  const metadata = {
    name: `FOTO_${safeName}_${Date.now()}_${file.name}`,
    mimeType: file.type || 'image/jpeg',
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', file);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );

  if (!res.ok) {
    throw new Error(`Gagal mengunggah foto ke Google Drive (${res.status}).`);
  }
  const created = await res.json();
  return {
    id: created.id,
    webViewLink:
      created.webViewLink ||
      `https://drive.google.com/file/d/${created.id}/view?usp=drive_link`,
  };
}

export async function getSpreadsheetTabs(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; spreadsheetUrl: string; tabs: SheetTabInfo[] }> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=properties.title,spreadsheetUrl,sheets.properties(sheetId,title)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal membaca metadata Google Sheets (${res.status}).`);
  }
  const data = await res.json();
  const tabs: SheetTabInfo[] = (data.sheets || []).map((s: any) => ({
    sheetId: s.properties.sheetId,
    title: s.properties.title,
  }));
  return {
    title: data.properties?.title || 'Spreadsheet Induk',
    spreadsheetUrl:
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    tabs,
  };
}

function escapeSheetTitle(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

export async function readEmployeesFromSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<{ headers: string[]; employees: EmployeeRecord[] }> {
  const range = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1:BZ`);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}?valueRenderOption=FORMATTED_VALUE`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal membaca isi sheet "${sheetTitle}" (${res.status}).`);
  }
  const data = await res.json();
  const matrix: string[][] = Array.isArray(data.values) ? data.values : [];
  return mapMatrixToEmployees(matrix);
}

export async function createMasterSpreadsheet(
  accessToken: string,
  title: string,
  employees: EmployeeRecord[],
  headers: string[] = MASTER_HEADERS
): Promise<{
  spreadsheetId: string;
  spreadsheetUrl: string;
  sheetTitle: string;
  sheetId: number;
}> {
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title, locale: 'id_ID' },
      sheets: [
        {
          properties: {
            title: 'DATA_KARYAWAN',
            gridProperties: { frozenRowCount: 1, frozenColumnCount: 2 },
          },
        },
      ],
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Gagal membuat Google Sheets baru (${createRes.status}).`);
  }

  const created = await createRes.json();
  const spreadsheetId: string = created.spreadsheetId;
  const spreadsheetUrl: string = created.spreadsheetUrl;
  const sheetId: number = created.sheets?.[0]?.properties?.sheetId ?? 0;
  const sheetTitle = 'DATA_KARYAWAN';

  const normalizedHeaders = headers.map((h) => (h.startsWith('__COL_') ? '' : h));
  const values: string[][] = [
    normalizedHeaders,
    ...employees.map((emp) =>
      headers.map((h, idx) => {
        const key = h === '' ? `__COL_${idx + 1}` : h;
        return String(emp[key] ?? '');
      })
    ),
  ];

  const range = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1`);
  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
    }
  );

  if (!updateRes.ok) {
    throw new Error(`Spreadsheet dibuat, namun gagal menulis baris awal (${updateRes.status}).`);
  }

  return { spreadsheetId, spreadsheetUrl, sheetTitle, sheetId };
}

function toRowValues(headers: string[], emp: EmployeeRecord): string[] {
  return headers.map((h, idx) => {
    const key = h === '' ? `__COL_${idx + 1}` : h;
    return String(emp[key] ?? '');
  });
}

export async function appendEmployeeToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  headers: string[],
  emp: EmployeeRecord
): Promise<void> {
  const range = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1`);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [toRowValues(headers, emp)] }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal menambahkan baris ke Google Sheets (${res.status}).`);
  }
}

export async function updateEmployeeRowInSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  headers: string[],
  rowIndex: number,
  emp: EmployeeRecord
): Promise<void> {
  const range = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A${rowIndex}`);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [toRowValues(headers, emp)] }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal memperbarui baris ${rowIndex} di Google Sheets (${res.status}).`);
  }
}

export async function deleteEmployeeRowInSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetId: number,
  rowIndex: number
): Promise<void> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowIndex - 1,
                endIndex: rowIndex,
              },
            },
          },
        ],
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal menghapus baris ${rowIndex} di Google Sheets (${res.status}).`);
  }
}

/**
 * ============================================================================
 * BACKEND GOOGLE APPS SCRIPT — DATABASE KARYAWAN (PWA + SPREADSHEET INDUK)
 * ============================================================================
 * Panduan Pemasangan:
 * 1. Buka Google Sheets Induk Anda (atau buat Google Sheets baru), lalu klik:
 *    Ekstensi (Extensions) -> Apps Script.
 * 2. Hapus seluruh isi Code.gs bawaan dan tempel seluruh kode ini.
 * 3. Simpan proyek, pilih fungsi `setup` di toolbar atas, lalu klik "Jalankan"
 *    (Run) SATU KALI untuk inisialisasi sheet & header kolom.
 * 4. Klik "Terapkan" (Deploy) -> "Deployment baru" (New deployment):
 *    - Jenis: Aplikasi web (Web app)
 *    - Jalankan sebagai (Execute as): Saya (Me)
 *    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
 * 5. Salin URL `/exec` hasil deploy dan tempel ke konstanta `API` di index.html.
 *
 * Catatan Sinkronisasi Dua Arah:
 * Data dapat diedit langsung melalui Spreadsheet Induk secara manual maupun
 * melalui aplikasi PWA. Script ini membaca baris header secara dinamis dan
 * menjaga formula sel Spreadsheet Induk agar tidak tertimpa saat edit via web.
 * ============================================================================
 */

const NAMA_SHEET_DATA = 'DATA_KARYAWAN';
const NAMA_SHEET_LOG = 'LOG_AKTIVITAS';
const PROP_SPREADSHEET_ID = 'MASTER_SPREADSHEET_ID';

const HEADER_INDUK = [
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

/**
 * Jalankan fungsi setup() SATU KALI dari editor Apps Script.
 * Fungsi ini menyiapkan Spreadsheet Induk, header 54 kolom, format dasar,
 * dan sheet log perubahan tanpa menghapus data yang sudah ada.
 */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    var savedId = props.getProperty(PROP_SPREADSHEET_ID);
    if (savedId) {
      try {
        ss = SpreadsheetApp.openById(savedId);
      } catch (err) {
        ss = null;
      }
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create('MASTER_DB_KARYAWAN');
  }

  props.setProperty(PROP_SPREADSHEET_ID, ss.getId());

  var sheet = ss.getSheetByName(NAMA_SHEET_DATA);
  if (!sheet) {
    var firstSheet = ss.getSheets()[0];
    if (firstSheet && firstSheet.getLastRow() === 0) {
      firstSheet.setName(NAMA_SHEET_DATA);
      sheet = firstSheet;
    } else {
      sheet = ss.insertSheet(NAMA_SHEET_DATA);
    }
  }

  // Isi header hanya jika baris 1 masih kosong agar tidak menimpa struktur manual
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADER_INDUK.length).setValues([HEADER_INDUK]);
    var headerRange = sheet.getRange(1, 1, 1, HEADER_INDUK.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0F766E');
    headerRange.setFontColor('#FFFFFF');
    headerRange.setVerticalAlignment('middle');
    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(2);
  }

  var logSheet = ss.getSheetByName(NAMA_SHEET_LOG);
  if (!logSheet) {
    logSheet = ss.insertSheet(NAMA_SHEET_LOG);
    logSheet.appendRow(['WAKTU', 'AKSI', 'USER_ID_KARYAWAN', 'NAMA', 'RINGKASAN']);
    logSheet.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#1E293B').setFontColor('#FFFFFF');
    logSheet.setFrozenRows(1);
  }

  Logger.log('Setup selesai. ID Spreadsheet: ' + ss.getId());
  Logger.log('URL Spreadsheet: ' + ss.getUrl());

  return {
    ok: true,
    pesan: 'Inisialisasi Spreadsheet Induk berhasil.',
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl()
  };
}

/**
 * Menambahkan menu kustom pada Google Sheets agar admin mudah mengecek URL/Setup.
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('Database Karyawan')
      .addItem('Jalankan Setup Awal', 'setup')
      .addToUi();
  } catch (e) {
    // Abaikan jika dipanggil di luar konteks UI Spreadsheet
  }
}

/**
 * Mengambil referensi Spreadsheet Induk secara aman.
 */
function getMasterSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;

  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty(PROP_SPREADSHEET_ID);
  if (savedId) {
    return SpreadsheetApp.openById(savedId);
  }

  var hasil = setup();
  return SpreadsheetApp.openById(hasil.spreadsheetId);
}

/**
 * Handler GET untuk pengecekan status Web App di browser.
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'status';
  if (action === 'list') {
    return jsonResponse_(handleList_());
  }
  return jsonResponse_({
    ok: true,
    pesan: 'Layanan Web App Database Karyawan aktif.',
    waktu: new Date().toISOString()
  });
}

/**
 * Handler POST utama (Content-Type: text/plain dengan body JSON agar tanpa preflight CORS).
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (lockErr) {
    return jsonResponse_({
      ok: false,
      pesan: 'Server sedang sibuk memproses perubahan lain. Silakan coba lagi.'
    });
  }

  try {
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(rawBody);
    var action = String(payload.action || 'list').toLowerCase();

    var result;
    if (action === 'list') {
      result = handleList_();
    } else if (action === 'get') {
      result = handleGet_(payload);
    } else if (action === 'create') {
      result = handleCreate_(payload.data || payload);
    } else if (action === 'update') {
      result = handleUpdate_(payload);
    } else if (action === 'delete') {
      result = handleDelete_(payload);
    } else if (action === 'setup') {
      result = setup();
    } else {
      result = { ok: false, pesan: 'Aksi tidak dikenali: ' + action };
    }

    return jsonResponse_(result);
  } catch (err) {
    return jsonResponse_({
      ok: false,
      pesan: 'Terjadi kesalahan pada server: ' + (err && err.message ? err.message : String(err))
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Membaca seluruh baris karyawan dari Spreadsheet Induk.
 */
function handleList_() {
  var ss = getMasterSpreadsheet_();
  var sheet = ss.getSheetByName(NAMA_SHEET_DATA) || ss.getSheets()[0];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();

  if (lastRow === 0 || lastCol === 0) {
    return {
      ok: true,
      headers: HEADER_INDUK,
      data: [],
      spreadsheetUrl: ss.getUrl(),
      updatedAt: new Date().toISOString()
    };
  }

  var values = sheet.getRange(1, 1, lastRow, lastCol).getDisplayValues();
  var headers = values[0].map(function (h, idx) {
    var clean = String(h || '').trim();
    return clean === '' ? '__COL_' + (idx + 1) : clean;
  });

  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var rowArr = values[r];
    var isBlank = rowArr.every(function (cell) {
      return String(cell || '').trim() === '';
    });
    if (isBlank) continue;

    var obj = { _rowIndex: r + 1 };
    for (var c = 0; c < headers.length; c++) {
      obj[headers[c]] = rowArr[c] !== undefined ? String(rowArr[c]) : '';
    }
    rows.push(obj);
  }

  return {
    ok: true,
    headers: headers,
    data: rows,
    total: rows.length,
    spreadsheetUrl: ss.getUrl(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Mengambil detail satu karyawan berdasarkan USER_ID_KARYAWAN atau _rowIndex.
 */
function handleGet_(payload) {
  var listResult = handleList_();
  var targetId = String(payload.id || payload.USER_ID_KARYAWAN || '').trim();
  var targetRow = Number(payload._rowIndex || 0);

  var found = null;
  for (var i = 0; i < listResult.data.length; i++) {
    var item = listResult.data[i];
    if (targetId && String(item.USER_ID_KARYAWAN || '').trim() === targetId) {
      found = item;
      break;
    }
    if (targetRow && item._rowIndex === targetRow) {
      found = item;
      break;
    }
  }

  if (!found) {
    return { ok: false, pesan: 'Data karyawan tidak ditemukan.' };
  }
  return { ok: true, data: found };
}

/**
 * Menambahkan baris karyawan baru ke Spreadsheet Induk.
 */
function handleCreate_(data) {
  if (!data || !String(data.NAMA || '').trim()) {
    return { ok: false, pesan: 'Nama karyawan wajib diisi.' };
  }

  var ss = getMasterSpreadsheet_();
  var sheet = ss.getSheetByName(NAMA_SHEET_DATA) || ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    setup();
  }

  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function (h, idx) {
    var clean = String(h || '').trim();
    return clean === '' ? '__COL_' + (idx + 1) : clean;
  });

  var userId = String(data.USER_ID_KARYAWAN || '').trim();
  if (!userId) {
    userId = generateUserId_(data.NAMA, sheet);
    data.USER_ID_KARYAWAN = userId;
  } else {
    // Cek duplikasi USER_ID_KARYAWAN
    var existingRow = findRowIndex_(sheet, headers, userId, 0);
    if (existingRow > 0) {
      return { ok: false, pesan: 'USER_ID_KARYAWAN "' + userId + '" sudah terdaftar.' };
    }
  }

  if (!data.NO || String(data.NO).trim() === '') {
    data.NO = String(Math.max(1, sheet.getLastRow()));
  }

  var newRow = headers.map(function (h) {
    return data[h] !== undefined && data[h] !== null ? String(data[h]) : '';
  });

  sheet.appendRow(newRow);
  var newRowIndex = sheet.getLastRow();
  tulisLog_(ss, 'TAMBAH', userId, data.NAMA, 'Tambah karyawan baris ' + newRowIndex);

  return {
    ok: true,
    pesan: 'Karyawan "' + data.NAMA + '" berhasil ditambahkan.',
    USER_ID_KARYAWAN: userId,
    _rowIndex: newRowIndex
  };
}

/**
 * Memperbarui data karyawan pada Spreadsheet Induk tanpa merusak formula sel.
 */
function handleUpdate_(payload) {
  var data = payload.data || payload;
  var targetId = String(payload.id || payload.originalId || data.USER_ID_KARYAWAN || '').trim();
  var targetRow = Number(payload._rowIndex || data._rowIndex || 0);

  var ss = getMasterSpreadsheet_();
  var sheet = ss.getSheetByName(NAMA_SHEET_DATA) || ss.getSheets()[0];
  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function (h, idx) {
    var clean = String(h || '').trim();
    return clean === '' ? '__COL_' + (idx + 1) : clean;
  });

  var rowIndex = findRowIndex_(sheet, headers, targetId, targetRow);
  if (rowIndex < 2) {
    return { ok: false, pesan: 'Baris karyawan tidak ditemukan di Spreadsheet Induk.' };
  }

  var range = sheet.getRange(rowIndex, 1, 1, lastCol);
  var currentValues = range.getValues()[0];
  var currentFormulas = range.getFormulas()[0];
  var displayValues = range.getDisplayValues()[0];

  for (var c = 0; c < headers.length; c++) {
    var key = headers[c];
    if (key.indexOf('__COL_') === 0) continue;
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      var incoming = data[key] === null || data[key] === undefined ? '' : String(data[key]);
      // Pertahankan formula asli di Spreadsheet Induk jika nilai tampilannya tidak berubah
      if (currentFormulas[c] && incoming === String(displayValues[c])) {
        continue;
      }
      currentValues[c] = incoming;
    }
  }

  range.setValues([currentValues]);
  tulisLog_(ss, 'UBAH', String(data.USER_ID_KARYAWAN || targetId), String(data.NAMA || ''), 'Perbarui baris ' + rowIndex);

  return {
    ok: true,
    pesan: 'Perubahan data karyawan berhasil disimpan ke Spreadsheet Induk.',
    _rowIndex: rowIndex
  };
}

/**
 * Menghapus baris karyawan dari Spreadsheet Induk.
 */
function handleDelete_(payload) {
  var targetId = String(payload.id || payload.USER_ID_KARYAWAN || '').trim();
  var targetRow = Number(payload._rowIndex || 0);

  var ss = getMasterSpreadsheet_();
  var sheet = ss.getSheetByName(NAMA_SHEET_DATA) || ss.getSheets()[0];
  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function (h, idx) {
    var clean = String(h || '').trim();
    return clean === '' ? '__COL_' + (idx + 1) : clean;
  });

  var rowIndex = findRowIndex_(sheet, headers, targetId, targetRow);
  if (rowIndex < 2) {
    return { ok: false, pesan: 'Baris karyawan yang akan dihapus tidak ditemukan.' };
  }

  var namaIdx = headers.indexOf('NAMA');
  var namaHapus = namaIdx >= 0 ? sheet.getRange(rowIndex, namaIdx + 1).getDisplayValue() : targetId;

  sheet.deleteRow(rowIndex);
  tulisLog_(ss, 'HAPUS', targetId, namaHapus, 'Hapus baris ' + rowIndex);

  return {
    ok: true,
    pesan: 'Data karyawan "' + namaHapus + '" berhasil dihapus.'
  };
}

/**
 * Mencari nomor baris (1-indexed) berdasarkan USER_ID_KARYAWAN atau fallback _rowIndex.
 */
function findRowIndex_(sheet, headers, userId, fallbackRow) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;

  var idCol = headers.indexOf('USER_ID_KARYAWAN');
  if (userId && idCol >= 0) {
    var idValues = sheet.getRange(2, idCol + 1, lastRow - 1, 1).getDisplayValues();
    for (var i = 0; i < idValues.length; i++) {
      if (String(idValues[i][0] || '').trim() === userId) {
        return i + 2;
      }
    }
  }

  if (fallbackRow >= 2 && fallbackRow <= lastRow) {
    return fallbackRow;
  }
  return -1;
}

/**
 * Membuat USER_ID_KARYAWAN otomatis jika belum diisi.
 */
function generateUserId_(nama, sheet) {
  var prefix = String(nama || 'USR')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 3);
  while (prefix.length < 3) prefix += '_';
  var num = sheet.getLastRow() + 1;
  return prefix + num;
}

/**
 * Mencatat log perubahan ke sheet LOG_AKTIVITAS.
 */
function tulisLog_(ss, aksi, userId, nama, ringkasan) {
  try {
    var logSheet = ss.getSheetByName(NAMA_SHEET_LOG);
    if (!logSheet) return;
    logSheet.appendRow([new Date(), aksi, userId || '-', nama || '-', ringkasan || '']);
  } catch (e) {
    // Abaikan kegagalan log agar tidak mengganggu operasi utama
  }
}

/**
 * Membentuk respons JSON standar untuk Apps Script Web App.
 */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

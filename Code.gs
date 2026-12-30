/**
 * BACKEND API GOOGLE APPS SCRIPT - SISTEM PENGAJUAN CUTI
 * DINAS KESEHATAN KOTA TANGERANG SELATAN
 * Simpan kode ini di Google Sheet -> Extensions -> Apps Script -> Code.gs
 */

const SHEET_NAMES = {
  CUTI: 'pengajuancuti',
  PEGAWAI: 'masterpegawai',
  REKAP: 'masterdatarekap',
  USER: 'User',
  USER_SEKRETARIAT: 'PengajuanUnit-Sekretariat',
  USER_P2P: 'PengajuanUnit-P2P',
  USER_YANKES: 'PengajuanUnit-Yankes',
  USER_KESMAS: 'PengajuanUnit-Kesmas',
  USER_SDK: 'PengajuanUnit-SDK'
};

// Daftar 35 Puskesmas yang dibuatkan Sheet PengajuanUnit khusus
const PUSKESMAS_LIST = [
  'Pamulang',
  'Pamulang Timur',
  'Pondok Cabe Ilir',
  'Pondok Benda',
  'Benda Baru',
  'Bambu Apus',
  'Kedaung',
  'Ciputat',
  'Situ Gintung',
  'Jombang',
  'Kampung Sawah',
  'Sawah Baru',
  'Ciputat Timur',
  'Pondok Ranji',
  'Pisangan',
  'Cireundeu',
  'Rengas',
  'Pondok Jagung',
  'Lengkong Karya',
  'Paku Alam',
  'Pondok Aren',
  'Pondok Pucung',
  'Pondok Betung',
  'Jurang Mangu',
  'Parigi',
  'Pondok Kacang Timur',
  'Serpong I',
  'Serpong II',
  'Rawabuntu',
  'Lengkong Wetan',
  'Setu',
  'Bakti Jaya',
  'Keranggan',
  'Ciater',
  'Villa Melati Mas'
];

// Daftar UPTD Khusus & Rumah Sakit Daerah
const UPTD_RSUD_LIST = [
  { sheet: 'PengajuanUnit-Farmasi', unit: 'Instalasi Farmasi', slug: 'farmasi' },
  { sheet: 'PengajuanUnit-Labkesda', unit: 'Labkesda', slug: 'labkesda' },
  { sheet: 'PengajuanUnit-RSUDSerut', unit: 'RSUD Serpong Utara', slug: 'rsudserut' },
  { sheet: 'PengajuanUnit-RSUDPondokAren', unit: 'RSUD Pondok Aren', slug: 'rsudpondokaren' },
  { sheet: 'PengajuanUnit-RSUTangsel', unit: 'RSUD Tangsel', slug: 'rsutangsel' }
];

// Daftarkan nama sheet untuk setiap puskesmas (PengajuanUnit-<Nama Puskesmas>)
PUSKESMAS_LIST.forEach(pkm => {
  const key = 'USER_PKM_' + pkm.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  SHEET_NAMES[key] = 'PengajuanUnit-' + pkm;
});

// Daftarkan nama sheet untuk Farmasi, Labkesda, dan RSUD
UPTD_RSUD_LIST.forEach(item => {
  const key = 'USER_' + item.slug.toUpperCase();
  SHEET_NAMES[key] = item.sheet;
});

const USER_UNIT_SHEETS = [
  'User',
  'PengajuanUnit-Sekretariat',
  'PengajuanUnit-P2P',
  'PengajuanUnit-Yankes',
  'PengajuanUnit-Kesmas',
  'PengajuanUnit-SDK',
  ...UPTD_RSUD_LIST.map(item => item.sheet),
  ...PUSKESMAS_LIST.map(pkm => 'PengajuanUnit-' + pkm)
];

// Header standar untuk masing-masing sheet
const DEFAULT_USER_HEADERS = ['Nama Pegawai', 'Unit Kerja', 'Pasword', 'idlogin'];

const SHEET_HEADERS = {
  CUTI: [
    'id_pengajuan', 'tanggal_surat', 'nomor_surat', 'status_kepegawaian', 'nip', 'nama', 'jabatan', 'pangkat_gol',
    'jenis_cuti', 'tanggal_mulai', 'tanggal_selesai', 'lama_cuti',
    'alasan_cuti', 'alamat_cuti', 'status_pengajuan', 'catatan_atasan',
    'is_deleted', 'created_at', 'updated_at',
    'masa_kerja', 'unit_kerja', 'telp', 'sisa_cuti_tahunan',
    'jenis_pejabat', 'atasan_nama', 'atasan_nip', 'pejabat_nama', 'pejabat_nip',
    'created_by', 'role_penginput',
    'sisa_n2', 'sisa_n1', 'sisa_n', 'tembusan', 'atasan_jabatan', 'wa_atasan', 'ttd_pengusul'
  ],
  PEGAWAI: ['NIP', 'Nama', 'Jabatan', 'Pangkat', 'Masa Kerja', 'Unit Kerja', 'Telp', 'Atasan Nama', 'Atasan NIP', 'Status'],
  REKAP: ['NIP', 'Nama', 'Unit Kerja', 'Jatah Cuti', 'N-2', 'N-1', 'N', 'Sisa Cuti Saat Ini', 'updated_at', 'updated_by'],
  USER: DEFAULT_USER_HEADERS
};

// Semua sheet PengajuanUnit-* (Bidang, UPTD/RSUD, & 35 Puskesmas) menggunakan tabel & kolom yang SAMA PERSIS dengan sheet pengajuancuti
['USER_SEKRETARIAT', 'USER_P2P', 'USER_YANKES', 'USER_KESMAS', 'USER_SDK'].forEach(key => {
  SHEET_HEADERS[key] = SHEET_HEADERS.CUTI;
});
PUSKESMAS_LIST.forEach(pkm => {
  const key = 'USER_PKM_' + pkm.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  SHEET_HEADERS[key] = SHEET_HEADERS.CUTI;
});
UPTD_RSUD_LIST.forEach(item => {
  const key = 'USER_' + item.slug.toUpperCase();
  SHEET_HEADERS[key] = SHEET_HEADERS.CUTI;
});

/**
 * Helper daftar akun default seluruh Unit Kerja, Bidang, UPTD/RSUD, dan 35 Puskesmas untuk sheet 'User'
 */
function getDefaultUserAccounts() {
  const list = [
    ['', 'DInkes', '123', 'DINKES-SUPER'],
    ['', 'Sekretariat', '1234', 'Sekret-Admin'],
    ['Rudy, S.Sos.I', 'Sekretariat', '123', 'rudy-User'],
    ['', 'P2P', '12345', 'P2P-Admin'],
    ['Staff P2P', 'P2P', '123', 'p2p-User'],
    ['', 'Yankes', '1234', 'Yankes-Admin'],
    ['Staff Yankes', 'Yankes', '123', 'yankes-User'],
    ['', 'Kesmas', '1234', 'Kesmas-Admin'],
    ['Staff Kesmas', 'Kesmas', '123', 'kesmas-User'],
    ['', 'SDK', '1234', 'SDK-Admin'],
    ['Staff SDK', 'SDK', '123', 'sdk-User']
  ];

  UPTD_RSUD_LIST.forEach(u => {
    list.push(['', u.unit, '1234', u.slug + '-Admin']);
    list.push(['Staff ' + u.unit, u.unit, '123', u.slug + '-User']);
  });

  PUSKESMAS_LIST.forEach(pkmName => {
    const pkmSlug = pkmName.toLowerCase().replace(/[^a-z0-9]/g, '');
    list.push(['', 'Puskesmas ' + pkmName, '1234', pkmSlug + '-Admin']);
    list.push(['Staff ' + pkmName, 'Puskesmas ' + pkmName, '123', pkmSlug + '-User']);
  });

  return list;
}

/**
 * JALANKAN FUNGSI INI SEKALI DI APPS SCRIPT (Klik tombol Run -> setupSheets)
 * 1. Merename sheet User-* menjadi PengajuanUnit-*
 * 2. Memindahkan seluruh data akun user yang ada di dalam sheet PengajuanUnit-* ke sheet 'User'
 * 3. Menyamakan tabel dan kolom seluruh sheet PengajuanUnit-* agar sama persis dengan sheet 'pengajuancuti'
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // Pastikan sheet 'User' dibuat/disiapkan terlebih dahulu sebagai tempat menampung seluruh akun login
  let mainUserSheet = ss.getSheetByName(SHEET_NAMES.USER);
  if (!mainUserSheet) {
    mainUserSheet = ss.insertSheet(SHEET_NAMES.USER);
  }
  const userMaxCols = Math.max(mainUserSheet.getLastColumn(), DEFAULT_USER_HEADERS.length);
  const userFirstRow = mainUserSheet.getRange(1, 1, 1, userMaxCols).getValues()[0];
  if (userFirstRow.every(cell => String(cell).trim() === '')) {
    mainUserSheet.getRange(1, 1, 1, DEFAULT_USER_HEADERS.length).setValues([DEFAULT_USER_HEADERS]);
    mainUserSheet.getRange(1, 1, 1, DEFAULT_USER_HEADERS.length).setFontWeight('bold');
  }

  // Kumpulkan daftar akun yang sudah ada di sheet 'User' agar tidak duplikat saat pemindahan (migrasi)
  const existingUserKeys = new Set();
  const mainUserData = mainUserSheet.getDataRange().getValues();
  if (mainUserData.length > 1) {
    const uHeaders = mainUserData[0].map(h => String(h || '').trim().toLowerCase());
    const uNamaIdx = uHeaders.findIndex(h => h === 'nama pegawai' || h === 'nama_pegawai' || h === 'user');
    const uUnitIdx = uHeaders.findIndex(h => h === 'unit kerja' || h === 'unit_kerja' || h === 'puskesmas');
    const uIdIdx = uHeaders.findIndex(h => h === 'idlogin' || h === 'idpuskesmas');
    for (let r = 1; r < mainUserData.length; r++) {
      const idVal = uIdIdx >= 0 ? String(mainUserData[r][uIdIdx] || '').trim().toLowerCase() : '';
      const nmVal = uNamaIdx >= 0 ? String(mainUserData[r][uNamaIdx] || '').trim().toLowerCase() : '';
      const unVal = uUnitIdx >= 0 ? String(mainUserData[r][uUnitIdx] || '').trim().toLowerCase() : '';
      if (idVal) existingUserKeys.add(idVal);
      if (nmVal || unVal) existingUserKeys.add(`${nmVal}@${unVal}`);
    }
  }

  const migratedUserRows = [];

  Object.keys(SHEET_NAMES).forEach(key => {
    if (key === 'USER') return;

    const sheetName = SHEET_NAMES[key];
    let sheet = ss.getSheetByName(sheetName);

    // 1. Jika sheet dengan nama baru PengajuanUnit-* belum ada, periksa apakah ada sheet lama User-* untuk di-rename otomatis
    if (!sheet && sheetName.startsWith('PengajuanUnit-')) {
      const legacyName = sheetName.replace(/^PengajuanUnit-/, 'User-');
      const legacySheet = ss.getSheetByName(legacyName);
      if (legacySheet) {
        legacySheet.setName(sheetName);
        sheet = legacySheet;
      }
    }

    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    const headers = SHEET_HEADERS[key] || SHEET_HEADERS.CUTI;

    // 2. Khusus sheet PengajuanUnit-*: pindahkan semua data akun user ke sheet 'User', lalu ubah tabel & kolomnya menjadi sama persis dengan 'pengajuancuti'
    if (sheetName.startsWith('PengajuanUnit-')) {
      const lastRow = sheet.getLastRow();
      const lastCol = sheet.getLastColumn();

      if (lastRow > 0 && lastCol > 0) {
        const allValues = sheet.getRange(1, 1, lastRow, lastCol).getValues();
        const row1Lower = allValues[0].map(c => String(c || '').trim().toLowerCase());

        const hasUserCols = row1Lower.includes('pasword') || row1Lower.includes('password') || row1Lower.includes('idlogin') || row1Lower.includes('nama pegawai');
        const isAlreadyPureCuti = (
          row1Lower.length === SHEET_HEADERS.CUTI.length &&
          row1Lower[0] === 'id_pengajuan' &&
          !hasUserCols
        );

        if (!isAlreadyPureCuti) {
          const namaIdx = row1Lower.findIndex(h => h === 'nama pegawai' || h === 'nama_pegawai' || h === 'user');
          const unitIdx = row1Lower.findIndex(h => h === 'unit kerja' || h === 'unit_kerja' || h === 'puskesmas');
          const pwdIdx = row1Lower.findIndex(h => h === 'pasword' || h === 'password');
          const idLoginIdx = row1Lower.findIndex(h => h === 'idlogin' || h === 'idpuskesmas' || h === 'id_puskesmas');
          const idPengajuanIdx = row1Lower.indexOf('id_pengajuan');

          const preservedCutiRows = [];
          const defaultUnitLabel = sheetName.replace(/^PengajuanUnit-/i, '');

          for (let r = 1; r < allValues.length; r++) {
            const row = allValues[r];
            if (row.every(c => String(c || '').trim() === '')) continue;

            // Jika baris ini memiliki data akun user (Pasword / idlogin), pindahkan ke sheet 'User'
            if (hasUserCols) {
              const nm = namaIdx >= 0 ? String(row[namaIdx] || '').trim() : '';
              const un = unitIdx >= 0 ? String(row[unitIdx] || '').trim() : defaultUnitLabel;
              const pw = pwdIdx >= 0 ? String(row[pwdIdx] || '').trim() : '';
              const idl = idLoginIdx >= 0 ? String(row[idLoginIdx] || '').trim() : '';

              if (pw || idl) {
                const uKey = (idl || `${nm}@${un}`).toLowerCase();
                if (!existingUserKeys.has(uKey)) {
                  existingUserKeys.add(uKey);
                  migratedUserRows.push([nm, un || defaultUnitLabel, pw, idl]);
                }
              }
            }

            // Jika baris ini memiliki data pengajuan cuti (id_pengajuan), pertahankan dalam format kolom pengajuancuti
            if (idPengajuanIdx >= 0 && String(row[idPengajuanIdx] || '').trim() !== '') {
              const cutiRow = SHEET_HEADERS.CUTI.map(ch => {
                const cIdx = row1Lower.indexOf(ch.toLowerCase());
                return cIdx >= 0 ? row[cIdx] : '';
              });
              preservedCutiRows.push(cutiRow);
            }
          }

          // Bersihkan isi sheet PengajuanUnit-* dan pasang header yang sama persis dengan sheet 'pengajuancuti'
          sheet.clearContents();
          sheet.getRange(1, 1, 1, SHEET_HEADERS.CUTI.length).setValues([SHEET_HEADERS.CUTI]);
          sheet.getRange(1, 1, 1, SHEET_HEADERS.CUTI.length).setFontWeight('bold');

          if (preservedCutiRows.length > 0) {
            sheet.getRange(2, 1, preservedCutiRows.length, SHEET_HEADERS.CUTI.length).setValues(preservedCutiRows);
          }
        }
      } else {
        sheet.getRange(1, 1, 1, SHEET_HEADERS.CUTI.length).setValues([SHEET_HEADERS.CUTI]);
        sheet.getRange(1, 1, 1, SHEET_HEADERS.CUTI.length).setFontWeight('bold');
      }
      return;
    }

    // 3. Untuk sheet utama lainnya (pengajuancuti, masterpegawai, masterdatarekap)
    const maxCols = Math.max(sheet.getLastColumn(), headers.length);
    const firstRow = sheet.getRange(1, 1, 1, maxCols).getValues()[0];
    const isEmpty = firstRow.every(cell => String(cell).trim() === '');

    if (isEmpty) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    } else {
      // Khusus sheet masterdatarekap: pastikan 'Unit Kerja' berada tepat di Kolom C (kolom ke-3)
      if (key === 'REKAP') {
        const col3Header = String(sheet.getRange(1, 3).getValue() || '').trim().toLowerCase();
        const allRow1 = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(c => String(c || '').trim().toLowerCase());
        if (col3Header !== 'unit kerja' && !allRow1.includes('unit kerja')) {
          sheet.insertColumnAfter(2); // Sisipkan kolom baru tepat di Kolom C (setelah Kolom B Nama)
          sheet.getRange(1, 3).setValue('Unit Kerja').setFontWeight('bold');
        }
      }

      // Tambahkan kolom baru lainnya apabila belum ada di sheet eksisting
      const updatedMaxCols = Math.max(sheet.getLastColumn(), headers.length);
      const updatedFirstRow = sheet.getRange(1, 1, 1, updatedMaxCols).getValues()[0];
      const existingLower = updatedFirstRow.map(c => String(c || '').trim().toLowerCase());
      headers.forEach(h => {
        if (!existingLower.includes(h.toLowerCase())) {
          const nextCol = sheet.getLastColumn() + 1;
          sheet.getRange(1, nextCol).setValue(h).setFontWeight('bold');
        }
      });
    }
  });

  // 4. Pastikan seluruh akun default Unit Kerja, Bidang, UPTD/RSUD, & 35 Puskesmas juga masuk ke sheet 'User' jika belum ada
  getDefaultUserAccounts().forEach(acc => {
    const [nm, un, pw, idl] = acc;
    const uKey = (idl || `${nm}@${un}`).toLowerCase();
    if (!existingUserKeys.has(uKey)) {
      existingUserKeys.add(uKey);
      migratedUserRows.push(acc);
    }
  });

  // Tulis sekaligus seluruh data user yang dipindahkan ke sheet 'User'
  if (migratedUserRows.length > 0) {
    const startRow = mainUserSheet.getLastRow() + 1;
    mainUserSheet.getRange(startRow, 1, migratedUserRows.length, DEFAULT_USER_HEADERS.length).setValues(migratedUserRows);
  }
}

// Response Helper
function jsonResponse(data, status = 200) {
  return ContentService.createTextOutput(JSON.stringify({
    status: status,
    ...data
  }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * GET Handler: Mengambil data cuti, master pegawai, dan rekap
 */
function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'getAllCuti';

    if (action === 'getAllCuti') {
      const sheet = ss.getSheetByName(SHEET_NAMES.CUTI);
      if (!sheet) return jsonResponse({ error: 'Sheet pengajuancuti belum dibuat. Jalankan fungsi setupSheets() terlebih dahulu.' }, 404);

      const dataMap = new Map();
      const readCutiFromSheet = (targetSheet) => {
        if (!targetSheet) return;
        const rows = targetSheet.getDataRange().getValues();
        if (rows.length <= 1) return;

        const headers = rows[0].map(h => String(h || '').trim().toLowerCase());
        const idIdx = headers.indexOf('id_pengajuan');
        if (idIdx === -1) return;

        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          const idVal = String(row[idIdx] || '').trim();
          if (!idVal) continue;

          const delIdx = headers.indexOf('is_deleted');
          const isDeleted = delIdx !== -1 ? row[delIdx] : false;
          if (isDeleted === true || String(isDeleted).toLowerCase() === 'true') continue;

          let item = {};
          SHEET_HEADERS.CUTI.forEach(cutiHeader => {
            const hLower = cutiHeader.toLowerCase();
            const colIdx = headers.indexOf(hLower);
            if (colIdx !== -1) {
              let val = row[colIdx];
              if (val instanceof Date) {
                val = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
              }
              item[hLower] = val;
            }
          });
          item._sourceSheet = targetSheet.getName();
          dataMap.set(idVal, item);
        }
      };

      // 1. Baca dari sheet utama pengajuancuti
      readCutiFromSheet(sheet);

      // 2. Baca juga dari masing-masing sheet ID Puskesmas / Unit Kerja jika ada permohonan cuti di dalamnya
      USER_UNIT_SHEETS.forEach(sName => {
        if (sName === SHEET_NAMES.USER) return;
        const uSheet = ss.getSheetByName(sName);
        if (uSheet) readCutiFromSheet(uSheet);
      });

      return jsonResponse({ data: Array.from(dataMap.values()) });
    }

    if (action === 'getPegawai') {
      const sheet = ss.getSheetByName(SHEET_NAMES.PEGAWAI);
      if (!sheet) return jsonResponse({ error: 'Sheet masterpegawai belum dibuat.' }, 404);

      const rows = sheet.getDataRange().getValues();
      if (rows.length <= 1) return jsonResponse({ data: [] });

      const headers = rows[0].map(h => String(h || '').trim());
      const data = [];

      for (let i = 1; i < rows.length; i++) {
        const isRowEmpty = rows[i].every(cell => String(cell || '').trim() === '');
        if (isRowEmpty) continue;

        let item = {};
        headers.forEach((header, index) => {
          if (!header) return;
          item[header] = String(rows[i][index] || '');
        });
        data.push(item);
      }
      return jsonResponse({ data: data });
    }

    if (action === 'getRekap') {
      const nip = e.parameter.nip;
      let sheet = ss.getSheetByName(SHEET_NAMES.REKAP);
      if (!sheet) return jsonResponse({ error: 'Sheet masterdatarekap belum dibuat.' }, 404);

      const rows = sheet.getDataRange().getValues();
      if (rows.length <= 1) return jsonResponse({ data: nip ? null : [] });
      const headers = rows[0].map(h => String(h || '').trim());
      const nipIndex = headers.findIndex(h => h.toLowerCase() === 'nip');

      if (nipIndex === -1) {
        return jsonResponse({ error: 'Kolom NIP tidak ditemukan di masterdatarekap' }, 400);
      }

      if (!nip) {
        const allRekap = [];
        for (let i = 1; i < rows.length; i++) {
          if (!String(rows[i][nipIndex] || '').trim()) continue;
          let item = {};
          headers.forEach((header, idx) => {
            if (!header) return;
            item[header] = rows[i][idx];
          });
          allRekap.push(item);
        }
        return jsonResponse({ data: allRekap });
      }

      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][nipIndex]).trim() === String(nip).trim()) {
          let item = {};
          headers.forEach((header, idx) => {
            if (!header) return;
            item[header] = rows[i][idx];
          });
          return jsonResponse({ data: item });
        }
      }
      return jsonResponse({ error: 'Data rekap NIP tidak ditemukan' }, 404);
    }

    if (action === 'getUsers') {
      const requestedUnit = (e && e.parameter && e.parameter.unit) ? e.parameter.unit.trim() : '';
      const users = [];
      const userMap = new Map();

      let userSheet = ss.getSheetByName(SHEET_NAMES.USER);
      if (!userSheet) {
        setupSheets();
        userSheet = ss.getSheetByName(SHEET_NAMES.USER);
      }

      if (userSheet) {
        const rows = userSheet.getDataRange().getValues();
        if (rows.length > 1) {
          const headers = rows[0].map(h => String(h || '').trim());
          const headersLower = headers.map(h => h.toLowerCase());
          const namaIdx = headersLower.findIndex(h => h === 'nama pegawai' || h === 'nama_pegawai' || h === 'user');
          const unitIdx = headersLower.findIndex(h => h === 'unit kerja' || h === 'unit_kerja' || h === 'puskesmas');
          const pwdIdx = headersLower.findIndex(h => h === 'pasword' || h === 'password');
          const idLoginIdx = headersLower.findIndex(h => h === 'idlogin' || h === 'idpuskesmas' || h === 'id_puskesmas');

          const reqClean = requestedUnit
            ? requestedUnit.toLowerCase().replace(/^puskesmas\s+/i, '').replace(/^(pengajuanunit-|user-)/i, '').trim()
            : '';

          for (let i = 1; i < rows.length; i++) {
            const isRowEmpty = rows[i].every(cell => String(cell || '').trim() === '');
            if (isRowEmpty) continue;

            const namaVal = namaIdx >= 0 ? String(rows[i][namaIdx] || '').trim() : '';
            const unitVal = unitIdx >= 0 ? String(rows[i][unitIdx] || '').trim() : '';
            const pwdVal = pwdIdx >= 0 ? String(rows[i][pwdIdx] || '').trim() : '';
            const idLoginVal = idLoginIdx >= 0 ? String(rows[i][idLoginIdx] || '').trim() : '';

            // Baris akun login wajib memiliki Pasword atau idlogin
            if (!pwdVal && !idLoginVal) continue;

            if (reqClean) {
              const rowUnitClean = unitVal.toLowerCase().replace(/^puskesmas\s+/i, '').replace(/^(pengajuanunit-|user-)/i, '').trim();
              if (rowUnitClean !== reqClean && !rowUnitClean.includes(reqClean) && !reqClean.includes(rowUnitClean)) {
                continue;
              }
            }

            const key = (idLoginVal || (namaVal + '@' + unitVal)).toLowerCase();
            if (!userMap.has(key)) {
              const item = {
                'Nama Pegawai': namaVal,
                'Unit Kerja': unitVal || 'Dinas Kesehatan',
                'Pasword': pwdVal,
                'idlogin': idLoginVal,
                'idpuskesmas': idLoginVal,
                '_sourceSheet': SHEET_NAMES.USER
              };
              userMap.set(key, item);
              users.push(item);
            }
          }
        }
      }

      return jsonResponse({ data: users });
    }

    return jsonResponse({ error: 'Aksi tidak valid' }, 400);

  } catch (error) {
    return jsonResponse({ error: error.toString() }, 500);
  }
}

/**
 * POST Handler: Create, Update, Delete (Soft-delete), & Status Update
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAMES.CUTI);

    if (!sheet) {
      setupSheets();
      sheet = ss.getSheetByName(SHEET_NAMES.CUTI);
    }

    // Pastikan seluruh kolom terbaru sudah ada di header
    setupSheets();

    const rows = sheet.getDataRange().getValues();
    const headers = rows[0].map(h => String(h || '').trim().toLowerCase());
    const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");

    // 1. CREATE DATA CUTI
    if (action === 'create') {
      const newId = 'CUTI-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-") +
        Math.floor(1000 + Math.random() * 9000);

      const record = {
        id_pengajuan: newId,
        tanggal_surat: payload.tanggal_surat || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"),
        nomor_surat: payload.nomor_surat || '',
        status_kepegawaian: payload.status_kepegawaian || 'PPPK',
        nip: String(payload.nip || ''),
        nama: payload.nama || '',
        jabatan: payload.jabatan || '',
        pangkat_gol: payload.pangkat_gol || '',
        jenis_cuti: payload.jenis_cuti || '',
        tanggal_mulai: payload.tanggal_mulai || '',
        tanggal_selesai: payload.tanggal_selesai || '',
        lama_cuti: Number(payload.lama_cuti || 0),
        alasan_cuti: payload.alasan_cuti || '',
        alamat_cuti: payload.alamat_cuti || '',
        status_pengajuan: payload.status_pengajuan || 'Menunggu',
        catatan_atasan: payload.catatan_atasan || '',
        is_deleted: false,
        created_at: now,
        updated_at: now,
        masa_kerja: payload.masa_kerja || '',
        unit_kerja: payload.unit_kerja || 'Dinas Kesehatan',
        telp: String(payload.telp || ''),
        sisa_cuti_tahunan: payload.sisa_cuti_tahunan || 'N=12',
        jenis_pejabat: payload.jenis_pejabat || 'kadinkes',
        atasan_nama: payload.atasan_nama || '',
        atasan_nip: String(payload.atasan_nip || ''),
        pejabat_nama: payload.pejabat_nama || '',
        pejabat_nip: String(payload.pejabat_nip || ''),
        created_by: payload.created_by || 'Petugas',
        role_penginput: payload.role_penginput || 'user'
      };

      const newRow = headers.map(h => record[h] !== undefined ? record[h] : '');
      sheet.appendRow(newRow);

      // Sinkronisasi ke sheet ID Puskesmas / Unit Kerja yang dituju & otomatis ke masterdatarekap
      syncCutiToUnitAndRekap(ss, record, payload);

      // Sinkronisasi otomatis ke Master Pegawai jika belum ada / kosong
      syncPegawaiFromCuti(ss, record);

      return jsonResponse({ message: 'Pengajuan cuti berhasil dibuat', id: newId });
    }

    // 2. UPDATE DATA CUTI
    if (action === 'update') {
      const id = payload.id_pengajuan;
      const idIndex = headers.indexOf('id_pengajuan');
      let rowIndex = -1;

      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][idIndex]).trim() === String(id).trim()) {
          rowIndex = i + 1;
          break;
        }
      }

      if (rowIndex === -1) {
        return jsonResponse({ error: 'ID Pengajuan tidak ditemukan' }, 404);
      }

      const updateFields = [
        'tanggal_surat', 'nomor_surat', 'status_kepegawaian', 'nip', 'nama', 'jabatan', 'pangkat_gol',
        'jenis_cuti', 'tanggal_mulai', 'tanggal_selesai', 'lama_cuti',
        'alasan_cuti', 'alamat_cuti', 'status_pengajuan', 'catatan_atasan',
        'masa_kerja', 'unit_kerja', 'telp', 'sisa_cuti_tahunan',
        'jenis_pejabat', 'atasan_nama', 'atasan_nip', 'pejabat_nama', 'pejabat_nip',
        'created_by', 'role_penginput'
      ];

      updateFields.forEach(field => {
        if (payload[field] !== undefined) {
          const colIdx = headers.indexOf(field) + 1;
          if (colIdx > 0) {
            sheet.getRange(rowIndex, colIdx).setValue(payload[field]);
          }
        }
      });

      const updatedAtCol = headers.indexOf('updated_at') + 1;
      if (updatedAtCol > 0) {
        sheet.getRange(rowIndex, updatedAtCol).setValue(now);
      }

      // Sinkronisasi pembaruan ke sheet ID Puskesmas / Unit Kerja & masterdatarekap
      const updatedRecord = { ...payload, id_pengajuan: id, updated_at: now };
      syncCutiToUnitAndRekap(ss, updatedRecord, payload);

      // Sinkronisasi otomatis ke Master Pegawai jika ada data baru / kosong yang diisi
      syncPegawaiFromCuti(ss, payload);

      return jsonResponse({ message: 'Data pengajuan cuti berhasil diperbarui' });
    }

    // 3. DELETE (SOFT DELETE)
    if (action === 'delete') {
      const id = payload.id_pengajuan;
      const idIndex = headers.indexOf('id_pengajuan');
      let rowIndex = -1;
      let deletedNip = '';
      let deletedNama = '';
      let deletedUnit = '';

      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][idIndex]).trim() === String(id).trim()) {
          rowIndex = i + 1;
          const nipIdx = headers.indexOf('nip');
          const namaIdx = headers.indexOf('nama');
          const unitIdx = headers.indexOf('unit_kerja');
          if (nipIdx !== -1) deletedNip = String(rows[i][nipIdx] || '').trim();
          if (namaIdx !== -1) deletedNama = String(rows[i][namaIdx] || '').trim();
          if (unitIdx !== -1) deletedUnit = String(rows[i][unitIdx] || '').trim();
          break;
        }
      }

      if (rowIndex === -1) {
        return jsonResponse({ error: 'ID Pengajuan tidak ditemukan' }, 404);
      }

      const isDeletedCol = headers.indexOf('is_deleted') + 1;
      const updatedAtCol = headers.indexOf('updated_at') + 1;

      if (isDeletedCol > 0) sheet.getRange(rowIndex, isDeletedCol).setValue(true);
      if (updatedAtCol > 0) sheet.getRange(rowIndex, updatedAtCol).setValue(now);

      // Tandai terhapus juga di sheet Unit/Puskesmas dan hitung ulang masterdatarekap
      syncCutiToUnitAndRekap(ss, {
        id_pengajuan: id,
        nip: deletedNip,
        nama: deletedNama,
        unit_kerja: deletedUnit,
        is_deleted: true,
        updated_at: now
      }, payload);

      return jsonResponse({ message: 'Pengajuan cuti berhasil dihapus' });
    }

    // 4. UPDATE REKAP SALDO CUTI (KHUSUS SUPER ADMIN)
    if (action === 'updateRekapSaldo') {
      const nip = String(payload.nip || '').trim();
      if (!nip) {
        return jsonResponse({ error: 'NIP wajib disertakan' }, 400);
      }

      let rekapSheet = ss.getSheetByName(SHEET_NAMES.REKAP);
      if (!rekapSheet) {
        setupSheets();
        rekapSheet = ss.getSheetByName(SHEET_NAMES.REKAP);
      }

      const rekapData = rekapSheet.getDataRange().getValues();
      const rekapHeaders = rekapData[0].map(h => String(h || '').trim().toLowerCase());
      const nipIdx = rekapHeaders.indexOf('nip');
      const n2Idx = rekapHeaders.indexOf('n-2');
      const n1Idx = rekapHeaders.indexOf('n-1');
      const nIdx = rekapHeaders.indexOf('n');
      const sisaIdx = rekapHeaders.indexOf('sisa cuti saat ini');
      const jatahIdx = rekapHeaders.indexOf('jatah cuti');
      const updAtIdx = rekapHeaders.indexOf('updated_at');
      const updByIdx = rekapHeaders.indexOf('updated_by');
      const unitIdx = rekapHeaders.findIndex(h => h === 'unit kerja' || h === 'unit_kerja');

      let foundRow = -1;
      for (let r = 1; r < rekapData.length; r++) {
        if (String(rekapData[r][nipIdx] || '').trim() === nip) {
          foundRow = r + 1;
          break;
        }
      }

      const n2Val = Number(payload.n2 !== undefined ? payload.n2 : 0);
      const n1Val = Number(payload.n1 !== undefined ? payload.n1 : 0);
      const nVal = Number(payload.n !== undefined ? payload.n : 12);
      const totalSisa = n2Val + n1Val + nVal;

      if (foundRow > 0) {
        if (unitIdx >= 0 && payload.unit_kerja) rekapSheet.getRange(foundRow, unitIdx + 1).setValue(payload.unit_kerja);
        if (n2Idx >= 0) rekapSheet.getRange(foundRow, n2Idx + 1).setValue(n2Val);
        if (n1Idx >= 0) rekapSheet.getRange(foundRow, n1Idx + 1).setValue(n1Val);
        if (nIdx >= 0) rekapSheet.getRange(foundRow, nIdx + 1).setValue(nVal);
        if (sisaIdx >= 0) rekapSheet.getRange(foundRow, sisaIdx + 1).setValue(totalSisa);
        if (updAtIdx >= 0) rekapSheet.getRange(foundRow, updAtIdx + 1).setValue(now);
        if (updByIdx >= 0) rekapSheet.getRange(foundRow, updByIdx + 1).setValue(payload.updated_by || 'Super Admin');
      } else {
        const newRow = rekapHeaders.map(h => {
          if (h === 'nip') return nip;
          if (h === 'nama') return payload.nama || '';
          if (h === 'unit kerja' || h === 'unit_kerja') return payload.unit_kerja || '';
          if (h === 'jatah cuti') return 12;
          if (h === 'n-2') return n2Val;
          if (h === 'n-1') return n1Val;
          if (h === 'n') return nVal;
          if (h === 'sisa cuti saat ini') return totalSisa;
          if (h === 'updated_at') return now;
          if (h === 'updated_by') return payload.updated_by || 'Super Admin';
          return '';
        });
        rekapSheet.appendRow(newRow);
      }

      return jsonResponse({
        message: `Saldo cuti N-2, N-1, dan N untuk ${nip} berhasil diperbarui oleh Super Admin`,
        data: { nip, n2: n2Val, n1: n1Val, n: nVal, totalSisa }
      });
    }

    // 5. TAMBAH / UPDATE PENGGUNA DI SHEET USER
    if (action === 'saveUser') {
      const namaPegawai = String(payload.nama_pegawai || payload['Nama Pegawai'] || payload.nama || '').trim();
      const unitKerja = String(payload.unit_kerja || payload['Unit Kerja'] || payload.puskesmas || '').trim();
      const pwd = String(payload.pasword || payload.Pasword || payload.password || '').trim();
      const idLogin = String(payload.idlogin || payload.idLogin || payload.idpuskesmas || '').trim();

      if (!idLogin && !unitKerja && !namaPegawai) {
        return jsonResponse({ error: 'Kolom idlogin atau Unit Kerja / Nama Pegawai wajib diisi' }, 400);
      }

      // Semua data pengguna disimpan terpusat di sheet 'User'
      let userSheet = ss.getSheetByName(SHEET_NAMES.USER);
      if (!userSheet) {
        setupSheets();
        userSheet = ss.getSheetByName(SHEET_NAMES.USER);
      }

      const rows = userSheet.getDataRange().getValues();
      const headers = rows[0].map(h => String(h || '').trim());
      const namaIdx = headers.indexOf('Nama Pegawai');
      const unitIdx = headers.indexOf('Unit Kerja');
      const pwdIdx = headers.indexOf('Pasword');
      const idLoginIdx = headers.indexOf('idlogin');

      let foundRow = -1;
      for (let r = 1; r < rows.length; r++) {
        const rowIdLogin = idLoginIdx >= 0 ? String(rows[r][idLoginIdx] || '').trim().toLowerCase() : '';
        const rowNama = namaIdx >= 0 ? String(rows[r][namaIdx] || '').trim().toLowerCase() : '';

        if (idLogin && rowIdLogin === idLogin.toLowerCase()) {
          foundRow = r + 1;
          break;
        }
        if (namaPegawai && rowNama === namaPegawai.toLowerCase()) {
          foundRow = r + 1;
          break;
        }
      }

      if (foundRow > 0) {
        if (namaIdx >= 0 && namaPegawai) userSheet.getRange(foundRow, namaIdx + 1).setValue(namaPegawai);
        if (unitIdx >= 0 && unitKerja) userSheet.getRange(foundRow, unitIdx + 1).setValue(unitKerja);
        if (pwdIdx >= 0 && pwd) userSheet.getRange(foundRow, pwdIdx + 1).setValue(pwd);
        if (idLoginIdx >= 0 && idLogin) userSheet.getRange(foundRow, idLoginIdx + 1).setValue(idLogin);
      } else {
        const newRow = headers.map(h => {
          if (h === 'Nama Pegawai') return namaPegawai;
          if (h === 'Unit Kerja') return unitKerja;
          if (h === 'Pasword') return pwd;
          if (h === 'idlogin') return idLogin;
          return '';
        });
        userSheet.appendRow(newRow);
      }

      return jsonResponse({ message: `Pengguna ${idLogin || namaPegawai || unitKerja} berhasil disimpan di sheet ${SHEET_NAMES.USER}` });
    }

    return jsonResponse({ error: 'Aksi POST tidak valid' }, 400);

  } catch (error) {
    return jsonResponse({ error: error.toString() }, 500);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Sinkronisasi otomatis dari permohonan cuti yang diisi manual ke Master Pegawai.
 * Jika pegawai belum ada di sheet masterpegawai, akan dibuatkan baris baru.
 * Jika sudah ada, kolom-kolom yang masih kosong akan diisi dengan data manual ini.
 */
function syncPegawaiFromCuti(ss, item) {
  try {
    const nip = String(item.nip || '').trim();
    const nama = String(item.nama || '').trim();
    const unitKerja = String(item.unit_kerja || 'Dinas Kesehatan').trim();
    if (!nip && !nama) return;

    let pegSheet = ss.getSheetByName(SHEET_NAMES.PEGAWAI);
    if (!pegSheet) {
      setupSheets();
      pegSheet = ss.getSheetByName(SHEET_NAMES.PEGAWAI);
    }
    if (!pegSheet) return;

    const data = pegSheet.getDataRange().getValues();
    if (data.length === 0) return;

    const headers = data[0].map(h => String(h || '').trim().toLowerCase());
    const nipIdx = headers.findIndex(h => h === 'nip' || h === 'ni pppk');
    const namaIdx = headers.indexOf('nama');
    const statusIdx = headers.indexOf('status');
    const jabIdx = headers.indexOf('jabatan');
    const pangIdx = headers.findIndex(h => h === 'pangkat' || h === 'gol' || h === 'golongan');
    const masaIdx = headers.findIndex(h => h === 'masa kerja');
    const unitIdx = headers.findIndex(h => h === 'unit kerja' || h === 'perangkat daerah');
    const telpIdx = headers.findIndex(h => h === 'telp' || h === 'no hp' || h === 'telepon');
    const atasanNamaIdx = headers.findIndex(h => h === 'atasan nama');
    const atasanNipIdx = headers.findIndex(h => h === 'atasan nip');

    let matchedRow = -1;
    for (let i = 1; i < data.length; i++) {
      const rowNip = nipIdx !== -1 ? String(data[i][nipIdx] || '').trim() : '';
      const rowNama = namaIdx !== -1 ? String(data[i][namaIdx] || '').trim().toLowerCase() : '';

      if (nip && rowNip && rowNip === nip) {
        matchedRow = i + 1;
        break;
      }
      if (nama && rowNama && rowNama === nama.toLowerCase()) {
        matchedRow = i + 1;
        break;
      }
    }

    if (matchedRow > 0) {
      // Baris pegawai sudah ada: periksa jika ada field yang masih kosong, isi dengan data input manual
      const checkAndFill = (colIdx, val) => {
        if (colIdx >= 0 && val) {
          const currentVal = String(data[matchedRow - 1][colIdx] || '').trim();
          if (!currentVal) {
            pegSheet.getRange(matchedRow, colIdx + 1).setValue(val);
          }
        }
      };

      checkAndFill(nipIdx, item.nip);
      checkAndFill(namaIdx, item.nama);
      checkAndFill(statusIdx, item.status_kepegawaian);
      checkAndFill(jabIdx, item.jabatan);
      checkAndFill(pangIdx, item.pangkat_gol);
      checkAndFill(masaIdx, item.masa_kerja);
      checkAndFill(unitIdx, item.unit_kerja);
      checkAndFill(telpIdx, item.telp);
      checkAndFill(atasanNamaIdx, item.atasan_nama);
      checkAndFill(atasanNipIdx, item.atasan_nip);
    } else {
      // Pegawai belum pernah ada: tambahkan baris baru ke Master Pegawai
      const newPegRow = headers.map(h => {
        if (h === 'nip' || h === 'ni pppk') return item.nip || '';
        if (h === 'nama') return item.nama || '';
        if (h === 'status') return item.status_kepegawaian || 'PPPK';
        if (h === 'jabatan') return item.jabatan || '';
        if (h === 'pangkat' || h === 'gol' || h === 'golongan') return item.pangkat_gol || '';
        if (h === 'masa kerja') return item.masa_kerja || '';
        if (h === 'unit kerja' || h === 'perangkat daerah') return unitKerja;
        if (h === 'telp' || h === 'no hp' || h === 'telepon') return item.telp || '';
        if (h === 'atasan nama') return item.atasan_nama || '';
        if (h === 'atasan nip') return item.atasan_nip || '';
        return '';
      });
      pegSheet.appendRow(newPegRow);
    }
  } catch (err) {
    console.error('syncPegawaiFromCuti error:', err);
  }
}

/**
 * Sesuai Alur Sistem:
 * 1. Ketika selesai menambahkan/mengubah permohonan cuti, data masuk ke sheet ID Puskesmas / Unit Kerja
 *    sesuai dengan ID / Unit yang dituju.
 * 2. Data yang sudah ditambahkan ke sheet ID Puskesmas otomatis masuk dan dihitung ke sheet masterdatarekap.
 *    (masterdatarekap mengambil & mengakumulasi data dari masing-masing sheet ID Puskesmas / Unit Kerja).
 */
function resolveTargetUnitSheet(ss, unitKerja, idPuskesmas, explicitSheetName) {
  if (explicitSheetName && explicitSheetName !== SHEET_NAMES.USER) {
    let s = ss.getSheetByName(explicitSheetName);
    if (!s && explicitSheetName.startsWith('User-')) {
      s = ss.getSheetByName(explicitSheetName.replace(/^User-/i, 'PengajuanUnit-'));
    }
    if (s) return s;
  }

  if (idPuskesmas) {
    const directSheet = ss.getSheetByName(idPuskesmas);
    if (directSheet && directSheet.getName() !== SHEET_NAMES.USER) return directSheet;

    const idClean = String(idPuskesmas).toLowerCase().replace(/-(admin|user)$/i, '').replace(/[^a-z0-9]/g, '');
    if (idClean) {
      const matchedBySlug = USER_UNIT_SHEETS.find(sName => {
        if (sName === SHEET_NAMES.USER) return false;
        const sClean = sName.toLowerCase().replace(/^(pengajuanunit-|user-)/i, '').replace(/[^a-z0-9]/g, '');
        return sClean === idClean;
      });
      if (matchedBySlug && ss.getSheetByName(matchedBySlug)) {
        return ss.getSheetByName(matchedBySlug);
      }
    }
  }

  if (unitKerja) {
    const uClean = String(unitKerja).toLowerCase()
      .replace(/^(uptd|puskesmas|rsud|rsu|instalasi|bidang)\s+/gi, '')
      .replace(/^(pengajuanunit-|user-)/i, '')
      .replace(/[^a-z0-9]/g, '')
      .trim();

    if (uClean) {
      const matchedSheet = USER_UNIT_SHEETS.find(sName => {
        if (sName === SHEET_NAMES.USER) return false;
        const sClean = sName.toLowerCase().replace(/^(pengajuanunit-|user-)/i, '').replace(/[^a-z0-9]/g, '');
        return sClean === uClean || sClean.includes(uClean) || uClean.includes(sClean);
      });
      if (matchedSheet && ss.getSheetByName(matchedSheet)) {
        return ss.getSheetByName(matchedSheet);
      }
    }
  }

  return null;
}

function syncCutiToUnitAndRekap(ss, record, payload) {
  try {
    const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
    const unitKerja = String(record.unit_kerja || (payload && payload.unit_kerja) || 'Dinas Kesehatan').trim();
    const idPuskesmas = String((payload && (payload.id_puskesmas || payload.idpuskesmas)) || '').trim();
    const explicitSheet = String((payload && payload.target_sheet) || '').trim();

    // 1. Simpan / perbarui data permohonan cuti ke Sheet ID Puskesmas / Unit Kerja yang dituju
    const unitSheet = resolveTargetUnitSheet(ss, unitKerja, idPuskesmas, explicitSheet);
    if (unitSheet && record.id_pengajuan) {
      const maxCols = Math.max(unitSheet.getLastColumn(), 1);
      const firstRow = unitSheet.getRange(1, 1, 1, maxCols).getValues()[0];
      const existingLower = firstRow.map(h => String(h || '').trim().toLowerCase());

      // Pastikan seluruh kolom CUTI tersedia pada sheet ID Puskesmas / Unit Kerja tersebut
      SHEET_HEADERS.CUTI.forEach(h => {
        if (!existingLower.includes(h.toLowerCase())) {
          const nextCol = unitSheet.getLastColumn() + 1;
          unitSheet.getRange(1, nextCol).setValue(h).setFontWeight('bold');
          existingLower.push(h.toLowerCase());
        }
      });

      const uRows = unitSheet.getDataRange().getValues();
      const uHeaders = uRows[0].map(h => String(h || '').trim().toLowerCase());
      const uIdIdx = uHeaders.indexOf('id_pengajuan');

      if (uIdIdx !== -1) {
        let uRowIdx = -1;
        for (let r = 1; r < uRows.length; r++) {
          if (String(uRows[r][uIdIdx] || '').trim() === String(record.id_pengajuan).trim()) {
            uRowIdx = r + 1;
            break;
          }
        }

        if (uRowIdx > 0) {
          Object.keys(record).forEach(k => {
            const colIdx = uHeaders.indexOf(k.toLowerCase()) + 1;
            if (colIdx > 0 && record[k] !== undefined) {
              unitSheet.getRange(uRowIdx, colIdx).setValue(record[k]);
            }
          });
        } else if (!record.is_deleted) {
          const newUnitRow = uHeaders.map(h => {
            if (record[h] !== undefined) return record[h];
            return '';
          });
          unitSheet.appendRow(newUnitRow);
        }
      }
    }

    // 2. Otomatis masuk & hitung saldo di sheet masterdatarekap (mengambil data dari sheet Puskesmas & pengajuancuti)
    const nip = String(record.nip || (payload && payload.nip) || '').trim();
    const nama = String(record.nama || (payload && payload.nama) || '').trim();
    if (!nip) return;

    let rekapSheet = ss.getSheetByName(SHEET_NAMES.REKAP);
    if (!rekapSheet) {
      setupSheets();
      rekapSheet = ss.getSheetByName(SHEET_NAMES.REKAP);
    }
    if (!rekapSheet) return;

    // Hitung total pemakaian Cuti Tahunan untuk NIP ini dari sheet Puskesmas/Unit & pengajuancuti
    const cutiMap = new Map();
    const collectNipCuti = (s) => {
      if (!s) return;
      const sRows = s.getDataRange().getValues();
      if (sRows.length <= 1) return;
      const sHeaders = sRows[0].map(h => String(h || '').trim().toLowerCase());
      const sIdIdx = sHeaders.indexOf('id_pengajuan');
      const sNipIdx = sHeaders.indexOf('nip');
      const sJenisIdx = sHeaders.indexOf('jenis_cuti');
      const sLamaIdx = sHeaders.indexOf('lama_cuti');
      const sStatusIdx = sHeaders.indexOf('status_pengajuan');
      const sDelIdx = sHeaders.indexOf('is_deleted');
      if (sIdIdx === -1 || sNipIdx === -1) return;

      for (let i = 1; i < sRows.length; i++) {
        const rowId = String(sRows[i][sIdIdx] || '').trim();
        const rowNip = String(sRows[i][sNipIdx] || '').trim();
        if (!rowId || rowNip !== nip) continue;

        const isDel = sDelIdx !== -1 ? sRows[i][sDelIdx] : false;
        if (isDel === true || String(isDel).toLowerCase() === 'true') {
          cutiMap.delete(rowId);
          continue;
        }

        const statusVal = sStatusIdx !== -1 ? String(sRows[i][sStatusIdx] || 'Menunggu').trim() : 'Menunggu';
        if (['Tidak Disetujui', 'Ditolak', 'Ditangguhkan', 'Dikembalikan'].includes(statusVal)) {
          cutiMap.delete(rowId);
          continue;
        }

        const jenisVal = sJenisIdx !== -1 ? String(sRows[i][sJenisIdx] || 'Cuti Tahunan').trim() : 'Cuti Tahunan';
        const lamaVal = sLamaIdx !== -1 ? Number(sRows[i][sLamaIdx] || 0) : 0;
        cutiMap.set(rowId, { jenis: jenisVal, lama: lamaVal });
      }
    };

    collectNipCuti(ss.getSheetByName(SHEET_NAMES.CUTI));
    USER_UNIT_SHEETS.forEach(sName => {
      if (sName === SHEET_NAMES.USER) return;
      collectNipCuti(ss.getSheetByName(sName));
    });

    let terpakaiTahunan = 0;
    cutiMap.forEach(val => {
      if (val.jenis === 'Cuti Tahunan') {
        terpakaiTahunan += (Number(val.lama) || 0);
      }
    });

    const rekapData = rekapSheet.getDataRange().getValues();
    const rekapHeaders = rekapData[0].map(h => String(h || '').trim().toLowerCase());
    const nipIdx = rekapHeaders.indexOf('nip');
    const namaIdx = rekapHeaders.indexOf('nama');
    const unitIdx = rekapHeaders.findIndex(h => h === 'unit kerja' || h === 'unit_kerja');
    const jatahIdx = rekapHeaders.indexOf('jatah cuti');
    const n2Idx = rekapHeaders.indexOf('n-2');
    const n1Idx = rekapHeaders.indexOf('n-1');
    const nIdx = rekapHeaders.indexOf('n');
    const sisaIdx = rekapHeaders.indexOf('sisa cuti saat ini');
    const updAtIdx = rekapHeaders.indexOf('updated_at');
    const updByIdx = rekapHeaders.indexOf('updated_by');

    let foundRekapRow = -1;
    let baseN2 = 0;
    let baseN1 = 0;
    let jatah = 12;

    for (let r = 1; r < rekapData.length; r++) {
      if (String(rekapData[r][nipIdx] || '').trim() === nip) {
        foundRekapRow = r + 1;
        baseN2 = n2Idx >= 0 ? (Number(rekapData[r][n2Idx]) || 0) : 0;
        baseN1 = n1Idx >= 0 ? (Number(rekapData[r][n1Idx]) || 0) : 0;
        jatah = jatahIdx >= 0 ? (Number(rekapData[r][jatahIdx]) || 12) : 12;
        break;
      }
    }

    // Perhitungan sisa cuti berjalan: Jatah Cuti (12) + N-2 + N-1 dikurangi pemakaian Cuti Tahunan
    const nVal = Math.max(0, jatah - terpakaiTahunan);
    const totalSisa = Math.max(0, baseN2 + baseN1 + jatah - terpakaiTahunan);
    const updater = String(record.created_by || (payload && payload.created_by) || unitKerja || 'Sistem');

    if (foundRekapRow > 0) {
      if (namaIdx >= 0 && nama) rekapSheet.getRange(foundRekapRow, namaIdx + 1).setValue(nama);
      if (unitIdx >= 0 && unitKerja) rekapSheet.getRange(foundRekapRow, unitIdx + 1).setValue(unitKerja);
      if (nIdx >= 0) rekapSheet.getRange(foundRekapRow, nIdx + 1).setValue(nVal);
      if (sisaIdx >= 0) rekapSheet.getRange(foundRekapRow, sisaIdx + 1).setValue(totalSisa);
      if (updAtIdx >= 0) rekapSheet.getRange(foundRekapRow, updAtIdx + 1).setValue(now);
      if (updByIdx >= 0) rekapSheet.getRange(foundRekapRow, updByIdx + 1).setValue(updater);
    } else {
      const newRekapRow = rekapHeaders.map(h => {
        if (h === 'nip') return nip;
        if (h === 'nama') return nama;
        if (h === 'unit kerja' || h === 'unit_kerja') return unitKerja;
        if (h === 'jatah cuti') return 12;
        if (h === 'n-2') return 0;
        if (h === 'n-1') return 0;
        if (h === 'n') return nVal;
        if (h === 'sisa cuti saat ini') return totalSisa;
        if (h === 'updated_at') return now;
        if (h === 'updated_by') return updater;
        return '';
      });
      rekapSheet.appendRow(newRekapRow);
    }
  } catch (err) {
    console.error('syncCutiToUnitAndRekap error:', err);
  }
}

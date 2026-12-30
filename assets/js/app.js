/**
 * assets/js/app.js
 * E-Cuti Dinas Kesehatan Kota Tangerang Selatan
 * Aplikasi Pengelolaan Cuti, Cetak Dokumen Resmi A4 & Rekapitulasi Periodik
 */

// Endpoint API Google Apps Script Web App resmi (Database Terkunci)
const DEFAULT_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwVmRv3_QAh9EFH9z31_PlsXbqUwW9NEfkyfB-XNI-Roni4jWxSHpV0i8P7IlfRLswaNA/exec';

// Helper pembersih HTML global
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
window.escapeHtml = escapeHtml;

function escapeAttr(str) {
  return String(str ?? '').replace(/'/g, "\\'");
}

// Pastikan seluruh handler menu & modal terpasang secara eksplisit ke window global
window.switchMenu = switchMenu;
window.toggleMobileSidebar = toggleMobileSidebar;
window.openFormModal = openFormModal;
window.closeFormModal = closeFormModal;
window.openEditModal = openEditModal;
window.openConfigModal = openConfigModal;
window.closeConfigModal = closeConfigModal;
window.quickOpenCutiModalWithJenis = quickOpenCutiModalWithJenis;
window.bukaCetakUntuk = bukaCetakUntuk;
window.escapeAttr = escapeAttr;

// Objek State Global Aplikasi
var state = {
  apiUrl: DEFAULT_SCRIPT_URL,
  activeMenu: 'dashboard',
  cutiList: [],
  pegawaiList: [],
  selectedPrintId: '',
  isLoggedIn: sessionStorage.getItem('DINKES_LOGGED_IN') === 'true'
};
window.state = state;

// Konfigurasi Pejabat Default yang bisa diubah lewat menu Pengaturan
let pejabatDefault = JSON.parse(localStorage.getItem('DINKES_PEJABAT_CFG') || 'null') || {
  kadinkesNama: 'dr. Allin Hendalin Mahdaniar, M.K.M.',
  kadinkesNip: '197610152007012007',
  atasanNama: 'Ikhsan Permana, SKM',
  atasanNip: '197801081998031002',
  walikotaNama: 'Benyamin Davnie'
};

const DEMO_PEGAWAI = [
  { NIP: '198211012025211017', Nama: 'Rudy, S.Sos.I', Jabatan: 'Penata Layanan Operasional', Pangkat: 'IX', 'Masa Kerja': '01 Tahun 03 Bulan', 'Unit Kerja': 'Dinas Kesehatan', Telp: '085694964069', Status: 'PPPK' },
  { NIP: '199005282025211007', Nama: 'Deni Sueb, S.IP', Jabatan: 'Penata Layanan Operasional', Pangkat: 'IX', 'Masa Kerja': '01 Tahun 03 Bulan', 'Unit Kerja': 'Dinas Kesehatan', Telp: '085694964069', Status: 'PPPK' },
  { NIP: '197505072025212006', Nama: 'Evie Ervina Rahmawati, SE', Jabatan: 'Penata Layanan Operasional', Pangkat: 'IX', 'Masa Kerja': '01 Tahun 04 Bulan', 'Unit Kerja': 'Dinas Kesehatan', Telp: '0817-222-771', Status: 'PPPK' },
  { NIP: '198510272014121002', Nama: 'Bidan Mahir, A.Md.Keb', Jabatan: 'Bidan Mahir', Pangkat: 'III/b', 'Masa Kerja': '10 Tahun 00 Bulan', 'Unit Kerja': 'Dinas Kesehatan', Telp: '087839401535', Status: 'PNS' }
];

const DEMO_CUTI = [
  {
    id_pengajuan: 'CUTI-20261016-1001',
    tanggal_surat: '2026-10-16',
    nomor_surat: '800.1.11.4//Umpeg',
    status_kepegawaian: 'PPPK',
    nip: '198211012025211017',
    nama: 'Rudy, S.Sos.I',
    jabatan: 'Penata Layanan Operasional',
    pangkat_gol: 'IX',
    masa_kerja: '01 Tahun 03 Bulan',
    unit_kerja: 'Dinas Kesehatan',
    jenis_cuti: 'Cuti Tahunan',
    tanggal_mulai: '2026-11-09',
    tanggal_selesai: '2026-11-10',
    lama_cuti: 2,
    alasan_cuti: 'Pulang Kampung ke Rangkas Bitung',
    alamat_cuti: 'Rangkas Bitung',
    telp: '085694964069',
    sisa_cuti_tahunan: 'N=10',
    jenis_pejabat: 'kadinkes',
    atasan_nama: 'Ikhsan Permana, SKM',
    atasan_nip: '197801081998031002',
    pejabat_nama: 'dr. Allin Hendalin Mahdaniar, M.K.M.',
    pejabat_nip: '197610152007012007',
    status_pengajuan: 'Disetujui'
  },
  {
    id_pengajuan: 'CUTI-20261019-1002',
    tanggal_surat: '2026-10-19',
    nomor_surat: '800.1.11.2//Umpeg',
    status_kepegawaian: 'PPPK',
    nip: '199005282025211007',
    nama: 'Deni Sueb, S.IP',
    jabatan: 'Penata Layanan Operasional',
    pangkat_gol: 'IX',
    masa_kerja: '01 Tahun 03 Bulan',
    unit_kerja: 'Dinas Kesehatan',
    jenis_cuti: 'Cuti Sakit',
    tanggal_mulai: '2026-10-23',
    tanggal_selesai: '2026-10-23',
    lama_cuti: 1,
    alasan_cuti: 'Pemeriksaan Kesehatan dan Istirahat Sakit',
    alamat_cuti: 'Kota Tangerang Selatan',
    telp: '085694964069',
    sisa_cuti_tahunan: 'N=11',
    jenis_pejabat: 'kadinkes',
    atasan_nama: 'Ikhsan Permana, SKM',
    atasan_nip: '197801081998031002',
    pejabat_nama: 'dr. Allin Hendalin Mahdaniar, M.K.M.',
    pejabat_nip: '197610152007012007',
    status_pengajuan: 'Disetujui'
  },
  {
    id_pengajuan: 'CUTI-20261026-1003',
    tanggal_surat: '2026-10-26',
    nomor_surat: '800.1.11.3//Umpeg',
    status_kepegawaian: 'PPPK',
    nip: '197505072025212006',
    nama: 'Evie Ervina Rahmawati, SE',
    jabatan: 'Penata Layanan Operasional',
    pangkat_gol: 'IX',
    masa_kerja: '01 Tahun 04 Bulan',
    unit_kerja: 'Dinas Kesehatan',
    jenis_cuti: 'Cuti Melahirkan',
    tanggal_mulai: '2026-11-09',
    tanggal_selesai: '2027-02-09',
    lama_cuti: 90,
    alasan_cuti: 'Melahirkan Anak Kedua',
    alamat_cuti: 'Jl. Matahari Cigado III No. 25, Baleendah -Bandung',
    telp: '0817-222-771',
    sisa_cuti_tahunan: 'N=11',
    jenis_pejabat: 'kadinkes',
    atasan_nama: 'Ikhsan Permana, SKM',
    atasan_nip: '197801081998031002',
    pejabat_nama: 'dr. Allin Hendalin Mahdaniar, M.K.M.',
    pejabat_nip: '197610152007012007',
    status_pengajuan: 'Menunggu'
  },
  {
    id_pengajuan: 'CUTI-20230125-1004',
    tanggal_surat: '2023-01-25',
    nomor_surat: '800.1.11.4//Umpeg',
    status_kepegawaian: 'PNS',
    nip: '198510272014121002',
    nama: 'Bidan Mahir, A.Md.Keb',
    jabatan: 'Bidan Mahir',
    pangkat_gol: 'III/b',
    masa_kerja: '10 Tahun 00 Bulan',
    unit_kerja: 'Dinas Kesehatan',
    jenis_cuti: 'Cuti Tahunan',
    tanggal_mulai: '2023-01-27',
    tanggal_selesai: '2023-01-27',
    lama_cuti: 1,
    alasan_cuti: 'Mengantar Istri Ke Rumah Sakit',
    alamat_cuti: 'Jakarta',
    telp: '087839401535',
    sisa_cuti_tahunan: 'N=12',
    jenis_pejabat: 'kadinkes',
    atasan_nama: 'Ikhsan Permana, SKM',
    atasan_nip: '197801081998031002',
    pejabat_nama: 'dr. Allin Hendalin Mahdaniar, M.K.M.',
    pejabat_nip: '197610152007012007',
    status_pengajuan: 'Disetujui'
  }
];

const DEMO_REKAP = {
  '198211012025211017': {
    'NI PPPK': '198211012025211017',
    'Nama': 'Rudy, S.Sos.I',
    'Unit Kerja': 'Sekretariat',
    'Jatah Cuti': 12,
    'N-2': 0,
    'N-1': 0,
    'N': 10
  },
  '199005282025211007': {
    'NI PPPK': '199005282025211007',
    'Nama': 'Deni Sueb, S.IP',
    'Unit Kerja': 'Sekretariat',
    'Jatah Cuti': 12,
    'N-2': 0,
    'N-1': 2,
    'N': 11
  },
  '197505072025212006': {
    'NI PPPK': '197505072025212006',
    'Nama': 'Evie Ervina Rahmawati, SE',
    'Unit Kerja': 'Sekretariat',
    'Jatah Cuti': 12,
    'N-2': 3,
    'N-1': 5,
    'N': 11
  },
  '198510272014121002': {
    'NIP': '198510272014121002',
    'Nama': 'Bidan Mahir, A.Md.Keb',
    'Unit Kerja': 'Dinas Kesehatan',
    'Jatah Cuti': 12,
    'N-2': 0,
    'N-1': 0,
    'N': 12
  }
};

window.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  document.getElementById('sidebarPejabatNama').textContent = pejabatDefault.kadinkesNama;
  const currentUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (currentUser) {
    document.getElementById('sidebarPetugasNama').textContent = currentUser.nama || currentUser.username;
  }
  checkAuthSession();
  updateApiBadge();

  // Instant Cache First supaya aplikasi terasa sangat ringan & cepat
  const cachedCuti = localStorage.getItem('CACHE_CUTI_LIST');
  const cachedPeg = localStorage.getItem('CACHE_PEGAWAI_LIST');
  if (cachedCuti) {
    try {
      state.cutiList = JSON.parse(cachedCuti);
      state.pegawaiList = cachedPeg ? JSON.parse(cachedPeg) : [];
      renderAllUI();
    } catch (e) { }
  }
  refreshAllData();
});

function toggleMobileSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebarOverlay');
  sb.classList.toggle('-translate-x-full');
  ov.classList.toggle('hidden');
}

function switchMenu(menuName) {
  const currentUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  const role = currentUser ? currentUser.role : 'user';

  // Proteksi keras akses menu:
  // 1. Menu 'rekap' (Cek Sisa & Rekap Cuti / masterdatarekap) HANYA boleh diakses oleh Super Admin
  if (menuName === 'rekap' && role !== 'superadmin') {
    showToast('Akses ditolak: Menu Cek Sisa & Rekap Cuti hanya dapat diakses oleh Super Admin.', true);
    menuName = 'dashboard';
  }
  // 1b. Admin unit tidak boleh mengakses Master Data Pegawai
  if (menuName === 'pegawai' && role === 'admin') {
    showToast('Akses ditolak: Master Data Pegawai tidak tersedia untuk Admin.', true);
    menuName = 'dashboard';
  }
  // 2. Role 'user' HANYA boleh mengakses 'dashboard' dan 'daftar' (serta tombol Ajukan Cuti / Buat Permohonan Cuti)
  if (role === 'user' && !['dashboard', 'daftar'].includes(menuName)) {
    showToast('Akses ditolak: Anda hanya memiliki akses ke Dashboard, Data Pengajuan Cuti, dan Buat Permohonan Cuti.', true);
    menuName = 'dashboard';
  }

  state.activeMenu = menuName;
  const menus = ['dashboard', 'daftar', 'cetak', 'laporan', 'rekap', 'pegawai'];
  const titles = {
    dashboard: ['Dashboard Kepegawaian', 'Sistem Informasi Permohonan dan Pemberian Cuti Dinas Kesehatan Kota Tangerang Selatan'],
    daftar: ['Data Pengajuan Cuti', 'Kelola permohonan cuti pegawai, status persetujuan, dan unduh laporan'],
    cetak: ['Cetak Formulir & Surat Permohonan', 'Pratinjau dan cetak Formulir Permintaan Cuti serta Surat Permohonan Cuti ukuran A4'],
    laporan: ['Cetak Laporan Rekapitulasi Cuti', 'Kelengkapan laporan periodik Triwulan, Semester, dan Tahunan Dinas Kesehatan Kota Tangerang Selatan'],
    rekap: ['Cek Sisa & Rekapitulasi Cuti', 'Lihat sisa cuti tahunan (N) dan riwayat pengajuan cuti pegawai'],
    pegawai: ['Master Data Pegawai', 'Direktori pegawai Dinas Kesehatan Kota Tangerang Selatan']
  };

  menus.forEach(m => {
    const sec = document.getElementById(`menu-${m}`);
    const nav = document.getElementById(`nav-${m}`);
    if (m === menuName) {
      if (sec) sec.classList.remove('hidden');
      if (nav) {
        nav.classList.remove('bg-slate-50', 'text-slate-600', 'hover:bg-slate-50', 'hover:text-slate-900', 'font-semibold');
        nav.classList.add('bg-teal-50', 'text-teal-700', 'border', 'border-teal-200/60', 'font-bold');
      }
    } else {
      if (sec) sec.classList.add('hidden');
      if (nav) {
        nav.classList.remove('bg-teal-50', 'text-teal-700', 'border', 'border-teal-200/60', 'font-bold');
        nav.classList.add('text-slate-600', 'hover:bg-slate-50', 'hover:text-slate-900', 'font-semibold');
      }
    }
  });

  // Pastikan visibilitas menu sidebar tetap terkunci sesuai role setelah perpindahan menu
  if (typeof applyRolePermissions === 'function' && currentUser) {
    const navRekap = document.getElementById('nav-rekap');
    const navCetak = document.getElementById('nav-cetak');
    const navLaporan = document.getElementById('nav-laporan');
    const navPegawai = document.getElementById('nav-pegawai');
    const navKepegawaianHeader = document.getElementById('nav-kepegawaian-header');
    const navConfig = document.getElementById('nav-config');

    if (role !== 'superadmin' && navRekap) {
      navRekap.classList.add('hidden');
      navRekap.style.display = 'none';
    }
    if (role === 'user') {
      [navCetak, navLaporan, navRekap, navPegawai, navKepegawaianHeader, navConfig].forEach(el => {
        if (el) {
          el.classList.add('hidden');
          el.style.display = 'none';
        }
      });
    }
  }

  if (titles[menuName]) {
    document.getElementById('pageHeaderTitle').textContent = titles[menuName][0];
    document.getElementById('pageHeaderSubtitle').textContent = titles[menuName][1];
  }

  if (menuName === 'cetak') {
    populatePrintSelector();
    renderPrintDocument();
  }
  if (menuName === 'laporan') {
    renderLaporanRekap();
  }

  const sb = document.getElementById('sidebar');
  if (sb) sb.classList.add('-translate-x-full');
  const sbOv = document.getElementById('sidebarOverlay');
  if (sbOv) sbOv.classList.add('hidden');
}
window.switchMenu = switchMenu;

function updateApiBadge() {
  const badge = document.getElementById('apiStatusBadge');
  const dot = document.getElementById('apiStatusDot');
  const text = document.getElementById('apiStatusText');

  if (state.apiUrl) {
    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition';
    dot.className = 'w-2 h-2 rounded-full bg-emerald-500';
    text.textContent = 'Google Sheets Aktif';
  } else {
    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition';
    dot.className = 'w-2 h-2 rounded-full bg-amber-500';
    text.textContent = 'Mode Demo';
  }
}

function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  const box = document.getElementById('toastBox');
  const text = document.getElementById('toastMessage');

  text.textContent = msg;
  box.className = isError
    ? 'px-4 py-2.5 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-semibold bg-rose-600 text-white border-rose-700'
    : 'px-4 py-2.5 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-semibold bg-slate-900 text-white border-slate-800';

  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

/**
 * Deteksi otomatis jika baris di Google Sheets bergeser kolomnya
 * (Misal ketika kode lama menulis `CUTI-...` di kolom `nama` dan tanggal di kolom `nip`)
 */
function normalizeCutiItem(raw) {
  const norm = {};
  Object.keys(raw || {}).forEach(k => {
    const cleanKey = k.trim().toLowerCase().replace(/\s+/g, '_');
    norm[cleanKey] = raw[k];
  });

  let id_pengajuan = String(norm.id_pengajuan || norm.id || '');
  let tanggal_surat = String(norm.tanggal_surat || norm.tgl_surat || '');
  let nomor_surat = String(norm.nomor_surat || norm.no_surat || '');
  let status_kepegawaian = String(norm.status_kepegawaian || norm.status_pegawai || (String(norm.nip || '').length === 18 && String(norm.nip || '').includes('202521') ? 'PPPK' : 'PPPK'));
  let nip = String(norm.nip || norm.ni_pppk || '');
  let nama = String(norm.nama || norm.nama_pegawai || '');
  let jabatan = String(norm.jabatan || '');
  let pangkat_gol = String(norm.pangkat_gol || norm.pangkat || norm.golongan || '');

  // Perbaikan cerdas bila kolom di Sheet bergeser (nama berisi 'CUTI-...' dan nip berisi tanggal '2026-...')
  if (nama.startsWith('CUTI-') && /^\d{4}-\d{2}-\d{2}$/.test(nip)) {
    id_pengajuan = nama;
    tanggal_surat = nip;
    nip = jabatan;
    nama = pangkat_gol || 'Pegawai Dinkes';
    jabatan = 'Penata Layanan Operasional';
    pangkat_gol = 'IX';
  }

  // Deteksi otomatis jika NIP PNS (bukan digit 21 PPPK)
  if (!norm.status_kepegawaian && nip) {
    if (!nip.includes('202521') && !nip.includes('202421') && (pangkat_gol.includes('/') || nip.startsWith('1985') || nip.startsWith('1980') || nip.startsWith('197') || nip.startsWith('196'))) {
      status_kepegawaian = 'PNS';
    }
  }

  return {
    id_pengajuan: id_pengajuan || ('CUTI-' + (nip || Math.floor(1000 + Math.random() * 9000))),
    tanggal_surat: tanggal_surat || new Date().toISOString().slice(0, 10),
    nomor_surat: nomor_surat,
    status_kepegawaian: status_kepegawaian || 'PPPK',
    nip: nip,
    nama: nama,
    jabatan: jabatan || 'Penata Layanan Operasional',
    pangkat_gol: pangkat_gol || 'IX',
    masa_kerja: norm.masa_kerja || '01 Tahun 03 Bulan',
    unit_kerja: norm.unit_kerja || norm.perangkat_daerah || 'Dinas Kesehatan',
    jenis_cuti: norm.jenis_cuti || 'Cuti Tahunan',
    tanggal_mulai: norm.tanggal_mulai || norm.tgl_mulai || '',
    tanggal_selesai: norm.tanggal_selesai || norm.tgl_selesai || '',
    lama_cuti: Number(norm.lama_cuti || 1),
    alasan_cuti: norm.alasan_cuti || norm.alasan || '-',
    alamat_cuti: norm.alamat_cuti || norm.alamat || 'Kota Tangerang Selatan',
    telp: String(norm.telp || norm.telepon || norm.no_hp || '-'),
    sisa_cuti_tahunan: norm.sisa_cuti_tahunan || 'N=11',
    sisa_n2: norm.sisa_n2 || '', sisa_n1: norm.sisa_n1 || '', sisa_n: norm.sisa_n || '',
    tembusan: norm.tembusan || '', atasan_jabatan: norm.atasan_jabatan || '', wa_atasan: norm.wa_atasan || '',
    ttd_pengusul: norm.ttd_pengusul || '', ttd_atasan: norm.ttd_atasan || '', ttd_pejabat: norm.ttd_pejabat || '',
    jenis_pejabat: norm.jenis_pejabat || 'kadinkes',
    atasan_nama: norm.atasan_nama || pejabatDefault.atasanNama,
    atasan_nip: String(norm.atasan_nip || pejabatDefault.atasanNip),
    pejabat_nama: norm.pejabat_nama || pejabatDefault.kadinkesNama,
    pejabat_nip: String(norm.pejabat_nip ?? pejabatDefault.kadinkesNip),
    status_pengajuan: norm.status_pengajuan || norm.status || 'Menunggu',
    catatan_atasan: norm.catatan_atasan || ''
  };
}

async function apiGet(params) {
  if (!state.apiUrl) {
    if (params.action === 'getAllCuti') {
      const saved = localStorage.getItem('DEMO_DINKES_CUTI');
      return { status: 200, data: saved ? JSON.parse(saved) : DEMO_CUTI };
    }
    if (params.action === 'getPegawai') {
      const savedPeg = localStorage.getItem('DEMO_DINKES_PEGAWAI');
      return { status: 200, data: savedPeg ? JSON.parse(savedPeg) : DEMO_PEGAWAI };
    }
    if (params.action === 'getRekap') {
      const found = DEMO_REKAP[params.nip];
      if (found) return { status: 200, data: found };
      return { status: 404, error: 'Data rekap tidak ditemukan' };
    }
  }

  const url = new URL(state.apiUrl);
  Object.keys(params).forEach(k => url.searchParams.append(k, params[k]));
  const res = await fetch(url.toString(), { method: 'GET', redirect: 'follow' });
  return await res.json();
}

async function apiPost(payload) {
  if (!state.apiUrl) {
    let list = JSON.parse(localStorage.getItem('DEMO_DINKES_CUTI') || JSON.stringify(DEMO_CUTI));
    let pegList = JSON.parse(localStorage.getItem('DEMO_DINKES_PEGAWAI') || JSON.stringify(DEMO_PEGAWAI));

    // Sinkronisasi otomatis ke list master pegawai lokal jika diisi manual
    const syncLocalPegawai = (item) => {
      const nipVal = String(item.nip || '').trim();
      const namaVal = String(item.nama || '').trim();
      if (!nipVal && !namaVal) return;

      const existingIdx = pegList.findIndex(p => {
        const pNip = String(p.NIP || p['NI PPPK'] || p.nip || '').trim();
        const pNama = String(p.Nama || p.nama || '').trim().toLowerCase();
        return (nipVal && pNip === nipVal) || (namaVal && pNama === namaVal.toLowerCase());
      });

      if (existingIdx !== -1) {
        // Update kolom yang tadinya kosong
        const p = pegList[existingIdx];
        if (!p.NIP && !p['NI PPPK'] && item.nip) p.NIP = item.nip;
        if (!p.Nama && item.nama) p.Nama = item.nama;
        if (!p.Jabatan && item.jabatan) p.Jabatan = item.jabatan;
        if (!p.Pangkat && item.pangkat_gol) p.Pangkat = item.pangkat_gol;
        if (!p['Masa Kerja'] && item.masa_kerja) p['Masa Kerja'] = item.masa_kerja;
        if (!p['Unit Kerja'] && item.unit_kerja) p['Unit Kerja'] = item.unit_kerja;
        if (!p.Telp && item.telp) p.Telp = item.telp;
        if (!p['Atasan Nama'] && item.atasan_nama) p['Atasan Nama'] = item.atasan_nama;
        if (!p['Atasan NIP'] && item.atasan_nip) p['Atasan NIP'] = item.atasan_nip;
        if (!p.Status && item.status_kepegawaian) p.Status = item.status_kepegawaian;
      } else {
        // Tambah pegawai baru
        pegList.push({
          NIP: item.nip || '',
          Nama: item.nama || '',
          Jabatan: item.jabatan || '',
          Pangkat: item.pangkat_gol || '',
          'Masa Kerja': item.masa_kerja || '',
          'Unit Kerja': item.unit_kerja || 'Dinas Kesehatan',
          Telp: item.telp || '',
          'Atasan Nama': item.atasan_nama || '',
          'Atasan NIP': item.atasan_nip || '',
          Status: item.status_kepegawaian || 'PPPK'
        });
      }
      localStorage.setItem('DEMO_DINKES_PEGAWAI', JSON.stringify(pegList));
      state.pegawaiList = pegList;
    };

    if (payload.action === 'create') {
      const newId = 'CUTI-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);
      list.push({ ...payload, id_pengajuan: newId });
      localStorage.setItem('DEMO_DINKES_CUTI', JSON.stringify(list));
      syncLocalPegawai(payload);
      return { status: 200, message: 'Permohonan cuti berhasil disimpan', id: newId };
    }
    if (payload.action === 'update') {
      list = list.map(item => item.id_pengajuan === payload.id_pengajuan ? { ...item, ...payload } : item);
      localStorage.setItem('DEMO_DINKES_CUTI', JSON.stringify(list));
      syncLocalPegawai(payload);
      return { status: 200, message: 'Data permohonan cuti diperbarui' };
    }
    if (payload.action === 'delete') {
      list = list.filter(item => item.id_pengajuan !== payload.id_pengajuan);
      localStorage.setItem('DEMO_DINKES_CUTI', JSON.stringify(list));
      return { status: 200, message: 'Data permohonan cuti dihapus' };
    }
    if (payload.action === 'updateRekapSaldo') {
      const nip = String(payload.nip || '').trim();
      const n2Val = Number(payload.n2 !== undefined ? payload.n2 : 0);
      const n1Val = Number(payload.n1 !== undefined ? payload.n1 : 0);
      const nVal = Number(payload.n !== undefined ? payload.n : 12);
      const totalSisa = n2Val + n1Val + nVal;

      let rekapObj = JSON.parse(localStorage.getItem('DINKES_LOCAL_REKAP_DATA') || JSON.stringify(DEMO_REKAP));
      rekapObj[nip] = {
        'NIP': nip,
        'Nama': payload.nama || '',
        'Jatah Cuti': 12,
        'N-2': n2Val,
        'N-1': n1Val,
        'N': nVal,
        'Sisa Cuti Saat Ini': totalSisa
      };
      localStorage.setItem('DINKES_LOCAL_REKAP_DATA', JSON.stringify(rekapObj));
      return { status: 200, message: `Saldo cuti N-2, N-1, dan N untuk ${nip} berhasil diperbarui` };
    }
  }

  const res = await fetch(state.apiUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

function renderAllUI() {
  if (!state.selectedPrintId && state.cutiList.length > 0) {
    state.selectedPrintId = state.cutiList[0].id_pengajuan;
  }
  renderDashboard();
  renderCutiTable();
  renderPegawaiTable();
  if (typeof renderTableRekapPegawai === 'function') {
    renderTableRekapPegawai();
  }
  populatePegawaiDropdowns();
  populatePrintSelector();
  if (state.activeMenu === 'cetak') renderPrintDocument();
  if (state.activeMenu === 'laporan') renderLaporanRekap();
  lucide.createIcons();
}

async function refreshAllData(showNotif = false) {
  const icon = document.getElementById('refreshIcon');
  icon.classList.add('animate-spin');
  try {
    const [cutiRes, pegRes, userRes] = await Promise.all([
      apiGet({ action: 'getAllCuti' }),
      apiGet({ action: 'getPegawai' }),
      apiGet({ action: 'getUsers' }).catch(() => ({ status: 404, data: [] }))
    ]);

    if (cutiRes.status === 200 && Array.isArray(cutiRes.data)) {
      state.cutiList = cutiRes.data
        .map(normalizeCutiItem)
        .filter(item => item.nama && !item.nama.startsWith('CUTI-'))
        .reverse();
      localStorage.setItem('CACHE_CUTI_LIST', JSON.stringify(state.cutiList));
    }
    if (pegRes.status === 200 && Array.isArray(pegRes.data)) {
      state.pegawaiList = pegRes.data;
      localStorage.setItem('CACHE_PEGAWAI_LIST', JSON.stringify(state.pegawaiList));
    }
    if (userRes && userRes.status === 200 && Array.isArray(userRes.data)) {
      localStorage.setItem('DINKES_SHEET_USERS', JSON.stringify(userRes.data));
    }

    renderAllUI();
    if (showNotif) showToast('Data berhasil disinkronkan');
  } catch (err) {
    console.error(err);
    if (showNotif) showToast('Gagal memuat data: ' + err.message, true);
  } finally {
    icon.classList.remove('animate-spin');
  }
}

function onJenisCutiChange() {
  const jenis = document.getElementById('f_jenis_cuti').value;
  if (jenis === 'Cuti Pelaksanaan Ibadah Haji') {
    document.getElementById('f_jenis_pejabat').value = 'walikota';
    onChangeJenisPejabat();
    if (!document.getElementById('f_alasan_cuti').value) {
      document.getElementById('f_alasan_cuti').value = 'Cuti Pelaksanaan Ibadah Haji Pertama Kali';
    }
    if (!document.getElementById('f_alamat_cuti').value) {
      document.getElementById('f_alamat_cuti').value = 'Arab Saudi';
    }
  } else {
    document.getElementById('f_jenis_pejabat').value = 'kadinkes';
    onChangeJenisPejabat();
  }
}

function onChangeJenisPejabat() {
  const mode = document.getElementById('f_jenis_pejabat').value;
  if (mode === 'walikota') {
    document.getElementById('labelAtasanNama').textContent = 'Kepala Dinas Kesehatan (Kolom VII)';
    document.getElementById('labelAtasanNip').textContent = 'NIP Kepala Dinas Kesehatan';
    document.getElementById('f_atasan_nama').value = pejabatDefault.kadinkesNama;
    document.getElementById('f_atasan_nip').value = pejabatDefault.kadinkesNip;
    document.getElementById('f_pejabat_nama').value = pejabatDefault.walikotaNama;
    document.getElementById('f_pejabat_nip').value = '';
  } else {
    document.getElementById('labelAtasanNama').textContent = 'Atasan Langsung (Kolom VII)';
    document.getElementById('labelAtasanNip').textContent = 'NIP Atasan Langsung';
    document.getElementById('f_atasan_nama').value = pejabatDefault.atasanNama;
    document.getElementById('f_atasan_nip').value = pejabatDefault.atasanNip;
    document.getElementById('f_pejabat_nama').value = pejabatDefault.kadinkesNama;
    document.getElementById('f_pejabat_nip').value = pejabatDefault.kadinkesNip;
  }
}

function quickOpenCutiModalWithJenis(jenis) {
  openFormModal();
  const sel = document.getElementById('f_jenis_cuti');
  if (sel) {
    setJenisCutiForm(jenis);
    syncFormToggles();
  }
}

// Helper untuk menyaring data cuti sesuai hak akses user login:
// - Super Admin: melihat seluruh data Dinas Kesehatan
// - Admin / User Puskesmas & Unit Kerja: HANYA menampilkan data yang Unit Kerjanya SAMA dengan User yang login
function getCutiListForCurrentUser() {
  const currentUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (!currentUser || currentUser.role === 'superadmin') {
    return state.cutiList;
  }

  const normalizeUnit = (str) => String(str || '')
    .toLowerCase()
    .replace(/^(pengajuanunit-|user-)/i, '')
    .replace(/^(uptd|puskesmas|pkm|rsud|rsu|instalasi|bidang|seksi|subbag|sub bagian)\s+/gi, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();

  const userUnitNorm = normalizeUnit(currentUser.unitKerja || currentUser.sourceSheet || '');
  const userLoginNorm = String(currentUser.idLogin || currentUser.idPuskesmas || '').trim().toLowerCase();

  // Sesuai Alur Sistem Login User Puskesmas / Unit Kerja:
  // Pastikan ketika login yang ditampilkan hanya data yang Unit Kerjanya SAMA dengan user yang login
  if (userUnitNorm && userUnitNorm !== 'dinkes' && userUnitNorm !== 'dinaskesehatan' && userUnitNorm !== 'user') {
    return state.cutiList.filter(item => {
      const itemUnitNorm = normalizeUnit(item.unit_kerja || item._sourceSheet || '');
      const itemCreatedBy = String(item.created_by || '').toLowerCase();
      const matchUnit = itemUnitNorm && (
        itemUnitNorm === userUnitNorm ||
        itemUnitNorm.includes(userUnitNorm) ||
        userUnitNorm.includes(itemUnitNorm)
      );
      const matchCreator = userLoginNorm && itemCreatedBy.includes(userLoginNorm);
      return matchUnit || matchCreator;
    });
  }

  return state.cutiList;
}

function renderDashboard() {
  const userCutiList = getCutiListForCurrentUser();
  const currentUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  const isOnlyUser = currentUser && currentUser.role === 'user';

  const total = userCutiList.length;
  const menunggu = userCutiList.filter(c => (c.status_pengajuan || 'Menunggu') === 'Menunggu').length;
  const disetujui = userCutiList.filter(c => c.status_pengajuan === 'Disetujui').length;
  const ditolak = userCutiList.filter(c => ['Tidak Disetujui', 'Ditolak', 'Ditangguhkan', 'Perubahan', 'Dikembalikan'].includes(c.status_pengajuan)).length;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statMenunggu').textContent = menunggu;
  document.getElementById('statDisetujui').textContent = disetujui;
  document.getElementById('statDitolak').textContent = ditolak;

  // Update ring gauge banner dashboard sesuai sisa cuti tahunan user (jika role user)
  const bannerSaldo = document.getElementById('dashBannerSaldoNum');
  if (bannerSaldo) {
    if (isOnlyUser && typeof hitungSaldoCutiBKN === 'function') {
      const saldoUser = hitungSaldoCutiBKN(null, userCutiList);
      bannerSaldo.textContent = String(saldoUser.sisaN ?? 12);
    } else {
      bannerSaldo.textContent = '12';
    }
  }

  const jenisList = [
    { label: 'Cuti Tahunan', color: 'bg-teal-500' },
    { label: 'Cuti Sakit', color: 'bg-amber-500' },
    { label: 'Cuti Melahirkan', color: 'bg-pink-500' },
    { label: 'Cuti Pelaksanaan Ibadah Haji', color: 'bg-indigo-500' }
  ];

  document.getElementById('dashboardJenisBreakdown').innerHTML = jenisList.map(j => {
    const count = userCutiList.filter(c => c.jenis_cuti === j.label).length;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return `
          <div class="space-y-1">
            <div class="flex justify-between text-xs">
              <span class="font-medium text-slate-600">${j.label}</span>
              <span class="font-bold text-slate-900">${count}</span>
            </div>
            <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div class="${j.color} h-full rounded-full" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
  }).join('');

  const recentBody = document.getElementById('dashboardRecentBody');
  const recent = userCutiList.slice(0, 5);
  if (recent.length === 0) {
    recentBody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">Belum ada permohonan cuti atas nama Anda</td></tr>`;
  } else {
    recentBody.innerHTML = recent.map(item => {
      const isItemPNS = String(item.status_kepegawaian || '').toUpperCase() === 'PNS';
      const labelNipPrefix = isItemPNS ? 'NIP.' : 'NI PPPK.';
      const actionBtnHtml = isOnlyUser
        ? `<button onclick="openEditModal('${escapeAttr(item.id_pengajuan)}')" class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold inline-flex items-center gap-1 transition">
            <i data-lucide="pencil" class="w-3 h-3"></i>
            <span>Detail / Edit</span>
          </button>`
        : `<button onclick="bukaCetakUntuk('${escapeAttr(item.id_pengajuan)}')" class="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 font-bold inline-flex items-center gap-1 transition">
            <i data-lucide="printer" class="w-3 h-3"></i>
            <span>Cetak</span>
          </button>`;

      return `
          <tr class="hover:bg-slate-50/80 transition">
            <td class="py-2.5 px-3">
              <div class="font-bold text-slate-900">${escapeHtml(item.nama)}</div>
              <div class="text-[11px] text-slate-400">${labelNipPrefix} ${escapeHtml(item.nip)}</div>
            </td>
            <td class="py-2.5 px-3">
              <div class="font-semibold text-slate-700">${escapeHtml(item.jenis_cuti)}</div>
              <div class="text-[11px] text-slate-400 truncate max-w-[180px]">${escapeHtml(item.alasan_cuti)}</div>
            </td>
            <td class="py-2.5 px-3 whitespace-nowrap">
              <div class="text-slate-700 font-medium">${formatSlashDate(item.tanggal_mulai)} s.d. ${formatSlashDate(item.tanggal_selesai)}</div>
              <span class="text-[11px] font-bold text-teal-600">${item.lama_cuti} Hari Kerja</span>
            </td>
            <td class="py-2.5 px-3">${getStatusBadge(item.status_pengajuan)}</td>
            <td class="py-2.5 px-3 text-right">
              ${actionBtnHtml}
            </td>
          </tr>
        `;
    }).join('');
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function getStatusBadge(status) {
  const s = status || 'Menunggu';
  const styles = {
    'Menunggu': 'bg-amber-50 text-amber-700 border-amber-200/80',
    'Disetujui': 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    'Perubahan': 'bg-sky-50 text-sky-700 border-sky-200/80',
    'Ditangguhkan': 'bg-orange-50 text-orange-700 border-orange-200/80',
    'Tidak Disetujui': 'bg-rose-50 text-rose-700 border-rose-200/80',
    'Ditolak': 'bg-rose-50 text-rose-700 border-rose-200/80',
    'Dikembalikan': 'bg-violet-50 text-violet-700 border-violet-200/80'
  };
  const cls = styles[s] || styles['Menunggu'];
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${cls}">${escapeHtml(s)}</span>`;
}

// Tombol aksi per baris sesuai role:
// - User: hanya bisa Edit ulang jika permohonan berstatus 'Dikembalikan' oleh Admin
// - Admin: Edit, Kembalikan ke User (revisi), Hapus
// - Super Admin: Edit, Hapus
function getRowActionButtons(item) {
  const u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  const role = u ? u.role : 'user';
  const id = escapeAttr(item.id_pengajuan);
  const status = item.status_pengajuan || 'Menunggu';
  const editBtn = `<button onclick="openEditModal('${id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition" title="Edit"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>`;
  const delBtn = `<button onclick="hapusCuti('${id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" title="Hapus"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`;
  const returnBtn = `<button onclick="kembalikanKeUser('${id}')" class="p-1.5 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition" title="Kembalikan ke User untuk direvisi"><i data-lucide="undo-2" class="w-3.5 h-3.5"></i></button>`;
  if (role === 'user') {
    return status === 'Dikembalikan' ? editBtn : '';
  }
  if (role === 'admin') {
    return editBtn + (status !== 'Dikembalikan' && status !== 'Disetujui' ? returnBtn : '') + delBtn;
  }
  return editBtn + delBtn;
}

async function kembalikanKeUser(id) {
  const item = state.cutiList.find(c => c.id_pengajuan === id);
  if (!item) return;
  const catatan = prompt(`Alasan pengembalian permohonan ${item.nama} ke User (wajib diisi):`, item.catatan_atasan || '');
  if (catatan === null) return;
  if (!catatan.trim()) { showToast('Alasan pengembalian wajib diisi', true); return; }
  try {
    const res = await apiPost({ ...item, action: 'update', id_pengajuan: id, status_pengajuan: 'Dikembalikan', catatan_atasan: catatan.trim() });
    if (res.status === 200) {
      showToast('Permohonan dikembalikan ke User untuk direvisi');
      await refreshAllData();
    } else {
      showToast(res.error || 'Gagal mengembalikan permohonan', true);
    }
  } catch (err) {
    showToast('Gagal menghubungi server: ' + err.message, true);
  }
}

// Admin: arahkan ke daftar pengajuan 'Menunggu' unitnya untuk diteruskan/diajukan ke Super Admin
function ajukanKeSuperAdmin() {
  switchMenu('daftar');
  const f = document.getElementById('filterStatus');
  if (f) { f.value = 'Menunggu'; renderCutiTable(); }
  showToast('Pengajuan unit Anda berstatus Menunggu ditampilkan; data otomatis diteruskan ke Super Admin.');
}

let pageDaftarCuti = 1;
const PER_PAGE_CUTI = 20;

function changePageDaftarCuti(newPage) {
  pageDaftarCuti = newPage;
  renderCutiTable();
}

function renderCutiTable() {
  const q = (document.getElementById('searchInput').value || '').toLowerCase();
  const jenis = document.getElementById('filterJenis').value;
  const status = document.getElementById('filterStatus').value;
  const currentUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  const isOnlyUser = currentUser && currentUser.role === 'user';

  // Gunakan daftar yang sudah disaring berdasarkan hak akses user (Super Admin / Admin Unit / User Pribadi)
  const baseList = getCutiListForCurrentUser();

  const filtered = baseList.filter(item => {
    const matchQ = !q ||
      String(item.nama || '').toLowerCase().includes(q) ||
      String(item.nip || '').toLowerCase().includes(q) ||
      String(item.id_pengajuan || '').toLowerCase().includes(q) ||
      String(item.alasan_cuti || '').toLowerCase().includes(q) ||
      String(item.unit_kerja || '').toLowerCase().includes(q);
    const matchJenis = !jenis || item.jenis_cuti === jenis;
    const matchStatus = !status || (item.status_pengajuan || 'Menunggu') === status;

    return matchQ && matchJenis && matchStatus;
  });

  const tbody = document.getElementById('cutiTableBody');
  const empty = document.getElementById('emptyState');
  const paginationEl = document.getElementById('cutiTablePagination');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.classList.remove('hidden');
    if (paginationEl) paginationEl.innerHTML = '';
    return;
  }

  empty.classList.add('hidden');

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / PER_PAGE_CUTI) || 1;
  if (pageDaftarCuti > totalPages) pageDaftarCuti = totalPages;
  if (pageDaftarCuti < 1) pageDaftarCuti = 1;

  const startIndex = (pageDaftarCuti - 1) * PER_PAGE_CUTI;
  const pagedItems = filtered.slice(startIndex, startIndex + PER_PAGE_CUTI);

  tbody.innerHTML = pagedItems.map(item => {
    const isItemPNS = String(item.status_kepegawaian || '').toUpperCase() === 'PNS';
    const labelNipPrefix = isItemPNS ? 'NIP.' : 'NI PPPK.';
    const statusBadgeMini = isItemPNS
      ? `<span class="ml-1.5 px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">PNS</span>`
      : `<span class="ml-1.5 px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-teal-50 text-teal-700 border border-teal-200/60">PPPK</span>`;

    const createdByLabel = item.created_by
      ? `<div class="text-[10px] text-slate-400 mt-1 flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-teal-500"></span>Oleh: <span class="font-semibold text-slate-600">${escapeHtml(item.created_by)}</span></div>`
      : '';

    const cetakBtnHtml = isOnlyUser ? '' : `
              <button onclick="bukaCetakUntuk('${escapeAttr(item.id_pengajuan)}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-teal-600 text-white hover:bg-teal-700 transition inline-flex items-center gap-1">
                <i data-lucide="printer" class="w-3 h-3"></i>
                <span>Cetak</span>
              </button>`;

    return `
        <tr class="hover:bg-slate-50/70 transition">
          <td class="py-3 px-4 align-top">
            <div class="font-mono text-[11px] font-bold text-teal-700">${escapeHtml(item.id_pengajuan || '-')}</div>
            <div class="text-[11px] text-slate-400 mt-0.5">${formatLongIndoDate(item.tanggal_surat)}</div>
            ${createdByLabel}
          </td>
          <td class="py-3 px-4 align-top">
            <div class="font-bold text-slate-900 flex items-center">${escapeHtml(item.nama || '-')}${statusBadgeMini}</div>
            <div class="text-[11px] text-slate-500">${labelNipPrefix} ${escapeHtml(item.nip || '-')}</div>
            <div class="text-[11px] text-slate-400">${escapeHtml(item.jabatan || '')} • Gol. ${escapeHtml(item.pangkat_gol || 'IX')}</div>
          </td>
          <td class="py-3 px-4 align-top max-w-xs">
            <div class="font-semibold text-slate-800">${escapeHtml(item.jenis_cuti || '-')}</div>
            <div class="text-[11px] text-slate-500 line-clamp-2 mt-0.5">${escapeHtml(item.alasan_cuti || '-')}</div>
          </td>
          <td class="py-3 px-4 align-top whitespace-nowrap">
            <div class="font-medium text-slate-700">${formatSlashDate(item.tanggal_mulai)} s.d. ${formatSlashDate(item.tanggal_selesai)}</div>
            <span class="inline-block mt-1 px-2 py-0.5 bg-teal-50 text-teal-700 rounded text-[11px] font-bold">${escapeHtml(String(item.lama_cuti || 1))} Hari Kerja</span>
          </td>
          <td class="py-3 px-4 align-top text-slate-500">
            ${item.jenis_pejabat === 'walikota' ? '<span class="font-semibold text-indigo-600">Wali Kota Tangsel</span>' : 'Kepala Dinas Kesehatan'}
          </td>
          <td class="py-3 px-4 align-top">${getStatusBadge(item.status_pengajuan)}</td>
          <td class="py-3 px-4 align-top text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              ${cetakBtnHtml}
              ${getRowActionButtons(item)}
            </div>
          </td>
        </tr>
      `;
  }).join('');

  if (paginationEl) {
    paginationEl.innerHTML = `
          <div class="text-xs text-slate-500">
            Menampilkan <span class="font-bold text-slate-800">${startIndex + 1}</span> - <span class="font-bold text-slate-800">${Math.min(startIndex + PER_PAGE_CUTI, totalItems)}</span> dari <span class="font-bold text-slate-800">${totalItems}</span> permohonan
          </div>
          <div class="flex items-center gap-1.5">
            <button onclick="changePageDaftarCuti(${pageDaftarCuti - 1})" ${pageDaftarCuti <= 1 ? 'disabled' : ''} class="px-3 py-1 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition">
              Prev
            </button>
            <span class="px-2.5 py-1 text-xs font-bold text-teal-800 bg-teal-50 rounded-lg border border-teal-200/60">
              ${pageDaftarCuti} / ${totalPages}
            </span>
            <button onclick="changePageDaftarCuti(${pageDaftarCuti + 1})" ${pageDaftarCuti >= totalPages ? 'disabled' : ''} class="px-3 py-1 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition">
              Next
            </button>
          </div>
        `;
  }
}

function bukaCetakUntuk(id) {
  state.selectedPrintId = id;
  switchMenu('cetak');
}

function populatePrintSelector() {
  const sel = document.getElementById('selectCetakCuti');
  const searchInp = document.getElementById('searchCetakCuti');
  if (!sel || !searchInp) return;

  if (state.cutiList.length === 0) {
    sel.value = '';
    searchInp.value = '';
    return;
  }

  if (!state.selectedPrintId && state.cutiList[0]) {
    state.selectedPrintId = state.cutiList[0].id_pengajuan;
  }

  const activeItem = state.cutiList.find(c => c.id_pengajuan === state.selectedPrintId) || state.cutiList[0];
  if (activeItem) {
    state.selectedPrintId = activeItem.id_pengajuan;
    sel.value = activeItem.id_pengajuan;
    searchInp.value = `${activeItem.nama} — ${activeItem.jenis_cuti} (${formatSlashDate(activeItem.tanggal_mulai)})`;
  }
}

function showSuggestCetak(query) {
  ALL_SUGGEST_BOXES.forEach(id => {
    if (id !== 'suggestBoxCetak') {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    }
  });

  const box = document.getElementById('suggestBoxCetak');
  if (!box) return;

  const q = String(query || '').trim().toLowerCase();
  // Jika teks di input masih sama persis dengan label yang sedang terpilih, tampilkan semua agar mudah ganti
  const currentItem = state.cutiList.find(c => c.id_pengajuan === state.selectedPrintId);
  const currentLabel = currentItem ? `${currentItem.nama} — ${currentItem.jenis_cuti} (${formatSlashDate(currentItem.tanggal_mulai)})`.toLowerCase() : '';
  const effectiveQ = (q === currentLabel) ? '' : q;

  const matches = state.cutiList.filter(c => {
    if (!effectiveQ) return true;
    return String(c.nama || '').toLowerCase().includes(effectiveQ) ||
      String(c.nip || '').toLowerCase().includes(effectiveQ) ||
      String(c.jenis_cuti || '').toLowerCase().includes(effectiveQ) ||
      String(c.id_pengajuan || '').toLowerCase().includes(effectiveQ);
  });

  if (matches.length === 0) {
    box.innerHTML = `<div class="px-3.5 py-2.5 text-[11px] text-slate-400 italic">Permohonan tidak ditemukan</div>`;
    box.classList.remove('hidden');
    return;
  }

  box.innerHTML = matches.slice(0, 20).map(c => `
        <button type="button" onclick="selectCetakItem('${escapeAttr(c.id_pengajuan)}')" class="w-full text-left px-3.5 py-2 hover:bg-teal-50/80 transition flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-bold text-slate-800 truncate">${highlightMatch(c.nama, effectiveQ)}</div>
            <div class="text-[10px] text-slate-500 truncate">NI PPPK/NIP: ${highlightMatch(c.nip, effectiveQ)} • ${escapeHtml(c.jenis_cuti)} (${formatSlashDate(c.tanggal_mulai)})</div>
          </div>
          <span class="shrink-0 text-[10px] font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-md">Cetak</span>
        </button>
      `).join('');

  box.classList.remove('hidden');
}

function selectCetakItem(id) {
  state.selectedPrintId = id;
  const sel = document.getElementById('selectCetakCuti');
  if (sel) sel.value = id;
  populatePrintSelector();
  closeAllSuggestBoxes();
  renderPrintDocument();
}

function clearSearchCetak() {
  const inp = document.getElementById('searchCetakCuti');
  if (inp) {
    inp.value = '';
    inp.focus();
    showSuggestCetak('');
  }
}

function openEditFromPrint() {
  const id = document.getElementById('selectCetakCuti').value;
  if (id) openEditModal(id);
}

function terbilangHari(n) {
  const angka = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  n = parseInt(n, 10);
  if (isNaN(n) || n <= 0) return 'Satu';
  if (n < 12) return angka[n];
  if (n < 20) return angka[n - 10] + ' Belas';
  if (n < 100) {
    const puluh = Math.floor(n / 10);
    const sisa = n % 10;
    return angka[puluh] + ' Puluh' + (sisa > 0 ? ' ' + angka[sisa] : '');
  }
  return String(n);
}

function renderPrintDocument() {
  const id = document.getElementById('selectCetakCuti').value || state.selectedPrintId;
  state.selectedPrintId = id;
  const mode = document.getElementById('selectModeDokumen').value || 'auto';
  const item = state.cutiList.find(c => c.id_pengajuan === id) || state.cutiList[0];

  const previewBox = document.getElementById('printPreviewBox');
  const printArea = document.getElementById('printArea');

  if (!item) {
    previewBox.innerHTML = `<div class="py-20 text-center text-slate-400 text-xs">Pilih atau buat data pengajuan cuti terlebih dahulu.</div>`;
    printArea.innerHTML = '';
    return;
  }

  const isWalikota = item.jenis_pejabat === 'walikota';
  const ythTujuan = isWalikota
    ? `Wali Kota Tangerang Selatan`
    : `Kepala Dinas Kesehatan <br>Kota Tangerang Selatan`;

  const isTahunan = item.jenis_cuti === 'Cuti Tahunan';
  const isSakit = item.jenis_cuti === 'Cuti Sakit';
  const isMelahirkan = item.jenis_cuti === 'Cuti Melahirkan';
  const isHaji = item.jenis_cuti === 'Cuti Pelaksanaan Ibadah Haji' || item.jenis_cuti === 'Cuti Karena Alasan Penting';

  // Cek Status Kepegawaian (PNS vs PPPK)
  const isPNS = String(item.status_kepegawaian || '').toUpperCase() === 'PNS';
  const labelNip = isPNS ? 'NIP' : 'NI PPPK';
  const labelNipDot = isPNS ? 'NIP.' : 'NI PPPK.';

  // Hitung Saldo Cuti N-2, N-1, N secara presisi
  let sisaN2 = '0 HK', sisaN1 = '0 HK', sisaN = '12 HK';
  if (typeof hitungSaldoCutiBKN === 'function') {
    const rawRekap = (typeof DEMO_REKAP !== 'undefined' && DEMO_REKAP[item.nip]) ? DEMO_REKAP[item.nip] : null;
    const pegHistory = state.cutiList.filter(c => String(c.nip).trim() === String(item.nip).trim());
    const saldo = hitungSaldoCutiBKN(rawRekap, pegHistory);
    sisaN2 = `${saldo.sisaN2} HK`;
    sisaN1 = `${saldo.sisaN1} HK`;
    sisaN = `${saldo.sisaN} HK`;
  } else if (item.sisa_cuti_tahunan) {
    sisaN = item.sisa_cuti_tahunan;
  }

  const judulBagianVII = isWalikota
    ? 'PERTIMBANGAN KEPALA DINAS KESEHATAN KOTA TANGERANG SELATAN'
    : 'PERTIMBANGAN ATASAN LANGSUNG';

  const blokTtdVII = isWalikota
    ? `<div>Kepala,</div>
           <div style="height: 44px;"></div>
           <div class="font-bold underline">${escapeHtml(item.atasan_nama || pejabatDefault.kadinkesNama)}</div>
           <div>NIP. ${escapeHtml(item.atasan_nip || pejabatDefault.kadinkesNip)}</div>`
    : `<div style="height: 48px;"></div>
           <div class="font-bold underline">${escapeHtml(item.atasan_nama || pejabatDefault.atasanNama)}</div>
           <div>NIP. ${escapeHtml(item.atasan_nip || pejabatDefault.atasanNip)}</div>`;

  const blokTtdVIII = isWalikota
    ? `<div>Wali Kota Tangerang Selatan</div>
           <div style="height: 44px;"></div>
           <div class="font-bold underline">${escapeHtml(item.pejabat_nama || pejabatDefault.walikotaNama)}</div>`
    : `<div style="height: 48px;"></div>
           <div class="font-bold underline">${escapeHtml(item.pejabat_nama || pejabatDefault.kadinkesNama)}</div>
           <div>NIP. ${escapeHtml(item.pejabat_nip || pejabatDefault.kadinkesNip)}</div>`;

  const sameDay = item.tanggal_mulai === item.tanggal_selesai;
  const periodeNarasi = sameDay
    ? `terhitung mulai tanggal ${formatLongIndoDate(item.tanggal_mulai)}`
    : `terhitung mulai tanggal ${formatLongIndoDate(item.tanggal_mulai)} s.d. ${formatLongIndoDate(item.tanggal_selesai)}`;

  // ==========================================
  // 1. FORMULIR PERMINTAAN & PEMBERIAN CUTI (PNS & PPPK)
  // ==========================================
  const ck = (b) => (b ? '&#8730;' : '');
  const jenisDipilih = item.jenis_cuti || '';
  const daftarJenis = ['Cuti Tahunan', 'Cuti Besar', 'Cuti Sakit', 'Cuti Melahirkan', 'Cuti Karena Alasan Penting', 'Cuti di Luar Tanggungan Negara'];
  if (jenisDipilih && !daftarJenis.includes(jenisDipilih)) daftarJenis.push(jenisDipilih);
  const sN2 = item.sisa_n2 || sisaN2;
  const sN1 = item.sisa_n1 || sisaN1;
  const sN = item.sisa_n || sisaN;
  const rowsJenis = daftarJenis.map((j, i) => `
            <tr><td style="width:50%;">${i + 1}. ${j}</td><td class="text-center">${ck(jenisDipilih === j)}</td></tr>`).join('');
  const rowsCatatan = daftarJenis.map((j, i) => `
            <tr><td style="width:50%;">${i + 1}. ${j}${j === 'Cuti Tahunan' ? ` <span style="font-size:10px;">(Sisa N-2: ${escapeHtml(sN2)}; N-1: ${escapeHtml(sN1)}; N: ${escapeHtml(sN)})</span>` : ''}</td><td class="text-center">${ck(jenisDipilih === j)}</td></tr>`).join('');
  const ttdImg = (src) => (src && /^data:image|^https?:/.test(src))
    ? `<img src="${src}" class="ttd-img" alt="TTD">`
    : '<div style="height:55px;"></div>';
  const stAtasan = item.status_atasan || item.status_pengajuan;
  const stPejabat = item.status_pengajuan;
  const rowKeputusan = (st) => `
            <tr class="text-center" style="height:22px;">
              <td>${ck(st === 'Disetujui')}</td><td>${ck(st === 'Perubahan')}</td><td>${ck(st === 'Ditangguhkan')}</td><td>${ck(st === 'Tidak Disetujui')}</td>
            </tr>`;
  const namaAtasan = item.atasan_nama || (isWalikota ? pejabatDefault.kadinkesNama : pejabatDefault.atasanNama);
  const nipAtasan = item.atasan_nip || (isWalikota ? pejabatDefault.kadinkesNip : pejabatDefault.atasanNip);
  const namaPejabat = item.pejabat_nama || (isWalikota ? pejabatDefault.walikotaNama : pejabatDefault.kadinkesNama);
  const nipPejabat = isWalikota ? (item.pejabat_nip || '') : (item.pejabat_nip || pejabatDefault.kadinkesNip);

  const formulirHtml = `
        <div class="print-sheet f4">
          <div class="flex justify-end mb-4">
            <div style="width: 50%;" class="leading-snug">
              <div>Tangerang Selatan, ${formatLongIndoDate(item.tanggal_surat)}</div>
              <div>Kepada :</div>
              <div class="flex gap-1"><span>Yth.</span><div class="font-bold">${ythTujuan}</div></div>
              <div style="padding-left: 26px;">di Tangerang Selatan</div>
            </div>
          </div>

          <div class="text-center font-bold uppercase mb-3" style="font-size: 12.5px;">FORMULIR PERMINTAAN DAN PEMBERIAN CUTI</div>

          <table class="print-table">
            <tr><td colspan="4" class="font-bold">I. DATA PEGAWAI</td></tr>
            <tr>
              <td style="width:22%;">Nama</td><td style="width:28%;">${escapeHtml(item.nama)}</td>
              <td style="width:22%;">${labelNip}</td><td style="width:28%;">${escapeHtml(item.nip)}</td>
            </tr>
            <tr>
              <td>Jabatan</td><td>${escapeHtml(item.jabatan)}</td>
              <td>Masa Kerja</td><td>${escapeHtml(item.masa_kerja)}</td>
            </tr>
            <tr><td>Perangkat Daerah</td><td colspan="3">${escapeHtml(item.unit_kerja || 'Dinas Kesehatan Kota Tangerang Selatan')}</td></tr>
          </table>

          <table class="print-table">
            <tr><td colspan="2" class="font-bold">II. JENIS CUTI YANG DIAMBIL</td></tr>
            ${rowsJenis}
          </table>

          <table class="print-table">
            <tr><td class="font-bold">III. ALASAN CUTI</td></tr>
            <tr><td style="height: 26px;">${escapeHtml(item.alasan_cuti)}</td></tr>
          </table>

          <table class="print-table">
            <tr><td colspan="6" class="font-bold">IV. LAMANYA CUTI</td></tr>
            <tr>
              <td style="width:14%;">Selama</td>
              <td style="width:20%;">${escapeHtml(String(item.lama_cuti))} (${terbilangHari(item.lama_cuti)}) Hari Kerja</td>
              <td style="width:16%;">mulai tanggal</td>
              <td style="width:18%;">${formatLongIndoDate(item.tanggal_mulai)}</td>
              <td style="width:12%;" class="text-center">s.d.</td>
              <td style="width:20%;">${formatLongIndoDate(item.tanggal_selesai)}</td>
            </tr>
          </table>

          <table class="print-table">
            <tr><td colspan="2" class="font-bold">V. CATATAN CUTI</td></tr>
            ${rowsCatatan}
          </table>

          <table class="print-table">
            <tr><td colspan="3" class="font-bold">VI. ALAMAT SELAMA MENJALANKAN CUTI</td></tr>
            <tr>
              <td rowspan="2" style="width:34%; vertical-align: top;">${escapeHtml(item.alamat_cuti)}</td>
              <td style="width:33%;">TELP</td>
              <td style="width:33%;">${escapeHtml(item.telp)}</td>
            </tr>
            <tr>
              <td colspan="2" style="vertical-align: top;">
                <div>Hormat saya</div>
                <div class="text-center mt-2">
                  ${ttdImg(item.ttd_pengusul)}
                  <div class="underline">${escapeHtml(item.nama)}</div>
                  <div>${labelNipDot} ${escapeHtml(item.nip)}</div>
                </div>
              </td>
            </tr>
          </table>

          <table class="print-table">
            <tr><td colspan="4" class="font-bold">VII. ${judulBagianVII}</td></tr>
            <tr class="text-center">
              <td style="width:25%;">DISETUJUI</td><td style="width:25%;">PERUBAHAN</td><td style="width:25%;">DITANGGUHKAN</td><td style="width:25%;">TIDAK DISETUJUI</td>
            </tr>
            ${rowKeputusan(stAtasan)}
            <tr>
              <td colspan="3" style="height: 100px;"></td>
              <td class="text-center" style="vertical-align: bottom;">
                ${isWalikota ? '<div>Kepala,</div>' : ''}
                ${ttdImg(item.ttd_atasan)}
                <div class="underline">${escapeHtml(namaAtasan)}</div>
                <div>NIP. ${escapeHtml(nipAtasan)}</div>
              </td>
            </tr>
          </table>

          <table class="print-table">
            <tr><td colspan="4" class="font-bold">VIII. KEPUTUSAN PEJABAT YANG BERWENANG MEMBERIKAN CUTI</td></tr>
            <tr class="text-center">
              <td style="width:25%;">DISETUJUI</td><td style="width:25%;">PERUBAHAN</td><td style="width:25%;">DITANGGUHKAN</td><td style="width:25%;">TIDAK DISETUJUI</td>
            </tr>
            ${rowKeputusan(stPejabat)}
            <tr>
              <td colspan="3" style="height: 100px;"></td>
              <td class="text-center" style="vertical-align: bottom;">
                ${isWalikota ? '<div>Wali Kota Tangerang Selatan</div>' : ''}
                ${ttdImg(item.ttd_pejabat)}
                <div class="underline">${escapeHtml(namaPejabat)}</div>
                ${nipPejabat ? `<div>NIP. ${escapeHtml(nipPejabat)}</div>` : ''}
              </td>
            </tr>
          </table>
        </div>
      `;

  // ==========================================
  // 2. SURAT PERMOHONAN PEGAWAI (PNS & PPPK)
  // ==========================================
  const suratHtml = `
        <div class="print-sheet text-[13.5px] leading-relaxed pt-2">
          <div class="flex justify-end mb-8">
            <div class="w-80 leading-snug">
              <div>Tangerang Selatan, ${formatLongIndoDate(item.tanggal_surat)}</div>
              <div class="mt-2">Kepada :</div>
              <div class="flex gap-1.5">
                <span>Yth.</span>
                <div>
                  <div>${ythTujuan}</div>
                  <div>di</div>
                  <div class="pl-8">Tangerang Selatan</div>
                </div>
              </div>
            </div>
          </div>

          <p class="mb-4">Yang bertanda tangan di bawah ini:</p>

          <table class="mb-6 ml-2" style="border-collapse: collapse; width: 95%;">
            <tr>
              <td class="py-1" style="width: 210px;">Nama</td>
              <td class="py-1" style="width: 15px;">:</td>
              <td class="py-1 font-semibold">${escapeHtml(item.nama)}</td>
            </tr>
            <tr>
              <td class="py-1">${labelNip}</td>
              <td class="py-1">:</td>
              <td class="py-1">${escapeHtml(item.nip)}</td>
            </tr>
            <tr>
              <td class="py-1">Pangkat/Golongan Ruang</td>
              <td class="py-1">:</td>
              <td class="py-1">${escapeHtml(item.pangkat_gol || (isPNS ? 'III/a' : 'IX'))}</td>
            </tr>
            <tr>
              <td class="py-1">Jabatan</td>
              <td class="py-1">:</td>
              <td class="py-1">${escapeHtml(item.jabatan)}</td>
            </tr>
            <tr>
              <td class="py-1">Unit Kerja</td>
              <td class="py-1">:</td>
              <td class="py-1">${escapeHtml(item.unit_kerja || 'Dinas Kesehatan')}</td>
            </tr>
          </table>

          <p class="mb-4 text-justify leading-7">
            Memberitahukan dengan hormat, bahwa saya mengajukan permohonan ${escapeHtml((item.jenis_cuti || 'cuti tahunan').toLowerCase())} selama ${escapeHtml(String(item.lama_cuti))} (${terbilangHari(item.lama_cuti)}) Hari Kerja ${periodeNarasi} dikarenakan ${escapeHtml(item.alasan_cuti)}.
          </p>

          <p class="mb-10 text-justify leading-7">
            Demikianlah, permintaan ini saya buat untuk dapat dipertimbangkan sebagaimana mestinya.
          </p>

          <div class="flex justify-end mb-16 pr-8">
            <div class="text-center w-64">
              <div>Hormat Saya,</div>
              <div style="height: 68px;"></div>
              <div class="font-bold underline">${escapeHtml(item.nama)}</div>
              <div>${labelNipDot} ${escapeHtml(item.nip)}</div>
            </div>
          </div>

          <div class="text-[12.5px]">
            <div class="underline font-semibold">Tembusan:</div>
            <div>Yth. Kepala BKPSDM Kota Tangerang Selatan.</div>
          </div>
        </div>
      `;

  // ==========================================
  // 3. SURAT IZIN RESMI DINAS KESEHATAN
  // (SURAT IZIN CUTI TAHUNAN / SAKIT / MELAHIRKAN)
  // ==========================================
  const tahunSurat = new Date(item.tanggal_surat || new Date()).getFullYear();
  let judulSuratIzin = 'SURAT IZIN CUTI TAHUNAN';
  let namaCutiSurat = 'Cuti Tahunan';
  let nomorSuratDefault = `800.1.11.4//Umpeg`;
  let narasiPoin1 = `Diberikan <b>Cuti Tahunan</b> kepada :`;
  let narasiSelama = `selama ${escapeHtml(String(item.lama_cuti))} (${terbilangHari(item.lama_cuti)}) Hari Kerja, ${periodeNarasi}, dengan ketentuan sebagai berikut:`;

  if (isMelahirkan) {
    judulSuratIzin = 'SURAT IZIN CUTI MELAHIRKAN';
    namaCutiSurat = 'Cuti Melahirkan';
    nomorSuratDefault = `800.1.11.3//Umpeg`;
    narasiPoin1 = `Diberikan <b>Cuti Melahirkan</b> kepada :`;
    narasiSelama = `selama ${escapeHtml(String(item.lama_cuti))} (${terbilangHari(item.lama_cuti)}) Hari Kerja, ${periodeNarasi}, dengan ketentuan sebagai berikut:`;
  } else if (isSakit) {
    judulSuratIzin = 'SURAT IZIN CUTI SAKIT';
    namaCutiSurat = 'Cuti Sakit';
    nomorSuratDefault = `800.1.11.2//Umpeg`;
    narasiPoin1 = `Diberikan <b>Cuti Sakit</b> kepada :`;
  } else if (jenisDipilih && jenisDipilih !== 'Cuti Tahunan') {
    judulSuratIzin = 'SURAT IZIN ' + jenisDipilih.toUpperCase();
    namaCutiSurat = jenisDipilih;
    narasiPoin1 = `Diberikan <b>${escapeHtml(jenisDipilih)}</b> kepada :`;
    narasiSelama = `Selama ${escapeHtml(String(item.lama_cuti))} (${terbilangHari(item.lama_cuti)}) Hari Kerja dikarenakan Sakit , ${periodeNarasi} , dengan ketentuan sebagai berikut:`;
  }

  const nomorSuratFinal = item.nomor_surat || nomorSuratDefault.replace('//', '/...../');

  const suratIzinResmiHtml = `
        <div class="print-sheet surat-izin leading-relaxed pt-1">
          <!-- KOP SURAT RESMI PEMKOT TANGSEL -->
          <div class="flex items-center gap-4 pb-2 border-b-[3px] border-black">
            <img src="assets/images/brand/logo.png" alt="Logo Kota Tangerang Selatan" class="w-20 h-24 object-contain">
            <div class="flex-1 text-center pr-10">
              <div class="text-[14px] font-bold tracking-wide uppercase">PEMERINTAH KOTA TANGERANG SELATAN</div>
              <div class="text-[18px] font-extrabold tracking-wider uppercase font-serif">DINAS KESEHATAN</div>
              <div class="text-[11px] leading-tight mt-0.5 font-sans">Jalan Cendekia, Ciater, Serpong, Kota Tangerang Selatan-Banten</div>
              <div class="text-[11px] leading-tight font-sans">Telepon (021) 29307897 Faksimili (021) 29307989</div>
              <div class="text-[10.5px] leading-tight font-sans">Laman dinkes.tangerangselatankota.go.id , pos-el dinkes@tangerangselatankota.go.id</div>
            </div>
          </div>

          <!-- JUDUL DAN NOMOR SURAT -->
          <div class="text-center my-5">
            <div class="text-[13.5px] uppercase tracking-wide">${judulSuratIzin}</div>
            <div class="text-[13px] mt-0.5">Nomor : ${escapeHtml(nomorSuratFinal)}</div>
          </div>

          <!-- ISI SURAT POIN 1 -->
          <div class="space-y-3 text-justify">
            <div class="flex items-start gap-2">
              <span class="font-bold">1.</span>
              <div class="flex-1">
                <div>${narasiPoin1}</div>
                <table class="my-2.5 ml-4" style="border-collapse: collapse; width: 90%;">
                  <tr>
                    <td class="py-0.5" style="width: 170px;">Nama</td>
                    <td class="py-0.5" style="width: 15px;">:</td>
                    <td class="py-0.5 font-bold">${escapeHtml(item.nama)}</td>
                  </tr>
                  <tr>
                    <td class="py-0.5">${labelNip}</td>
                    <td class="py-0.5">:</td>
                    <td class="py-0.5">${escapeHtml(item.nip)}</td>
                  </tr>
                  <tr>
                    <td class="py-0.5">Pangkat/Gol</td>
                    <td class="py-0.5">:</td>
                    <td class="py-0.5">${escapeHtml(item.pangkat_gol || (isPNS ? 'III/a' : 'IX'))}</td>
                  </tr>
                  <tr>
                    <td class="py-0.5">Jabatan</td>
                    <td class="py-0.5">:</td>
                    <td class="py-0.5">${escapeHtml(item.jabatan)}</td>
                  </tr>
                  <tr>
                    <td class="py-0.5">Satuan Organisasi</td>
                    <td class="py-0.5">:</td>
                    <td class="py-0.5">${escapeHtml(item.unit_kerja || 'Dinas Kesehatan Kota Tangerang Selatan')}</td>
                  </tr>
                </table>

                <div class="mt-2 text-justify">
                  ${narasiSelama}
                </div>

                <div class="mt-2 space-y-1.5 ml-1">
                  <div class="flex items-start gap-2 text-justify">
                    <span>a.</span>
                    <div class="flex-1">Sebelum menjalankan <b>${namaCutiSurat}</b>, wajib menyerahkan pekerjaannya kepada atasan langsung.</div>
                  </div>
                  <div class="flex items-start gap-2 text-justify">
                    <span>b.</span>
                    <div class="flex-1">Setelah menjalankan <b>${namaCutiSurat}</b>, wajib melaporkan diri kepada atasan langsungnya dan bekerja kembali sebagaimana mestinya.</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- ISI SURAT POIN 2 -->
            <div class="flex items-start gap-2 pt-1 text-justify">
              <span class="font-bold">2.</span>
              <div class="flex-1">
                Demikian Surat <b>${namaCutiSurat}</b> ini dibuat untuk dapat di pertimbangkan sebagaimana mestinya.
              </div>
            </div>
          </div>

          <!-- TANDA TANGAN KEPALA DINAS KESEHATAN -->
          <div class="flex justify-end mt-6 pr-6">
            <div class="text-center w-72 leading-snug">
              <div>Tangerang Selatan, ${formatLongIndoDate(item.tanggal_surat)}</div>
              <div class="mt-1">Kepala Dinas,</div>
              ${item.ttd_pejabat ? ttdImg(item.ttd_pejabat) : '<div style="height: 65px;"></div>'}
              <div class="font-bold underline">${escapeHtml(pejabatDefault.kadinkesNama)}</div>
              <div>${escapeHtml(pejabatDefault.kadinkesPangkat || 'Pembina Tk. I')}</div>
              <div>NIP. ${escapeHtml(pejabatDefault.kadinkesNip)}</div>
            </div>
          </div>

          <!-- TEMBUSAN -->
          <div class="text-[11px] mt-6 leading-tight">
            <div class="font-semibold mb-1">Tembusan;</div>
            <ol class="list-decimal list-inside space-y-0.5">
              <li>Wali Kota Tangerang Selatan</li>
              <li>Inspektur Kota Tangerang Selatan</li>
              <li>Kepala BKPSDM Kota Tangerang Selatan</li>
              <li>Kepala BKAD Kota Tangerang Selatan</li>
              <li>${escapeHtml(item.tembusan || '.....')} di Kota Tangerang Selatan</li>
              <li>Yang bersangkutan</li>
            </ol>
          </div>
        </div>
      `;

  // Tentukan dokumen permohonan utama berdasarkan status kepegawaian
  // PNS  -> Format Formulir Permintaan dan Pemberian Cuti
  // PPPK -> Format Surat Permohonan Pegawai
  const permohonanUtamaHtml = formulirHtml;
  const labelPermohonanUtama = `Formulir Permintaan & Pemberian Cuti ${isPNS ? 'PNS' : 'PPPK'} (F4)`;

  if (mode === 'pengajuan') {
    // Mode 1: Hanya Dokumen Permohonan sesuai status
    previewBox.innerHTML = permohonanUtamaHtml;
    printArea.innerHTML = permohonanUtamaHtml;
  } else if (mode === 'surat_izin_resmi') {
    // Mode 2: Hanya Surat Izin Cuti Resmi Berkop
    previewBox.innerHTML = suratIzinResmiHtml;
    printArea.innerHTML = suratIzinResmiHtml;
  } else if (mode === 'both') {
    // Mode 3: Lengkap Semua Lembar (Formulir + Surat + Surat Izin Resmi)
    previewBox.innerHTML = `
          ${formulirHtml}
          <div class="my-10 border-t border-dashed border-slate-300 relative no-print">
            <span class="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-white px-3 text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider">Lembar: Surat Permohonan Pegawai</span>
          </div>
          ${suratHtml}
          <div class="my-10 border-t border-dashed border-slate-300 relative no-print">
            <span class="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-white px-3 text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider">Lembar: Surat Izin Cuti Resmi Dinas Kesehatan</span>
          </div>
          ${suratIzinResmiHtml}
        `;
    printArea.innerHTML = `
          ${formulirHtml}
          <div class="page-break"></div>
          ${suratHtml}
          <div class="page-break"></div>
          ${suratIzinResmiHtml}
        `;
  } else {
    // Mode Default ('auto'): Otomatis Sesuai Status Pegawai
    // Menghasilkan Dokumen Permohonan (Formulir untuk PNS, Surat untuk PPPK) + Surat Izin Cuti Resmi
    previewBox.innerHTML = `
          <div class="mb-4 p-3 bg-teal-50 border border-teal-200/80 rounded-xl text-teal-800 text-xs font-semibold flex items-center justify-between no-print">
            <span>Status Pegawai: <b>${isPNS ? 'PNS' : 'PPPK'}</b> — Format Otomatis: <b>${labelPermohonanUtama}</b> + <b>Surat Izin Cuti Resmi</b></span>
            <span class="text-[10px] bg-teal-600 text-white px-2 py-0.5 rounded-full font-bold">2 Halaman Siap Cetak</span>
          </div>
          ${permohonanUtamaHtml}
          <div class="my-10 border-t border-dashed border-slate-300 relative no-print">
            <span class="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-white px-3 text-[10px] font-sans font-bold text-teal-600 uppercase tracking-wider">Halaman 2: Surat Izin Cuti Resmi Dinas Kesehatan</span>
          </div>
          ${suratIzinResmiHtml}
        `;
    printArea.innerHTML = `
          ${permohonanUtamaHtml}
          <div class="page-break"></div>
          ${suratIzinResmiHtml}
        `;
  }
}

// =========================================================================
// CETAK LAPORAN REKAPITULASI CUTI (TRIWULAN, SEMESTER, TAHUNAN)
// =========================================================================
function onChangeJenisPeriodeLaporan() {
  const jenis = document.getElementById('lapJenisPeriode').value;
  const wrap = document.getElementById('wrapSubPeriode');
  const label = document.getElementById('labelSubPeriode');
  const sel = document.getElementById('lapSubPeriode');

  if (jenis === 'triwulan') {
    wrap.classList.remove('hidden');
    label.textContent = 'Pilih Triwulan:';
    sel.innerHTML = `
          <option value="TW1">Triwulan I (Januari – Maret)</option>
          <option value="TW2">Triwulan II (April – Juni)</option>
          <option value="TW3">Triwulan III (Juli – September)</option>
          <option value="TW4" selected>Triwulan IV (Oktober – Desember)</option>
        `;
  } else if (jenis === 'semester') {
    wrap.classList.remove('hidden');
    label.textContent = 'Pilih Semester:';
    sel.innerHTML = `
          <option value="SEM1">Semester I (Januari – Juni)</option>
          <option value="SEM2" selected>Semester II (Juli – Desember)</option>
        `;
  } else {
    wrap.classList.add('hidden');
  }
  renderLaporanRekap();
}

function getFilteredLaporanData() {
  const jenis = document.getElementById('lapJenisPeriode').value;
  const sub = document.getElementById('lapSubPeriode').value;
  const tahun = parseInt(document.getElementById('lapTahun').value, 10) || 2026;
  const statusFilter = document.getElementById('lapStatusFilter').value;

  let minMonth = 1, maxMonth = 12, labelPeriode = `TAHUN ANGGARAN ${tahun}`;
  if (jenis === 'triwulan') {
    if (sub === 'TW1') { minMonth = 1; maxMonth = 3; labelPeriode = `TRIWULAN I (JANUARI – MARET) TAHUN ${tahun}`; }
    if (sub === 'TW2') { minMonth = 4; maxMonth = 6; labelPeriode = `TRIWULAN II (APRIL – JUNI) TAHUN ${tahun}`; }
    if (sub === 'TW3') { minMonth = 7; maxMonth = 9; labelPeriode = `TRIWULAN III (JULI – SEPTEMBER) TAHUN ${tahun}`; }
    if (sub === 'TW4') { minMonth = 10; maxMonth = 12; labelPeriode = `TRIWULAN IV (OKTOBER – DESEMBER) TAHUN ${tahun}`; }
  } else if (jenis === 'semester') {
    if (sub === 'SEM1') { minMonth = 1; maxMonth = 6; labelPeriode = `SEMESTER I (JANUARI – JUNI) TAHUN ${tahun}`; }
    if (sub === 'SEM2') { minMonth = 7; maxMonth = 12; labelPeriode = `SEMESTER II (JULI – DESEMBER) TAHUN ${tahun}`; }
  }

  const baseCutiPool = getCutiListForCurrentUser();
  const rows = baseCutiPool.filter(item => {
    const refDate = item.tanggal_mulai || item.tanggal_surat;
    if (!refDate) return false;
    const d = new Date(refDate);
    if (isNaN(d.getTime())) return false;
    const yr = d.getFullYear();
    const mo = d.getMonth() + 1;
    const matchPeriod = (yr === tahun && mo >= minMonth && mo <= maxMonth);
    const matchStatus = (statusFilter === 'ALL' || item.status_pengajuan === statusFilter);
    return matchPeriod && matchStatus;
  });

  return { rows, labelPeriode, tahun };
}

function renderLaporanRekap() {
  const { rows, labelPeriode } = getFilteredLaporanData();
  const previewBox = document.getElementById('laporanPreviewBox');
  if (!previewBox) return;

  const totalHari = rows.reduce((acc, r) => acc + (Number(r.lama_cuti) || 0), 0);
  const countTahunan = rows.filter(r => r.jenis_cuti === 'Cuti Tahunan').length;
  const countSakit = rows.filter(r => r.jenis_cuti === 'Cuti Sakit').length;
  const countMelahirkan = rows.filter(r => r.jenis_cuti === 'Cuti Melahirkan').length;
  const countHaji = rows.filter(r => r.jenis_cuti === 'Cuti Pelaksanaan Ibadah Haji').length;

  const tableRowsHtml = rows.length === 0
    ? `<tr><td colspan="11" class="text-center py-6">Tidak ada data permohonan cuti pada periode ini.</td></tr>`
    : rows.map((r, idx) => {
      // Hitung sisa N-2, N-1, N per pegawai jika fungsi hitungSaldoCutiBKN tersedia
      let infoN2 = '-', infoN1 = '-', infoN = '-';
      if (typeof hitungSaldoCutiBKN === 'function') {
        const rawRekap = (typeof DEMO_REKAP !== 'undefined' && DEMO_REKAP[r.nip]) ? DEMO_REKAP[r.nip] : null;
        const pegHistory = state.cutiList.filter(c => String(c.nip).trim() === String(r.nip).trim());
        const saldo = hitungSaldoCutiBKN(rawRekap, pegHistory);
        infoN2 = saldo.sisaN2;
        infoN1 = saldo.sisaN1;
        infoN = saldo.sisaN;
      } else if (r.sisa_cuti_tahunan) {
        infoN = r.sisa_cuti_tahunan;
      }

      const isRowPNS = String(r.status_kepegawaian || '').toUpperCase() === 'PNS';
      const labelNipRow = isRowPNS ? 'NIP.' : 'NI PPPK.';

      return `
            <tr>
              <td class="text-center">${idx + 1}</td>
              <td>
                <div class="font-bold">${escapeHtml(r.nama)}</div>
                <div class="text-[10px] text-slate-600">${labelNipRow} ${escapeHtml(r.nip)}</div>
              </td>
              <td>
                <div>${escapeHtml(r.jabatan)}</div>
                <div>Gol. ${escapeHtml(r.pangkat_gol || 'IX')}</div>
              </td>
              <td>${escapeHtml(r.jenis_cuti)}</td>
              <td class="text-center">${formatSlashDate(r.tanggal_mulai)} s.d. ${formatSlashDate(r.tanggal_selesai)}</td>
              <td class="text-center font-bold">${escapeHtml(String(r.lama_cuti))} Hari</td>
              <td>${escapeHtml(r.alasan_cuti)}</td>
              <td class="text-center font-semibold text-slate-700">${escapeHtml(String(infoN2))}</td>
              <td class="text-center font-semibold text-slate-700">${escapeHtml(String(infoN1))}</td>
              <td class="text-center font-bold text-teal-700">${escapeHtml(String(infoN))}</td>
              <td class="text-center font-bold uppercase">${escapeHtml(r.status_pengajuan || 'Menunggu')}</td>
            </tr>
          `;
    }).join('');

  const html = `
        <div class="print-sheet text-[11.5px]">
          <!-- KOP LAPORAN DINAS KESEHATAN -->
          <div class="text-center border-b-2 border-black pb-3 mb-4">
            <div class="text-[13px] font-bold uppercase">PEMERINTAH KOTA TANGERANG SELATAN</div>
            <div class="text-[16px] font-extrabold uppercase tracking-wide">DINAS KESEHATAN</div>
            <div class="text-[11px] font-normal mt-0.5">Laporan Rekapitulasi Permohonan dan Pemberian Cuti Pegawai</div>
          </div>

          <div class="text-center mb-4">
            <div class="font-bold text-[12.5px] uppercase underline">LAPORAN REKAPITULASI CUTI PEGAWAI</div>
            <div class="font-bold text-[11.5px] uppercase mt-0.5">PERIODE: ${escapeHtml(labelPeriode)}</div>
            <div class="text-[10px] text-slate-500 mt-0.5 italic">Perhitungan Cuti N-2, N-1, dan N mengacu pada Peraturan BKN No. 24/2017 jo. No. 7/2021 (FIFO: N-2 &rarr; N-1 &rarr; N)</div>
          </div>

          <!-- RINGKASAN PERIODE -->
          <table class="print-table mb-3">
            <tr class="font-bold text-center bg-slate-50">
              <td>Total Permohonan</td>
              <td>Cuti Tahunan</td>
              <td>Cuti Sakit</td>
              <td>Cuti Melahirkan</td>
              <td>Cuti Ibadah Haji</td>
              <td>Total Hari Kerja Cuti</td>
            </tr>
            <tr class="text-center font-bold">
              <td>${rows.length} Pegawai</td>
              <td>${countTahunan}</td>
              <td>${countSakit}</td>
              <td>${countMelahirkan}</td>
              <td>${countHaji}</td>
              <td>${totalHari} Hari Kerja</td>
            </tr>
          </table>

          <!-- TABEL UTAMA REKAPITULASI -->
          <table class="print-table mb-6">
            <thead>
              <tr class="font-bold text-center bg-slate-50">
                <th rowspan="2" style="width: 3%;">No</th>
                <th rowspan="2" style="width: 18%;">Nama / NIP / NI PPPK</th>
                <th rowspan="2" style="width: 15%;">Jabatan / Gol</th>
                <th rowspan="2" style="width: 12%;">Jenis Cuti</th>
                <th rowspan="2" style="width: 13%;">Tanggal Pelaksanaan</th>
                <th rowspan="2" style="width: 6%;">Lama</th>
                <th rowspan="2" style="width: 13%;">Alasan Cuti</th>
                <th colspan="3" style="width: 12%;">Sisa Cuti Tahunan</th>
                <th rowspan="2" style="width: 8%;">Status</th>
              </tr>
              <tr class="font-bold text-center bg-slate-50 text-[10.5px]">
                <th style="width: 4%;">N-2</th>
                <th style="width: 4%;">N-1</th>
                <th style="width: 4%;">N</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
            </tbody>
          </table>

          <!-- TANDA TANGAN PENGESAHAN LAPORAN -->
          <div class="flex justify-end mt-6 pr-6">
            <div class="text-center w-72 text-[12px]">
              <div>Tangerang Selatan, ${formatLongIndoDate(new Date().toISOString().slice(0, 10))}</div>
              <div class="font-semibold mt-0.5">Kepala Dinas Kesehatan</div>
              <div>Kota Tangerang Selatan,</div>
              <div style="height: 60px;"></div>
              <div class="font-bold underline">${escapeHtml(pejabatDefault.kadinkesNama)}</div>
              <div>NIP. ${escapeHtml(pejabatDefault.kadinkesNip)}</div>
            </div>
          </div>
        </div>
      `;

  previewBox.innerHTML = html;
}

function cetakLaporanRekap() {
  renderLaporanRekap();
  document.getElementById('printArea').innerHTML = document.getElementById('laporanPreviewBox').innerHTML;
  window.print();
}

function exportLaporanCSV() {
  const { rows, labelPeriode } = getFilteredLaporanData();
  if (rows.length === 0) {
    showToast('Tidak ada data pada periode yang dipilih', true);
    return;
  }
  const headers = ['No', 'ID Pengajuan', 'Tanggal Surat', 'NI PPPK / NIP', 'Nama Pegawai', 'Jabatan', 'Golongan', 'Masa Kerja', 'Jenis Cuti', 'Tanggal Mulai', 'Tanggal Selesai', 'Lama Cuti (Hari)', 'Alasan Cuti', 'Sisa N-2', 'Sisa N-1', 'Sisa N', 'Status'];
  const csvRows = [
    headers.join(','),
    ...rows.map((r, i) => {
      let n2 = '-', n1 = '-', n = '-';
      if (typeof hitungSaldoCutiBKN === 'function') {
        const rawRekap = (typeof DEMO_REKAP !== 'undefined' && DEMO_REKAP[r.nip]) ? DEMO_REKAP[r.nip] : null;
        const pegHistory = state.cutiList.filter(c => String(c.nip).trim() === String(r.nip).trim());
        const saldo = hitungSaldoCutiBKN(rawRekap, pegHistory);
        n2 = saldo.sisaN2;
        n1 = saldo.sisaN1;
        n = saldo.sisaN;
      } else if (r.sisa_cuti_tahunan) {
        n = r.sisa_cuti_tahunan;
      }
      return [
        i + 1, r.id_pengajuan, r.tanggal_surat, r.nip, r.nama, r.jabatan, r.pangkat_gol, r.masa_kerja,
        r.jenis_cuti, r.tanggal_mulai, r.tanggal_selesai, r.lama_cuti, r.alasan_cuti, n2, n1, n, r.status_pengajuan
      ].map(val => `"${String(val ?? '').replace(/"/g, '""')}"`).join(',');
    })
  ];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Laporan-Rekap-Cuti-${labelPeriode.replace(/[^a-zA-Z0-9]/g, '-')}.csv`;
  a.click();
}

function hitungLamaCuti() {
  const startStr = document.getElementById('f_tanggal_mulai').value;
  const endStr = document.getElementById('f_tanggal_selesai').value;
  if (!startStr || !endStr) return;

  const start = new Date(startStr);
  const end = new Date(endStr);
  if (end < start) {
    showToast('Tanggal selesai tidak boleh lebih awal dari tanggal mulai', true);
    document.getElementById('f_lama_cuti').value = 1;
    return;
  }

  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  document.getElementById('f_lama_cuti').value = count || 1;
}

function openFormModal() {
  document.getElementById('cutiForm').reset();
  const qInp = document.getElementById('quickSearchPegawaiInput');
  if (qInp) qInp.value = '';
  closeAllSuggestBoxes();
  document.getElementById('f_id_pengajuan').value = '';
  document.getElementById('f_status_kepegawaian').value = 'PPPK';
  document.getElementById('f_tanggal_surat').value = new Date().toISOString().slice(0, 10);
  document.getElementById('f_nomor_surat').value = '';
  document.getElementById('f_pangkat_gol').value = 'IX';
  document.getElementById('f_masa_kerja').value = '01 Tahun 03 Bulan';

  // Set default unit kerja sesuai unit user yang sedang login (jika bukan Super Admin)
  const u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  let defaultUnit = 'Dinas Kesehatan';
  if (u && u.unitKerja && u.unitKerja.toLowerCase() !== 'dinkes' && u.unitKerja.toLowerCase() !== 'dinas kesehatan') {
    defaultUnit = u.unitKerja;
  }
  document.getElementById('f_unit_kerja').value = defaultUnit;

  document.getElementById('f_sisa_cuti_tahunan').value = 'N=11';
  document.getElementById('f_jenis_pejabat').value = 'kadinkes';
  onChangeJenisPejabat();
  document.getElementById('f_status_pengajuan').value = 'Menunggu';
  document.getElementById('formModalTitle').textContent = 'Buat Permohonan Cuti Pegawai';
  document.getElementById('f_unit_kerja').value = defaultUnit === 'Dinas Kesehatan' ? 'Dinas Kesehatan Kota Tangerang Selatan' : defaultUnit;
  ['f_sisa_n1', 'f_tembusan', 'f_atasan_jabatan', 'f_wa_atasan'].forEach(k => { document.getElementById(k).value = ''; });
  document.getElementById('f_sisa_n2').value = '0 HK';
  document.getElementById('f_sisa_n').value = '12 HK';
  document.getElementById('f_jenis_cuti').value = 'Cuti Tahunan';
  syncFormToggles();
  initTtdPad('');

  // Field Cari dan Pilih Pegawai siap digunakan untuk mencari & memilih pegawai di Unit Kerja yang sama

  document.getElementById('formModal').classList.remove('hidden');
}

function openEditModal(id) {
  const item = state.cutiList.find(c => c.id_pengajuan === id);
  if (!item) return;

  closeAllSuggestBoxes();
  const qInp = document.getElementById('quickSearchPegawaiInput');
  if (qInp) qInp.value = `${item.nama} (${item.nip})`;
  document.getElementById('f_id_pengajuan').value = item.id_pengajuan;
  document.getElementById('f_status_kepegawaian').value = item.status_kepegawaian || 'PPPK';
  document.getElementById('f_tanggal_surat').value = item.tanggal_surat || '';
  document.getElementById('f_nomor_surat').value = item.nomor_surat || '';
  document.getElementById('f_nip').value = item.nip || '';
  document.getElementById('f_nama').value = item.nama || '';
  document.getElementById('f_jabatan').value = item.jabatan || '';
  document.getElementById('f_pangkat_gol').value = item.pangkat_gol || 'IX';
  document.getElementById('f_masa_kerja').value = item.masa_kerja || '01 Tahun 03 Bulan';
  document.getElementById('f_unit_kerja').value = item.unit_kerja || 'Dinas Kesehatan';
  document.getElementById('f_sisa_cuti_tahunan').value = item.sisa_cuti_tahunan || 'N=11';
  document.getElementById('f_jenis_cuti').value = item.jenis_cuti || 'Cuti Tahunan';
  document.getElementById('f_tanggal_mulai').value = item.tanggal_mulai || '';
  document.getElementById('f_tanggal_selesai').value = item.tanggal_selesai || '';
  document.getElementById('f_lama_cuti').value = item.lama_cuti || 1;
  document.getElementById('f_alasan_cuti').value = item.alasan_cuti || '';
  document.getElementById('f_alamat_cuti').value = item.alamat_cuti || '';
  document.getElementById('f_telp').value = item.telp || '';
  document.getElementById('f_jenis_pejabat').value = item.jenis_pejabat || 'kadinkes';
  document.getElementById('f_atasan_nama').value = item.atasan_nama || pejabatDefault.atasanNama;
  document.getElementById('f_atasan_nip').value = item.atasan_nip || pejabatDefault.atasanNip;
  document.getElementById('f_pejabat_nama').value = item.pejabat_nama || pejabatDefault.kadinkesNama;
  document.getElementById('f_pejabat_nip').value = item.pejabat_nip ?? pejabatDefault.kadinkesNip;
  document.getElementById('f_status_pengajuan').value = item.status_pengajuan || 'Menunggu';
  document.getElementById('f_catatan_atasan').value = item.catatan_atasan || '';

  document.getElementById('f_sisa_n2').value = item.sisa_n2 || '0 HK';
  document.getElementById('f_sisa_n1').value = item.sisa_n1 || '';
  document.getElementById('f_sisa_n').value = item.sisa_n || item.sisa_cuti_tahunan || '12 HK';
  document.getElementById('f_tembusan').value = item.tembusan || '';
  document.getElementById('f_atasan_jabatan').value = item.atasan_jabatan || '';
  document.getElementById('f_wa_atasan').value = item.wa_atasan || '';
  syncFormToggles();
  initTtdPad(item.ttd_pengusul || '');
  document.getElementById('formModalTitle').textContent = `Edit Permohonan Cuti (${item.nama})`;
  document.getElementById('formModal').classList.remove('hidden');
}

// ===== Toggle PNS/PPPK & Jenis Cuti (radio) pada formulir =====
function setStatusPegawaiForm(v) {
  document.getElementById('f_status_kepegawaian').value = v;
  syncFormToggles();
}
function setJenisCutiForm(v) {
  document.getElementById('f_jenis_cuti').value = v;
  if (typeof onJenisCutiChange === 'function') onJenisCutiChange();
}
function syncFormToggles() {
  const st = document.getElementById('f_status_kepegawaian').value || 'PPPK';
  document.querySelectorAll('.btn-status-peg').forEach(b => b.classList.toggle('active', b.dataset.status === st));
  const lbl = document.getElementById('labelNipPengusul');
  if (lbl) lbl.innerHTML = `${st === 'PNS' ? 'NIP' : 'NI PPPK'} <span class="text-rose-500">*</span>`;
  const jc = document.getElementById('f_jenis_cuti').value;
  document.querySelectorAll('input[name="rJenisCuti"]').forEach(r => { r.checked = r.value === jc; });
}

// ===== Tanda tangan elektronik pengusul (canvas / unggah) =====
function initTtdPad(dataUrl) {
  const cv = document.getElementById('ttdCanvas');
  const hid = document.getElementById('f_ttd_pengusul');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  hid.value = dataUrl || '';
  if (dataUrl) {
    const im = new Image();
    im.onload = () => {
      const r = Math.min(cv.width / im.width, cv.height / im.height);
      ctx.drawImage(im, (cv.width - im.width * r) / 2, (cv.height - im.height * r) / 2, im.width * r, im.height * r);
    };
    im.src = dataUrl;
  }
  if (cv.dataset.ready) return;
  cv.dataset.ready = '1';
  let drawing = false;
  const pos = (e) => {
    const b = cv.getBoundingClientRect();
    return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height];
  };
  cv.addEventListener('pointerdown', (e) => {
    drawing = true; cv.setPointerCapture(e.pointerId);
    const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const [x, y] = pos(e);
    ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = '#1e3a8a';
    ctx.lineTo(x, y); ctx.stroke();
  });
  const end = () => { if (drawing) { drawing = false; hid.value = cv.toDataURL('image/png'); } };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointerleave', end);
}
function clearTtdPengusul() { initTtdPad(''); }
function uploadTtdPengusul(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > 1024 * 1024) { showToast('Ukuran gambar maks. 1 MB', true); input.value = ''; return; }
  const rd = new FileReader();
  rd.onload = () => initTtdPad(rd.result);
  rd.readAsDataURL(file);
  input.value = '';
}

function closeFormModal() {
  document.getElementById('formModal').classList.add('hidden');
}

async function submitCutiForm(e) {
  e.preventDefault();
  const btn = document.getElementById('btnSubmitForm');
  const id = document.getElementById('f_id_pengajuan').value;

  const u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;

  const payload = {
    action: id ? 'update' : 'create',
    id_pengajuan: id || undefined,
    status_kepegawaian: document.getElementById('f_status_kepegawaian').value,
    tanggal_surat: document.getElementById('f_tanggal_surat').value,
    nomor_surat: document.getElementById('f_nomor_surat').value.trim(),
    nip: document.getElementById('f_nip').value.trim(),
    nama: document.getElementById('f_nama').value.trim(),
    jabatan: document.getElementById('f_jabatan').value.trim(),
    pangkat_gol: document.getElementById('f_pangkat_gol').value.trim(),
    masa_kerja: document.getElementById('f_masa_kerja').value.trim(),
    unit_kerja: document.getElementById('f_unit_kerja').value.trim(),
    sisa_cuti_tahunan: document.getElementById('f_sisa_n').value.trim() || document.getElementById('f_sisa_cuti_tahunan').value.trim(),
    jenis_cuti: document.getElementById('f_jenis_cuti').value,
    tanggal_mulai: document.getElementById('f_tanggal_mulai').value,
    tanggal_selesai: document.getElementById('f_tanggal_selesai').value,
    sisa_n2: document.getElementById('f_sisa_n2').value.trim(),
    sisa_n1: document.getElementById('f_sisa_n1').value.trim(),
    sisa_n: document.getElementById('f_sisa_n').value.trim(),
    tembusan: document.getElementById('f_tembusan').value.trim(),
    atasan_jabatan: document.getElementById('f_atasan_jabatan').value.trim(),
    wa_atasan: document.getElementById('f_wa_atasan').value.trim(),
    ttd_pengusul: document.getElementById('f_ttd_pengusul').value,
    lama_cuti: Number(document.getElementById('f_lama_cuti').value),
    alasan_cuti: document.getElementById('f_alasan_cuti').value.trim(),
    alamat_cuti: document.getElementById('f_alamat_cuti').value.trim(),
    telp: document.getElementById('f_telp').value.trim(),
    jenis_pejabat: document.getElementById('f_jenis_pejabat').value,
    atasan_nama: document.getElementById('f_atasan_nama').value.trim(),
    atasan_nip: document.getElementById('f_atasan_nip').value.trim(),
    pejabat_nama: document.getElementById('f_pejabat_nama').value.trim(),
    pejabat_nip: document.getElementById('f_pejabat_nip').value.trim(),
    // User yang mengedit ulang permohonan 'Dikembalikan' otomatis diajukan kembali (Menunggu)
    status_pengajuan: (u && u.role === 'user' && id) ? 'Menunggu' : document.getElementById('f_status_pengajuan').value,
    catatan_atasan: document.getElementById('f_catatan_atasan').value.trim(),
    created_by: u ? `${u.nama} (${u.role})` : 'Petugas',
    role_penginput: u ? u.role : 'user',
    id_puskesmas: u ? (u.idPuskesmas || u.idLogin || '') : '',
    target_sheet: u ? (u.sourceSheet || '') : ''
  };

  btn.disabled = true;
  btn.innerHTML = `<span>Menyimpan...</span>`;

  try {
    const res = await apiPost(payload);
    if (res.status === 200) {
      showToast(res.message || 'Data berhasil disimpan');
      if (res.id) state.selectedPrintId = res.id;
      closeFormModal();
      await refreshAllData();
    } else {
      showToast(res.error || 'Terjadi kesalahan saat menyimpan', true);
    }
  } catch (err) {
    showToast('Gagal menghubungi server: ' + err.message, true);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i data-lucide="save" class="w-3.5 h-3.5"></i><span>Simpan Permohonan</span>`;
    lucide.createIcons();
  }
}

async function hapusCuti(id) {
  if (!confirm(`Hapus data permohonan cuti ${id}?`)) return;
  try {
    const res = await apiPost({ action: 'delete', id_pengajuan: id });
    if (res.status === 200) {
      showToast('Permohonan cuti dihapus');
      await refreshAllData();
    } else {
      showToast(res.error || 'Gagal menghapus data', true);
    }
  } catch (err) {
    showToast('Gagal menghapus: ' + err.message, true);
  }
}

function openConfigModal() {
  document.getElementById('inputApiUrl').value = state.apiUrl;
  document.getElementById('cfgKadinkesNama').value = pejabatDefault.kadinkesNama;
  document.getElementById('cfgKadinkesNip').value = pejabatDefault.kadinkesNip;
  document.getElementById('cfgAtasanNama').value = pejabatDefault.atasanNama;
  document.getElementById('cfgAtasanNip').value = pejabatDefault.atasanNip;
  // Nama & NIP Kepala Dinas dikunci: hanya Super Admin yang bisa mengubah. Atasan Langsung tetap bisa diedit.
  const cu = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  const isSuper = !!(cu && cu.role === 'superadmin');
  ['cfgKadinkesNama', 'cfgKadinkesNip'].forEach(id => {
    const el = document.getElementById(id);
    el.readOnly = !isSuper;
    el.classList.toggle('bg-slate-100', !isSuper);
    el.classList.toggle('cursor-not-allowed', !isSuper);
  });
  document.getElementById('configModal').classList.remove('hidden');
}

function closeConfigModal() {
  document.getElementById('configModal').classList.add('hidden');
}

function saveConfig() {
  // URL API terkunci ke database resmi
  state.apiUrl = DEFAULT_SCRIPT_URL;
  localStorage.setItem('GAS_CUTI_API_URL', DEFAULT_SCRIPT_URL);

  pejabatDefault.kadinkesNama = document.getElementById('cfgKadinkesNama').value.trim() || 'dr. Allin Hendalin Mahdaniar, M.K.M.';
  pejabatDefault.kadinkesNip = document.getElementById('cfgKadinkesNip').value.trim() || '197610152007012007';
  pejabatDefault.atasanNama = document.getElementById('cfgAtasanNama').value.trim() || 'Ikhsan Permana, SKM';
  pejabatDefault.atasanNip = document.getElementById('cfgAtasanNip').value.trim() || '197801081998031002';
  localStorage.setItem('DINKES_PEJABAT_CFG', JSON.stringify(pejabatDefault));

  document.getElementById('sidebarPejabatNama').textContent = pejabatDefault.kadinkesNama;
  updateApiBadge();
  closeConfigModal();
  showToast('Pengaturan berhasil disimpan');
  refreshAllData();
}
refreshAllData();

function resetDemoData() {
  localStorage.removeItem('DEMO_DINKES_CUTI');
  localStorage.removeItem('CACHE_CUTI_LIST');
  document.getElementById('inputApiUrl').value = '';
  saveConfig();
}
function exportCSV() {
  if (state.cutiList.length === 0) {
    showToast('Tidak ada data untuk diunduh', true);
    return;
  }
  const headers = ['id_pengajuan', 'tanggal_surat', 'nip', 'nama', 'jabatan', 'pangkat_gol', 'masa_kerja', 'unit_kerja', 'jenis_cuti', 'tanggal_mulai', 'tanggal_selesai', 'lama_cuti', 'alasan_cuti', 'alamat_cuti', 'telp', 'sisa_cuti_tahunan', 'status_pengajuan'];
  const csvRows = [
    headers.join(','),
    ...state.cutiList.map(row => headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(','))
  ];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rekap-cuti-dinkes-tangsel-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

function formatLongIndoDate(dateStr) {
  if (!dateStr) return '..........';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatSlashDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return String(str ?? '').replace(/'/g, "\\'");
}

// Pastikan seluruh handler menu & modal terpasang secara eksplisit ke window global
window.switchMenu = switchMenu;
window.toggleMobileSidebar = toggleMobileSidebar;
window.openFormModal = openFormModal;
window.closeFormModal = closeFormModal;
window.openEditModal = openEditModal;
window.openConfigModal = openConfigModal;
window.closeConfigModal = closeConfigModal;
window.quickOpenCutiModalWithJenis = quickOpenCutiModalWithJenis;
window.bukaCetakUntuk = bukaCetakUntuk;
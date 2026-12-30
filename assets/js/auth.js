/**
 * assets/js/auth.js
 * E-Cuti Dinas Kesehatan Kota Tangerang Selatan
 * Modul Proteksi Sesi & Autentikasi Pengguna:
 * 100% Membaca dan memvalidasi langsung dari Sheet 'User' di Google Spreadsheet Database.
 * Kolom Sheet User: Puskesmas | User | Pasword | idpuskesmas
 */

// Inisialisasi fallback objek state jika belum ada
if (typeof window.state === 'undefined') {
  window.state = {
    apiUrl: 'https://script.google.com/macros/s/AKfycbwVmRv3_QAh9EFH9z31_PlsXbqUwW9NEfkyfB-XNI-Roni4jWxSHpV0i8P7IlfRLswaNA/exec',
    activeMenu: 'dashboard',
    cutiList: [],
    pegawaiList: [],
    selectedPrintId: '',
    isLoggedIn: sessionStorage.getItem('DINKES_LOGGED_IN') === 'true'
  };
}
var state = window.state;

// Helper pembersih teks HTML agar aman dari error hoisting antar modul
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
window.escapeAttr = escapeAttr;

// Info sesi aktif pengguna yang sedang login
let currentUserSession = JSON.parse(sessionStorage.getItem('DINKES_CURRENT_USER') || 'null');

function getCurrentUser() {
  if (!currentUserSession) {
    currentUserSession = JSON.parse(sessionStorage.getItem('DINKES_CURRENT_USER') || 'null');
  }
  return currentUserSession;
}

function isSuperAdmin() {
  const u = getCurrentUser();
  return u && u.role === 'superadmin';
}

function isAdminOrSuper() {
  const u = getCurrentUser();
  return u && (u.role === 'superadmin' || u.role === 'admin');
}

function isUserOnly() {
  const u = getCurrentUser();
  return u && u.role === 'user';
}

function checkAuthSession() {
  const loginScreen = document.getElementById('loginScreen');
  const u = getCurrentUser();
  const isLogged = (typeof state !== 'undefined' && state.isLoggedIn) || (sessionStorage.getItem('DINKES_LOGGED_IN') === 'true');

  if (isLogged && u) {
    if (typeof state !== 'undefined') state.isLoggedIn = true;
    if (loginScreen) {
      loginScreen.classList.add('hidden');
      loginScreen.style.display = 'none';
    }
    applyRolePermissions(u);
  } else {
    if (loginScreen) {
      loginScreen.classList.remove('hidden');
      loginScreen.style.display = 'flex';
    }
    setTimeout(() => {
      const userInp = document.getElementById('loginUsername');
      if (userInp) userInp.focus();
    }, 100);
  }
}

function applyRolePermissions(user) {
  // Update info user di Topbar & Sidebar
  const sidebarNama = document.getElementById('sidebarPetugasNama');
  const userBadgeEl = document.getElementById('currentUserRoleBadge');
  const mobileUserBadge = document.getElementById('mobileUserRoleBadge');
  const mobileUserName = document.getElementById('mobileUserName');

  if (sidebarNama) sidebarNama.textContent = user.nama || user.username;
  if (mobileUserName) mobileUserName.textContent = user.nama || user.username;

  let badgeColor = 'bg-teal-500/20 text-teal-300 border-teal-500/30';
  if (user.role === 'superadmin') {
    badgeColor = 'bg-rose-500/20 text-rose-300 border-rose-500/30';
  } else if (user.role === 'admin') {
    badgeColor = 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  }

  const badgeHtml = `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${badgeColor}">${escapeHtml(user.badge || user.role)}</span>`;
  if (userBadgeEl) userBadgeEl.innerHTML = badgeHtml;
  if (mobileUserBadge) mobileUserBadge.innerHTML = badgeHtml;

  // Batasi Navigasi jika role 'user' (Hanya sebatas Ajukan Cuti, Dashboard, Data Pengajuan Cuti, Buat Permohonan Cuti)
  const navDaftar = document.getElementById('nav-daftar');
  const navCetak = document.getElementById('nav-cetak');
  const navLaporan = document.getElementById('nav-laporan');
  const navPegawai = document.getElementById('nav-pegawai');
  const navRekap = document.getElementById('nav-rekap');
  const navKepegawaianHeader = document.getElementById('nav-kepegawaian-header');
  const navConfig = document.getElementById('nav-config');
  const adminSections = document.querySelectorAll('.admin-only-feature');
  const superAdminElements = document.querySelectorAll('.superadmin-only');

  const setElVisible = (el, visible) => {
    if (!el) return;
    if (visible) {
      el.classList.remove('hidden');
      el.style.display = '';
    } else {
      el.classList.add('hidden');
      el.style.display = 'none';
    }
  };

  const secRekap = document.getElementById('menu-rekap');

  if (user.role === 'user') {
    // Sembunyikan Cetak Formulir & Surat, Cetak Laporan Rekap, Cek Sisa & Rekap Cuti, Master Data Pegawai, Konfigurasi API
    setElVisible(navCetak, false);
    setElVisible(navLaporan, false);
    setElVisible(navRekap, false);
    setElVisible(navPegawai, false);
    setElVisible(navKepegawaianHeader, false);
    setElVisible(navConfig, false);
    if (secRekap) secRekap.classList.add('hidden');

    adminSections.forEach(el => setElVisible(el, false));
    superAdminElements.forEach(el => setElVisible(el, false));

    // Jika user berada di menu terlarang, kembalikan ke dashboard
    if (typeof state !== 'undefined' && ['cetak', 'laporan', 'rekap', 'pegawai'].includes(state.activeMenu)) {
      if (typeof switchMenu === 'function') switchMenu('dashboard');
    }
  } else {
    setElVisible(navCetak, true);
    setElVisible(navLaporan, true);
    setElVisible(navPegawai, true);
    setElVisible(navKepegawaianHeader, true);
    setElVisible(navConfig, true);

    adminSections.forEach(el => setElVisible(el, true));

    // Catatan 1: masterdatarekap (Menu Cek Sisa & Rekap Cuti) HANYA Super Admin yang bisa mengaksesnya
    if (user.role === 'superadmin') {
      setElVisible(navRekap, true);
      superAdminElements.forEach(el => setElVisible(el, true));
    } else {
      setElVisible(navRekap, false);
      if (secRekap) secRekap.classList.add('hidden');
      superAdminElements.forEach(el => setElVisible(el, false));
      if (typeof state !== 'undefined' && state.activeMenu === 'rekap') {
        if (typeof switchMenu === 'function') switchMenu('dashboard');
      }
    }
  }

  // Logika Admin Unit: tanpa akses Master Data Pegawai & tanpa banner "Sistem Penjagaan & Cek Saldo Cuti Berjalan"
  if (user.role === 'admin') {
    setElVisible(navPegawai, false);
    if (typeof state !== 'undefined' && state.activeMenu === 'pegawai') {
      if (typeof switchMenu === 'function') switchMenu('dashboard');
    }
  }
  setElVisible(document.getElementById('hero-banner-saldo'), user.role === 'superadmin' || user.role === 'user');

  // Admin: tanpa "Buat Permohonan Cuti"; tombol "Ajukan Cuti" diganti "Ajukan ke Super Admin"
  const btnBuat = document.getElementById('btn-nav-buat-permohonan');
  const btnAjukan = document.getElementById('btn-header-ajukan');
  const lblAjukan = document.getElementById('btn-header-ajukan-label');
  setElVisible(btnBuat, user.role !== 'admin');
  if (btnAjukan && lblAjukan) {
    if (user.role === 'admin') {
      lblAjukan.textContent = 'Ajukan ke Super Admin';
      btnAjukan.setAttribute('onclick', 'ajukanKeSuperAdmin()');
    } else {
      lblAjukan.textContent = 'Ajukan Cuti';
      btnAjukan.setAttribute('onclick', 'openFormModal()');
    }
  }

  // Re-render tampilan sesuai hak akses dan filter user aktif
  if (typeof renderAllUI === 'function') {
    try { renderAllUI(); } catch (e) {}
  }

  // Refresh ikon Lucide jika diperlukan
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function togglePasswordVisibility() {
  const passInput = document.getElementById('loginPassword');
  const icon = document.getElementById('eyeIconLogin');
  if (passInput.type === 'password') {
    passInput.type = 'text';
    icon.setAttribute('data-lucide', 'eye-off');
  } else {
    passInput.type = 'password';
    icon.setAttribute('data-lucide', 'eye');
  }
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

/**
 * Submit Login: Membaca dan memvalidasi kredensial langsung dari Sheet 'User' di Google Spreadsheet.
 */
async function submitLogin(e) {
  e.preventDefault();
  const u = document.getElementById('loginUsername').value.trim();
  const p = document.getElementById('loginPassword').value.trim();
  const errBox = document.getElementById('loginErrorAlert');
  const errText = document.getElementById('loginErrorText');
  const submitBtn = e.target.querySelector('button[type="submit"]');

  if (!u || !p) {
    if (errText) errText.textContent = 'Harap isi User dan Pasword.';
    if (errBox) errBox.classList.remove('hidden');
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span>Memeriksa Akun di Sheet User...</span>`;
  }

  try {
    let sheetUsers = [];

    // Ambil data terbaru langsung dari sheet User di Google Apps Script
    const targetApiUrl = (typeof state !== 'undefined' && state.apiUrl)
      ? state.apiUrl
      : 'https://script.google.com/macros/s/AKfycbwVmRv3_QAh9EFH9z31_PlsXbqUwW9NEfkyfB-XNI-Roni4jWxSHpV0i8P7IlfRLswaNA/exec';

    try {
      const fetchUrl = `${targetApiUrl}?action=getUsers`;
      const response = await fetch(fetchUrl, { method: 'GET', redirect: 'follow' });
      const res = await response.json();
      if (res && res.status === 200 && Array.isArray(res.data) && res.data.length > 0) {
        sheetUsers = res.data;
        localStorage.setItem('DINKES_SHEET_USERS', JSON.stringify(sheetUsers));
      }
    } catch (errApi) {
      console.warn('Gagal fetch live sheet User via fetch langsung, mencoba apiGet:', errApi);
      if (typeof apiGet === 'function') {
        try {
          const res = await apiGet({ action: 'getUsers' });
          if (res && res.status === 200 && Array.isArray(res.data) && res.data.length > 0) {
            sheetUsers = res.data;
            localStorage.setItem('DINKES_SHEET_USERS', JSON.stringify(sheetUsers));
          }
        } catch (e2) {}
      }
    }

    // Jika gagal fetch jaringan, gunakan cache data sheet User yang tersimpan
    if (sheetUsers.length === 0) {
      sheetUsers = JSON.parse(localStorage.getItem('DINKES_SHEET_USERS') || '[]');
    }

    // Cari kecocokan kredensial pada baris Sheet User
    // Fleksibel mendukung template: Nama Pegawai | Unit Kerja | Pasword | idlogin
    // Maupun template lama: Puskesmas | User | Pasword | idpuskesmas
    const matchedRow = sheetUsers.find(item => {
      const dbNama = String(item['Nama Pegawai'] || item.nama_pegawai || item.Nama || '').trim().toLowerCase();
      const dbUnit = String(item['Unit Kerja'] || item.unit_kerja || item.Puskesmas || item.puskesmas || '').trim().toLowerCase();
      const dbIdLogin = String(item.idlogin || item.idLogin || item.idpuskesmas || '').trim().toLowerCase();
      const dbUser = String(item.User || item.user || '').trim().toLowerCase();
      const dbPass = String(item.Pasword || item.pasword || item.password || '').trim();

      const inputVal = u.toLowerCase();
      const passMatch = (dbPass === p);

      const userMatch = (
        (dbIdLogin && dbIdLogin === inputVal) ||
        (dbNama && dbNama === inputVal) ||
        (dbUnit && dbUnit === inputVal) ||
        (dbUser && dbUser === inputVal)
      );

      return passMatch && userMatch;
    });

    if (matchedRow) {
      if (errBox) errBox.classList.add('hidden');

      const namaPegawai = matchedRow['Nama Pegawai'] || matchedRow.nama_pegawai || '';
      const unitKerja = matchedRow['Unit Kerja'] || matchedRow.unit_kerja || matchedRow.Puskesmas || matchedRow.puskesmas || 'Dinas Kesehatan';
      const idLogin = matchedRow.idlogin || matchedRow.idLogin || matchedRow.idpuskesmas || matchedRow.User || u;
      const sourceSheet = matchedRow._sourceSheet || 'User';

      // Nama tampilan akun: gunakan Nama Pegawai jika ada, jika kosong gunakan Unit Kerja
      const displayName = namaPegawai ? `${namaPegawai} (${unitKerja})` : unitKerja;

      // Tentukan Role berdasarkan idlogin / username / Unit Kerja
      // - DINKES-SUPER -> Super Admin
      // - Sekret-Admin / P2P-Admin -> Admin
      // - namapegawai-User / Lainnya -> User Penginput
      let role = 'user';
      let badge = 'USER PENGINPUT';

      const checkStr = (idLogin + ' ' + unitKerja + ' ' + namaPegawai).toLowerCase();
      if (checkStr.includes('super')) {
        role = 'superadmin';
        badge = 'SUPER ADMIN';
      } else if (checkStr.includes('admin')) {
        role = 'admin';
        badge = 'ADMIN ' + unitKerja.toUpperCase();
      } else {
        role = 'user';
        badge = 'USER ' + unitKerja.toUpperCase();
      }

      const activeUser = {
        role: role,
        nama: displayName,
        namaPegawai: namaPegawai,
        unitKerja: unitKerja,
        idLogin: idLogin,
        idPuskesmas: matchedRow.idpuskesmas || idLogin,
        username: idLogin || u,
        sourceSheet: sourceSheet,
        badge: badge
      };

      if (typeof state !== 'undefined') {
        state.isLoggedIn = true;
      }
      currentUserSession = activeUser;
      sessionStorage.setItem('DINKES_LOGGED_IN', 'true');
      sessionStorage.setItem('DINKES_CURRENT_USER', JSON.stringify(activeUser));

      document.getElementById('loginPassword').value = '';
      checkAuthSession();
      showToast(`Login berhasil! Selamat datang, ${activeUser.nama} (${activeUser.badge})`);
    } else {
      if (errText) {
        errText.textContent = sheetUsers.length === 0
          ? 'Belum ada data di Sheet User atau gagal terhubung ke database spreadsheet.'
          : 'ID Login / Nama Pegawai / Unit Kerja atau Pasword tidak sesuai.';
      }
      if (errBox) errBox.classList.remove('hidden');
    }
  } catch (err) {
    if (errText) errText.textContent = 'Terjadi kesalahan sistem login: ' + err.message;
    if (errBox) errBox.classList.remove('hidden');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<i data-lucide="log-in" class="w-4 h-4"></i><span>Masuk ke Sistem E-Cuti</span>`;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }
}

function logoutPetugas() {
  if (!confirm('Keluar dari sesi E-Cuti?')) return;
  if (typeof state !== 'undefined') {
    state.isLoggedIn = false;
  }
  currentUserSession = null;
  sessionStorage.removeItem('DINKES_LOGGED_IN');
  sessionStorage.removeItem('DINKES_CURRENT_USER');

  // Bersihkan form password & error login jika ada
  const passInp = document.getElementById('loginPassword');
  if (passInp) passInp.value = '';
  const errBox = document.getElementById('loginErrorAlert');
  if (errBox) errBox.classList.add('hidden');

  // Langsung tampilkan layar login secara instan tanpa perlu reload
  const loginScreen = document.getElementById('loginScreen');
  if (loginScreen) {
    loginScreen.classList.remove('hidden');
    loginScreen.style.display = 'flex';
  }

  showToast('Anda telah keluar dari sistem');

  // Focus ke input username
  setTimeout(() => {
    const userInp = document.getElementById('loginUsername');
    if (userInp) userInp.focus();
  }, 100);
}

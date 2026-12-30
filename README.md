# E-Cuti — Dinas Kesehatan Kota Tangerang Selatan

Aplikasi Sistem Informasi Pengelolaan dan Penjagaan Cuti Pegawai (PNS & PPPK) berbasis web dengan integrasi Google Sheets (Google Apps Script).

## 🚀 Fitur Utama

- **Pembedaan PNS & PPPK**: Otomatis menyesuaikan formulir permohonan BKN 8 bagian (PNS) atau Surat Permohonan (PPPK) serta label NIP / NI PPPK.
- **Tiga Tingkat Hak Akses Pengguna (Multi-Role) & Integrasi Multi-Sheet User**:
  - **Super Admin**: Akses penuh ke seluruh menu, pelacakan penginputan, serta hak eksklusif mengubah manual saldo hak cuti N-2, N-1, dan N BKN.
  - **Admin Unit/Bidang**: Mengelola pengajuan cuti sesuai unit kerjanya, mencetak surat resmi, dan melihat rekapitulasi data.
  - **User (Pegawai / Staf Penginput)**: Pengguna dari masing-masing unit yang difokuskan untuk mengakses formulir pengajuan cuti baru dan melihat riwayat pengajuannya.
  - **Struktur Sheet Akun Per Unit & Puskesmas di Google Spreadsheet**:
    1. **Tingkat Dinas & Bidang**:
       - `User` (Akun global / Super Admin Dinkes)
       - `User-Sekretariat`, `User-P2P`, `User-Yankes`, `User-Kesmas`, `User-SDK`
    2. **Tingkat Puskesmas (34 Puskesmas)**:
       - `User-Pamulang`, `User-Pamulang Timur`, `User-Pondok Cabe Ilir`, `User-Pondok Benda`, `User-Benda Baru`
       - `User-Bambu Apus`, `User-Kedaung`, `User-Ciputat`, `User-Situ Gintung`, `User-Jombang`
       - `User-Kampung Sawah`, `User-Sawah Baru`, `User-Ciputat Timur`, `User-Pondok Ranji`, `User-Pisangan`
       - `User-Cireundeu`, `User-Rengas`, `User-Pondok Jagung`, `User-Lengkong Karya`, `User-Paku Alam`
       - `User-Pondok Aren`, `User-Pondok Pucung`, `User-Pondok Betung`, `User-Jurang Mangu`, `User-Parigi`
       - `User-Pondok Kacang Timur`, `User-Serpong I`, `User-Serpong II`, `User-Rawabuntu`, `User-Lengkong Wetan`
       - `User-Setu`, `User-Bakti Jaya`, `User-Keranggan`, `User-Ciater`
    3. **Tingkat UPTD Khusus & RSUD (5 Unit)**:
       - `User-Farmasi` (Instalasi Farmasi)
       - `User-Labkesda` (Laboratorium Kesehatan Daerah)
       - `User-RSUDSerut` (RSUD Serpong Utara)
       - `User-RSUDPondokAren` (RSUD Pondok Aren)
       - `User-RSUTangsel` (RSUD Tangerang Selatan)
    Semua sheet menggunakan 4 kolom standar:
    `Nama Pegawai` (Kolom A) | `Unit Kerja` (Kolom B) | `Pasword` (Kolom C) | `idlogin` (Kolom D).
- **Pencatatan Audit Trail ke Database Sheet**: Setiap pengajuan baru maupun update merekam nama penginput dan role penginput (`created_by`, `role_penginput`) sehingga Super Admin dapat memantau seluruh perubahan secara transparan.
- **Desain Modern Dinamis (Eksplorasi Opsi A)**: Ring indicator saldo sisa cuti, kartu cepat jenis cuti (Tahunan, Sakit, Melahirkan, Haji), berpadu dengan tema warna khas Dinas Kesehatan.
- **Perhitungan Saldo Cuti FIFO BKN**: Sesuai Peraturan BKN No. 24 Tahun 2017 jo. Peraturan BKN No. 7 Tahun 2021 (N-2, N-1, N berjalan).
- **Cetak Dokumen Resmi (A4)**: Cetak Formulir Cuti, Surat Permohonan Pegawai, dan Surat Izin Cuti Resmi Berkop Dinas Kesehatan dengan Nomor & Tanggal Surat.
- **Pencarian Cepat & Pagination**: Tabel Master Pegawai, Rekapitulasi Saldo Cuti, dan Daftar Permohonan cuti searchable dengan tampilan 20 data per halaman.
- **Sinkronisasi Otomatis**: Input manual pegawai langsung memperbarui database master pegawai secara instan.

## 📁 Struktur Proyek

```text
penjagaancuti1/
├── assets/
│   ├── css/
│   │   └── style.css            # Styling & aturan media cetak @print A4
│   ├── images/
│   │   └── brand/logo.png       # Logo Pemkot Tangerang Selatan
│   └── js/
│       ├── auth.js              # Manajemen login & proteksi sesi petugas
│       ├── loader-pegawai.js    # Master data pegawai & perhitungan cuti FIFO BKN
│       └── app.js               # Logika CRUD cuti, UI, & render cetak
├── .gitignore                   # Ignore file sementara
├── Code.gs                      # Backend API Google Apps Script untuk Google Spreadsheet
├── index.html                   # Halaman utama aplikasi (Single Page App)
├── netlify.toml                 # Konfigurasi publish otomatis ke Netlify
└── package.json                 # Metadata proyek
```

## 🌐 Cara Deploy ke Netlify via GitHub

1. Push repository ini ke GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit e-cuti dinkes"
   git branch -M main
   git remote add origin <URL_REPO_GITHUB_ANDA>
   git push -u origin main
   ```
2. Buka [Netlify](https://app.netlify.com/) dan login.
3. Klik **Add new site** $\rightarrow$ **Import an existing project**.
4. Pilih **GitHub** dan pilih repository Anda.
5. Pada pengaturan build:
   - **Publish directory**: `.` (titik atau root)
   - Klik **Deploy site**.
6. Anda akan mendapatkan URL share resmi Netlify (misal: `https://e-cuti-dinkes.netlify.app`).

## ⚙️ URL Spreadsheet Database Terkunci

Aplikasi sudah dikonfigurasi dan **terkunci otomatis** langsung ke Google Apps Script Web App resmi:
```text
https://script.google.com/macros/s/AKfycbwVmRv3_QAh9EFH9z31_PlsXbqUwW9NEfkyfB-XNI-Roni4jWxSHpV0i8P7IlfRLswaNA/exec
```
Pengguna tidak perlu mengatur URL secara manual lagi saat membuka di localhost maupun di Netlify.


# Panduan Pemasangan & Deployment Google Apps Script
## SMART MOSQUE – Masjid Nurul Hidayah (Audited Final Edition)

### 1. Pembuatan Project Google Apps Script & Google Sheets
1. Buka **https://sheets.google.com**, buat spreadsheet baru bernama `DB_SMART_MOSQUE_NURUL_HIDAYAH`.
2. Klik menu **Extensions → Apps Script**.
3. Di panel kiri, siapkan **4 file** persis seperti nama berikut (pastikan tidak ada spasi atau huruf salah):
   - `Code.gs` (salin seluruh isi `/gas/Code.gs`)
   - `index.html` (salin seluruh isi `/gas/index.html`)
   - `Styles.html` (salin seluruh isi `/gas/Styles.html`)
   - `Scripts.html` (salin seluruh isi `/gas/Scripts.html`)
4. Pastikan Zona Waktu project Apps Script diatur ke `(GMT+07:00) Jakarta` di **Project Settings**.

### 2. Inisialisasi Database 24 Sheet Otomatis
1. Pada editor `Code.gs`, pilih fungsi **`initializeDatabase`** di dropdown toolbar.
2. Klik **Run** dan berikan izin akses (Google Sheets & CacheService).
3. Fungsi otomatis membuat **24 sheet** lengkap beserta header, hak akses (RBAC), 7 akun awal (hash SHA-256 + salt acak), koordinat Jakarta (`-6.2088, 106.8456`), metode **Muhammadiyah**, jeda iqomah default, contoh petugas, jadwal tugas, transaksi awal 5 dana, kegiatan, pengumuman, inventaris, pemeliharaan, dokumen, serta 11 hari besar Islam.

### 3. Deployment Web App
1. Klik **Deploy → New deployment**.
2. Pilih jenis **Web app**.
3. Konfigurasi:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` (agar layar Android TV dapat membuka tanpa login Google) — seluruh endpoint tulis & laporan admin tetap terlindungi **session token + RBAC server-side** di `Code.gs`.
4. Klik **Deploy**, lalu salin URL Web App.

### 4. Pengaturan Android TV Digital Signage
1. Buka browser kiosk di Android TV (misal: **Fully Kiosk Browser** atau Chrome Android TV).
2. Arahkan ke URL Web App dengan parameter `?view=tv`:
   `https://script.google.com/macros/s/DEPLOYMENT_ID/exec?view=tv`
3. Aktifkan mode Fullscreen / Screen Keep-Awake.
4. Layar TV mendukung resolusi **1920x1080** & **1280x720** tanpa scroll, hitung mundur 1 detik akurat berbasis offset waktu server, layar khusus **Azan / Countdown Iqomah / Iqomah Tiba / Sedang Salat**, slide otomatis (Petugas, Agenda Kajian, Pengumuman, Ayat/Hadis Arab, Donasi BSI/QRIS, Hari Besar Islam), running text prioritas, dan cache offline otomatis di `localStorage`.

### 5. Akun Default Pengurus (Segera Ganti Password Setelah Login!)
| Role | Username | Password Awal |
| :--- | :--- | :--- |
| Super Admin | `admin` | `NurulHidayah2026!` |
| Ketua DKM | `ketua` | `KetuaDKM2026!` |
| Sekretaris | `sekretaris` | `Sekretaris2026!` |
| Bendahara | `bendahara` | `Bendahara2026!` |
| Operator TV | `operatortv` | `OperatorTV2026!` |
| Pengurus | `pengurus` | `Pengurus2026!` |
| Viewer | `jamaah` | `Jamaah2026!` |

### 6. Ringkasan Perbaikan Audit
- **Jadwal Salat**: Memperbaiki bug `ihtiyatMinutes: 0` yang sebelumnya tertimpa menjadi `2`; mendukung tab Harian, Bulanan, Tahunan & koreksi per waktu.
- **Azan & Iqomah**: Menambahkan state machine penuh (`pre_azan`, `azan`, `iqomah_countdown`, `iqomah_now`, `sholat`), override manual dari dashboard admin, pemulihan countdown saat refresh, dan hitung mundur per detik di TV.
- **Keamanan & RBAC**: Menegakkan `requireSession_(token, perm)` pada seluruh endpoint sensitif, mengembalikan akses Dashboard aman bagi `Operator TV` & `Pengurus` (`canReadFinance: false`), menghapus duplikasi cek sesi di `getUsers`, memvalidasi input nominal/field, mencegah formula-injection pada export CSV, serta melakukan escaping HTML menyeluruh di frontend.
- **Kelengkapan Modul**: Seluruh 15 modul admin (termasuk CRUD Imam/Petugas, Imam Pengganti, Kalender Hijriah & verifikasi hari besar, Keuangan Multi-Dana + Chart.js + Cetak PDF/CSV, Kegiatan, Pengumuman, Inventaris, Pemeliharaan, Dokumen, Audit Log, Pengaturan TV, dan Manajemen Pengguna) terhubung penuh ke `Code.gs`.
- **Android TV**: Memperbarui tata letak landscape kontras tinggi dengan jam digital besar, tanggal Masehi & Hijriah, countdown iqomah otomatis, nama imam/muazin/khatib, ayat/hadis Arab (`Amiri`), informasi donasi BSI/QRIS, dan **10 pilihan tema tampilan** (`emerald`, `navy`, `charcoal`, `teal`, `burgundy`, `bronze`, `slate`, `violet`, `forest`, `ivory`) lengkap dengan pratinjau cepat.

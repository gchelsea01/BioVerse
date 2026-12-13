# BioVerse — Beta Testing Plan (Week 13)

Rencana pengujian beta tertutup untuk BioVerse. Dokumen ini adalah sumber tunggal
untuk ruang lingkup beta, skenario uji, jadwal, dan kriteria lolos.

Dokumen terkait (jangan diduplikasi, rujuk saja):
- `docs/CHECKLIST_QA.md` — QA internal per alur (§4.1–4.11) yang dijalankan tim sebelum beta.
- `bioverse-backend/docs/QA_TEST_PLAN.md` — skenario QA backend per modul (A–H).
- `bioverse-backend/docs/BACKEND_CHECKLIST.md` — sisa utang teknis backend.

---

## 1. Tujuan & Ruang Lingkup

### 1.1. Tujuan Beta

| # | Tujuan | Cara diukur |
|---|---|---|
| T1 | Membuktikan alur inti (daftar → pilih proyek → donasi → unit teradopsi → pet) berjalan di perangkat nyata, bukan hanya emulator | Funnel completion rate dari form feedback |
| T2 | Menemukan bug fungsional dan crash yang lolos dari QA internal | Jumlah & severity bug yang masuk bug tracker |
| T3 | Menguji kejelasan konsep "Ridge-to-Reef" bagi pengguna awam | Skor pemahaman pada survei akhir |
| T4 | Mengukur kegunaan (usability) dan menemukan titik bingung pada navigasi | SUS score + catatan kualitatif |
| T5 | Memvalidasi pembayaran nyata nominal kecil (QRIS/VA) end-to-end | Jumlah transaksi sukses vs gagal |

### 1.2. Dalam Ruang Lingkup (In Scope)

- Aplikasi Android (Flutter) build beta `1.0.0-beta.1+2`.
- Backend produksi `https://api.ourprojects.my.id/v1`.
- Alur B2C penuh: onboarding, autentikasi, proyek, donasi, pet, misi, profil.

### 1.3. Di Luar Ruang Lingkup (Out of Scope)

| Item | Alasan |
|---|---|
| Aplikasi iOS | Belum ada akun Apple Developer; build iOS tidak didistribusikan pada beta ini |
| Portal B2B ESG (web) | Diuji terpisah bersama mitra korporat, bukan oleh beta tester publik |
| Admin back-office (web) | Hanya dipakai tim internal selama beta |
| Recurring billing otomatis (subscription charge) | Masih dinonaktifkan di produksi; tester hanya membuat rencana, tidak ditagih berulang |
| In-App Purchase Apple/Google | Belum diaktifkan; endpoint mengembalikan 503 |
| Verifikasi foto misi oleh CV service | Service Python CV belum aktif; submission masuk antrean `needs_review` dan ditinjau admin |

---

## 2. Fitur / Modul yang Diuji

| Kode | Modul | Cakupan | Prioritas |
|---|---|---|---|
| M1 | Onboarding & Splash | Splash, 3 halaman onboarding, lanjut ke login | P1 |
| M2 | Autentikasi | Register, verifikasi email, login, lupa & reset password, Google Sign-In, logout | P0 |
| M3 | Home | Ringkasan dampak, streak, pintasan ke proyek & misi | P1 |
| M4 | Proyek Konservasi | Daftar proyek, filter, detail, lokasi, kontributor | P0 |
| M5 | Donasi Sekali | Checkout, QRIS/VA Xendit, status bayar, unit teradopsi | P0 |
| M6 | Dukungan Bulanan | Pilih paket, buat rencana, jeda/lanjut/batal | P2 |
| M7 | Riwayat & Timeline | Riwayat donasi, detail unit, timeline pertumbuhan, foto milestone | P1 |
| M8 | Virtual Pet | Adopsi pet, beri makan, bersihkan, main, health decay, field guide spesies | P0 |
| M9 | Eco-Missions | Daftar misi, ambil foto, submit, status review, poin & XP | P1 |
| M10 | Toko & Inventaris | Beli item, equip, streak freeze | P2 |
| M11 | Profil & Notifikasi | Edit profil, statistik, leaderboard, notifikasi, hapus akun (UU PDP) | P1 |
| M12 | Beta Feedback | Dialog diagnostik, salin diagnostik, buka form feedback | P0 |
| M13 | Non-fungsional | Layar 360×640, teks besar, kontras, jaringan lambat, mode offline | P1 |

---

## 3. Skenario Uji Beta (Test Cases)

Setiap tester menjalankan **BTC-01 s/d BTC-08** (wajib) lalu memilih minimal dua
dari skenario opsional. Format laporan: *langkah → hasil diharapkan → hasil aktual*.

### BTC-01 — Instalasi & Pembukaan Pertama (M1)
1. Terima undangan Google Play Internal Testing, pasang aplikasi.
2. Buka aplikasi pertama kali.
3. Lewati atau selesaikan 3 halaman onboarding.

**Diharapkan:** aplikasi terpasang tanpa peringatan, splash < 3 detik, onboarding
menjelaskan konsep Ridge-to-Reef, tombol lanjut berfungsi, tidak ada crash.

### BTC-02 — Registrasi & Verifikasi Email (M2)
1. Daftar dengan email aktif milik tester.
2. Buka email, klik tautan verifikasi.
3. Login dengan kredensial baru.

**Diharapkan:** validasi form jelas (email salah, password lemah), email verifikasi
masuk < 5 menit, login berhasil, token tersimpan sehingga membuka ulang aplikasi
tidak meminta login lagi.

### BTC-03 — Lupa Password (M2)
1. Dari layar login pilih "Lupa password".
2. Masukkan email terdaftar, buka tautan reset.
3. Pasang password baru, login kembali.

**Diharapkan:** tautan reset sekali pakai, password lama ditolak setelah reset.

### BTC-04 — Jelajah Proyek & Donasi Sekali (M4, M5)
1. Buka tab Proyek, telusuri daftar, buka satu detail proyek.
2. Pilih kuantitas, lanjut ke checkout.
3. Bayar dengan QRIS **nominal terkecil** memakai e-wallet pribadi.
4. Kembali ke aplikasi, tunggu status berubah.

**Diharapkan:** harga dan konversi mata uang benar, QR muncul < 5 detik, status
berubah `paid` otomatis tanpa perlu menutup aplikasi, unit teradopsi langsung
muncul di Riwayat dan di tab terkait.

> Catatan: biaya donasi tester diganti oleh tim. Simpan bukti transaksi.

### BTC-05 — Unit Teradopsi & Timeline (M7)
1. Buka Riwayat donasi, pilih transaksi dari BTC-04.
2. Buka detail unit teradopsi.
3. Periksa timeline pertumbuhan dan foto milestone.

**Diharapkan:** nama proyek, kategori, lokasi, gambar, dan kuantitas sesuai;
timeline menampilkan tahap terjadwal; tidak ada gambar gagal muat.

### BTC-06 — Virtual Pet (M8)
1. Adopsi pet dari unit yang dimiliki.
2. Beri makan dengan makanan **benar** lalu dengan makanan **salah**.
3. Bersihkan sampah, ajak bermain.
4. Tutup aplikasi 10 menit, buka lagi dan periksa health.

**Diharapkan:** makanan salah memunculkan pesan edukatif dan tidak menambah stat;
ada jeda antar-interaksi; health menurun wajar seiring waktu; field guide
menampilkan seluruh spesies tanpa overflow di layar kecil.

### BTC-07 — Eco-Mission dengan Foto (M9)
1. Buka tab Misi, pilih satu misi, baca instruksi.
2. Ambil foto sesuai instruksi, submit.
3. Periksa status submission.

**Diharapkan:** izin kamera diminta dengan jelas, unggah menunjukkan progres,
status menjadi `needs_review` (CV belum aktif), misi tidak bisa disubmit dua kali
pada hari yang sama (zona waktu WIB).

### BTC-08 — Feedback Beta & Hapus Akun (M11, M12)
1. Buka Profil, gulir ke bawah, catat label versi build.
2. Buka "Beta feedback & bug report", salin diagnostik, buka form feedback.
3. (Opsional, lakukan terakhir) Hapus akun.

**Diharapkan:** label versi `BioVerse beta 1.0.0-beta.1+2` terlihat; diagnostik
memuat versi, platform, waktu, user ID, dan API base; form feedback terbuka di
browser; hapus akun meminta konfirmasi dan langsung mengeluarkan dari sesi.

### Skenario Opsional

| Kode | Skenario | Fokus |
|---|---|---|
| BTC-09 | Google Sign-In dari akun Google tester | M2 |
| BTC-10 | Buat rencana dukungan bulanan, lalu jeda dan batalkan | M6 |
| BTC-11 | Beli item di toko dan pasang ke pet | M10 |
| BTC-12 | Lihat leaderboard dan notifikasi, tandai semua dibaca | M11 |
| BTC-13 | Jalankan aplikasi dengan jaringan dimatikan di tengah alur donasi | M13 |
| BTC-14 | Aktifkan ukuran teks terbesar di pengaturan Android, telusuri semua tab | M13 |

---

## 4. Target Tester

| Segmen | Jumlah | Kriteria | Alasan dipilih |
|---|---|---|---|
| Mahasiswa non-teknis | 8 | Usia 18–24, pengguna Android, belum pernah melihat BioVerse | Mewakili pengguna awam; menguji T3 & T4 |
| Mahasiswa teknis / IT | 4 | Terbiasa melaporkan bug secara terstruktur | Laporan bug berkualitas untuk T2 |
| Penggiat lingkungan / komunitas | 3 | Aktif di kegiatan konservasi atau donasi lingkungan | Menguji kredibilitas konten dan dampak |
| Dosen pembimbing & asisten | 2 | Penilai akademik | Validasi kesesuaian dengan spesifikasi |
| Tim internal (dogfooding) | 5 | Anggota tim BioVerse | Menjalankan seluruh skenario termasuk edge case |
| **Total** | **22** | | |

**Perangkat minimal:** Android 9 (API 28) ke atas. Diupayakan minimal 3 tester
memakai perangkat kelas bawah (RAM ≤ 3 GB) dan 2 tester memakai layar kecil (≤ 5,5").

---

## 5. Jadwal & Linimasa

| Tahap | Tanggal | Kegiatan | Penanggung jawab |
|---|---|---|---|
| Persiapan | Minggu 13, Hari 1–2 | Finalisasi dokumen ini, bangun build beta, siapkan form & bug tracker | Tim lengkap |
| Rekrutmen | Minggu 13, Hari 2–3 | Undang 22 tester, kumpulkan alamat email Google | Koordinator tester |
| Rilis build | Minggu 13, Hari 3 | Unggah AAB ke Google Play Internal Testing, kirim tautan undangan | Pengembang mobile |
| Onboarding tester | Minggu 13, Hari 3–4 | Panduan singkat, penjelasan skenario & cara lapor | Koordinator tester |
| **Beta Siklus 1** | Minggu 13, Hari 4–7 | Tester menjalankan BTC-01…BTC-08 | Tester |
| Triage harian | Hari 4–7, tiap 20.00 WIB | Pilah laporan masuk, beri severity, tetapkan penugasan | Tim backend & mobile |
| Perbaikan | Minggu 14, Hari 1–3 | Perbaiki bug P0/P1, rilis `1.0.0-beta.2` | Pengembang |
| **Beta Siklus 2** | Minggu 14, Hari 3–5 | Uji regresi atas bug yang diperbaiki + skenario opsional | Tester |
| Survei akhir | Minggu 14, Hari 5 | Sebar kuesioner SUS & pemahaman konsep | Koordinator tester |
| Analisis & laporan | Minggu 14, Hari 6–7 | Rekap metrik, tulis laporan hasil beta | Tim lengkap |

---

## 6. Lingkungan & Perangkat Pengujian

| Komponen | Nilai |
|---|---|
| Distribusi build | Google Play Console — Internal Testing track |
| Paket aplikasi | `bioverse_app`, versi `1.0.0-beta.1+2` |
| Backend | Produksi, `https://api.ourprojects.my.id/v1` |
| Basis data | PostgreSQL 16 (Supabase), skema produksi |
| Gerbang pembayaran | Xendit mode live, QRIS & Virtual Account, nominal kecil |
| `ALLOW_SIMULATE_PAID` | `false` (produksi; pembayaran harus nyata) |
| `CV_FALLBACK_AUTO_APPROVE` | `false` (submission masuk antrean tinjauan admin) |
| Form feedback | Google Forms, ditanam lewat `--dart-define=FEEDBACK_FORM_URL=...` |
| Bug tracker | GitHub Issues pada repositori backend, label `beta`, `P0`–`P3` |
| Kanal komunikasi | Grup WhatsApp khusus beta tester |
| Pemantauan | Log server `bioverse-api` & `bioverse-worker`, `GET /v1/health` |

**Perintah build beta:**

```
flutter build appbundle --release \
  --dart-define=API_BASE_URL=https://api.ourprojects.my.id/v1 \
  --dart-define=RELEASE_CHANNEL=beta \
  --dart-define=APP_VERSION=1.0.0-beta.1+2 \
  --dart-define=GOOGLE_SERVER_CLIENT_ID=<web client id> \
  --dart-define=FEEDBACK_FORM_URL=<tautan google form>
```

---

## 7. Mekanisme Feedback & Pelaporan Bug

### 7.1. Jalur Pelaporan

1. **Dalam aplikasi** — Profil → *Beta feedback & bug report*. Dialog menyalin
   blok diagnostik (versi build, platform, waktu, user ID, email, mata uang,
   API base) ke papan klip lalu membuka form feedback.
2. **Google Form** — kanal utama pelaporan terstruktur.
3. **Grup WhatsApp** — untuk pertanyaan cepat dan laporan kendala pemasangan.

### 7.2. Isi Form Feedback

| Field | Tipe | Wajib |
|---|---|---|
| Nama / inisial tester | Teks singkat | Ya |
| Segmen tester | Pilihan (5 segmen §4) | Ya |
| Kode skenario | Pilihan (BTC-01…BTC-14) | Ya |
| Blok diagnostik | Paragraf (tempel dari aplikasi) | Ya |
| Jenis laporan | Pilihan: Bug / Usability / Saran fitur / Konten | Ya |
| Langkah reproduksi | Paragraf | Ya (bila bug) |
| Hasil diharapkan vs aktual | Paragraf | Ya (bila bug) |
| Tangkapan layar / rekaman | Unggah berkas | Tidak |
| Tingkat keparahan menurut tester | Pilihan: Blocker / Mengganggu / Minor | Ya (bila bug) |
| Kemudahan alur ini (1–5) | Skala | Ya |
| Catatan bebas | Paragraf | Tidak |

### 7.3. Templat Diagnostik (dihasilkan aplikasi)

```
BioVerse Beta Diagnostic Info
App Version: 1.0.0-beta.1+2 (beta)
Platform: android
Reported At: 2026-01-01T19:30:00.000
User ID: <uuid>
Email: <email tester>
Currency: IDR
API Base: https://api.ourprojects.my.id/v1

Steps to Reproduce:
1.
Expected vs Actual:
```

### 7.4. Alur Triage

| Severity | Definisi | Target perbaikan |
|---|---|---|
| P0 Blocker | Crash, kehilangan data, uang terpotong tanpa unit, tidak bisa login | < 24 jam |
| P1 Major | Fitur inti gagal tetapi ada jalan memutar | < 72 jam |
| P2 Minor | Cacat tampilan, teks membingungkan | Sebelum rilis publik |
| P3 Saran | Permintaan fitur, ide perbaikan | Backlog pasca-beta |

Setiap laporan form dipindahkan menjadi GitHub Issue oleh triager harian, diberi
label severity dan modul (M1–M13), lalu ditautkan ke commit perbaikannya.

---

## 8. Kriteria Sukses Beta

Beta dinyatakan **lolos** dan proyek siap rilis publik bila seluruh baris berikut terpenuhi.

| # | Metrik | Target |
|---|---|---|
| S1 | Crash-free session rate | ≥ 99% |
| S2 | Bug P0 yang terbuka saat penutupan beta | 0 |
| S3 | Bug P1 yang terbuka saat penutupan beta | ≤ 2, seluruhnya punya jalan memutar terdokumentasi |
| S4 | Tester menyelesaikan BTC-01…BTC-08 | ≥ 80% dari 22 tester |
| S5 | Keberhasilan alur donasi (BTC-04) | ≥ 95% transaksi berakhir `paid` dengan unit teradopsi |
| S6 | Rata-rata skor kemudahan per alur | ≥ 4,0 dari 5 |
| S7 | System Usability Scale (SUS) | ≥ 70 |
| S8 | Tester yang dapat menjelaskan konsep Ridge-to-Reef setelah pakai | ≥ 75% |
| S9 | Laporan feedback masuk | ≥ 40 laporan |
| S10 | Waktu respons API p95 saat beta | ≤ 1200 ms |
| S11 | Regresi pada uji otomatis | 0 kegagalan pada backend, app, dan web |

---

## 9. Status Kesiapan Pra-Beta

Diverifikasi pada Minggu 13.

| Area | Status | Bukti |
|---|---|---|
| Uji otomatis backend (Go) | Lolos | `go test -p 1 ./...` → 19 paket `ok`, 0 gagal |
| Uji otomatis app (Flutter) | Lolos | `flutter test` → 38 uji lolos |
| Uji otomatis web B2B/Admin | Lolos | `npm test` → 8 berkas, 47 uji lolos |
| Analisis statis app | Bersih | `flutter analyze` → 0 error, 0 warning |
| Build produksi web | Lolos | `npm run build` → sukses |
| Sinkronisasi kontrak API | Sinkron | 0 route di kode yang belum ada di `api/openapi.yaml` |
| Hapus akun (UU PDP) | Siap | `DELETE /v1/app/users/me` + job anonimisasi 24 jam |
| Mekanisme feedback dalam aplikasi | Siap | Profil → Beta feedback, lihat §7 |
| Label versi build | Siap | Footer profil menampilkan `BioVerse beta 1.0.0-beta.1+2` |

### Tindakan Manusia yang Masih Diperlukan

| # | Tindakan | Penanggung jawab |
|---|---|---|
| H1 | Buat Google Form feedback dan tanam URL-nya saat build | Koordinator tester |
| H2 | Unggah AAB ke Google Play Internal Testing dan undang 22 tester | Pengembang mobile |
| H3 | Daftarkan SHA-1 release untuk Google Sign-In | Pengembang mobile |
| H4 | Set `CV_FALLBACK_AUTO_APPROVE=false` di server produksi | DevOps |
| H5 | Bersihkan data uji dari produksi (leaderboard, akun tes, foto) | DevOps |
| H6 | Siapkan dana penggantian biaya donasi tester | Bendahara tim |

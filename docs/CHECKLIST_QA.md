# BioVerse — Checklist Kerja & QA Lengkap

Dokumen ini untuk siapa pun yang baru pertama kali memegang BioVerse. Ikuti dari atas ke bawah: **setup aman → checklist kerja → QA per alur → sign-off sebelum demo/deploy**.

- **[M]** = hanya bisa dikerjakan manusia (butuh login akun, uang, kartu, server, atau keputusan tim).
- **[C]** = bisa dikerjakan developer/Claude di kode.
- Status: `[x]` selesai dan terverifikasi, `[ ]` belum, `[~]` sebagian (lihat catatan).

Dokumen terkait (jangan diduplikasi, rujuk saja):
- Backend: `bioverse-backend/docs/BACKEND_CHECKLIST.md`, `QA_TEST_PLAN.md`, `SETUP_GUIDE.md`, `USER_ACTION_GUIDE.md`.
- Frontend: `docs/BACKEND_NOTES.md` (celah API yang ditemukan dari sisi app), `docs/ASSETS.md` (aset desain).
- Beta: `docs/BETA_TEST_PLAN.md` (ruang lingkup, skenario BTC-01…BTC-14, jadwal, kriteria lolos beta).

---

## 1. Peta Sistem

| Komponen | Lokasi | Jalan di | Catatan |
|---|---|---|---|
| App Android (Flutter) | `bioverse-frontend/BioVerse/bioverse_app` | HP/emulator | API dipilih lewat `--dart-define=API_BASE_URL=...` (default: produksi) |
| Web B2B + Admin (React/Vite) | `bioverse-frontend/BioVerse/bioverse_b2b_web` | browser | API lewat `VITE_API_BASE_URL` |
| Backend API (Go) | `bioverse-backend` (`cmd/api`) | server / lokal | `https://api.ourprojects.my.id/v1` |
| Worker (Go) | `bioverse-backend` (`cmd/worker`) | server | expired donation, subscription cycle |
| Database | Supabase Postgres (prod) / container `bioverse-postgres` (lokal) | | migrasi `db/migrations` via goose |
| Storage | Supabase S3 (prod) / SeaweedFS `bioverse-s3` (lokal) | | foto misi, avatar, foto milestone |
| Pembayaran | Xendit (prod) / `simulate-paid` (lokal & staging) | | `simulate-paid` terkunci mati di production |

---

## 2. Setup Aman (WAJIB dibaca sebelum menjalankan apa pun)

> ⚠️ **`bioverse-backend/.env` berisi kredensial PRODUKSI** (database Supabase live, Xendit, Resend). `config.go` otomatis membaca `.env`, `../.env`, `../../.env` dari folder tempat program dijalankan. **Jangan pernah `go run ./cmd/api` dari folder backend untuk testing** — data uji akan masuk ke database live.

### 2.1. Backend lokal (aman, tanpa menyentuh produksi)
1. Pastikan Docker Desktop berjalan (`docker ps`).
2. Buat folder kerja di luar repo, mis. `C:\bioverse-local\`, isi file `compose.env`:
   ```env
   DB_NAME=bioverse
   DB_USER=bioverse
   DB_PASSWORD=bioverse_dev
   DB_PORT=5434
   ```
   Lalu jalankan Postgres (dari folder backend, **wajib** `--env-file` agar tidak memakai password produksi):
   ```powershell
   docker compose -p bioverse-local -f docker-compose.yml --env-file C:\bioverse-local\compose.env up -d postgres
   ```
3. S3 lokal (image MinIO resmi sudah tidak tersedia gratis di Docker Hub; pakai SeaweedFS). Buat `C:\bioverse-local\s3.json`:
   ```json
   {"identities":[{"name":"local","credentials":[{"accessKey":"bioverse_local","secretKey":"bioverse_local_secret"}],"actions":["Admin","Read","Write","List","Tagging"]}]}
   ```
   ```powershell
   docker run -d --name bioverse-s3 -p 9000:8333 -v C:\bioverse-local\s3.json:/etc/seaweedfs/s3.json chrislusf/seaweedfs:latest server -s3 -s3.config=/etc/seaweedfs/s3.json -dir=/data
   docker exec bioverse-s3 sh -c "echo 's3.bucket.create -name bioverse-media' | weed shell"
   ```
4. Migrasi DB lokal:
   ```powershell
   goose -dir db/migrations postgres "postgres://bioverse:bioverse_dev@127.0.0.1:5434/bioverse?sslmode=disable" up
   ```
5. Build lalu jalankan **dari `C:\bioverse-local\`** dengan `.env` lokal (contoh lengkap ada di `bioverse-backend/docs/LOCAL_DEV.md`):
   ```powershell
   go build -o C:\bioverse-local\bioverse-api.exe ./cmd/api
   cd C:\bioverse-local; .\bioverse-api.exe
   ```
   Port yang dipakai: API **8090** (5432/8080/8081 di laptop ini sudah dipakai Postgres native, XAMPP, dan proyek lain).
6. Cek: `curl http://127.0.0.1:8090/v1/health` → `status: ok`.
7. Unit test backend ke DB lokal (set env dulu supaya `.env` produksi tidak terbaca):
   ```powershell
   $env:DATABASE_URL="postgres://bioverse:bioverse_dev@127.0.0.1:5434/bioverse?sslmode=disable"; go test -p 1 ./...
   ```

### 2.2. App Android ke backend lokal
1. Emulator dengan DNS publik (mencegah "Server is taking too long to respond"):
   ```powershell
   & "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd Medium_Phone_API_36.0 -dns-server 8.8.8.8,1.1.1.1
   ```
2. Teruskan port ke emulator: `adb reverse tcp:8090 tcp:8090` dan `adb reverse tcp:9000 tcp:9000` (upload foto).
3. Jalankan app: `flutter run --dart-define=API_BASE_URL=http://localhost:8090/v1`.
4. Emulator di laptop ini sisa ~300 MB: untuk cek visual pakai `flutter build apk --release --target-platform android-x64` (±22 MB).

### 2.3. Aturan keamanan saat testing
- Akun uji hanya dibuat di **backend lokal**. Jangan ketik password ke app yang terhubung ke produksi kecuali akunmu sendiri.
- Jangan commit `.env`, file JSON Firebase, keystore, atau token.
- Uji pembayaran sungguhan hanya dengan nominal terkecil dan akun milik tim.

---

## 3. Checklist Kerja

### 3.1. Hanya bisa dikerjakan manusia [M]
| # | Tugas | Kenapa manusia | Cara / referensi | Status |
|---|---|---|---|---|
| M1 | **Deploy backend terbaru ke server** (pull `main`, `goose up`, restart API + worker) | butuh akses server | `bioverse-backend/docs/SETUP_GUIDE.md`; setelah deploy jalankan smoke test §6.2 | [ ] |
| M2 | **Buat admin pertama di produksi** dengan `adminctl` di server, lalu aktifkan MFA dari web admin | butuh akses server + HP authenticator | §6.3 | [ ] |
| M3 | Set `CV_FALLBACK_AUTO_APPROVE=false` di server produksi sebelum dipakai publik (default production sudah `false` sejak commit B2B terbaru; pastikan tidak di-override `true`) | env server | `BACKEND_CHECKLIST.md` 1.2 | [ ] |
| M4 | **Xendit sandbox key** untuk staging, atau uji QRIS nominal kecil di produksi | akun & uang | `USER_ACTION_GUIDE.md` §1 | [ ] |
| M5 | **Google Sign-In**: buat OAuth client Android (SHA-1 debug & release) + Web client, isi `GOOGLE_CLIENT_ID` (backend, boleh dipisah koma) dan build app dengan `--dart-define=GOOGLE_SERVER_CLIENT_ID=<web client id>` | akun Google Cloud | `USER_ACTION_GUIDE.md` §2 | [ ] |
| M6 | Resend API key (email verifikasi/reset password) & Firebase FCM JSON | akun | `USER_ACTION_GUIDE.md` §3–4 | [ ] |
| M7 | **Bersihkan data produksi** yang terlihat dosen: user tes "Asep Sunandar" (leaderboard), akun `bioverse.qa+…@example.com`, foto seed yang tidak cocok | akses DB produksi | gunakan web admin / SQL hati-hati, backup dulu | [ ] |
| M8 | Aset dari tim desain: logo SVG, maskot per tahap tumbuh (opsional) | desainer | `docs/ASSETS.md` | [ ] |
| M9 | Siapkan HP Android untuk demo + build release yang menunjuk ke produksi | perangkat fisik | §6.4 | [ ] |
| M10 | Rapikan Figma: buat color & text styles (sekarang 134 warna lepas, font campur) | desainer | — | [ ] |
| M11 | **Storage foto publik**: buat bucket S3/R2 produksi dengan akses baca publik untuk prefix `content_assets/` dan `field_evidence/`, lalu isi `STORAGE_PUBLIC_BASE_URL` (mis. URL CDN bucket). Tanpa ini foto proyek dari web admin tidak tampil di app | akun cloud storage | `bioverse-backend/docs/LOCAL_DEV.md` (contoh lokal SeaweedFS) | [ ] |
| M12 | Pastikan tabel `exchange_rates` produksi punya kurs USD→IDR terbaru (dipakai app untuk menampilkan harga dalam Rupiah dan oleh checkout) | akses DB/admin | endpoint `GET /v1/app/catalog/exchange-rate` | [ ] |
| M13 | **Env produksi**: `.env` backend saat ini berisi `APP_ENV=development` padahal memakai DB & kunci produksi. Set `APP_ENV=production` di server (mengaktifkan penolakan secret placeholder, CORS ketat, kunci simulate-paid), lalu isi `ALLOWED_ORIGINS` dengan domain web admin/B2B (mis. `https://admin.ourprojects.my.id`). Jalankan `goose up` agar migrasi 00018 (foto milestone untuk unit mangrove/pohon) terpasang | akses server | `bioverse-backend/docs/LOCAL_DEV.md`, `.env.example` | [ ] |

### 3.2. Bisa dikerjakan developer/Claude [C]
| # | Tugas | Status |
|---|---|---|
| C1 | Commit pekerjaan 28 Nov yang tertinggal (Google entry, badge pet, web B2B, export B2B, EXIF, seed 00017) setelah lulus test | [x] |
| C2 | Backend lokal aman (Postgres 5434, SeaweedFS, API 8090) + panduan `LOCAL_DEV.md` | [x] |
| C3 | CLI `adminctl` untuk membuat admin pertama (hash argon2id) | [x] |
| C4 | Endpoint admin yang kurang untuk panel admin (list proyek termasuk draft, daftar unit per proyek, foto milestone untuk unit mangrove/pohon, cooldown interaksi pet) | [x] |
| C5 | **Web admin**: login + MFA, kelola zona & proyek (dengan foto), berita, review misi, foto milestone | [ ] |
| C6 | App: rapikan spacing/margin (token spacing, padding halaman 20, jarak antar section), komponen pilihan yang dipakai ulang; harga USD ditampilkan dalam Rupiah | [x] |
| C7 | App: Google Sign-In native (bukan tempel token); tombol disembunyikan bila belum dikonfigurasi | [x] |
| C8 | Pet edukatif per spesies: aset SVG 9 spesies + makanan, perawatan interaktif (drag makanan, gosok untuk membersihkan, elus), makanan salah memberi penjelasan | [ ] |
| C9 | Hapus kode redundan (pilihan tile ganda, field guide per ekosistem, dependency tidak terpakai) | [ ] |
| C10 | QA end-to-end di backend lokal (checkout→bayar→unit→riwayat, misi+upload, admin) + test otomatis | [ ] |

---

## 4. QA Per Alur — Langkah, Hasil yang Diharapkan, Edge Case

Format: **Langkah → Harus terjadi**. Edge case wajib dicoba semuanya. Uji di backend lokal (§2) kecuali disebut lain.

### 4.1. Pembuka & Onboarding
| Kasus | Langkah | Harus terjadi |
|---|---|---|
| Pertama kali | Install baru, buka app | Splash dengan tagline → onboarding 3 halaman → tombol "Get started" ke Login |
| Skip | Tekan "Skip" di halaman 1 | Langsung ke Login; buka ulang app → tidak muncul onboarding lagi |
| Sudah login | Tutup & buka app | Splash → Home tanpa login ulang |
| Token kadaluarsa | Hapus/ubah access token (atau tunggu 15 menit) lalu buka Home | Refresh otomatis; bila refresh token juga invalid → kembali ke Login, tanpa crash |
| Offline saat buka | Mode pesawat, buka app | Splash → Login/Home dengan pesan "No internet connection", tombol coba lagi berfungsi |

### 4.2. Registrasi, Login, Lupa Password, Verifikasi
| Kasus | Langkah | Harus terjadi |
|---|---|---|
| Register valid | Isi nama, email, password ≥8, konfirmasi sama, centang syarat | Masuk ke Home; banner "Verify your email" tampil |
| Validasi | Email salah format / password <8 / konfirmasi beda / syarat tidak dicentang | Pesan error di bawah field; tombol tidak mengirim request |
| Email sudah dipakai | Daftar dengan email yang ada | Pesan dari server (409) tampil di snackbar, form tidak hilang |
| Login salah | Password salah 1–5x | "Invalid email or password." Tidak ada detail bocoran (email terdaftar atau tidak) |
| Rate limit | Login gagal berkali-kali cepat | 429 → "Too many attempts. Please wait a moment." |
| Double tap | Tekan Log in 2x cepat | Hanya 1 request (tombol loading) |
| Lupa password | Masukkan email → kode dari email → password baru | Pesan sukses, kembali ke login, password baru bisa dipakai |
| Kode reset salah/kadaluarsa | Masukkan kode asal | Pesan error jelas, form tetap |
| Verifikasi email | Masukkan kode | Banner hilang dari Home |
| Google (setelah M5) | Tekan "Continue with Google" | Dialog akun Google native → masuk Home. Bila belum dikonfigurasi: tombol tidak tampil |
| Logout | Profile → Log out → konfirmasi | Kembali ke Login; tombol back tidak bisa kembali ke Home |

### 4.3. Home
| Kasus | Harus terjadi |
|---|---|
| User baru (tanpa donasi/pet) | Kontribusi Rp0, kartu "Adopt a pet", misi hari ini, proyek, dampak komunitas — tidak ada error |
| Pull-to-refresh | Data diperbarui, posisi scroll tidak loncat |
| Satu section gagal (mis. berita 500) | Hanya section itu menampilkan error + "Try again"; section lain tetap tampil |
| Email belum diverifikasi | Banner verify tampil |
| Teks panjang / font besar (Settings → Font size Largest) | Tidak ada overflow kuning-hitam, teks terpotong rapi |

### 4.4. Proyek & Donasi Sekali
| Kasus | Langkah | Harus terjadi |
|---|---|---|
| Filter | Tab Donate → Coral/Mangrove/Tree | Hanya proyek kategori itu; kategori kosong → empty state |
| Detail | Buka proyek | Foto, lokasi, progres, kontributor, periode, tanggal tanam |
| Proyek ditutup | Proyek status bukan `open_for_donation` | Tidak ada tombol donasi; pesan status |
| Jumlah | Stepper − di 1 / + melewati sisa kuota | Tombol nonaktif di batas |
| QRIS | Pilih QRIS → Pay | Layar QR + hitung mundur; status `pending` |
| VA | Pilih bank → Pay | Nomor VA + tombol salin |
| Poin cukup | Bayar pakai poin | Langsung sukses, poin berkurang |
| Poin kurang | Pilih poin | Opsi nonaktif dengan alasan "Needs X points" |
| Bayar (lokal) | `POST /v1/webhooks/xendit/simulate-paid {"donation_id": "..."}` | Layar berganti ke "Payment Successful" dalam ≤6 detik |
| Double tap Pay | Tekan Pay 2x | Hanya 1 donasi (Idempotency-Key + tombol loading) |
| Kadaluarsa | Biarkan sampai `expired_at` (worker) | Status `expired`, pesan mulai donasi baru |
| Koneksi putus saat menunggu | Mode pesawat di layar QR | Polling diam-diam gagal, tidak crash; saat online lagi status terbarui |
| Webhook dobel | Kirim simulate-paid 2x | Unit tidak teralokasi dua kali |
| Setelah bayar | Buka My donations | Transaksi berisi nama proyek, jumlah unit, lokasi; tab Adopted menampilkan unit |

### 4.5. Dukungan Bulanan (Subscription)
| Kasus | Harus terjadi |
|---|---|
| Lihat penjelasan | 4 langkah "How monthly support works" tampil sebelum bayar |
| Produksi tanpa tokenisasi Xendit | `POST /subscriptions` → 503 → pesan jelas, bukan error mentah (lihat `BACKEND_CHECKLIST` 2.2) |
| Pause/resume/cancel | Status berubah; cancel minta konfirmasi |

### 4.6. Riwayat & Laporan Pertumbuhan
| Kasus | Harus terjadi |
|---|---|
| Belum ada unit | Empty state dengan penjelasan |
| Unit tanpa foto asli | Bulan 1/3/6 tampil "Upcoming"/"Scheduled … waiting for field team", **tidak pernah** dianggap foto asli |
| Foto asli diunggah admin | Kartu bulan berisi foto + label "Month N • tanggal" + "Report x of 3" |
| Transaksi pending | Tap → kembali ke layar instruksi bayar |

### 4.7. Pet (edukatif & interaktif)
| Kasus | Langkah | Harus terjadi |
|---|---|---|
| Adopsi | Tab Pet tanpa pet → pilih spesies → nama → Adopt | Pet muncul; nama kosong ditolak |
| Kenali spesies | Buka kartu "About <spesies>" | Habitat, makanan asli, ancaman, cara membantu — sesuai spesies (penyu ≠ karang) |
| Memberi makan benar | Seret makanan yang benar ke pet | Animasi senang, fakta singkat, request `feed` → XP/health naik |
| Makanan salah | Seret makanan salah (mis. kantong plastik ke penyu) | Pet menolak + penjelasan kenapa berbahaya; **tidak** mengirim `feed` |
| Membersihkan | Gosok pet/habitat dengan jari | Kotoran/alga hilang bertahap → request `clean` saat bersih |
| Main | Elus/ketuk pet | Animasi + request `pet` |
| Spam aksi | Aksi berkali-kali cepat | Tidak ada request ganda bersamaan; error server tampil sebagai snackbar |
| Health rendah | Health <40 | Pet pudar + badge "Care" |
| Streak | Rawat pet/selesaikan misi | Streak +1 sekali per hari |
| Shop | Beli item poin kurang | Tombol nonaktif; poin cukup → konfirmasi → masuk My items |

### 4.8. Misi
| Kasus | Harus terjadi |
|---|---|
| Izin kamera ditolak | Pesan cara mengizinkan; bisa pilih dari galeri |
| Upload gagal / S3 mati | Pesan jelas, foto tidak hilang, bisa coba lagi |
| Submit sukses | Layar status `verified` (fallback CV) atau `needs_review` (CV mati di produksi) |
| Submit ulang hari yang sama | 409 → "Done for today", tombol Start nonaktif |
| Lewat tengah malam WIB | `completed_today` reset sesuai tanggal lokal user |

### 4.9. Profil
| Kasus | Harus terjadi |
|---|---|
| Edit nama kosong | Ditolak validasi |
| Ganti avatar (≤ batas ukuran) | Avatar baru tampil; file terlalu besar → pesan jelas |
| Notifikasi kosong | Empty state "You're all caught up" |
| Mata uang IDR/USD | Total donasi tampil di mata uang pilihan |

### 4.10. Web Admin
| Kasus | Harus terjadi |
|---|---|
| Login admin tanpa MFA aktif | Masuk; diarahkan setup MFA (QR + kode) |
| Login dengan MFA | Butuh kode TOTP 6 digit; kode salah → "Invalid two-factor authentication code." |
| Lockout | 5x salah → "account locked 15 minutes" |
| Peran | `content` hanya bisa berita; `operations` zona/proyek/foto; `finance` payout; `super_admin` semua. Menu yang tidak diizinkan tidak tampil, API menolak 403 |
| Buat proyek | Isi wajib kosong / tanggal akhir < mulai / harga ≤0 | Validasi di form + 400 dari server tampil jelas |
| Upload foto proyek | JPG/PNG/WebP saja; file lain ditolak |
| Review misi | Approve memberi poin & XP; reject wajib alasan; item hilang dari antrean `needs_review` |
| Token admin kadaluarsa | Kembali ke login, tidak blank |

### 4.11. Non-fungsional
- [ ] Layar kecil (360×640) & besar; orientasi portrait terkunci.
- [ ] Teks besar (aksesibilitas) tidak overflow.
- [ ] Kontras tombol ≥ 4.5:1 (primary `#1A7A7D`).
- [ ] Gambar diunduh sesuai ukuran layar (bukan 3 MB original).
- [ ] Tidak ada secret di APK (`grep` API key di `build/`), token di secure storage.
- [ ] Semua tombol punya fungsi (tidak ada tombol mati).

---

## 5. Penanganan Error yang Diharapkan (acuan developer)
| Kondisi | Tampilan di app/web |
|---|---|
| Tidak ada internet / DNS gagal | "No internet connection…" + tombol coba lagi |
| Timeout | "Server is taking too long to respond…" |
| 400 dengan field errors | Pesan per field bila ada, kalau tidak `detail` dari server |
| 401 | Refresh token otomatis sekali; gagal → kembali ke login |
| 403 | "You are not allowed to do this." |
| 404 | "Data not found." |
| 409 | Pesan server (mis. "Mission already submitted today") |
| 429 | "Too many attempts. Please wait a moment." |
| 5xx | Pesan umum; untuk misi: "photo checker unavailable" |

---

## 6. Sign-off Sebelum Demo / Deploy

### 6.1. Sebelum presentasi ke dosen
- [ ] M1 deploy backend + smoke test §6.2 lulus.
- [ ] M7 data produksi bersih (leaderboard, akun tes, foto).
- [ ] QA §4.1–4.9 lulus di backend lokal; alur utama (§4.2, 4.4, 4.7) diulang di produksi dengan akun tim.
- [ ] Web admin dibuka dan bisa membuat proyek contoh.
- [ ] HP demo terpasang build release (§6.4) dan sudah login.

### 6.2. Smoke test setelah deploy produksi
```powershell
curl https://api.ourprojects.my.id/v1/health
curl "https://api.ourprojects.my.id/v1/app/conservation/projects?limit=3"
curl https://api.ourprojects.my.id/v1/app/pets/species
```
Semua harus 200. Lalu login di app dan buka Home, Donate, Pet, Profile.

### 6.3. Membuat admin pertama di server (M2)
```powershell
go run ./cmd/adminctl create --email admin@bioverse.id --name "Super Admin" --role super_admin
```
Perintah meminta password dua kali (tidak tampil di layar). Login di web admin → setup MFA dengan Google Authenticator.

### 6.4. Build untuk demo
```powershell
flutter build apk --release
```
APK: `bioverse_app/build/app/outputs/flutter-apk/app-release.apk` (default sudah menunjuk ke produksi). Web admin/B2B: `npm run build` dengan `VITE_API_BASE_URL=https://api.ourprojects.my.id/v1`, unggah folder `dist/`.

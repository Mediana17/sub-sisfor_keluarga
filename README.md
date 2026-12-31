# Sistem Informasi Keluarga Pegawai

Aplikasi web untuk membantu petugas mengelola data keluarga pegawai. Profil pegawai dicari berdasarkan NIP dari tabel sumber Personalia, sedangkan data pasangan dan anak dicatat di aplikasi ini. Aplikasi menyediakan laporan rekap Penggajian dan detail peserta aktif BPJS dalam format CSV.

## Fitur yang tersedia

- Login petugas dan pembatasan akses halaman dashboard.
- Pencarian pegawai melalui NIP atau daftar pilihan pegawai.
- Penampilan profil pegawai dan data anggota keluarga.
- Pencatatan beberapa pasangan/anak sekaligus.
- Koreksi data keluarga dan pencatatan perubahan/audit.
- Pengelolaan status anggota keluarga melalui peristiwa keluarga.
- Laporan keluarga serta ekspor CSV Penggajian dan Detail BPJS.
- Validasi data di API server-side.

> README ini mendokumentasikan implementasi yang ada di repository. Ide atau fitur tambahan yang hanya tercantum di dokumen perencanaan tidak dianggap sudah tersedia.

## Teknologi

- Next.js 15 (App Router), React 19, dan TypeScript
- MySQL dengan `mysql2`
- Zod untuk validasi
- Vitest dan ESLint
- Vercel sebagai salah satu opsi deployment aplikasi

## Persyaratan

- Node.js dan npm
- MySQL yang dapat diakses aplikasi

## Menjalankan secara lokal

1. Install dependensi:

   ```bash
   npm install
   ```

2. Salin `.env.example` menjadi `.env.local`, lalu isi konfigurasi database dan autentikasi. `.env.local` berisi konfigurasi lokal/rahasia dan tidak boleh dimasukkan ke Git.

3. Buat skema database dengan menjalankan `db/schema.sql` pada MySQL. Untuk data contoh lokal, jalankan `db/seed.sql` setelah skema dibuat.

   ```bash
   mysql -u root -p < db/schema.sql
   mysql -u root -p sisfor_keluarga < db/seed.sql
   ```

   Jika database lama sudah dibuat sebelum perubahan skema terbaru, jalankan hanya migrasi yang belum diterapkan, sesuai urutan dan kondisi database: `20261210_add_employee_nik.sql`, `20261210_add_family_member_details.sql`, lalu `20261210_add_family_member_edit_audit.sql`. Untuk database yang masih memiliki baris pegawai duplikat di `family_members`, backup terlebih dahulu lalu jalankan `20261210_remove_employee_family_rows.sql`; migrasi ini menghapus baris duplikat pegawai dari tabel keluarga. Jangan menjalankan ulang migrasi `ALTER TABLE` yang sudah diterapkan.

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

5. Buka `http://localhost:3000`.

### Variabel environment

Konfigurasi yang dibaca aplikasi:

| Variabel | Kegunaan |
| --- | --- |
| `DATABASE_URL` | Connection string MySQL opsional; jika diisi, digunakan sebagai konfigurasi koneksi utama. |
| `MYSQL_HOST` | Host MySQL jika `DATABASE_URL` tidak dipakai. |
| `MYSQL_PORT` | Port MySQL; default `3306`. |
| `MYSQL_USER` | Pengguna MySQL. |
| `MYSQL_PASSWORD` | Kata sandi MySQL. |
| `MYSQL_DATABASE` | Nama database; default `sisfor_keluarga`. |
| `TIDB_ENABLE_SSL` | Isi `true` untuk mengaktifkan TLS, misalnya saat memakai endpoint publik TiDB Cloud Starter/Essential. Default tidak aktif agar setup MySQL lokal tetap sederhana. |
| `AUTH_SECRET` | Secret untuk menandatangani dan memverifikasi sesi; wajib diisi saat autentikasi digunakan. |
| `SESSION_COOKIE_NAME` | Nama cookie sesi; default `sisfor_keluarga_session`. |

Gunakan secret yang kuat dan unik pada setiap environment. Jangan commit `.env.local` atau kredensial produksi.

### Pengguna login

Login memeriksa akun pada tabel `internal_users`. Skema tabel tersedia di `db/schema.sql`, tetapi `db/seed.sql` hanya menyediakan data contoh pegawai/keluarga dan **tidak** membuat akun login. Buat atau siapkan akun petugas secara terkontrol dengan `password_hash` yang sesuai mekanisme autentikasi aplikasi. Fitur pengelolaan akun tidak disediakan di UI aplikasi.

## Perintah proyek

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan. |
| `npm run build` | Membuat build produksi Next.js. |
| `npm start` | Menjalankan build produksi yang sudah dibuat. |
| `npm run typecheck` | Menjalankan TypeScript tanpa emit. |
| `npm test` | Menjalankan test Vitest. |
| `npm run lint` | Menjalankan ESLint. |

## Endpoint utama

- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` — autentikasi dan sesi.
- `GET /api/employees` dan `GET /api/employees/list` — pencarian/profil dan daftar pegawai.
- `/api/employees/[employeeId]/family` — membaca dan mencatat data keluarga.
- `/api/employees/[employeeId]/family/[familyMemberId]` — koreksi data anggota keluarga.
- `GET /api/reports/family` — data laporan keluarga.
- `GET /api/exports/monthly?type=payroll` — CSV Penggajian.
- `GET /api/exports/monthly?type=bpjs` — CSV Detail BPJS.
- `GET /api/health` — pemeriksaan health endpoint.

Endpoint yang mengakses data dashboard memerlukan sesi petugas. Ekspor BPJS dapat ditolak jika ditemukan peserta aktif tanpa NIK.

## Database dan integrasi Personalia

`db/schema.sql` berisi tabel `employees`, `family_members`, `family_change_logs`, dan `internal_users`. `db/seed.sql` menyediakan contoh data lokal. Berkas migrasi untuk database yang sudah ada tersedia di `db/migrations/`.

Pada pengembangan/demo, tabel `employees` di skema ini berfungsi sebagai stand-in sumber Personalia. Untuk integrasi sebenarnya, pastikan aplikasi dapat membaca tabel `employees` yang sesuai struktur yang digunakan repository. Secara konsep data pegawai hanya dibaca; data pasangan dan anak disimpan di `family_members`. Gunakan hak akses database seminimal mungkin dan jangan memakai kredensial lokal untuk deployment.

## Struktur kode

- `src/app/` — halaman App Router dan API route handlers.
- `src/components/` — shell dashboard dan komponen UI/fitur.
- `src/services/` — logika bisnis.
- `src/repositories/` — akses data MySQL.
- `src/validators/` — validasi request.
- `src/lib/` — konfigurasi database, sesi, tanggal, dan respons API.
- `src/types/` — tipe domain.
- `db/` — skema dan data contoh MySQL.
- `tests/` — test Vitest.
- `docs/` — PRD, arsitektur, dan peta alur proyek.

## Deployment

Aplikasi Next.js dapat dideploy ke Vercel atau platform yang mendukung Next.js. MySQL harus disediakan terpisah dan dapat diakses dari environment deployment. Atur variabel database dan `AUTH_SECRET` melalui pengaturan environment platform, lalu siapkan skema database pada MySQL tujuan sebelum aplikasi digunakan.

Deployment produksi perlu menggunakan database dan kredensial terpisah dari lokal. Jika memakai sumber Personalia, konfigurasikan akses yang sesuai kebijakan organisasi dan read-only untuk data pegawai.

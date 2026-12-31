# PRD — Sistem Informasi Keluarga Pegawai (Sub-Sisfor Keluarga)
> Product Requirements Document (MVP + Penyelarasan Kebutuhan BPJS & Penggajian)

## 1. Tujuan & Ringkasan Masalah
Sistem ini bertujuan menjaga data keluarga pegawai selalu terbaru sebagai subsistem dari ekosistem Personalia, menggantikan pencatatan manual yang rawan ketidakakuratan. Profil pegawai ditampilkan secara read-only dari Sub-Sisfor Personalia melalui NIP; petugas hanya mencatat perubahan data pasangan/anak, NIK, nomor KK/surat nikah, serta riwayat pernikahan, kelahiran, cerai hidup, dan cerai mati/meninggal. Laporan dan ekspor data bulanan kemudian digunakan untuk kepesertaan BPJS dan perhitungan tunjangan Penggajian.

## 2. Target Pengguna
*   **Petugas Divisi Keluarga:** Satu-satunya peran dengan hak akses input/edit data keluarga pegawai.
*   **Sistem Eksternal (BPJS & Penggajian):** Konsumen pasif yang membutuhkan data agregat maupun daftar anggota keluarga aktif (termasuk NIK) melalui laporan dan file ekspor.

## 3. Fitur Utama

### F1. Autentikasi & Akses Terbatas
[1 kalimat: Petugas Divisi Keluarga dapat masuk ke sistem menggunakan kredensial internal.]
Selesai jika:
- Hanya akun dengan role "Divisi Keluarga" yang bisa mengakses dashboard utama.
- Akun lain atau tanpa login diarahkan ke halaman error/redirect.

### F2. Pencarian & Validasi Data Pegawai
[1 kalimat: Petugas memilih atau memasukkan NIP untuk menarik data dasar pegawai dari Sub-Sisfor Personalia.]
Selesai jika:
- Tersedia input manual NIP dan daftar pilih cepat (dropdown) pegawai dari Sub-Sisfor Personalia.
- Input NIP yang valid menampilkan NIP, NIK, nama, jenis kelamin, status perkawinan saat ini, tempat/tanggal lahir, serta label hubungan `Pegawai`.
- Input NIP tidak valid/tidak ditemukan menampilkan pesan error spesifik tanpa memproses lebih lanjut.

### F3. Input & Manajemen Perubahan Status Keluarga
[1 kalimat: Petugas mencatat perubahan data pasangan/anak pegawai beserta peristiwa perubahan statusnya.]
Selesai jika:
- Data pasangan dan anak disimpan dengan struktur atribut seragam di `family_members`; profil pegawai asal hanya dibaca dari `employees`.
- Data pegawai hanya dibaca dari Personalia dan tidak disalin sebagai baris di `family_members`, termasuk untuk pegawai berstatus Belum Menikah.
- Petugas dapat menambahkan beberapa pasangan/anak dengan pola `Add` baris lalu `Save` sekaligus.
- Setiap baris keluarga mencakup `Kode Keluarga`, `NIK`, `Nama`, `Jenis Kelamin`, `Tempat Lahir`, `Tanggal Lahir`, `Status Pernikahan`, `Hubungan dengan Pegawai` (`Istri`/`Suami`/`Anak ke N`), `No. KK`, dan `No. Surat Nikah`.
- NIK wajib diisi dengan 6-20 digit untuk setiap pasangan/anak baru. NIK pegawai pada laporan BPJS berasal dari Personalia; ekspor ditolak bila NIK peserta aktif tidak tersedia.
- Tersedia opsi jenis perubahan: Pernikahan, Kelahiran Anak, Perceraian (Cerai Hidup), dan Kematian Anggota Keluarga (Cerai Mati/Meninggal -> status anggota diubah menjadi `Inactive`).
- Form input dinamis menyesuaikan field wajib per jenis perubahan.
- Petugas dapat mengoreksi data pasangan/anak yang salah input; status Aktif/Tidak Aktif hanya dapat diubah melalui peristiwa keluarga.
- Setiap koreksi menyimpan nilai sebelum dan sesudah perubahan, petugas, serta waktu koreksi pada audit trail.
- Penyimpanan beberapa baris, koreksi data, dan log peristiwa berlangsung atomik; data menyimpan timestamp dan audit trail sederhana.

### F4. Laporan Data Pegawai & Keluarga serta Ekspor Bulanan
[1 kalimat: Sistem menampilkan laporan data pegawai dan keluarga serta menghasilkan file ekspor CSV untuk kebutuhan BPJS dan Penggajian.]
Selesai jika:
- Tersedia tabel rekap Penggajian dan detail peserta BPJS aktif di dashboard utama.
- Tersedia tombol terpisah untuk mengunduh CSV Penggajian dan CSV Detail BPJS.
- Ekspor BPJS ditolak dengan pesan NIP yang perlu diperbaiki jika ada peserta aktif tanpa NIK; laporan menandai data yang belum lengkap.
- File ekspor Penggajian berisi kolom: `NIP`, `Nama`, `Status Keluarga`, `Jumlah Tanggungan Aktif`, `Tanggal Update Terakhir`.
- File ekspor/laporan Detail BPJS berisi satu baris untuk setiap pegawai dan anggota keluarga berstatus `Aktif`, tanpa menggandakan baris pegawai, dengan kolom `Kode Keluarga`, `NIP`, `NIK`, `Nama`, `Jenis Kelamin`, `Tempat Lahir`, `Tanggal Lahir`, `Status Pernikahan`, `Hubungan dengan Pegawai`, `No. KK`, `No. Surat Nikah`, `Status`, `Tanggal Update Terakhir`.

## 4. Batasan Scope (In-Scope MVP)
*   Integrasi read-only dengan data Sub-Sisfor Personalia (`employees`) untuk fetch profil pegawai by NIP / list pilihan NIP; data sumber tidak ditulis oleh subsistem keluarga.
*   Satu tabel domain keluarga (`family_members`) hanya untuk pasangan dan anak. Data pegawai berasal dari tabel/database Personalia yang read-only; autentikasi dan audit trail adalah tabel pendukung.
* CRUD terbatas pada entitas `family_members` (Create, Read, koreksi atribut, dan Update status menjadi Tidak Aktif) beserta log audit (`family_change_logs`).
*   Logika bisnis sederhana untuk menghitung jumlah tanggungan aktif.
*   Laporan tabel di UI dan ekspor file CSV berbasis periode waktu berjalan.

## 5. Apa yang Tidak Dibuat (Non-Goals)
*   **Multi-role Management:** Tidak ada fitur manajemen user/admin; asumsi akun petugas sudah dibuat di backend terpisah.
*   **Upload Dokumen Digital:** Tidak ada fitur unggah scan sertifikat nikah/KK/kelahiran (hanya pencatatan nomor referensi dokumen secara teks); verifikasi fisik dilakukan offline oleh petugas.
*   **API Real-time ke BPJS/Gaji:** Komunikasi bersifat batch (file export), bukan webhook/API live.
*   **Dashboard Analitik Lanjut:** Tidak ada grafik tren demografi atau laporan kompleks, hanya tabel laporan terstruktur.
*   **Notifikasi Email/SMS:** Tidak ada alert otomatis ke pegawai terkait perubahan data.

## 6. Model Data Konsep
*   `Employee` (read-only Personalia): `id (PK), nip (Unique), nik, name, gender, birth_place, birth_date, current_marital_status`.
*   `FamilyMember` (tabel keluarga): `id (PK), employee_id (FK ke sumber pegawai), family_code, nik, relation_type (Spouse/Child), relation_label, name, gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status (Active/Inactive), event_date, created_at`.
*   `FamilyChangeLog` (audit trail): `id (PK), employee_id (FK), family_member_id (FK nullable), event_type, event_date, summary, recorded_by, created_at`.

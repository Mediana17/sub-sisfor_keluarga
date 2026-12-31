# Flow Aplikasi: Sistem Informasi Keluarga Pegawai merupakan subsistem yang m

## Diagram Alur Pengguna (Mermaid)

```mermaid
flowchart TD
  s(["Masuk sistem"]):::terminal
  k1["Pilih cepat atau masukkan NIP"]
  d1{"Data pegawai ditemukan?"}:::decision
  e404(["Tampilkan pesan NIP tidak ditemukan"]):::terminal
  k2["Tampilkan profil pegawai dan riwayat keluarga"]
  k3["Add beberapa baris pasangan/anak"]
  k4["Save seluruh baris dalam satu transaksi"]
  d2{"Penyimpanan berhasil?"}:::decision
  e2(["Tampilkan hasil atau pesan validasi"]):::terminal
  kEdit["Koreksi data anggota keluarga"]
  kAudit["Simpan nilai sebelum/sesudah, petugas, dan waktu koreksi"]
  k5["Tampilkan laporan Penggajian dan BPJS"]
  k6["Unduh CSV Penggajian atau Detail BPJS"]

  s --> k1 --> d1
  d1 -->|Tidak| e404
  d1 -->|Ya| k2 --> k3 --> k4 --> d2
  d2 -->|Tidak| e2
  d2 -->|Ya| kEdit --> kAudit --> k5 --> k6

  %% Visual Styling
  classDef terminal fill:#2a706b,stroke:#1f5550,color:#ffffff,stroke-width:2px;
  classDef decision fill:#fdecea,stroke:#e0605c,color:#1f2421,stroke-width:2px;
```

## Langkah Alur
1. Petugas masuk dan mencari pegawai dengan dropdown atau input NIP.
2. Sistem menampilkan profil pegawai atau pesan bila NIP tidak ditemukan.
3. Petugas menambahkan pasangan dan/atau anak; data pegawai tetap berasal dari Personalia.
4. Sistem memvalidasi lalu menyimpan semua baris beserta audit trail dalam satu transaksi.
5. Jika ada salah input, petugas mengoreksi data anggota; sistem menyimpan nilai lama dan baru, petugas, serta waktu koreksi.
6. Dashboard menampilkan laporan Penggajian dan peserta BPJS aktif.
7. Petugas mengunduh CSV Penggajian atau CSV Detail BPJS.

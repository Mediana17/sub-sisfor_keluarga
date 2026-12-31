# Panduan Arsitektur & Aturan Teknis: Sistem Informasi Keluarga Pegawai merupakan subsistem yang m

## Pilihan Teknologi (Tech Stack)
- **Fullstack Framework**: Next.js
- **Database**: MySQL
- **Deploy**: Vercel
- **Pola Arsitektur**: fullstack

## Keputusan Spesifikasi & Pertanyaan Terjawab
- **Siapa yang boleh input data keluarga?**: Bagian Divisi Keluarga, jadi sebenrnya ini adalah sub sistem informasi keluarga, dengan perpecahan 8 Sub sisfor personalia
2. Sub sisfor keluarga 
3. Sub sisfor bpjs
4. Sub sisfor perumahan
5. Sub sisfor pensiun
6. Sub sisfor absensi
7. Sub sisfor koperasi
8. Sisfor Penggajian
paham kan
- **Aksi utama di versi pertama apa?**: Aksi utama pada versi pertama adalah pengelolaan data keluarga pegawai berdasarkan data pegawai yang berasal dari Sub Sistem Personalia. Petugas memilih NIP pegawai yang sudah tersedia, kemudian sistem menampilkan data pegawai secara otomatis seperti nama, status perkawinan, jenis kelamin, dan data kelahiran. Setelah itu petugas dapat mencatat perubahan keluarga seperti pernikahan, penambahan pasangan, kelahiran anak, perceraian, atau anggota keluarga yang meninggal. Data keluarga yang telah diperbarui kemudian digunakan sebagai sumber informasi untuk kebutuhan BPJS dan Penggajian. (Image: Form input keluarga berdasarkan NIP)
- **Data BPJS/Gaji dikirim bagaimana?**: Ekspor file bulanan

## Konvensi Rekayasa Perangkat Lunak
1. **Keterbacaan**: Utamakan kode yang jelas dan memiliki kepemilikan layer yang tegas.
2. **Keamanan Boundary**: Validasi semua input pengguna di API boundary (server-side).
3. **Konsistensi Gaya**: Ikuti pola penamaan file dan struktur folder yang sudah ada di codebase.

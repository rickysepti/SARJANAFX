# Website SARJANAFX

Website komunitas SARJANAFX: Home, Materi, Video, Product, Community, Social Media, dan halaman Admin.
Tanpa database dan tanpa proses build. Cukup taruh di GitHub Pages.

## 1. Taruh web di GitHub

1. Buat repo baru di GitHub, pilih **Public** (GitHub Pages gratis butuh repo public).
2. Di repo itu, klik **uploading an existing file**.
3. Buka folder hasil ekstrak ZIP, pilih **semua isinya** (`index.html`, folder `assets`, `data`, `files`, dan lainnya), lalu tarik ke halaman upload. Klik **Commit changes**.
4. Buka **Settings > Pages**. Di **Source** pilih **Deploy from a branch**, branch **main**, folder **/ (root)**, lalu **Save**.
5. Tunggu 1 sampai 2 menit. Alamat web muncul di halaman yang sama: `https://USERNAME.github.io/NAMA-REPO/`

## 2. Buat token admin (sekali saja)

1. Buka `https://USERNAME.github.io/NAMA-REPO/admin.html`, atau klik **Masuk admin** di bagian paling bawah web.
2. Klik tautan pembuatan token di halaman itu.
3. **Repository access**: pilih **Only select repositories**, lalu pilih repo web ini saja.
4. **Permissions**: pastikan **Contents: Read and write**.
5. Klik **Generate token**, salin, lalu tempel di halaman Admin.

Token itu kuncinya. Jangan dibagikan, jangan ditulis di dalam repo, dan jangan ditampilkan saat rekam layar.
Kalau bocor, hapus di GitHub: **Settings > Developer settings > Personal access tokens > Fine-grained tokens**.
Token bawaan berlaku 90 hari. Setelah habis, buat baru dengan cara yang sama.

## 3. Isi web dari halaman Admin

| Tab | Isinya |
|---|---|
| Materi | PDF. Sampul dan jumlah halaman terisi otomatis. |
| Video | Link YouTube / TikTok, atau file MP4 / WebM. Pilih playlist-nya: Materi Pemula, Seputar EA, atau buat baru. |
| Product | EX4, EX5, MQ4, MQ5, SET, ZIP, RAR. Bisa diberi deskripsi panjang dan dikunci dengan kode member. |
| Link | Telegram, Lirunex, Telegram admin, TikTok, dan YouTube. |

Setelah disimpan, web diperbarui sendiri dalam 1 sampai 2 menit.

## Perlu diketahui

- Batas per file di halaman Admin 50 MB. GitHub Pages membatasi ukuran web 1 GB dan trafik sekitar 100 GB per bulan, jadi video panjang sebaiknya lewat YouTube.
- Repo bersifat public, jadi file yang **tidak** dikunci bisa diunduh siapa saja. EA yang diberi kode member disimpan terenkripsi dan baru terbuka dengan kodenya.
- Kode member tidak disimpan di mana pun. Kalau lupa, upload ulang EA dengan kode baru.
- File yang dihapus hilang dari web, tapi masih ada di riwayat commit repo.
- Jangan upload source code (MQ4/MQ5) kalau tidak ingin dibaca orang.
- Supaya gambar muncul saat link dibagikan di Telegram, ganti `assets/img/og.jpg` pada baris `og:image` di setiap file HTML dengan alamat lengkap, misalnya `https://USERNAME.github.io/NAMA-REPO/assets/img/og.jpg`.

Pihak ketiga: PDF.js (Apache 2.0) dan font Archivo (SIL OFL). Lisensinya ada di folder masing-masing.

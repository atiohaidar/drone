# Panduan untuk AI yang mengedit repo ini

Simulator drone di browser (Babylon.js). Isi utama ada di `simulator/`, terbit di GitHub Pages setiap `main` di-push. Bahasa kode, komentar, dan commit: Indonesia. Tulisan untuk pemain: singkat dan dimengerti orang awam.

## Peta folder
| Folder | Isi |
|---|---|
| `simulator/` | **Yang aktif.** Halaman utama situs. Isi tiap berkas: `simulator/README.md` |
| `simulator/aset/lokasi/` | Peta. Satu folder = satu tempat. Cara mengubah dan menambah: `simulator/aset/lokasi/README.md` |
| `uji/` | Tes di browser. Tidak ikut terbit |
| `alat/` | Penyusun situs, pemeriksa, dan perapi |
| `server/`, `shared/` | Jembatan remote DJI lewat USB (cadangan untuk browser tanpa Web Serial) |
| `aplikasi/` | Aplikasi Android "Remote Kabel" |
| `lama/` | Aplikasi lama. **Jangan diedit kecuali diminta khusus.** Tetap terbit di `/lama/` |
| `KEPUTUSAN.md` | Keputusan pemilik beserta alasannya. Baca sebelum mengubah perilaku, dan catat keputusan baru di baris teratas |

## Mau mengubah apa, buka yang mana
| Mau mengubah | Buka |
|---|---|
| Letak pohon, bangunan, rel, jalan, misi | `simulator/aset/lokasi/ID/peta.json` |
| Nama, keterangan, cahaya, atau lintasan balap satu tempat | `simulator/aset/lokasi/ID/tempat.js` |
| Rasa terbang, kecepatan mode C N S, tombol | `simulator/kendali.js` (`MODE` di atas berkas) |
| Bot balap dan tingkat lawan | `simulator/balap.js` (`TINGKAT`) |
| Bot yang mengambil gambar | `simulator/bot.js` (`TEKNIK`) |
| Jenis dan ukuran pohon | `simulator/aset/modul/tanaman/jenis.js` |
| Bentuk rumah, pabrik, kendaraan | `simulator/aset/modul/bangunan/` |
| Kereta | `simulator/aset/modul/kereta/` (bentuk), `simulator/rel/index.js` (jalannya) |
| Warna tanah dan sawah | `simulator/tanah/` |
| Waktu dan cuaca | `simulator/suasana.js` |
| Layar awal dan pilihan grafik | `simulator/mutu.js` |
| Tampilan saat terbang dan menu | `simulator/rapi.js`, CSS di `simulator/index.html` |
| Main bareng | `simulator/bareng.js`, `simulator/jaring.js` |

## Cara berkas saling terhubung
- `simulator/index.html` memuat semuanya berurutan. Berkas baru harus didaftarkan di sana. Tidak ada build untuk simulator.
- **Folder yang punya `index.js`** (`tanah`, `rel`, `orang`, `aset/modul/{bangunan,tanaman,kereta}`) = modul ES. Antarberkasnya memakai `import`/`export`, dan hanya `index.js` yang memasang `window.Nama`. Import tidak boleh melingkar.
- **Berkas lain** = skrip biasa. Tiap berkas memasang satu nama, misalnya `window.Balap`, yang dipakai berkas lain. `world.js`, `sawah.js`, dan `main.js` berbagi deklarasi paling luar, dan `tempat.js` sengaja menimpa sebagian fungsinya.
- `tempat.js` di `simulator/` adalah penyatu dunia: ia memanggil `pasang()` tiap modul.

## Aturan menulis
- Satu berkas satu urusan. Usahakan di bawah 1.000 baris; kalau bagian baru bisa berdiri sendiri, buat berkas baru di folder modulnya.
- Data dipisah dari kode. Yang khusus satu tempat masuk ke folder tempat itu, jangan `if (lokasi === ...)` di kode.
- Satu baris satu perintah. Jalankan `npm run rapi` sebelum commit.
- Beberapa fungsi dikirim ke Worker sebagai teks (`fn.toString()`), jadi tidak boleh memakai nama dari luar selain yang disebut di pemanggilnya. Cari `new Worker` sebelum mengubahnya.
- Shader ditulis sebagai teks GLSL. Prettier dan ESLint tidak memeriksanya; jalankan tes di browser.

## Jangan dibuka utuh (besar, isinya data)
`simulator/aset/modul/remote-sirip.js` (600 KB), `simulator/aset/modul/tanaman/data.js`, `simulator/pustaka/*`, `peta.json` (cari dengan grep; satu pohon atau bangunan = satu baris).
Berkas kode yang masih panjang karena satu fungsi `pasang`/`buat` memegang banyak keadaan bersama: `tanaman/index.js`, `balap.js`, `bot.js`, `tempat.js`, `pemain.js`, `kendali.js`. Cari nama fungsinya dulu, lalu baca bagian itu saja.

## Memeriksa
1. `npm run cek` (beberapa detik): format, nama yang tidak ada, import, peta, dan fisika. Dijalankan juga sebelum terbit; kalau gagal, situs tidak berubah.
2. `uji/utama.sh /tmp/log` (sekitar 4 menit, sekali siapkan `cd uji && npm install`): terbang sungguhan di browser. `/tmp/log/kode` harus 9 baris, semuanya 0. Wajib setelah mengubah kode simulator.
3. Setelah mengubah peta atau tampilan, ambil gambar di tempat itu dan lihat. Cara: `uji/README.md`.

Menjalankan: `npm ci`, lalu `npx vite simulator`.

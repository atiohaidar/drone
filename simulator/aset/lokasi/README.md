# Peta

Satu folder = satu tempat, dan semua yang khusus tempat itu ada di dalamnya. Nama folder = ID yang dipakai di alamat (`?lokasi=ID`).

Koordinat dalam meter: titik nol di tengah peta, **x ke timur, z ke selatan, y ke atas**. Sudut `putar` dalam radian.

| Berkas | Isi | Diubah dengan |
|---|---|---|
| `tempat.js` | Nama, ukuran, cahaya, lintasan balap | tangan |
| `peta.json` | Letak pohon, bangunan, rel, jalan, gerbang, misi | tangan atau alat |
| `tinggi.bin` | Tinggi tanah: 1024 x 1024 angka uint16, 0 sampai 65535 = `tinggi.min` sampai `tinggi.max` di `peta.json`. Baris pertama = utara | alat |
| `kelas.png` | Jenis lahan tiap titik (tabel di bawah), 1024 x 1024 | alat |
| `petak.png` | Nomor petak sawah | alat |
| `tanah.webp` | Warna tanah dari atas | alat |
| `cakrawala.webp` | Pemandangan jauh | alat |
| `sampul.webp`, `sampul-k.webp` | Gambar layar awal, besar dan kecil (tangkapan layar simulator) | tangan |

`kampus` punya tambahan `bentuk.bin`, `atlas.webp`, `lapis.webp`, dan `lantai.webp` untuk gedungnya (`aset/modul/kampus.js`).

## Perubahan yang sering
- **Pindah, tambah, atau hapus pohon dan bangunan:** ubah satu baris di `peta.json`.
- **Tambah misi foto:** satu butir di `misi`.
- **Ubah lintasan balap:** `lintasan` di `tempat.js`. Satu titik satu baris.
- Selesai: `npm run rapi`, `npm run cek`, lalu buka tempatnya dan lihat.

## `tempat.js`
| Kunci | Arti |
|---|---|
| `nama`, `judul`, `ket` | ID (sama dengan nama folder), nama yang tampil, keterangan singkat |
| `ukuran` | Sisi peta dalam meter, 960 sampai 1400, bawaan 960. Harus sama dengan `peta.json` |
| `medan` | `'bukit'` kalau berbukit |
| `modul` | Berkas tambahan dari `aset/modul/`: `jembatan`, `stasiun`, `kampus` |
| `arah` | Arah ke matahari `[timur, atas, selatan]` |
| `suasana` | Timpaan setelan `suasana.js` khusus tempat ini |
| `lantaiUtuh`, `lantai` | Untuk lantai keras (kampus) |
| `uji: 1` | Belum selesai: tidak muncul di layar awal, hanya lewat alamat |
| `lintasan` | Lintasan balap, boleh `[]` |

Titik lintasan: `[x, z, tinggi dari tanah, lebar, tinggi bukaan, jenis]`. Hanya tiga angka = titik pandu tanpa gerbang. Jenis `k` = gerbang kain, `g` = bingkai gantung di bawah jembatan. Titik pertama = garis mulai dan selesai.

## `peta.json`
| Kunci | Arti |
|---|---|
| `pohon` | `[x, z, tinggi, lebar tajuk, merah, hijau, biru, jenis]`. Jenis yang sudah dipakai: kayu, bulat, bulatMuda, payung, pisang, bambu, sengon, kelapa, gundul. Daftar lengkap: `aset/modul/tanaman/jenis.js` |
| `bangunan` | `jenis` (rumah, pabrik, gudang, gubuk, menara, gugusRumah), `x`, `z`, `y` tanah, `lebar`, `panjang`, `tinggi`, `putar`, `warna` |
| `benda` | Bangunan khusus dan perabot: stasiun, peron, sinyal, gerbang-tol, tembok, papan-reklame, dan lainnya. Contoh ada di tempat yang sudah jadi |
| `jalur` | Rel, tol, jalan, dan rel cepat: `jenis`, `lebar`, `titik` `[x, y, z]`, `bagian` (jembatan, terowongan, tembok, emplasemen; `dari` dan `sampai` = meter sepanjang jalur). Tol biasa boleh punya `geserTiang` `[[x, z, meter]]`: baris tiang terdekat dari titik itu digeser sepanjang jalur, supaya tidak berdiri di rel atau jalan |
| `kereta` | Jalur yang dilewati, rangkaian, jeda, dan kecepatan |
| `mulai`, `pulang`, `gerbang` | Titik lepas landas, titik jalan pulang, dan tepat 10 gerbang lomba `[x, z, tinggi]` |
| `misi` | `id`, `judul`, `cek` (foto, lewatBawah, mendarat, gerbang, ikutKereta), `titik`, `jarak` |
| `pemain`, `pandang` | Letak pilot, dan kamera di layar menu |
| `terbang` | Batas terbang: `batas` mendatar, `langit` tinggi |
| `sekitar`, `lahan`, `tanaman` | Bukit di luar peta, warna lahan, dan hutan tambahan |
| `isi`, `asap`, `burung`, `kuntul`, `aturan` | Hewan, barang, dan pelengkap otomatis |

## `kelas.png`
0 lain · 1 sawah · 2 pematang · 3 rumput dan semak · 4 pohon · 5 jalan · 6 rel · 7 bangunan · 8 air · 9 kebun berbaris · 10 alang kering · 11 hutan rapat

Kalau jalan atau rel digeser di `peta.json`, `kelas.png` dan `tinggi.bin` harus ikut dibuat ulang, supaya tanah di bawahnya cocok.

## Menambah tempat dari rekaman drone baru
1. Buat folder `simulator/aset/lokasi/ID/` berisi semua berkas di tabel pertama. `tempat.js` dan bagian `peta.json` bisa dicontoh dari `viaduk-sawah` (berbukit, ada kereta) atau `kampus` (datar, tanpa kereta). Beri `uji: 1` dulu.
2. Tambah satu baris `<script src="aset/lokasi/ID/tempat.js"></script>` di `simulator/index.html`, di daftar tempat.
3. `npm run rapi`, lalu `node alat/cek-tempat.mjs ID` sampai tertulis `baik`.
4. Buka `?lokasi=ID`, terbang keliling, dan bandingkan dengan rekamannya.
5. Tes jalur balap: `uji/README.md`. Hapus `uji: 1`, buat sampul, lalu commit.

Rekaman dan log penerbangan tidak masuk repo (`referensi/` dan `FlightRecord/` diabaikan git, log berisi lokasi GPS).

**Belum ada di repo:** catatan `KONTRAK.md` dan `referensi/riset/`, alat pembuat paket dari rekaman (`alat/paket.py`), penyusun gedung kampus (`alat/susun.py`), pembuat gambar pohon (`alat/pohon/`), awan (`alat/langit/awan.py`), dan remote (`alat/remote/bangun.mjs`). Kode menyebutnya, tetapi berkasnya tidak pernah di-commit. Tanpa `paket.py`, tempat yang sudah ada tetap bisa diubah, tetapi berkas bertanda "alat" untuk tempat baru harus dibuat dengan alat baru yang mengikuti format di atas.

# Alat tes simulator

Tidak ikut terbit ke situs. `npm run cek` di folder utama memeriksa yang tidak butuh browser; yang di sini terbang sungguhan di browser.

- Siapkan sekali: `cd uji && npm install`. Peramban memakai Playwright yang sudah ada di mesin.
- Tes utama: `uji/utama.sh /tmp/log` (sekitar 4 menit). `/tmp/log/kode` harus 9 baris, semua 0.
- Satu tes: `uji/uji.sh "simulator/index.html?suasana=siang&grafik=ringan&lokasi=ID" uji/balapan/SKRIP.js --w 320 --h 180 --detik 280 --hasil /tmp/x`. `ID` = lembah-kereta, lembah-jembatan, viaduk-sawah, stasiun-lereng, kampus.
- `balapan/`: `balapan.js --benih 31,42` balapan penuh tiga tingkat, `alur.js` tombol dan pemulihan, `beban.js` CPU, `jalur.js` ruang bebas, `kereta_dekat.js` jarak ke kereta, `pulih.js --balap 1` bot sinematik sesudah balapan.
- Foto: `uji/uji_foto.sh ALAMAT uji/balapan/foto.js --l LINTASAN --nama awalan_`.

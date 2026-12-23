# Prototipe tampilan baru

Tiga arah visual untuk drone sim, bisa diterbangkan. Belum disambungkan ke aplikasi utama.

- Papan audit dan perbandingan: https://claude.ai/artifact/QD76NHqzYWCYNCSVx7WwN6
- Prototipe online: https://claude.ai/artifact/M97dVJquhv11vVnYoyqkpN

## Menjalankan

`npm install`, `npm run dev:client`, lalu buka `/prototype/tampilan/index.html` di alamat yang ditampilkan Vite.
Babylon.js dimuat dari CDN, jadi butuh internet.
Buka opsi tertentu dengan `#opsi-1`, `#opsi-2`, `#opsi-3`, atau `#menu`.

## Isi

- `world.js`: bentuk tanah, bayangan yang dihitung sekali per opsi, pohon, jembatan, kereta, drone, tekstur dari kode.
- `main.js`: shader, pengaturan tiap opsi (`OPT`), HUD, kontrol.
- `index.html`: tata letak HUD dan menu.

## Status

- Saran: opsi 2 (Lembah pagi). Tio belum memutuskan final, tapi ingin lebih realistis lagi dengan acuan footage drone asli.
- Belum diputuskan: dunianya tetap lembah kereta dengan rasa dari footage, atau diganti tempat di footage.
- FPS belum diuji di perangkat dengan GPU.
- Angin dan baterai masih angka contoh. Hutan pinus dan hanggar baru nama di menu.

## Beban terukur (1440 x 810, satu titik terbang)

| | Draw call | Segitiga |
|---|---|---|
| Map kereta sekarang | 2.098 | 286 ribu |
| Opsi 1 | 22 | 191 ribu |
| Opsi 2 | 26 | 279 ribu |
| Opsi 3 | 31 | 554 ribu |

## Bug yang ditemukan, belum dibetulkan

`src/world/TrainEnvironment.ts` baris 402 dan 412: argumen terakhir `MergeMeshes` (`true`) memecah rel jadi 1.273 sub-mesh dan tiang jembatan jadi 574. Dengan `false`, draw call turun dari 2.098 ke 233 (sudah diuji, tampilan hasilnya belum dibandingkan).

`index.html`: id `hud-mode` dipakai dua kali, jadi mode terbang bisa tampil bertentangan.

## Memakai footage sebagai acuan

- Footage hanya dibaca, jangan diubah. Hasil potongan frame masuk ke `referensi/` (diabaikan git).
- Ambil: warna langit dan kabut, arah dan warna matahari, skala benda, gerak kamera.
- Tekstur dari frame yang lurus ke bawah, dibuat bisa berulang, maksimal 1024 px dengan mipmap.
- Jangan pakai frame dengan wajah orang.
- Jaga draw call opsi 2 di bawah 60 dan ukur FPS di laptop dan HP.

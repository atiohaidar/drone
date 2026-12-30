# Simulator Drone

Simulator drone di browser. Dunianya mengikuti tempat nyata dari rekaman drone: Tikungan Padalarang, Jembatan Cikubang, Jembatan Cimeta, Stasiun Cilame, dan Kampus Tel-U. Bisa diterbangkan dengan papan tik, layar sentuh, gamepad, atau remote DJI asli.

- Cara main, tombol, dan isi tiap berkas: [simulator/README.md](simulator/README.md)
- Mengubah atau menambah peta: [simulator/aset/lokasi/README.md](simulator/aset/lokasi/README.md)
- Panduan mengedit kode, juga untuk AI: [CLAUDE.md](CLAUDE.md)
- Keputusan dan alasannya: [KEPUTUSAN.md](KEPUTUSAN.md)

## Menjalankan
```
npm ci
npx vite simulator     # simulator saja
npm run dev            # dengan jembatan remote DJI, buka http://localhost:5173/simulator/
```

## Sebelum menyimpan perubahan
```
npm run rapi           # merapikan kode dan peta
npm run cek            # memeriksa kode, peta, dan fisika
```
Setiap `main` di-push, GitHub menjalankan `npm run cek`, lalu menerbitkan situsnya. Kalau ada yang salah, situs yang lama tetap terbit.

Aplikasi sebelumnya ada di `lama/`, dan karya pihak lain dicatat di [lisensi/README.md](lisensi/README.md).

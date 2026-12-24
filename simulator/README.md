# Simulator Drone

Terbang di dunia yang tata letaknya mengikuti rekaman drone asli: sawah berpetak, rel dengan kereta, pabrik, kampung, jalan tol, dan bukit. Folder ini terbit sebagai halaman utama situs; aplikasi sebelumnya ada di `lama.html`.

## Menjalankan
Sajikan folder ini lewat server web apa saja (peta dibaca dengan `fetch`, jadi tidak bisa dibuka langsung sebagai berkas), misalnya `npx vite simulator`. Babylon.js dimuat dari CDN.

## Tombol
W S naik turun, A D putar, panah maju mundur dan geser, 1 2 3 mode tenang/normal/cepat, Shift cepat sementara, Spasi rem, Q E arah kamera, C ganti pandangan, H pulang, R ulang, M suara.

## Isi
- `kendali.js`: fisika dan masukan, angkanya disetel dari catatan laju Mavic Mini asli.
- `suara.js`: suara baling-baling dan kereta, dibuat dari hasil ukur rekaman.
- `tanah.js`, `rel.js`, `drone.js`, `cahaya.js`, `lensa.js`, `tempat.js`: tanah dan langit, rel dan kereta, drone, bayangan, efek kamera, dan penyatunya.
- `aset/peta/`: peta. `tanah.jpg` di sini dilukis dari kode; di luar sawah hanya tersisa rona warna yang sudah dikaburkan, bukan foto lokasi.
- `main.js`, `world.js`, `sawah.js`: rangka bersama dari prototipe awal.

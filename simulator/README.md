# Simulator Drone

Terbang di dunia yang tata letaknya mengikuti rekaman drone asli: sawah berpetak, rel dengan kereta, pabrik, kampung, jalan tol, dan bukit. Folder ini terbit sebagai halaman utama situs; aplikasi sebelumnya ada di `lama/`.

## Menjalankan
Sajikan folder ini lewat server web apa saja (peta dibaca dengan `fetch`, jadi tidak bisa dibuka langsung sebagai berkas), misalnya `npx vite simulator`. Semua berkas ada di folder ini, tidak ada yang diambil dari situs lain. Hanya Main bareng dan Main online yang menghubungi perantara di luar.

## Tombol
W S naik turun, A D putar, panah maju mundur dan geser, 1 2 3 mode C/N/S (halus, normal, sport), Shift sport sementara, Spasi rem, T lepas landas atau mendarat, F ambil foto, Esc menu, Q E arah kamera, C ganti pandangan (belakang drone, kamera drone, pemain), V dekatkan layar HP, H pulang, R ulang, M suara.

Layar pertama menampilkan tempatnya dan satu tombol Terbang. Sesudah memuat, drone langsung siap di alasnya. Kunjungan pertama dibimbing satu langkah setiap kali (maju, naik dan berputar, lalu foto) dan bisa dilewati. Menu dibuka lewat tombol Menu (Esc), isinya empat tab: Main (pilih permainan), Tempat (lokasi dan suasana), Pengaturan, dan Cara main (daftar kontrol).

**Pemain lain.** Ada drone biru yang diterbangkan komputer. Ia mengambil gambar kereta, jembatan, gedung, dan sawah dengan cara yang diacak, menghindari halangan, dan jatuh kalau ditabrak. Tekan B (atau Tonton) untuk melihat apa yang ia rekam beserta gerak kedua stiknya, C ganti pandangan, B lagi untuk kembali terbang. Matikan lewat menu Jeda atau `?bot=0`.

**Balapan.** Pilih Balapan di Menu. Pilih lintasan, tingkat lawan (Mudah, Sedang, Susah), dan 1 sampai 3 putaran, lalu balapan melawan empat drone lewat sela pilar, kolong jembatan, dan lorong gedung. Gerbang yang terlewat menambah 5 detik. Drone yang jatuh kembali ke gerbang terakhir. Di tingkat Mudah cukup dorong maju: belokan, tinggi, dan laju dituntun menyusuri lintasan, dan tuntunan itu lepas begitu pemain memutar, menggeser, atau naik turun sendiri.

**Balapan tempur.** Di layar pilih balapan ada Jenis: Adu cepat atau Sambil tembak. Di Sambil tembak ada kotak bercahaya di lintasan yang berisi peluru (boleh diambil, boleh tidak, simpanan paling banyak 3). Tombol foto (F) jadi tombol tembak bola cahaya. Yang kena jatuh, lalu kembali ke gerbang terakhir sesudah sampai bawah atau lebih cepat dengan R. Bot juga bisa menembak.

**Main bareng.** Pilih Main bareng di Menu, lalu teman memindai QR atau membuka tautannya dan langsung masuk ke tempat yang sama, tanpa akun dan tanpa memilih apa pun. Bisa juga dengan kode 6 angka di layar awal. Sampai 5 orang tersambung langsung. Kalau lebih, semua ditanya siapa yang mau jadi server, lalu ruangannya muat 12 orang (8 kalau servernya HP). Balapan tetap 5 drone; kursi yang kosong diisi bot. Tombol Susul di sebelah nama teman memindahkan dronemu ke dekat dia, juga kalau dia sedang di tempat lain. Waktu terbang bebas, drone bisa saling tabrak dan mulai berdampingan di sekitar alas. Tombol Tembak-tembakan di panel Main bareng menyalakan arena bebas: teman ditawari ikut, dan hanya yang ikut yang bisa menembak dan kena. Selama itu tombol foto jadi tombol tembak. Drone sendiri memakai warna yang sama dengan yang dilihat teman. Data terbang jalan langsung antar perangkat (WebRTC), tidak lewat server; relay Nostr umum hanya dipakai untuk saling menemukan, dengan isi yang disandi. Karena sambungannya langsung, sesama pemain di satu ruangan bisa mengetahui alamat IP satu sama lain, jadi bagikan tautannya ke orang yang dikenal saja. Sebagian Wi-Fi umum memblokir sambungan antar perangkat; pakai hotspot HP kalau begitu.

**Main online.** Tanpa kode: ketemu siapa saja yang sedang online, paling banyak 5 orang per ruangan. Namanya acak, tidak ada chat, dan balapan hanya dengan yang menekan Ikut. Perangkat tersambung langsung, jadi alamat IP bisa terlihat oleh pemain lain; ini ditulis di layar sebelum masuk. Kalau tidak ketemu siapa pun, jaringannya dicek dan sebabnya ditulis di layar: tidak ada internet, diblokir jaringan, gagal tersambung, atau memang belum ada pemain.

**Info performa.** Menu, Pengaturan: FPS, prosesor, memori, dan internet yang terpakai, terukur di perangkat.

Tanpa papan tik (HP, tablet) joystick layar muncul sendiri, dan hilang begitu ada tombol atau gamepad dipakai.

## Remote DJI asli
Sambungkan remote (RC-N1 atau remote Mavic Mini) dengan kabel USB dan nyalakan. Di Chrome atau Edge di laptop, buka situsnya, tekan "Sambungkan remote DJI", lalu pilih portnya. Kunjungan berikutnya tersambung sendiri. Tidak perlu server.

Di HP Android dengan kabel HP bawaan remote: pasang aplikasi `remote-kabel.apk` dari folder ini (sumbernya di folder `aplikasi/`). Browser tidak bisa membaca kabel itu, karena di sana remote yang menjadi pengendali USB. Aplikasinya membaca stik lalu meneruskannya ke halaman ini. Sudah berhasil dengan remote Mavic Mini, jenis lain belum dicoba; tombol "Bagikan laporan" di aplikasi membantu mencari sebabnya kalau tidak terbaca. Dari aplikasi yang sama, tautan di menu membuka Nyetir, dan mobilnya disetir dengan remote ini juga.

Cadangan untuk browser lain: dari folder utama jalankan `npm run dev` dan buka `http://localhost:5173/simulator/`; jembatan di `server/` yang membaca port serialnya. Port hanya bisa dipakai satu program, jadi matikan jembatan sebelum menyambung langsung.

Stik kiri naik turun dan putar, stik kanan maju mundur dan geser, roda = arah kamera, sakelar C N S = mode, tombol foto = ambil foto, tombol rekam (atau Fn) = ganti pandangan, tombol pulang = pulang, tombol jeda = rem.

## Isi
- `remote.js`: sambungan ke remote DJI asli, langsung dari browser atau lewat jembatan.
- `lokasi.js`: memilih tempat, di layar awal atau lewat alamat: `?lokasi=lembah-kereta` (Tikungan Padalarang, bawaan), `lembah-jembatan` (Jembatan Cikubang dan Stasiun Sasaksaat), `viaduk-sawah` (Jembatan Cimeta), `stasiun-lereng` (Stasiun Cilame), atau `kampus` (Kampus Tel-U). Hanya tempat yang dipilih yang dimuat.
- `aset/lokasi/ID/`: semua data satu tempat, termasuk lintasan balapnya. Cara mengubah dan menambah: `aset/lokasi/README.md`.
- `tabrak.js`, `jatuh.js`, `rusak.js`: tabrakan. Bilah, lengan, dan badan diuji terpisah terhadap bentuk benda sebenarnya, jadi celah di jembatan rangka memang bisa dilewati. Baling yang rusak kehilangan tenaga dan sudut itu turun. Di menu bisa diganti ke mode Aman, atau lewat `?benturan=aman`.
- `aset/modul/jembatan.js`, `stasiun.js`: jembatan rangka baja, jembatan pilar, terowongan, dan stasiun.
- `kendali.js`: fisika dan masukan, angkanya disetel dari catatan laju Mavic Mini asli dan dari rekaman jempol di remote. Dari stik ke drone ada jeda 0,1 detik seperti aslinya: drone miring dulu, baru melaju.
- `bot.js`: pemain lain. Daftar tekniknya ada di `TEKNIK`; bot memeriksa jalurnya lalu menggerakkan stik, dengan fisika dan batas mode yang sama seperti drone pemain.
- `balap.js`: mode balapan, lintasan tiap tempat, dan bot balap.
- `tempur.js`: balapan tempur, angka pengaturnya di atas berkas.
- `jaring.js`, `bareng.js`: main bareng. `jaring.js` = sambungan, jam bersama, tebakan letak, dan pembuat QR; `bareng.js` = panel, tautan, nama, dan kaitnya ke dunia. Tiap perangkat menghitung dronenya sendiri; bot dihitung perangkat yang memulai dan diambil alih yang lain kalau ia keluar. Kena tembak diputuskan perangkat penembak.
- `pustaka/babylon.js`: Babylon.js 7.54.3, lisensi Apache 2.0 (`pustaka/LISENSI-babylon.md`). Huruf Inter dan Nunito di `aset/huruf/`, lisensi SIL OFL 1.1.
- `pustaka/trystero.js`: [Trystero](https://github.com/dmotz/trystero) 0.27.0 dan noble-secp256k1, keduanya lisensi MIT (`pustaka/LISENSI.txt`). Dimuat hanya waktu Main bareng dipakai.
- `aset/sampul/` (gambar menu) dan `sampul.webp` di folder tiap tempat (layar awal), semuanya tangkapan layar simulator ini.
- `rapi.js`: susunan HUD, menu, dan bimbingan kunjungan pertama. Di layar hanya yang dibutuhkan saat itu; pilihan lain masuk tab di Menu.
- `misi.js`: permainan (alas lepas landas, baterai, daftar foto, lomba gerbang, tombol layar).
- `pemain.js`: sudut pandang pemain di tanah, remote dengan HP yang menampilkan kamera drone (gambarnya terlambat sekitar 0,2 detik, seperti siaran aslinya), dan sosok pilot sederhana. Tangannya dibentuk dari kode, tanpa model atau foto dari luar. Ibu jarinya bertulang: mengikuti stik, pindah untuk menekan tombol atau menggeser sakelar mode, lalu kembali. Telunjuk kanan menekan tombol foto, telunjuk kiri memutar roda kamera.
- `aset/modul/bangunan/`, `tanaman/`, `kereta/`: bentuk rumah, pabrik, kendaraan, pohon, dan kereta. Baris pertama tiap berkas menjelaskan isinya.
- `aset/modul/remote-sirip.js`: remote "Remote Sirip", model 3D buatan pemilik proyek yang dibangun dari kode, tanpa foto. Hanya berisi bagian yang berguna: dua stik, roda kiri untuk kamera, tombol bahu kanan untuk foto, sakelar geser C N S, tombol panah untuk lepas landas atau mendarat, tombol rumah untuk pulang, tombol merah untuk rem. Semuanya bergerak mengikuti masukan dan bisa ditekan langsung dengan tetikus atau jari. Empat lampunya baterai. Layar kecilnya menampilkan sinyal (turun karena jarak dan penghalang), mode, baterai, arah pulang, tinggi, jarak, dan sudut kamera dari penerbangan yang sedang berjalan.
- `mutu.js`: layar awal: tempat, tombol Terbang, Main online, Bareng teman, dan Pengaturan (suasana dan grafik). Grafik dipilihkan dari tes perangkat sekitar 1 detik. Dilewati lewat alamat: `?grafik=tinggi`.
- `suasana.js`: waktu dan cuaca. Pilih di layar awal, di menu, atau lewat alamat: `?suasana=siang`, `sore`, atau `asli` (berkabut).
- `orang/`: hewan sawah dan benda garapan (kerbau, bebek, kuntul, jerami, bendera). Sosok manusia ada di kodenya, tetapi dimatikan.
- `suara.js`: suara baling-baling, benturan, dan pip remote dari kode; 12 berkas audio asli 128 kbps yang aman di telinga (limiter anti-pecah) dari rekaman GoPro pemilik di `aset/suara/` (diolah lewat `alat/olah-suara.py`): kereta dua zona (lokomotif CC206 di kepala vs gerbong lurus/tikungan/decit flens), klakson S.35 terisolasi spektral (STFT Wiener), resonansi jembatan & gema terowongan, angin, sawah bersih, kicau burung, lalu lintas pinggir jalan spasial, dan klik rana kamera.
- `siaran.js`: gambar kamera saat sinyal lemah dan hilang. Dekat tepi peta gambarnya mulai rusak, lalu sinyal hilang, dan sesudah 3 detik drone pulang sendiri (RTH) dengan bunyi pip.
- Kontrol di layar hilang sendiri begitu controller atau remote terbaca. Di Menu, Pengaturan, ada pilihan Otomatis, Tampil, dan Sembunyi.
- `tanah/`, `rel/`, `drone.js`, `cahaya.js`, `lensa.js`, `tempat.js`: tanah dan langit, rel dan kereta, drone, bayangan, efek kamera, dan penyatunya.
- `aset/lokasi/lembah-kereta/tanah.webp` dilukis dari kode; di luar sawah hanya tersisa rona warna yang sudah dikaburkan, bukan foto lokasi.
- `main.js`, `world.js`, `sawah.js`: rangka bersama dari prototipe awal.

## Kredit denah
- Denah lokasi Kampus Tel-U memakai data © kontributor OpenStreetMap, tersedia di bawah Open Database License (ODbL): https://www.openstreetmap.org/copyright. Bangunannya diolah dari map 3D kampus yang sudah ada.

## Kredit foto
- Awan siang: ["Kloofendal 48d Partly Cloudy (Pure Sky)"](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), Greg Zaal dan Jarod Guest. Langit sore: ["Evening Road 01 (Pure Sky)"](https://polyhaven.com/a/evening_road_01_puresky), Sergej Majboroda dan Jarod Guest. Keduanya dari Poly Haven, [CC0](https://polyhaven.com/license). Awannya dipisahkan dari langit dan warnanya disesuaikan.
- Foto aspal, paving, rumput, tembok, dan atap, semuanya CC0 dari Poly Haven, diambil dari proyek Nyetir: [Herringbone Pavement 03](https://polyhaven.com/a/herringbone_pavement_03) (Rob Tuytel), [Interlocking Concrete Pavers](https://polyhaven.com/a/interlocking_concrete_pavers) (Amal Kumar), [Forest Ground 03](https://polyhaven.com/a/forrest_ground_03) (Rob Tuytel), [Grass Ground](https://polyhaven.com/a/grass_ground) (Charlotte Baglioni), [Asphalt Pit Lane](https://polyhaven.com/a/asphalt_pit_lane) (Dimitrios Savva), [Brushed Concrete 2](https://polyhaven.com/a/brushed_concrete_2) (Dario Barresi, Dimitrios Savva), [Painted Concrete](https://polyhaven.com/a/painted_concrete) (Dario Barresi, Dimitrios Savva), [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) (Amal Kumar), [Corrugated Iron 02](https://polyhaven.com/a/corrugated_iron_02) (Jenelle van Heerden, Sergej Majboroda), [Clay Roof Tiles 03](https://polyhaven.com/a/clay_roof_tiles_03) (Amal Kumar).
- Foto daun dan kulit pohon untuk gambar pohon, semuanya CC0, diambil dari proyek Nyetir: Poly Haven [Pachira Aquatica 01](https://polyhaven.com/a/pachira_aquatica_01) (Rob Tuytel dan Rico Cilliers), [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) (Rob Tuytel dan Rico Cilliers), [Island Tree 01](https://polyhaven.com/a/island_tree_01) (Rob Tuytel dan Rico Cilliers), [Anthurium Botany 01](https://polyhaven.com/a/anthurium_botany_01) (Rob Tuytel dan Rico Cilliers), [Fern 02](https://polyhaven.com/a/fern_02) (Rob Tuytel dan Rico Cilliers), [Searsia Lucida](https://polyhaven.com/a/searsia_lucida) (James Ray Cock dan Jenelle van Heerden), [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) (Rico Cilliers), [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) (Amal Kumar), [Japanese Camphor Bark](https://polyhaven.com/a/japanese_camphor_bark) (Charlotte Baglioni), [Tree Bark 03](https://polyhaven.com/a/tree_bark_03) (Rob Tuytel); ambientCG (Lennart Demes) [LeafSet002](https://ambientcg.com/view?id=LeafSet002), [LeafSet011](https://ambientcg.com/view?id=LeafSet011), [LeafSet013](https://ambientcg.com/view?id=LeafSet013), [LeafSet018](https://ambientcg.com/view?id=LeafSet018), [LeafSet022](https://ambientcg.com/view?id=LeafSet022), [Foliage001](https://ambientcg.com/view?id=Foliage001), [Foliage005](https://ambientcg.com/view?id=Foliage005), [Foliage008](https://ambientcg.com/view?id=Foliage008).

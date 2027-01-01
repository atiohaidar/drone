# Log keputusan

Terbaru di atas. Keputusan yang berubah tidak dihapus: barisnya ditandai "diganti" beserta tanggalnya.

| Waktu | Keputusan | Alasan |
|---|---|---|
| 2 Jan 2027, pagi WIB | Warna akhir suasana siang disetel: bayangan lebih dalam, hijau lebih kalem. | Warna di Nyetir terasa lebih nyata. |
| 2 Jan 2027, pagi WIB | Dicoba: pohon berbatang jadi benda 3D pejal (batang, dahan, tajuk bulatan) di semua jarak. | Supaya bentuknya tidak berubah saat didekati. |
| 2 Jan 2027, pagi WIB | Pohon selalu memakai foto dari samping, juga saat dilihat dari atas. | Pergantian foto menurut sudut pandang terlihat seperti bentuknya berubah. |
| 2 Jan 2027, pagi WIB | Pohon tetap memakai gambar versi sedang walau dekat, tidak berganti ke versi 3D. | Bentuk, jumlah daun, dan gambar daunnya berubah mendadak saat didekati. Versi sedang sudah bagus. |
| 30 Des 2026, malam WIB | Kode dan peta diatur supaya mudah dirawat AI: satu folder per tempat, berkas besar dipecah kalau memang lebih efisien, kode lama dipisah ke `lama/`. | Nanti akan merekam dengan drone lagi lalu memperbarui petanya. |
| 30 Des 2026, malam WIB | Pekerjaan dilakukan langsung di `main`. | |
| 28 Des 2026, 12:54 WIB | Pemberitahuan jaringan juga mengarahkan solusinya, misalnya ganti jaringan, tergantung masalahnya. | |
| 28 Des 2026, 12:49 WIB | Kalau jaringan memblokir main online, misalnya jaringan kampus, pemain diberi tahu. | Supaya pemain tidak bingung kenapa tidak ketemu siapa pun |
| 27 Des 2026, 13:39 WIB | Main online acak tanpa kode dibuat. Alamat IP boleh terlihat oleh pemain lain. | "Gapapa IP keliatan" |
| 27 Des 2026, 13:01 WIB | Di mode ruangan, kalau yang masuk lebih dari 5 orang, semua pemain ditanya mau jadi server atau tidak, lengkap dengan risikonya. Yang pertama setuju jadi server dan pertanyaan di pemain lain langsung hilang. Sampai 5 orang tetap seperti sekarang. | Jadi server menghabiskan kuota lebih banyak, jadi harus setuju dulu. |
| 27 Des 2026, 13:01 WIB | Tambah pilihan di menu untuk menampilkan info real time: FPS, prosesor, kuota terpakai, dan lainnya. Datanya harus asli, 0 juga tidak apa-apa. | Biar tahu penggunaannya berapa. |
| 27 Des 2026, 11:40 WIB | Tambah mode grafik yang jauh lebih ringan dari Ringan (Super ringan) | Di HP vivo Y19s sangat tersendat |
| 27 Des 2026, 11:40 WIB | Layar loading berisi info drone disetujui, boleh terbit | "aku suka gitu loading nya" |
| 27 Des 2026, 11:22 WIB | Informasi di layar loading lebih ke hal teknis dan sparepart drone, bukan aturan. | |
| 27 Des 2026, 10:56 WIB | Layar loading menampilkan informasi drone yang bermanfaat, misalnya regulasi, lengkap dengan sumbernya (isi regulasi diganti 27 Des 2026). Rencananya ditunjukkan lewat screenshot dulu sebelum diterbitkan. | Banyak orang mungkin belum tahu. |
| 27 Des 2026, 07:49 WIB | Menu harus langsung dimengerti orang awam dan langsung terasa gamenya, dengan informasi yang seimbang. Dicek oleh agent yang berperan sebagai orang awam. | Orang tidak pusing karena kebanyakan informasi. |
| 27 Des 2026, 07:49 WIB | Dicek dan diringankan untuk HP berspesifikasi rendah. | |
| 27 Des 2026, 07:36 WIB | Pohon di kampus Tel-U, di sekitar TULT, dikurangi. Yang tiba-tiba muncul aneh dibetulkan. | Aslinya tidak selebat itu. |
| 27 Des 2026, 07:20 WIB | Fitur mengikuti teman cukup Susul saja, dan user yang mau disusul bisa dipilih. Tonton teman tidak dibuat. | |
| 27 Des 2026, 07:04 WIB | HUD dan menu dirapikan terus sampai mudah digunakan. | Terlalu banyak informasi, HUD tidak rapi, orang bisa bingung memakainya. |
| 27 Des 2026, 06:55 WIB | Roda kamera atas bawah tampil di layar sentuh saat balapan dan tembak-tembakan, dan arah kamera tetap diingat sesudah jatuh. | |
| 27 Des 2026, 06:08 WIB | Waktu main bareng, warna drone sendiri harus sama dengan warna pemainnya: kalau user biru, di layarnya juga biru. | Yang sekarang tidak konsisten. |
| 27 Des 2026, 05:53 WIB | Di terbang bebas bareng, drone bisa saling tabrak. Tempat mulainya disampingkan atau diberi jarak, boleh tempat lain kalau memicu lag. | Biar asik. |
| 27 Des 2026, 05:53 WIB | Tembak-tembakan bebas tanpa balapan dicoba. | Keren. |
| 27 Des 2026, 05:47 WIB | Multiplayer langsung diimplementasikan. Menyambungnya harus sesedikit mungkin langkahnya, enak dipakai, dan tidak ribet. | |
| 27 Des 2026, 05:00 WIB | Tambah multiplayer untuk main bareng teman, dengan sambungan langsung antar perangkat tanpa server khusus. Cara menyambungnya dibuat sesedikit mungkin langkahnya, enak dipakai, dan tidak ribet. | |
| 27 Des 2026, 04:36 WIB | Perang drone di mode balapan dikerjakan sekarang saja, jadwal jam 05:00 dibatalkan. | |
| 26 Des 2026, 17:05 WIB | Tambah 12 aset audio asli jernih 128 kbps (`simulator/aset/suara/`, diolah lewat `alat/olah-suara.py`) di `simulator/suara.js` pada worktree terpisah (`fitur/audio-kereta-alam`, `e:\Project\Bebas\drone-audio`): isolasi spektral STFT Wiener untuk 4 klakson S.35 dan 1 burung ketat (tanpa sisa rel/angin), kereta dua zona (lokomotif CC206 15,2 m depan vs gerbong lurus/tikungan/decit flens), resonansi jembatan & gema terowongan, angin/sawah bersih/lalu lintas jalan spasial (`alam-jalan`), master bus hangat anti-pecah (high-shelf -2,5 dB + kompresor lem + limiter), serta klik rana kamera. `alam-serangga`, `burung-2`, `burung-3`, dan `klakson-keras` dihapus setelah audit dengar. Belum di-merge ke `main`. | Supaya suara kereta, klakson, dan lingkungan lebih hidup, jernih, tidak bercampur, dan enak di telinga. |
| 26 Des 2026, 13:14 WIB | Tambah perang drone di dalam balapan: tombol foto jadi tombol tembak, peluru diambil di lintasan (boleh diambil, boleh tidak), bot juga bisa menembak kalau dapat. Rugi waktunya dari jatuh: harus sampai jatuh dulu, atau tekan R untuk kembali. Dikerjakan 27 Des jam 05:00 WIB, bukan sekarang (jadwal ini diganti 27 Des 2026). | Supaya seru. |
| 26 Des 2026, 04:42 WIB | Rumput dan pohon baru serta mode balapan diterbitkan ke situs. | |
| 25 Des 2026, 23:29 WIB | Tambah mode balapan: lawan 4 drone bot di lintasan yang sudah ditentukan, lewat celah nyata seperti sela jembatan ala FPV. Tingkat bot bisa dipilih: ringan, sedang, atau susah. | Supaya seru. |
| 25 Des 2026, malam WIB | Rumput lebih diutamakan daripada pohon. Pohon hanya di area yang memang pohon, dibuat biasa saja tanpa efek aneh. | Supaya tidak berat dan tidak aneh. |
| 25 Des 2026, malam WIB | Pohon tidak boleh muncul dan hilang berulang saat didekati, terutama di hutan. Kesan kotor dikurangi. | Realistis bukan berarti kotor. |
| 25 Des 2026, sekitar 16:00 WIB | Setelah memilih tempat dan loading selesai, langsung masuk ke gameplay dengan drone siap diterbangkan. Klik Mulai dilewati. Menu hanya muncul kalau pemain menjeda. | Khawatir pemain malah memilih yang lain di halaman itu. |
| 25 Des 2026, sore WIB | Log keputusan lengkap disalin ke berkas ini. | |
| 25 Des 2026, sore WIB | Lepas stik berarti drone sudah mengerem, dengan hukum fisika yang berlaku. | |
| 25 Des 2026, 14:50 WIB | Kepala pilot dan hewan memang tidak menyatu dengan badan, dan tidak usah ada matanya. | |
| 25 Des 2026, sekitar 14:35 WIB | Teknik pengambilan gambar bot dibuat lebih banyak dari daftar awal. Teknik dari internet boleh dipakai, asal tidak dari sumber yang lisensinya tidak aman. | Intinya main aman. |
| 25 Des 2026, sekitar 14:15 WIB | Ada pemain lain berupa bot yang juga menerbangkan drone, untuk mengambil gambar yang bagus dan sinematik. Bot menghindari halangan, dan jatuh kalau sengaja ditabrak. Di area yang ada kereta fokusnya kereta, di tempat lain gedung, dengan cara yang acak dan bermacam-macam. Bawaannya tetap menerbangkan sendiri, dan ada mode menonton bot. Tidak boleh bikin nge-lag. | Biar ada lawannya, dan biar bisa belajar dari cara dia menerbangkan. |
| 25 Des 2026, sekitar 11:50 WIB | Suasana (siang, sore, berkabut) juga bisa dipilih di layar awal, sebelum loading. | |
| 25 Des 2026, 11:43 WIB | Rem dan percepatan mode Normal ikut dihitung dari data penerbangan asli. | |
| 25 Des 2026, 11:28 WIB | Kecepatan kereta dikurangi. Di mode Sport, drone harus bisa mengejar kereta, walaupun kereta berjalan dengan kecepatan penuh. | |
| 25 Des 2026, 11:28 WIB | Perbaiki yang bisa diperbaiki berdasarkan data penerbangan asli. | Rem drone di game terasa lebih lambat daripada drone asli saat stik dilepas. |
| 25 Des 2026, 11:05 WIB | Log penerbangan (`FlightRecord/`) tidak ikut di-commit. | |
| 25 Des 2026, sekitar 11:00 WIB | Di HP, kalau controller sudah terdeteksi, kontrol di layar dihilangkan. Di menu ada pilihan untuk menampilkannya. | |
| 25 Des 2026, 10:50 WIB | Keluar batas peta: sinyal hilang dulu, lalu drone bergerak RTH sendiri, dengan suara pip pip. Stasiun Sasaksaat harus ada di lokasi Jembatan Cikubang. Jangan menganalisis gambar orang lain yang lisensinya tidak aman. | Batasnya berdasarkan batas peta saja. |
| 25 Des 2026, 10:25 WIB | Nama lokasi di simulator disamakan dengan nama lokasi asli, misalnya yang pertama Tikungan Padalarang. | |
| 25 Des 2026, 09:30 WIB | Tangan dan remote 3D dibuat lebih realistis lagi, serta gerakan tangannya juga. | |
| 25 Des 2026, 09:15 WIB | Remote 3D hanya memuat tombol yang fungsional, dan informasinya harus aktual. Yang tidak perlu dihapus, yang perlu boleh ditambahkan. | Bukan cuma aksesoris. |
| 25 Des 2026, 07:20 WIB | Remote asli dipakai di HP dengan kabel yang ada saja, tanpa adaptor OTG. | |
| 25 Des 2026, 07:09 WIB | Suasana bawaan tetap siang cerah. Suasana berkabut tetap ada sebagai pilihan. | Dipilih setelah melihat foto pembanding dengan rekaman asli. |
| 25 Des 2026, 06:10 WIB | Remote lama dihilangkan juga dari commit-commit sebelumnya, bukan hanya dari versi sekarang. | |
| 25 Des 2026, 06:05 WIB | Bagian yang bolong di jembatan dan benda lain harus benar-benar bolong dan bisa dilewati drone. Kalau baling-baling atau badan menyenggol, drone jadi tidak stabil bahkan jatuh, sesuai fisika dan bagian yang kena. | Supaya bisa belajar terbang ala FPV cukup dengan remote, dan lebih hati-hati. |
| 25 Des 2026, 05:46 WIB | Remote di simulator memakai model Remote Sirip milik sendiri, dengan kontrol sesuai yang dibutuhkan. Menggantikan keputusan 24 Des 2026, 17:54 WIB soal bentuk remote. | Bentuk sebelumnya memakai acuan gambar milik orang lain. |
| 25 Des 2026, 05:37 WIB | Patokan grafik adalah foto dan video asli dari sumber, semirip mungkin. Menggantikan patokan GTA 6 dari 24 Des 2026. | |
| 25 Des 2026, 05:33 WIB | Lokasi baru dikerjakan urut sampai semuanya beres. Sesudah lokasi kereta selesai, lanjut ke lokasi Kampus Tel-U. | Fokus yang kereta dulu. |
| 25 Des 2026, 04:05 WIB | Grafik dipoles sekali lagi dulu sebelum mulai lokasi baru. | |
| 24 Des 2026, 20:45 WIB | Peta diperluas dengan tempat lain, dari rekaman drone sendiri. | Ingin menambah tempat dengan kualitas yang sama. |
| 24 Des 2026, 19:44 WIB | Target grafik: "supaya jadi kayak gambar asli aja". Boleh mengadopsi yang bagus dari proyek Nyetir dan map 3D kampus. | |
| 24 Des 2026, 18:54 WIB | Sebelum loading ada tes singkat: perangkatnya cocok pakai mode grafik mana. Pengguna memilih dulu, baru dimuat. | Biar pengguna memilih dulu. |
| 24 Des 2026, 18:17 WIB | Warna dan cahaya jangan berlebihan, dibuat realistis dan normal tapi tetap bagus. Kepala dan badan hewan agak mengambang, tidak menempel. | |
| 24 Des 2026, 18:12 WIB | Jangan asal ambil gambar dari internet. Acuan gambar cukup dari gambar milik sendiri. | Soal lisensi gambar. |
| 24 Des 2026, 17:54 WIB | Tidak ada orang di simulator. Sosok pilot cukup orang yang kepalanya melayang. Bentuk remote mirip remote DJI (bagian remote diganti 25 Des 2026, 05:46 WIB). | |
| 24 Des 2026, 16:51 WIB | Kendali dikalibrasi dari dua video (drone dan pandangan pilot) di mode N, mode C dan S menyesuaikan. Jeda antara geser stik dan respons drone ikut diterapkan. | Supaya kendalinya terasa seperti drone aslinya. |
| 24 Des 2026, sekitar 16:00 WIB | Grafik diaudit terhadap GTA 6 (diganti 25 Des 2026, 05:37 WIB). | |
| 24 Des 2026, sekitar 15:20 WIB | Setiap ada progres langsung diterbitkan. Yang utama kontrolnya seperti yang asli, lalu tampilan dan gameplay. Kalau tidak ada keyboard terdeteksi, pakai mode joystick, apalagi di HP. | |
| 24 Des 2026, sore WIB | Kecepatan disesuaikan dengan 3 mode DJI: C, N, dan S. | |
| 24 Des 2026, sore WIB | Kamera ditambah pandangan pemain drone, selain pandangan kamera drone. | Biar kesannya seperti beneran. |
| 24 Des 2026, sekitar 14:15 WIB | Yang difokuskan hanya simulator berdasarkan map asli. Terbit tanpa foto asli lokasi. | |
| 24 Des 2026, sekitar 14:00 WIB | Fokus juga ke perhitungannya. Gaya gerak drone harus realistis seperti DJI Mavic. Suara drone diambil dari rekaman sendiri. | Intinya realistis. |
| 24 Des 2026, 08:25 WIB | Bentuk lokomotif mengikuti CC 206 putih oranye. | |
| 24 Des 2026, 08:09 WIB | Gambarnya harus realistis: pencahayaan, bayangan, material, dan ketidaksempurnaan seperti debu. | |
| 24 Des 2026, 07:28 WIB | Drone di simulator memakai model Drone kamera lipat milik sendiri. | |
| 24 Des 2026, 07:26 WIB | Peta tidak harus sama persis, cukup mendekati. Yang penting kontrol dan grafiknya. | Peta yang sama persis dirasa tidak realistis. |
| 24 Des 2026, sebelum 06:45 WIB | Peta dibuat dari video drone sendiri saja. | |

## Angka yang dipakai untuk menjalankannya

| Bagian | Sebelum | Sesudah | Dasar |
|---|---|---|---|
| Rem mode Sport (`kb` di `simulator/kendali.js`) | 4,6 | 6 m/s² | 9 kejadian lepas stik. Selisih rata-rata dengan data asli turun dari 0,79 ke 0,31 m/s |
| Percepatan mode C (`ks`, `ka`, `kg`) | 0,52; 1,1; 1,7 | 0,25; 0,8; 1,2 | 4 kejadian dari diam. Selisih turun dari 0,37 ke 0,08 m/s |
| Rem mode C (`kr`, `kb`) | 0,9; 1,5 | 3,5; 3 | 5 kejadian lepas stik. Selisih turun dari 0,80 ke 0,15 m/s |
| Percepatan mode Normal (`ka`, `kg`) | 2,15; 3,4 | 1,8; 1,8 | 5 kejadian dari diam. Selisih turun dari 0,56 ke 0,16 m/s |
| Rem mode Normal | 4,4 | tetap | 5 kejadian lepas stik, selisih 0,16 m/s, sudah cocok |
| Baterai (`AWET` di `simulator/misi.js`) | 28 menit | 20,5 menit | Dua penerbangan, masing-masing menunjuk ke 20,4 dan 20,7 menit |
| Kecepatan kereta, semua lokasi | 13 sampai 16 m/s | 10 m/s (paling cepat 10,6) | Sport 13 m/s; dari 100 m di belakang, kereta terkejar dalam 45 sampai 57 detik |

Data dibaca dari pemutar ulang DJI Fly, satu angka per detik. Tanpa koreksi angin.

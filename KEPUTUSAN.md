# Log keputusan

Terbaru di atas. Keputusan yang berubah tidak dihapus: barisnya ditandai "diganti" beserta tanggalnya.

| Waktu | Keputusan | Alasan |
|---|---|---|
| 25 Des 2026, 11:28 WIB | Kecepatan kereta dikurangi. Di mode Sport, drone harus bisa mengejar kereta, walaupun kereta berjalan dengan kecepatan penuh. | |
| 25 Des 2026, 11:28 WIB | Perbaiki yang bisa diperbaiki berdasarkan data penerbangan asli. | Rem drone di game terasa lebih lambat daripada drone asli saat stik dilepas. |
| 25 Des 2026, 11:05 WIB | Log penerbangan (`FlightRecord/`) tidak ikut di-commit. | |

## Angka yang dipakai untuk menjalankannya

| Bagian | Sebelum | Sesudah | Dasar |
|---|---|---|---|
| Rem mode Sport (`kb` di `simulator/kendali.js`) | 4,6 | 6 m/s² | 9 kejadian lepas stik. Selisih rata-rata dengan data asli turun dari 0,79 ke 0,31 m/s |
| Percepatan mode C (`ks`, `ka`, `kg`) | 0,52; 1,1; 1,7 | 0,25; 0,8; 1,2 | 4 kejadian dari diam. Selisih turun dari 0,37 ke 0,08 m/s |
| Baterai (`AWET` di `simulator/misi.js`) | 28 menit | 20,5 menit | Dua penerbangan, masing-masing menunjuk ke 20,4 dan 20,7 menit |
| Kecepatan kereta, semua lokasi | 13 sampai 16 m/s | 10 m/s (paling cepat 10,6) | Sport 13 m/s; dari 100 m di belakang, kereta terkejar dalam 45 sampai 57 detik |

Data dibaca dari pemutar ulang DJI Fly, satu angka per detik. Belum dicek dengan data ini: rem mode C (baru satu contoh bersih) dan mode Normal.

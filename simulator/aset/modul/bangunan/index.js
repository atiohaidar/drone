// Bangunan dan struktur besar di lokasi asli. Satu global: Bangunan. Tidak ada efek samping saat dimuat.
// Satuan meter, y ke atas. Semua tipe memakai SATU atlas dan SATU bahan, jadi bisa digabung menjadi satu mesh.
import { SEL, RATA } from './dasar.js';
import { Geo } from './geo.js';
import {
  TIPE,
  gaya,
  rumah,
  kampung,
  sebar,
  rumahBesar,
  pondok,
  warungSeng,
  kiosHijau,
  atapAbu,
} from './rumah.js';
import {
  PABRIK,
  balaiMerah,
  balaiBiru,
  silo,
  gudangMiring,
  gudangPetak,
  pabrik,
  pelataran,
  gudangAbu,
  barak,
  petiKemas,
  halamanPabrik,
} from './pabrik.js';
import { gugusRumah, BENTUK, pembangun, lintasan, dariPaket } from './paket.js';
import { sampel, jalanTol, ekorTol, kulit, lalulintas } from './jalan.js';
import { kendaraan, ekskavator, loader } from './kendaraan.js';
import { tanam, gubuk, menara, gudangUmum } from './benda.js';
import { bahan, atlas, bahanAlfa } from './bahan.js';

const campur = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Sumbu tol [x, z, y muka aspal] pada bingkai pabrik, hasil ukur dua kamera (0345_8 dan 0347_147), makin tinggi ke arah z positif. Lebar sempit di sisi sawah
const TOL = {
  jalur: [
    [209.7, -460, 0.1],
    [226.4, -360, 2],
    [239.8, -280, 3.2],
    [245.4, -210, 4],
    [250.1, -150, 4.6],
    [256.9, -100, 5],
    [265.2, -55, 6.1],
    [273.8, -15, 7.2],
    [283.5, 20, 8.2],
    [290.2, 50, 9.7],
    [298, 80, 11.3],
    [304.8, 105, 12.5],
    [312.4, 130, 13.7],
    [324.7, 165, 15.3],
    [339.2, 205, 17],
    [355.6, 250, 19.2],
    [373.8, 300, 21.4],
  ],
  pagar: [[470, 610]],
};
// Rel lama [x, y, z] pada bingkai pabrik (dua kamera berimpit < 1 m untuk x -80..190; tiga titik terakhir dari bingkai rumah, kira-kira). Sawah besar di sisi dalam lengkung (z lebih besar)
const REL = [
  [251.5, 1, 69.4],
  [224.6, 1.5, 64.1],
  [189, 2.2, 56.4],
  [142.3, 3.2, 47.9],
  [116.2, 3.7, 44.4],
  [87.8, 4.2, 41.7],
  [60.6, 4.8, 43.4],
  [29.4, 5.4, 49.3],
  [-2.5, 6, 58.3],
  [-29.8, 6.6, 69.3],
  [-55.2, 7.1, 82.1],
  [-79.5, 7.6, 96.5],
  [-98, 8, 114],
  [-113, 8.3, 135],
  [-126, 8.6, 165],
  [-138, 8.9, 197],
  [-149, 9.2, 230],
];
const RUMAH_DI_PABRIK = [-175.4, 11.3, 191.2, -1.77]; // titik 0 gugusRumah pada bingkai pabrik, dari dua kamera

window.Bangunan = {
  pembangun,
  bentuk: BENTUK,
  lintasan,
  kulit,
  jalanTol,
  Geo,
  SEL,
  RATA,
  TIPE,
  rumah,
  kampung,
  sebar,
  gaya,
  balaiMerah,
  balaiBiru,
  silo,
  gudangMiring,
  gudangPetak,
  pabrik,
  PABRIK,
  halamanPabrik,
  rumahBesar,
  pondok,
  warungSeng,
  atapAbu,
  gudangAbu,
  barak,
  pelataran,
  kiosHijau,
  gugusRumah,
  TOL,
  REL,
  RUMAH_DI_PABRIK,
  sampel,
  kendaraan,
  tanam,
  lalulintas,
  ekskavator,
  loader,
  petiKemas,
  gubuk,
  menara,
  gudangUmum,
  ekorTol,
  dariPaket,
  bahan,
  bahanAlfa,
  atlas,
};

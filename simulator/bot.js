// Pemain lain: satu pilot bot yang menerbangkan drone kedua untuk mengambil gambar kereta, gedung, dan tempat bagus. Satu nama global: Bot.
// Geraknya lewat Kendali.buat kedua: bot hanya mengisi stik, roda gimbal, dan mode, jadi fisika dan batasnya sama dengan drone pemain dan stik yang ditampilkan memang stik yang dipakai.
// Teknik = baris bahan (acuan x lintasan awal ke akhir x arah kamera), bukan fungsi sendiri-sendiri. Menambah teknik cukup menambah baris di TEKNIK.
// Bot.pasang(o) -> {perbarui(dt), langkah(dt), kamera(dt), tonton(ya), gantiPandangan(), atur(ya), keadaan, D, K, siap, buang()}
//   o: scene, cam, engine, D dan K pemain, paket, tinggi, halangan(x,z,y), puncak(x,z,tanpaJalur), tajuk, batas {batas,langit,bawahDek}, T (tabrak.js), jalurRel, jalur (rel kereta), jadwal, Pm, drone (opsi Drone.pasang), cahaya (Cahaya), suara(), misi(), catat
//   langkah(dt) dipanggil sesudah drone pemain bergerak; perbarui(dt) tiap bingkai untuk gambar dan panel; buatModel(scene) satu-satunya tempat yang tahu bentuk drone.
window.Bot = (() => {
  'use strict';
  const PI = Math.PI,
    DR = PI / 180,
    { abs, min, max, sqrt, hypot, sin, cos, atan2, floor, sign } = Math;
  const jepit = (v, a, b) => (v < a ? a : v > b ? b : v),
    bulat = a => a - PI * 2 * Math.round(a / (PI * 2)),
    acak = (a, b) => a + (b - a) * R();
  let benih = 1;
  const R = () => {
    benih = (benih + 0x6d2b79f5) | 0;
    let t = Math.imul(benih ^ (benih >>> 15), 1 | benih);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // pelan di awal dan akhir, rata di tengah
  const landai = x => {
    const r = 0.16;
    x = jepit(x, 0, 1);
    return x < r
      ? (x * x) / (2 * r * (1 - r))
      : x < 1 - r
        ? (x - r / 2) / (1 - r)
        : 1 - ((1 - x) * (1 - x)) / (2 * r * (1 - r));
  };

  // ---------- bahan teknik ----------
  // a: 1 = ikut kereta (titik di rangkaian), 2 = diam di satu titik rel menunggu kereta, 3 = tempat. b: 0 kotak [maju, samping, tinggi, +panjang kereta], 1 kutub [sudut, jari-jari, tinggi, +panjang kereta]
  // Untuk tempat: jari-jari dan maju/samping dalam kali jarak bingkai R, tinggi = bagian tinggi benda, angka ke-4 = tambahan meter.
  // s: meter di belakang kepala kereta yang dibidik [awal, akhir], sl: tambahan kali panjang kereta. g: gimbal tetap (derajat) atau [awal, akhir]. d: gimbal mulai dari sudut ini lalu mendongak ke sasaran. y: 1 hadap searah rel/sumbu, 2 hadap tetap ke tengah sasaran, 3 berputar (yr derajat/detik), 4 menoleh bolak-balik
  // w: detik sebelum kereta sampai. p: syarat tempat. n: naik paling banyak (m) untuk melewati halangan. v: laju (m/s) yang menentukan lama
  const T = (id, nama, cara, a, b, A, B, l, o = {}) => ({ id, nama, cara, a, b, A, B, l, ...o });
  const TEKNIK = [
    // ikut kereta
    T(
      'sejajar',
      'Mengejar lokomotif dari samping',
      'Dorong stik kanan ke arah laju kereta sampai lajunya sama, lalu jaga hidung drone tetap ke lokomotif dengan stik kiri.',
      1,
      0,
      [-7, 18, 6, 0],
      [6, 18, 7, 0],
      [18, 28],
      { s: [6, 6] },
    ),
    T(
      'sejajar-jauh',
      'Sejajar kereta dari kejauhan',
      'Sama seperti mengejar dari samping, tetapi ambil jarak lebar supaya beberapa gerbong dan alamnya ikut terlihat.',
      1,
      0,
      [-45, 50, 15, 0],
      [-15, 46, 16, 0],
      [18, 28],
      { s: [45, 40], n: 14 },
    ),
    T(
      'ekor',
      'Mengejar dari belakang',
      'Hadapkan drone searah rel, dorong stik kanan ke depan, dan dekati gerbong terakhir pelan-pelan.',
      1,
      0,
      [-44, 7, 13, -1],
      [-22, 7, 12, -1],
      [18, 28],
      { s: [-20, -30], sl: [1, 1] },
    ),
    T(
      'pimpin',
      'Terbang mundur di depan lokomotif',
      'Hadapkan kamera ke lokomotif, lalu tarik stik kanan ke belakang secepat keretanya.',
      1,
      0,
      [30, 9, 11, 0],
      [48, 11, 14, 0],
      [16, 24],
      { s: [3, 3] },
    ),
    T(
      'serong',
      'Menemani dari depan serong',
      'Ambil tempat di depan samping lokomotif, geser stik kanan mengikuti laju kereta, dan jaga lokomotif di sepertiga gambar.',
      1,
      0,
      [22, 21, 7, 0],
      [30, 25, 10, 0],
      [16, 26],
      { s: [5, 12] },
    ),
    T(
      'salip',
      'Mendahului lalu menoleh ke belakang',
      'Pakai mode S, dorong penuh sampai melewati lokomotif, sambil memutar hidung pelan supaya lokomotif tidak keluar gambar.',
      1,
      0,
      [-20, 22, 9, 0],
      [26, 21, 9, 0],
      [24, 30],
      { s: [6, 4] },
    ),
    T(
      'atas',
      'Tegak lurus di atas kereta',
      'Tundukkan kamera sampai lurus ke bawah, lalu cocokkan laju maju dengan kereta. Stik kiri tidak perlu disentuh.',
      1,
      0,
      [-6, 0, 30, 0],
      [-45, 0, 35, 0],
      [18, 28],
      { s: [10, 40], g: -90, y: 1 },
    ),
    T(
      'atap',
      'Mengikuti di atas atap gerbong',
      'Terbang tepat di atas rel searah kereta, kamera sedikit menunduk, laju disamakan lalu dibiarkan rata.',
      1,
      0,
      [-75, 0, 13, 0],
      [-52, 0, 13, 0],
      [16, 24],
      { s: [20, 10], y: 1 },
    ),
    T(
      'silang',
      'Menyilang di atas rangkaian',
      'Sambil mengikuti laju kereta, geser stik kanan ke samping sampai drone berpindah ke sisi rel yang lain.',
      1,
      0,
      [4, -27, 14, 0],
      [-4, 27, 14, 0],
      [20, 28],
      { s: [10, 14] },
    ),
    T(
      'ke-lok',
      'Menyusuri gerbong ke arah lokomotif',
      'Mulai di samping gerbong tengah, lalu terbang sedikit lebih cepat dari kereta sampai lokomotif masuk gambar.',
      1,
      0,
      [-52, 18, 7, 0],
      [-10, 18, 7, 0],
      [22, 28],
      { s: [50, 6] },
    ),
    T(
      'ke-ekor',
      'Menyusuri dari lokomotif ke ekor',
      'Mulai di samping lokomotif, lalu kurangi laju sedikit supaya gerbong lewat satu per satu di depan kamera.',
      1,
      0,
      [0, 18, 7, 0],
      [0, 18, 7, -0.85],
      [24, 30],
      { s: [2, 0], sl: [0, 0.85] },
    ),
    T(
      'dongak',
      'Mendongak dari tanah ke kereta',
      'Ikuti kereta dengan kamera menunduk ke tanah, lalu putar roda gimbal pelan sampai kereta muncul.',
      1,
      0,
      [-10, 26, 9, 0],
      [-4, 25, 9, 0],
      [16, 24],
      { s: [10, 6], d: -72 },
    ),
    T(
      'mundur-naik',
      'Mundur menanjak sampai seluruh kereta terlihat',
      'Tarik stik kanan ke belakang dan dorong stik kiri ke atas bersamaan, pelan dan rata.',
      1,
      0,
      [-14, 22, 9, 0],
      [-62, 82, 42, 0],
      [22, 30],
      { s: [12, 80], n: 14 },
    ),
    T(
      'lingkar',
      'Setengah lingkaran mengitari lokomotif',
      'Geser stik kanan ke samping sambil memutar stik kiri ke arah lawannya. Lokomotif jadi pusat putaran.',
      1,
      1,
      [72, 27, 11, 0],
      [-72, 27, 11, 0],
      [26, 30],
      { s: [6, 6] },
    ),
    T(
      'spiral',
      'Berputar naik mengelilingi kereta',
      'Gerakan mengitari yang sama, ditambah stik kiri didorong sedikit ke atas sepanjang putaran.',
      1,
      1,
      [60, 24, 9, 0],
      [180, 44, 38, 0],
      [24, 30],
      { s: [8, 40], n: 12 },
    ),
    T(
      'roket',
      'Naik lurus di samping kereta',
      'Jaga laju maju tetap sama dengan kereta, lalu dorong stik kiri ke atas dan biarkan kamera makin menunduk.',
      1,
      0,
      [-6, 15, 11, 0],
      [-14, 16, 54, 0],
      [20, 28],
      { s: [8, 24] },
    ),
    // menunggu di satu titik rel
    T(
      'lewat',
      'Diam di tepi rel, kereta melintas',
      'Lepas stik kanan supaya drone diam, lalu putar hidung dengan stik kiri mengikuti kereta yang lewat.',
      2,
      0,
      [0, 21, 5, 0],
      [3, 21, 6, 0],
      [18, 24],
      { s: [8, 60], w: 9 },
    ),
    T(
      'atas-diam',
      'Diam di atas rel, kereta melintas di bawah',
      'Melayang tepat di atas rel dengan kamera lurus ke bawah. Tidak ada stik yang digerakkan.',
      2,
      0,
      [0, 0, 32, 0],
      [0, 0, 37, 0],
      [18, 26],
      { s: [0, 0], g: -90, y: 1, w: 4, tepat: 1 },
    ),
    T(
      'tikungan',
      'Menunggu di tikungan',
      'Pilih sisi luar tikungan, melayang diam, dan biarkan kereta datang lalu ikuti dengan putaran pelan.',
      2,
      0,
      [0, 30, 9, 0],
      [0, 25, 10, 0],
      [20, 28],
      { s: [6, 60], w: 11, p: 'tikungan' },
    ),
    T(
      'menjauh',
      'Kereta pergi menjauh',
      'Tunggu gerbong terakhir lewat, lalu naik pelan dengan hidung mengarah ke ekor kereta sampai kecil.',
      2,
      0,
      [0, 14, 8, 0],
      [12, 13, 16, 0],
      [16, 22],
      { s: [0, 0], sl: [1, 1], w: 1, ekor: 1 },
    ),
    T(
      'paralaks',
      'Pepohonan di depan, kereta di belakang',
      'Terbang rendah menyamping searah rel, hidung tetap menghadap rel, supaya benda dekat bergerak lebih cepat dari kereta.',
      2,
      0,
      [-38, 42, 6, 0],
      [38, 42, 7, 0],
      [18, 24],
      { s: [10, 70], w: 7, lihat: 0.5 },
    ),
    T(
      'ungkap',
      'Mengungkap dari balik pohon',
      'Mulai rendah di balik pohon, lalu dorong stik kiri ke atas pelan sampai kereta muncul.',
      2,
      0,
      [0, 36, 0, 0],
      [0, 36, 18, 0],
      [16, 22],
      { s: [10, 60], w: 5, p: 'tutup', n: 9 },
    ),
    T(
      'jembatan-samping',
      'Kereta di jembatan dari samping',
      'Sejajarkan drone dengan dek jembatan, lalu geser stik kanan menyamping pelan selagi kereta menyeberang.',
      2,
      0,
      [-26, 52, -1, 0],
      [26, 50, 3, 0],
      [20, 28],
      { s: [10, 60], w: 7, p: 'jembatan', n: 14 },
    ),
    T(
      'jembatan-bawah',
      'Kereta di jembatan dari bawah',
      'Turun ke lembah di samping jembatan, dongakkan kamera, dan biarkan kereta lewat di atas.',
      2,
      0,
      [-10, 36, -15, 0],
      [12, 33, -11, 0],
      [18, 24],
      { s: [8, 60], w: 6, p: 'jembatan', n: 5 },
    ),
    T(
      'jembatan-kitar',
      'Mengitari jembatan saat kereta lewat',
      'Putar mengelilingi tengah jembatan: geser ke samping, hidung selalu ke jembatan, tinggi dijaga di atas dek.',
      2,
      1,
      [45, 66, 14, 0],
      [115, 62, 17, 0],
      [22, 28],
      { s: [15, 60], w: 7, p: 'jembatan', n: 14, v: 0 },
    ),
    T(
      'mulut',
      'Di mulut terowongan',
      'Melayang di samping mulut terowongan dan tunggu. Sinyal di dalam terowongan hilang, jadi jangan masuk.',
      2,
      0,
      [0, 20, 9, 0],
      [6, 24, 11, 0],
      [18, 24],
      { s: [6, 50], w: 7, p: 'gua' },
    ),
    T(
      'stasiun',
      'Kereta melewati stasiun',
      'Terbang sejajar peron, geser pelan searah kereta, dan jaga atap stasiun di bagian bawah gambar.',
      2,
      0,
      [-28, 30, 13, 0],
      [22, 32, 15, 0],
      [20, 28],
      { s: [10, 60], w: 7, p: 'stasiun', n: 12 },
    ),
    // tempat
    T(
      'kitar',
      'Mengitari satu putaran penuh',
      'Stik kanan ke samping, stik kiri memutar ke arah lawannya. Besarnya dijaga tetap supaya lingkarannya bulat.',
      3,
      1,
      [0, 1, 0.7, 6],
      [360, 1, 0.7, 6],
      [30, 52],
      { v: 6 },
    ),
    T(
      'setengah',
      'Mengitari setengah putaran',
      'Geser ke samping sambil memutar hidung ke sasaran, lalu lepas pelan di sisi seberangnya.',
      3,
      1,
      [0, 1, 0.7, 7],
      [170, 1, 0.7, 7],
      [20, 30],
      { v: 4.2 },
    ),
    T(
      'spiral-naik',
      'Berputar sambil naik',
      'Mulai rendah, mengitari sasaran, dan dorong stik kiri sedikit ke atas sampai atapnya terlihat.',
      3,
      1,
      [0, 0.85, 0.25, 6],
      [210, 1.1, 1.2, 16],
      [22, 32],
      { v: 4.5 },
    ),
    T(
      'spiral-turun',
      'Berputar sambil turun',
      'Mulai dari tinggi, mengitari sasaran, lalu tarik stik kiri sedikit supaya turun rata.',
      3,
      1,
      [0, 1.15, 1.4, 22],
      [190, 0.85, 0.5, 7],
      [22, 32],
      { v: 4.5 },
    ),
    T(
      'fasad',
      'Naik menyusuri dinding',
      'Kamera datar menghadap dinding, hanya stik kiri yang didorong ke atas. Lantai demi lantai lewat di gambar.',
      3,
      1,
      [0, 0.5, 0.1, 3],
      [0, 0.5, 1, 3],
      [16, 30],
      { g: 0, y: 2, p: 'tinggi', dekat: 1 },
    ),
    T(
      'roket-atap',
      'Naik lurus, kamera ke bawah',
      'Tepat di atas sasaran, kamera lurus ke bawah, lalu dorong stik kiri ke atas tanpa menyentuh stik kanan.',
      3,
      0,
      [0, 0, 1, 9],
      [0, 0, 1, 52],
      [18, 26],
      { g: -90, y: 2 },
    ),
    T(
      'turun',
      'Turun sambil mendongak',
      'Tarik stik kiri ke bawah pelan sambil memutar roda gimbal ke atas supaya sasaran tetap di tengah.',
      3,
      1,
      [0, 0.95, 1.3, 22],
      [0, 0.85, 0.3, 6],
      [16, 26],
      { af: 0.7 },
    ),
    T(
      'dekat',
      'Mendekat perlahan',
      'Dorong stik kanan ke depan sedikit saja dan tahan. Makin pelan, makin mulus.',
      3,
      1,
      [0, 1.8, 0.8, 9],
      [0, 0.9, 0.6, 6],
      [18, 28],
    ),
    T(
      'dronie',
      'Mundur menanjak',
      'Mulai dekat, lalu tarik stik kanan ke belakang dan dorong stik kiri ke atas bersamaan.',
      3,
      1,
      [0, 0.7, 0.6, 5],
      [0, 1.9, 1.1, 24],
      [18, 28],
    ),
    T(
      'mundur',
      'Mundur lurus',
      'Tarik stik kanan ke belakang pelan, tinggi dan hidung dibiarkan tetap.',
      3,
      1,
      [0, 0.8, 0.6, 6],
      [0, 1.8, 0.6, 8],
      [16, 26],
    ),
    T(
      'ungkap-tempat',
      'Mengungkap dari balik penghalang',
      'Mulai rendah di balik pohon atau gedung lain, lalu naik pelan sampai sasarannya muncul.',
      3,
      1,
      [0, 1.35, 0, 2],
      [0, 1.3, 0.9, 16],
      [16, 24],
      { p: 'tutup', n: 16 },
    ),
    T(
      'dongak-maju',
      'Maju sambil mendongak',
      'Terbang maju dengan kamera menunduk, lalu putar roda gimbal pelan sampai sasaran masuk gambar.',
      3,
      1,
      [0, 1.9, 0.7, 9],
      [0, 1, 0.6, 7],
      [18, 28],
      { d: -75 },
    ),
    T(
      'sapu',
      'Menyapu ke samping',
      'Hidung dibiarkan menghadap satu arah, hanya stik kanan yang digeser ke samping.',
      3,
      0,
      [-1.15, -0.6, 0.55, 6],
      [-1.15, 0.6, 0.55, 6],
      [18, 28],
      { y: 2 },
    ),
    T(
      'atas-putar',
      'Tegak lurus dari atas sambil berputar',
      'Kamera lurus ke bawah, lalu dorong stik kiri sedikit ke samping supaya gambar berputar pelan.',
      3,
      0,
      [0, 0, 1, 26],
      [0, 0, 1, 31],
      [16, 26],
      { g: -90, y: 3, yr: 7 },
    ),
    T(
      'luncur',
      'Meluncur rendah ke sasaran',
      'Terbang rendah dan rata di atas rumput atau air, stik kanan ke depan, kamera hampir datar.',
      3,
      1,
      [0, 2, 0, 6],
      [0, 0.8, 0, 7],
      [16, 26],
      { n: 5, af: 0.6 },
    ),
    T(
      'lintas-atap',
      'Melintas di atas lalu menunduk',
      'Terbang lurus melewati sasaran sambil memutar roda gimbal ke bawah, supaya sasaran lewat tepat di bawah.',
      3,
      0,
      [-1.25, 0, 1, 12],
      [0.12, 0, 1, 14],
      [18, 28],
      { y: 2 },
    ),
    T(
      'celah',
      'Lewat di antara dua penghalang',
      'Luruskan dulu arah drone, lalu maju pelan di tengah celah. Jangan membelok di dalamnya.',
      3,
      0,
      [-38, 0, 0, 0],
      [38, 0, 0, 0],
      [16, 24],
      { y: 2, g: -6, p: 'celah', n: 0 },
    ),
    T(
      'pembuka',
      'Bidikan pembuka lebar',
      'Mulai jauh dan tinggi, maju sangat pelan, biarkan alamnya memenuhi gambar.',
      3,
      1,
      [0, 2.3, 1.1, 30],
      [0, 1.9, 1, 24],
      [18, 26],
    ),
    T(
      'toleh',
      'Menoleh pelan di tempat',
      'Drone diam, hanya stik kiri yang didorong sedikit ke samping. Berhenti juga pelan.',
      3,
      1,
      [0, 1.3, 0.8, 10],
      [0, 1.3, 0.8, 11],
      [16, 24],
      { y: 4 },
    ),
    T(
      'sumbu',
      'Lurus simetris ke tengah',
      'Cari garis tengah sasaran, luruskan hidung, lalu maju tanpa menggeser ke samping.',
      3,
      0,
      [-1.9, 0, 0.5, 7],
      [-0.9, 0, 0.5, 6],
      [18, 28],
      { y: 2, p: 'sumbu' },
    ),
    T(
      'susur',
      'Menyusuri memanjang',
      'Terbang sejajar sisi panjangnya, hidung serong ke depan, laju dijaga rata.',
      3,
      0,
      [-0.75, 0.6, 1, 8],
      [0.75, 0.6, 1, 8],
      [18, 28],
      { p: 'sumbu', n: 14 },
    ),
  ];
  const NAMA_MODE = ['tenang', 'normal', 'cepat'],
    HURUF = { tenang: 'C', normal: 'N', cepat: 'S' },
    TANPA = -1e9,
    SELP = 4,
    MJ = 3.6; // MJ = jarak tegak paling kecil di atas halangan sekitar
  // kebalikan lengkung stik di kendali.js: letak stik supaya perintah yang sampai = v
  function balik(v, mati, e) {
    const s = sign(v);
    v = min(1, abs(v));
    if (v < 0.0045) return 0;
    let u = v;
    for (let i = 0; i < 5; i++) u -= (u * (1 - e + e * u * u) - v) / (1 - e + 3 * e * u * u);
    return s * (mati + jepit(u, 0, 1) * (0.97 - mati));
  }

  function pasang(o) {
    const { scene, D: Dp, K: Kp, tinggi, puncak, T: Tb, jalur, jadwal, catat = () => {} } = o,
      V = BABYLON.Vector3,
      M = Kendali.MODE,
      langit = min(120, o.batas.langit),
      batas = o.batas.batas,
      RT = [];
    const D = {
      p: new V(),
      v: new V(),
      yaw: 0.1,
      pitch: 0.1,
      roll: 0.1,
      auto: false,
      fpv: false,
      pemain: false,
      menu: false,
    };
    benih = (o.benih ?? Date.now() ^ (performance.now() * 1000)) | 0;
    // ---------- kisi halangan 4 m: P = puncak apa adanya (untuk pandangan), H = tertinggi di 3 x 3 petak termasuk rel dan jalan (untuk terbang) ----------
    const NG = Math.ceil((batas * 2) / SELP) + 4,
      X0 = (-NG * SELP) / 2,
      P = new Float32Array(NG * NG),
      H = new Float32Array(NG * NG),
      A0 = new Float32Array(NG * NG);
    let isi = 0;
    const sel = (x, z) => {
        const i = floor((x - X0) / SELP),
          j = floor((z - X0) / SELP);
        return i < 0 || j < 0 || i >= NG || j >= NG ? -1 : j * NG + i;
      },
      atas = (x, z) => {
        const k = sel(x, z);
        return k < 0 ? 1e4 : H[k];
      },
      tutup = (x, z) => {
        const k = sel(x, z);
        return k < 0 ? TANPA : P[k];
      };
    function isiKisi(ms) {
      // dicicil; hasil true = selesai
      const N2 = NG * NG,
        t0 = performance.now();
      while (isi < N2 * 2) {
        for (let q = 0; q < 32 && isi < N2 * 2; q++, isi++) {
          if (isi < N2) {
            const x = X0 + (isi % NG) * SELP,
              z = X0 + floor(isi / NG) * SELP;
            let a = TANPA,
              b = TANPA;
            for (let v = 0.5; v < SELP; v += 1)
              for (let u = 0.5; u < SELP; u += 1) {
                const g = puncak(x + u, z + v, false),
                  h = puncak(x + u, z + v, true);
                if (g > a) a = g;
                if (h > b) b = h;
              }
            for (let v = 0; v <= SELP; v += 2)
              for (let u = 0; u <= SELP; u += 2) {
                const g = tinggi(x + u, z + v);
                if (g > a) a = g;
                if (g > b) b = g;
              }
            if (a > A0[isi]) A0[isi] = a;
            if (b > P[isi]) P[isi] = b;
          } else {
            const k = isi - N2,
              i = k % NG,
              j = floor(k / NG);
            let a = TANPA;
            for (let v = max(0, j - 1); v <= min(NG - 1, j + 1); v++)
              for (let u = max(0, i - 1); u <= min(NG - 1, i + 1); u++) {
                const g = A0[v * NG + u];
                if (g > a) a = g;
              }
            H[k] = a;
          }
        }
        if (performance.now() - t0 > ms) return false;
      }
      return true;
    }
    A0.fill(TANPA);
    P.fill(TANPA);
    const tambah = (x, z, y) => {
        const k = sel(x, z);
        if (k >= 0) A0[k] = max(A0[k], y);
      },
      garis = (x0, z0, x1, z1, y0, y1) => {
        const l = hypot(x1 - x0, z1 - z0),
          n = Math.ceil(l / 2);
        for (let i = 0; i <= n; i++) {
          const f = i / n;
          tambah(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, y0 + (y1 - y0) * f);
        }
      };
    // kabel: antara menara (diteruskan ke luar peta) dan antara tiang listrik
    {
      const J = o.paket,
        S = new Map();
      for (const b of J.bangunan || [])
        if (b.jenis === 'menara') {
          const k = b.saluran ?? 0;
          S.set(k, [
            ...(S.get(k) || []),
            { x: b.x, z: b.z, y: tinggi(b.x, b.z) + b.tinggi + 2, u: b.saluran },
          ]);
        }
      for (const L of S.values()) {
        if (L[0].u === undefined) L.sort((a, b) => a.z - b.z || a.x - b.x);
        for (let i = 1; i < L.length; i++) garis(L[i - 1].x, L[i - 1].z, L[i].x, L[i].z, L[i - 1].y, L[i].y);
        if (L.length > 1)
          for (const [a, b] of [
            [L[0], L[1]],
            [L[L.length - 1], L[L.length - 2]],
          ])
            garis(a.x, a.z, a.x + (a.x - b.x) * 6, a.z + (a.z - b.z) * 6, a.y, a.y + 25);
      }
      for (const b of J.benda || [])
        if (b.jenis === 'tiang-listrik' && b.titik)
          for (let i = 1; i < b.titik.length; i++) {
            const p = b.titik[i - 1],
              q = b.titik[i],
              n = q.length - 1;
            garis(p[0], p[n], q[0], q[n], tinggi(p[0], p[n]) + 12, tinggi(q[0], q[n]) + 12);
          }
    }

    if (typeof COURSE !== 'undefined') for (const g of COURSE) if (g.p) tambah(g.p.x, g.p.z, g.p.y + 3.5); // gerbang lomba

    // ---------- rel yang dilewati kereta, dicuplik tiap 2 m dan diratakan supaya kamera tidak ikut patah-patah ----------
    const LR = jalur ? jalur.panjang : 0,
      NR = floor(LR / 2) + 1,
      rX = new Float32Array(NR),
      rY = new Float32Array(NR),
      rZ = new Float32Array(NR),
      hX = new Float32Array(NR),
      hY = new Float32Array(NR),
      hZ = new Float32Array(NR),
      hA = new Float32Array(NR),
      W = new Float64Array(8);
    if (jalur) {
      const q = [0, 0, 0],
        ra = (A, B, n) => {
          for (let i = 0; i < NR; i++) {
            let s = 0,
              m = 0;
            for (let k = -n; k <= n; k++) {
              const j = jepit(i + k, 0, NR - 1);
              s += A[j];
              m++;
            }
            B[i] = s / m;
          }
        };
      for (let i = 0; i < NR; i++) {
        jalur.isi(i * 2, q);
        rX[i] = q[0];
        rY[i] = q[1];
        rZ[i] = q[2];
      }
      ra(rX, hX, 7);
      ra(rY, hY, 12);
      ra(rZ, hZ, 7);
      for (let i = 0; i < NR; i++) {
        const a = max(0, i - 4),
          b = min(NR - 1, i + 4),
          y = atan2(rX[b] - rX[a], rZ[a] - rZ[b]);
        hA[i] = i ? hA[i - 1] + bulat(y - hA[i - 1]) : y;
      }
      const c = Float32Array.from(hA);
      ra(c, hA, 8);
    }
    const lerpR = (A, s) => {
        const u = jepit(s / 2, 0, NR - 1.001),
          i = floor(u);
        return A[i] + (A[i + 1] - A[i]) * (u - i);
      },
      gua = s => (jalur && jalur.dalam ? jalur.dalam(s) : 0),
      dariQ = (q, ar) => (ar > 0 ? q : LR - q),
      didalam = (x, z, m) => abs(x) < batas - m && abs(z) < batas - m;

    // ---------- sasaran tempat: dari tugas foto, jembatan, benda, dan bangunan di paket; sisanya dicari sendiri dari kisi ----------
    const TG = [];
    let TGsiap = false;
    function sasaran(nama, x, z, y0, y1, r, a = null, jenis = '') {
      if (!didalam(x, z, 70) || TG.some(t => hypot(t.x - x, t.z - z) < 32)) return;
      const h = max(3, y1 - y0);
      TG.push({ nama, x, z, y0, h, r, a, jenis, R: jepit(max(h / 0.52, r / 0.5), 24, 135) });
    }
    {
      const J = o.paket,
        g = tinggi,
        N = {
          stasiun: 'Stasiun',
          'stasiun-panjang': 'Stasiun',
          'gerbang-tol': 'Gerbang tol',
          'gedung-hijau': 'Gedung hijau',
          'gedung-genteng': 'Gudang',
          'tiang-tinggi': 'Menara pemancar',
          pabrik: 'Pabrik',
          gudang: 'Gudang',
          gugusRumah: 'Kampung',
        };
      for (const j of o.jalurRel || [])
        for (const b of j.bagian || [])
          if (b.jenis === 'jembatan' && b.s0 > 0 && b.s1 < j.panjang) {
            const a = [0, 0, 0],
              c = [0, 0, 0],
              m = [0, 0, 0];
            j.isi(b.s0, a);
            j.isi(b.s1, c);
            j.isi((b.s0 + b.s1) / 2, m);
            const l = hypot(a[0] - c[0], a[2] - c[2]),
              dasar = max(g(m[0], m[2]), m[1] - 30);
            sasaran(
              /baja/.test(b.gaya || '') ? 'Jembatan baja' : 'Jembatan rel',
              m[0],
              m[2],
              dasar,
              m[1] + 2,
              min(60, l / 2),
              atan2(c[0] - a[0], a[2] - c[2]),
              'jembatan',
            );
          }
      for (const m of J.misi || [])
        if (m.cek === 'foto' && Array.isArray(m.titik && m.titik[0])) {
          const Q = m.titik,
            n = Q.length,
            x = Q.reduce((s, p) => s + p[0], 0) / n,
            z = Q.reduce((s, p) => s + p[2], 0) / n,
            r = max(8, ...Q.map(p => hypot(p[0] - x, p[2] - z) + 6)),
            y = g(x, z);
          sasaran(
            m.judul.replace(/^Potret (\w)/, (s, c) => c.toUpperCase()),
            x,
            z,
            y,
            max(y + 4, ...Q.map(p => p[1] + 6)),
            r,
            n > 1 && r > 20 ? atan2(Q[n - 1][0] - Q[0][0], Q[0][2] - Q[n - 1][2]) : null,
            'tugas',
          );
        }
      for (const b of [...(J.benda || []), ...(J.bangunan || [])])
        if (N[b.jenis]) {
          const y = b.y ?? g(b.x, b.z),
            w = min(70, max(b.lebar || 16, b.panjang || 16));
          sasaran(
            N[b.jenis],
            b.x,
            b.z,
            y,
            y + (b.tinggi || 9),
            w / 2 + 2,
            b.putar === undefined ? null : b.putar,
            'benda',
          );
        }
      if (typeof COURSE !== 'undefined')
        for (let i = 1; i < COURSE.length; i += 3)
          if (jalur)
            sasaran(
              'Hamparan lembah',
              COURSE[i][0],
              COURSE[i][1],
              g(COURSE[i][0], COURSE[i][1]),
              g(COURSE[i][0], COURSE[i][1]) + 6,
              26,
              null,
              'alam',
            );
    }
    const dekatRel = (x, z) => {
      const a = [0, 0, 0];
      for (const j of o.jalurRel || [])
        for (const b of j.bagian || [])
          if (b.jenis === 'jembatan')
            for (let s = max(0, b.s0); s < min(j.panjang, b.s1); s += 8) {
              j.isi(s, a);
              if (hypot(a[0] - x, a[2] - z) < 14) return true;
            }
      return false;
    };
    const kolong = (x, z, r) => {
      let n = 0,
        m = 0;
      for (let v = -r; v <= r; v += 3)
        for (let u = -r; u <= r; u += 3) {
          const g = tinggi(x + u, z + v);
          if (o.halangan(x + u, z + v) > g + 6) {
            m++;
            if (!(o.halangan(x + u, z + v, g + 2) > g + 2)) n++;
          }
        }
      return m && n > m * 0.6;
    }; // bawahnya kosong = jalan layang atau jembatan
    let bG = 4,
      iG = -1;
    const LG = [];
    function cariGedung() {
      // gundukan tinggi di kisi yang bukan pohon: gedung. Sekali saja, sesudah kisi terisi
      if (bG === 4)
        for (let i = TG.length - 1; i >= 0; i--)
          if (TG[i].jenis === 'alam') {
            const t = TG[i];
            let n = 0;
            for (let v = -30; v <= 30; v += 6)
              for (let u = -30; u <= 30; u += 6)
                if (puncak(t.x + u, t.z + v, false) > tinggi(t.x + u, t.z + v) + 5) n++;
            if (n > 40) TG.splice(i, 1);
          } // hutan rapat bukan pemandangan
      for (let e = 0; e < 3 && bG < NG - 4; e++, bG++)
        for (let i = 4; i < NG - 4; i++) {
          const x = X0 + (i + 0.5) * SELP,
            z = X0 + (bG + 0.5) * SELP;
          if (!didalam(x, z, 75)) continue;
          const a = o.halangan(x, z);
          if (a > TANPA / 2) {
            const h = a - tinggi(x, z);
            if (h > 9) LG.push([h, x, z, a]);
          }
        }
      if (bG < NG - 4) return;
      if (iG < 0) {
        LG.sort((a, b) => b[0] - a[0]);
        iG = 0;
      }
      let kerja = 0;
      while (iG < LG.length && TG.length < 16) {
        const [h, x, z, a] = LG[iG++];
        if (TG.some(t => hypot(t.x - x, t.z - z) < 60)) continue;
        if (++kerja > 1) {
          iG--;
          return;
        }
        let sx = 0,
          sz = 0,
          n = 0;
        for (let v = -36; v <= 36; v += 4)
          for (let u = -36; u <= 36; u += 4) {
            const b = o.halangan(x + u, z + v);
            if (b > a - h * 0.45) {
              sx += x + u;
              sz += z + v;
              n++;
            }
          }
        if (n < 6) continue;
        if (!(o.halangan(sx / n, sz / n) > tinggi(sx / n, sz / n) + h * 0.4)) {
          sx = x * n;
          sz = z * n;
        }
        const cx = sx / n,
          cz = sz / n,
          r = sqrt((n * 16) / PI),
          J = [0, 0, 0];
        let rp = 0;
        if (o.jalurDi)
          for (let v = -14; v <= 14; v += 2)
            for (let u = -14; u <= 14; u += 2) {
              const f = o.jalurDi(cx + u, cz + v);
              J[1] += f & 1;
              J[2] += (f >> 1) & 1;
            }
        for (let i = 0; i < 24; i++) {
          const b = (i * PI) / 12,
            e = r + (i & 1 ? 8 : 18),
            u = cx + sin(b) * e,
            v = cz - cos(b) * e;
          if (puncak(u, v, false) > tinggi(u, v) + 5 && !(o.halangan(u, v) > tinggi(u, v) + 3)) rp++;
        }
        if ((rp > 8 && h < 30) || a - tinggi(cx, cz) < 6) continue; // rumah yang tertutup pohon tidak menarik dari udara
        const nm =
          dekatRel(cx, cz) || (J[1] > 25 && J[1] >= J[2])
            ? 'Jembatan rel'
            : J[2] > 25 || kolong(cx, cz, r)
              ? 'Jalan layang'
              : 'Gedung';
        if (nm === 'Jalan layang' && TG.filter(t => t.nama === nm).length > 2) continue;
        sasaran(
          nm,
          sx / n,
          sz / n,
          tinggi(sx / n, sz / n),
          a,
          jepit(sqrt((n * 16) / PI) + 3, 8, 40),
          null,
          'gedung',
        );
      }
      LG.length = 0;
      TGsiap = true;
    }

    // ---------- tempat berdiri: terbuka, rata, 8 sampai 25 m dari pemain ----------
    const rumah = { x: 0, y: 0, z: 0, yaw: 0, px: 0, pz: 0 };
    {
      const p = o.Pm ? o.Pm.tempat : [o.paket.mulai[0], 0, o.paket.mulai[1]],
        hd = atan2(o.paket.mulai[0] - p[0], p[2] - o.paket.mulai[1]) || 0;
      let baik = 1e9;
      for (let r = 9; r <= 25; r += 1)
        for (let i = 0; i < 48; i++) {
          const a = (i * PI) / 24,
            x = p[0] + sin(a) * r,
            z = p[2] - cos(a) * r,
            y = tinggi(x, z);
          let n = abs(r - 13) * 0.5 + (1 + cos(a - hd)) * 2.2;
          if (!didalam(x, z, 40)) continue;
          for (let k = 0; k < 16 && n < 90; k++) {
            const b = (k * PI) / 4,
              q = k < 8 ? 1.2 : 3.4,
              u = x + sin(b) * q,
              v = z - cos(b) * q,
              g = tinggi(u, v);
            n += abs(g - y) * (k < 8 ? 26 : 5);
            if (puncak(u, v, false) > g + 0.35 || o.halangan(u, v, g + 3) > g + 0.3) n += k < 8 ? 90 : 9;
          }
          if (puncak(x, z, false) > y + 0.3) n += 90;
          if (o.kelas && o.air && o.air(x, z)) n += 90;
          for (let k = 1; k < 6; k++) {
            const u = p[0] + ((x - p[0]) * k) / 6,
              v = p[2] + ((z - p[2]) * k) / 6;
            if (puncak(u, v, false) > y + 2.4) n += 5;
          } // pemain dan bot sebaiknya bisa saling melihat
          if (n < baik) {
            baik = n;
            rumah.px = x;
            rumah.pz = z;
          }
        }
      if (baik > 85) catat('bot', 'tempat berdiri kurang lapang (' + baik.toFixed(0) + ')');
      const a = atan2(rumah.px - p[0], p[2] - rumah.pz);
      let m = 1e9;
      for (let i = 0; i < 16; i++) {
        const b = a + (i * PI) / 8,
          x = rumah.px + sin(b) * 2.4,
          z = rumah.pz - cos(b) * 2.4,
          y = tinggi(x, z),
          n =
            abs(y - tinggi(rumah.px, rumah.pz)) * 4 +
            (puncak(x, z, false) > y + 0.3 ? 50 : 0) +
            abs(bulat(b - a)) * 0.6 +
            hypot(tinggi(x + 0.3, z) - y, tinggi(x, z + 0.3) - y) * 9;
        if (n < m) {
          m = n;
          rumah.x = x;
          rumah.z = z;
          rumah.yaw = b;
        }
      }
      rumah.y = tinggi(rumah.x, rumah.z);
      tambah(p[0], p[2], p[1] + 4);
      tambah(rumah.px, rumah.pz, rumah.y + 4);
    }

    // ---------- drone bot: fisika yang sama, benturan nyata hanya dihitung saat dekat sesuatu ----------
    const q = {
      t: 0.1,
      tF: 0.1,
      tR: 0.1,
      vx: 0.1,
      vy: 0.1,
      vz: 0.1,
      ax: 0.1,
      az: 0.1,
      wy: 0.1,
      wg: 0.1,
      lm: 8.1,
      jp: 99.1,
      tM: 0.1,
      tGanti: 0.1,
      tJ: 0.1,
      tutup: 0.1,
      rekam: 0.1,
      yT: 0.1,
      ex: 0.1,
      ez: 0.1,
      dSub: 0.1,
      aman: 99.1,
      tC: 0.1,
      tL: 0.1,
      ganggu: 0.1,
      alih: 0.1,
      k0: 0.1,
      k1: 0.1,
      k2: 0.1,
      k3: 0.1,
    };
    for (const k in q) if (q[k] === 0.1) q[k] = 0;
    let rawan = true,
      fase = 'tunggu',
      nyala = true,
      tahan = false,
      jatuhKe = 0;
    const kosong = [];
    const Jt = window.Jatuh && Tb ? Jatuh.buat({ T: Tb, tinggi, tajuk: o.tajuk, batas }) : null,
      Jb =
        Jt && Object.create(Jt, { siap: { value: () => Jt.aktif || (rawan && (!Tb.sudah || Tb.sudah())) } }),
      dekatB = [];
    const K = Kendali.buat({
      tinggi,
      halangan: (x, z, y) => {
        const v = o.halangan(x, z, y);
        return v > -1e8 ? v : undefined;
      },
      tajuk: o.tajuk,
      ...o.batas,
      langit: langit + 12,
      papan: false,
      gamepad: false,
      radio: false,
      aksi: () => true,
    });
    if (Jb) K.benturan(Jb);
    const BADAN = 3000,
      BADANP = 3001;
    if (Tb && Tb.tukar) {
      const b = [];
      b.push([0, -0.008, -0.08, 0, -0.008, 0.075, 0.036, 'keras']);
      for (const r of Jatuh.ROTOR) {
        b.push([r.ex, r.ey, r.ez, r.x, r.y, r.z, 0.013, 'keras']);
        for (let k = 0; k < 3; k++) {
          const a = (k * PI) / 3,
            u = cos(a) * 0.058,
            w = sin(a) * 0.058;
          b.push([r.x - u, r.y + 0.004, r.z - w, r.x + u, r.y + 0.004, r.z + w, 0.003, 'keras']);
        }
      }
      const s = Tabrak.bentuk({ batang: b });
      Tb.gerak(BADAN, s);
      Tb.gerak(BADANP, s);
      Tb.diri = BADANP;
    }
    function letakkan() {
      D.p.set(rumah.x, rumah.y, rumah.z);
      D.v.set(0, 0, 0);
      D.yaw = rumah.yaw;
      D.pitch = D.roll = 0;
      K.mode('normal');
      K.ulang(D);
      K.daratkan(D);
      q.vx = q.vy = q.vz = q.ax = q.az = q.wy = q.wg = q.k0 = q.k1 = q.k2 = q.k3 = 0;
      q.lm = 8;
      S = null;
      cari.jalan = baik.siapPakai = false;
      fase = 'tunggu';
      q.tF = 0;
      q.tutup = 0;
      tahan = false;
    }

    // ---------- adegan: calon diisi, diperiksa di sepanjang lintasannya, lalu dipakai ----------
    const adegan = () => ({
        r: null,
        tg: null,
        sisi: 1,
        a0: 0.1,
        sk: 1.1,
        naik: 0.1,
        lama: 20.1,
        qs: 0.1,
        ar: 1,
        mulai: 0.1,
        bk: 0.1,
        nilai: 0.1,
        T0: 0.1,
        x: 0.1,
        y: 0.1,
        z: 0.1,
        yawT: 0.1,
        ket: '',
        wx: 0.1,
        wz: 0.1,
        lewat: false,
      }),
      salin = (a, b) => {
        for (const k in a) b[k] = a[k];
      };
    let S = null;
    const calon = adegan(),
      baik = adegan(),
      pakai = [adegan(), adegan()],
      cari = { jalan: false, jenis: 3, i: 0, n: 0, ada: false, putaran: 0, p: 0, k: 0, r: null, isi: false },
      tas = { 1: [], 3: [] },
      ki = [0, 0, 0, 0];
    let iPakai = 0,
      terakhir = '',
      tgAkhir = null;
    const riwayat = [];
    const keretaKini = () => {
      const k = jadwal && jadwal.kini;
      return k && k.jalan !== false ? k : null;
    };
    // letak kamera yang diminta dan titik yang dibidik. e = detik sejak adegan mulai, dt = detik dari sekarang (kereta terus berjalan). W: 0-2 letak, 3-5 sasaran, 6 arah acuan, 7 kereta terlihat
    function letak(S, e, dt) {
      const r = S.r,
        A = r.A,
        B = r.B,
        f = landai(e / S.lama),
        m = A[0] + (B[0] - A[0]) * f,
        u = A[1] + (B[1] - A[1]) * f,
        t = A[2] + (B[2] - A[2]) * f,
        l = A[3] + (B[3] - A[3]) * f;
      let cx, cy, cz, a, y;
      if (r.a === 3) {
        const g = S.tg,
          k = g.R * S.sk;
        cx = g.x + S.wx;
        cz = g.z + S.wz;
        a = S.a0;
        y = g.y0 + g.h * t + l * (0.6 + 0.4 * S.sk) + S.naik;
        W[3] = g.x;
        W[4] = g.y0 + g.h * (r.af || 0.5);
        W[5] = g.z;
        if (r.p === 'celah') {
          y = S.y + S.naik;
          W[3] = cx + sin(a) * 60;
          W[4] = y - 6;
          W[5] = cz - cos(a) * 60;
          W[0] = cx + sin(a) * m;
          W[1] = y;
          W[2] = cz - cos(a) * m;
          W[6] = a;
          W[7] = 1;
          return;
        }
        const rr = r.dekat ? g.r + 17 : u * k;
        if (r.b) {
          a += m * DR * S.sisi;
          W[0] = cx + sin(a) * rr;
          W[2] = cz - cos(a) * rr;
          a = S.a0;
        } else {
          const p = m * k,
            s = u * k * S.sisi;
          W[0] = cx + sin(a) * p + cos(a) * s;
          W[2] = cz - cos(a) * p + sin(a) * s;
        }
        W[1] = y;
        W[6] = a;
        W[7] = 1;
        if (r.dekat) W[4] = jepit(y, g.y0 + 2, g.y0 + g.h);
        return;
      }
      const k = keretaKini(),
        kq = k ? k.q + k.v * dt : S.qs,
        L = k ? k.t.panjang : 180,
        ar = S.ar;
      let qc = r.a === 1 ? kq + (r.b ? 0 : m) + l * L : S.qs + (r.b ? 0 : m),
        sc = dariQ(qc, ar);
      cx = lerpR(hX, sc);
      cy = lerpR(hY, sc);
      cz = lerpR(hZ, sc);
      a = lerpR(hA, sc) + (ar > 0 ? 0 : PI);
      y = cy + t * S.sk + S.naik;
      if (r.b) {
        const b = a + m * DR * S.sisi,
          w = u * S.sk;
        W[0] = cx + sin(b) * w;
        W[2] = cz - cos(b) * w;
      } else {
        const w = u * S.sk * S.sisi;
        W[0] = cx + cos(a) * w;
        W[2] = cz + sin(a) * w;
      }
      W[1] = y;
      W[6] = a;
      let qb = kq - (r.s[0] + (r.s[1] - r.s[0]) * f) - (r.sl ? (r.sl[0] + (r.sl[1] - r.sl[0]) * f) * L : 0);
      if (r.a === 2) {
        const j = r.p === 'jembatan' ? 45 : 75;
        qb = r.tepat ? jepit(S.qs, kq - L, kq) : r.ekor ? max(qb, S.qs) : jepit(qb, S.qs - j, S.qs + j + 25);
      }
      const sb = dariQ(qb, ar);
      W[3] = lerpR(rX, sb);
      W[4] = lerpR(rY, sb) + 2.1;
      W[5] = lerpR(rZ, sb);
      W[7] = qb > 0 && qb < LR && gua(sb) < 3 ? 1 : 0;
    }
    function bebas(ax, ay, az, bx, by, bz, sisa) {
      const x = bx - ax,
        y = by - ay,
        z = bz - az,
        l = hypot(x, z),
        n = Math.ceil((l - sisa) / 4);
      for (let i = 1; i < n; i++) {
        const f = (i * 4) / l;
        if (tutup(ax + x * f, az + z * f) > ay + y * f + 0.4) return false;
      }
      return true;
    }
    const terbukaBidik = S => bebas(W[0], W[1], W[2], W[3], W[4], W[5], S.r.a === 3 ? S.tg.r + 8 : 10);
    // syarat titik di rel: tikungan paling tajam, tengah jembatan, mulut terowongan, stasiun. Mengembalikan jarak q di depan kepala kereta, atau -1
    function titikRel(p, k) {
      const ar = k.arah,
        dari = k.q + 110,
        ke = min(LR - 5, k.q + (p ? 850 : 640));
      if (!p || p === 'tutup') return acak(dari, ke);
      if (p === 'tikungan') {
        let b = -1,
          m = 0.0022;
        for (let i = 0; i < 6; i++) {
          const x = acak(dari, ke),
            s = dariQ(x, ar),
            c = abs(lerpR(hA, s + 30) - lerpR(hA, s - 30)) / 60;
          if (c > m) {
            m = c;
            b = x;
          }
        }
        return b;
      }
      const B = jalur.bagian || kosong;
      for (let i = 0, a = floor(acak(0, B.length)); i < B.length; i++) {
        const b = B[(a + i) % B.length];
        if ((p === 'jembatan' && b.jenis === 'jembatan') || (p === 'stasiun' && b.jenis === 'emplasemen')) {
          const s = (max(0, b.s0) + min(LR, b.s1)) / 2,
            x = ar > 0 ? s : LR - s;
          if (x > k.q + 60 && x < ke) return x;
        }
        if (p === 'gua' && b.jenis === 'terowongan')
          for (let e = 0; e < 2; e++) {
            const s = e ? b.s1 + 14 : b.s0 - 14,
              x = ar > 0 ? s : LR - s;
            if (s > 0 && s < LR && x > k.q + 60 && x < ke) return x;
          }
      }
      return -1;
    }
    function coba(r) {
      // satu calon acak untuk teknik r. Benar = layak; hasil di calon
      const C = calon,
        k = keretaKini(),
        p = D.p;
      C.r = r;
      C.sisi = R() < 0.5 ? -1 : 1;
      C.sk = acak(0.9, 1.22);
      C.naik = 0;
      C.lama = acak(r.l[0], r.l[1]);
      C.wx = C.wz = 0;
      C.tg = null;
      C.bk = r.y || r.g !== undefined ? 0 : (floor(acak(0, 3)) - 1) * 6.5 * DR;
      C.yawT = 0;
      C.lewat = false;
      C.mulai = 0;
      if (r.a < 3) {
        if (!k) return false;
        C.ar = k.arah;
        C.ket =
          r.p === 'jembatan' ? 'Kereta di jembatan' : r.p === 'stasiun' ? 'Kereta di stasiun' : 'Kereta';
        if (r.a === 2) {
          C.qs = titikRel(r.p, k);
          if (C.qs < 0) return false;
          if (r.p === 'tikungan') {
            const s = dariQ(C.qs, k.arah),
              b = lerpR(hA, s + 30) - lerpR(hA, s - 30);
            C.sisi = (b > 0 ? -1 : 1) * k.arah;
          }
        }
        C.sk = r.p === 'jembatan' ? acak(0.8, 1.25) : r.g === -90 ? acak(0.85, 1.3) : acak(0.92, 1.2);
      } else {
        if (!TG.length) return false;
        let g = null;
        for (let i = 0; i < 4; i++) {
          const h = TG[floor(R() * TG.length)];
          if (h === tgAkhir && TG.length > 2) continue;
          if (!g || hypot(h.x - p.x, h.z - p.z) < hypot(g.x - p.x, g.z - p.z)) g = h;
        }
        if (!g) return false;
        C.tg = g;
        C.ket = g.nama;
        C.a0 = acak(-PI, PI);
        if (g.jenis === 'alam' && !/^(toleh|pembuka|luncur|sapu|dongak-maju|mundur|dronie)$/.test(r.id))
          return false;
        if ((r.p === 'tinggi' && g.h < 14) || (r.p === 'sumbu' && g.a === null)) return false;
        if (r.p === 'sumbu')
          C.a0 =
            g.a +
            (R() < 0.5 ? 0 : PI) +
            (r.id === 'sumbu' && g.jenis === 'jembatan' ? 0 : r.id === 'sumbu' ? PI / 2 : 0);
        C.sk = acak(0.85, 1.25);
        if (r.p === 'celah') {
          C.wx = acak(-55, 55);
          C.wz = acak(-55, 55);
          C.y = tinggi(g.x + C.wx, g.z + C.wz) + acak(9, 15);
          C.lama = acak(17, 24);
          C.ket = 'Dekat ' + g.nama.toLowerCase();
        }
        if (r.v)
          C.lama = jepit(
            (abs(r.B[0] - r.A[0]) * DR * g.R * C.sk * (r.A[1] + r.B[1])) / 2 / (r.v * 0.75),
            r.l[0],
            r.l[1],
          );
      }
      // kapan mulai: secepat drone sampai, atau menurut jam kereta
      let T0 = 4;
      for (let i = 0; i < 3; i++) {
        letak(C, 0, T0);
        T0 = 3 + hypot(W[0] - p.x, W[2] - p.z) / 9 + max(0, W[1] - p.y) / 5;
      }
      if (T0 > min(80, 34 + 12 * max(0, q.tC - 1))) return false;
      C.T0 = T0;
      if (r.a === 2) {
        const tA = (C.qs - k.q + (r.ekor ? k.t.panjang : 0)) / max(4, k.v) - r.w;
        if (tA < T0 || tA - T0 > (/jembatan|gua|stasiun/.test(r.p) ? 18 : 10)) return false;
        C.mulai = q.t + tA;
        T0 = tA;
        if (r.p !== 'tikungan' && r.ekor === undefined && r.w < 5) C.lama = max(C.lama, 18);
      }
      // jalan di lintasan: batas peta, halangan, laju
      const N = 32,
        h = C.lama / N,
        ng = r.n ?? (r.a === 3 ? 10 + C.tg.h * 0.35 : 10);
      let lx = 0,
        ly = 0,
        lz = 0,
        lebih = 0,
        vm = 0;
      for (let i = 0; i <= N; i++) {
        letak(C, i * h, T0 + i * h);
        const x = W[0],
          y = W[1],
          z = W[2];
        if (!didalam(x, z, 26)) return false;
        const n = atas(x, z) + MJ + 0.5 - y;
        if (n > lebih) lebih = n;
        if (y - tinggi(x, z) > langit - 12) return false;
        if (i) {
          const v = hypot(x - lx, z - lz) / h,
            u = (y - ly) / h;
          if (v > 12.4 || u > 2.9 || u < -2.3) return false;
          if (v > vm) vm = v;
        }
        lx = x;
        ly = y;
        lz = z;
      }
      if (lebih > ng) return false;
      C.naik = lebih;
      if (vm > (r.a === 3 ? 8.6 : 11.4) && r.a !== 1) return false;
      // sasaran harus terlihat, tidak kejauhan, dan tidak memaksa putaran cepat
      let lihat = 0,
        awal = false,
        akhir = 0,
        ny = 0,
        yl = 0;
      for (let i = 0; i <= 8; i++) {
        letak(C, i * h * 4, T0 + i * h * 4);
        const x = W[3] - W[0],
          z = W[5] - W[2],
          d = hypot(x, z),
          th = atan2(W[4] - W[1], d);
        if (W[1] - tinggi(W[0], W[2]) > langit - 6) return false;
        const ok = W[7] && d < 175 && terbukaBidik(C);
        if (ok) {
          lihat++;
          if (i > 4) akhir++;
        }
        if (!i) awal = ok;
        if (r.g === undefined && !r.y) {
          if (th > 19 * DR || d < 5) return false;
          const b = atan2(x, -z);
          if (i) {
            if (abs(bulat(b - yl)) / (h * 4) > 24 * DR) return false;
          }
          yl = b;
        }
      }
      if (r.p === 'tutup') {
        if (awal || akhir < 4) return false;
      } else if (r.p === 'celah') {
        let n = 0;
        for (let i = 4; i <= N - 4; i += 2) {
          letak(C, i * h, 0);
          const a = W[6],
            cx = cos(a),
            sz = sin(a);
          let kr = 0,
            kn = 0;
          for (let e = 6; e <= 20; e += 3) {
            if (tutup(W[0] + cx * e, W[2] + sz * e) > W[1] + 1.5) kn = 1;
            if (tutup(W[0] - cx * e, W[2] - sz * e) > W[1] + 1.5) kr = 1;
          }
          if (kr && kn) n++;
        }
        if (n < 3 || lebih > 0) return false;
      } else if (lihat < 9 * (r.lihat || 0.85) || (r.lihat && lihat === 9)) return false;
      letak(C, C.lama / 2, 0);
      C.yawT = r.b ? atan2(W[3] - W[0], W[2] - W[5]) : C.a0;
      C.nilai = C.T0 + (r.a === 2 ? 0.3 * (T0 - C.T0) : 0) + lebih * 0.35 + acak(0, 5);
      return true;
    }
    const kocok = L => {
      for (let i = L.length - 1; i > 0; i--) {
        const j = floor(R() * (i + 1)),
          a = L[i];
        L[i] = L[j];
        L[j] = a;
      }
    };
    const hitung = {}; // teknik yang paling jarang dipakai didahulukan saat daftar diisi lagi
    const isiTas = n => {
      const L = tas[n];
      L.length = 0;
      for (const t of TEKNIK) if (n === 3 ? t.a === 3 : t.a < 3) L.push(t);
      kocok(L);
      L.sort((a, b) => (hitung[a.id] || 0) - (hitung[b.id] || 0));
      if (L.length > 1 && L[0].id === terakhir) {
        const a = L[0];
        L[0] = L[L.length - 1];
        L[L.length - 1] = a;
      }
    };
    function adaKereta() {
      const k = keretaKini();
      if (!k) return false;
      const a = dariQ(k.q + 60, k.arah),
        b = dariQ(k.q - k.t.panjang * 0.6, k.arah),
        ok = s => s > 0 && s < LR && !gua(s) && didalam(lerpR(rX, s), lerpR(rZ, s), 20);
      return ok(a) || ok(b) || ok(dariQ(k.q + 240, k.arah)) || ok(dariQ(k.q + 440, k.arah));
    }
    function mulaiCari(jenis) {
      cari.jalan = true;
      cari.jenis = jenis;
      cari.i = cari.n = cari.p = cari.k = 0;
      cari.r = null;
      cari.ada = cari.isi = false;
      if (!tas[jenis].length) isiTas(jenis);
    }
    function lanjutCari() {
      // paling banyak 10 calon atau 0,2 ms per bingkai. Benar = adegan baru siap di baik
      const L = tas[cari.jenis],
        t0 = performance.now();
      for (let u = 0; u < 10; u++) {
        if (u > 1 && performance.now() - t0 > 0.2) return false;
        if (cari.i >= L.length) {
          cari.putaran++;
          if (cari.jenis === 1) {
            if (S && q.rekam < S.lama - 4) cari.jalan = false;
            else if (!cari.isi && L.length < TEKNIK.filter(t => t.a < 3).length) {
              isiTas(1);
              for (let i = L.length - 1; i >= 0; i--)
                if (riwayat.lastIndexOf(L[i].id) >= 0 && riwayat.length - riwayat.lastIndexOf(L[i].id) < 9)
                  L.splice(i, 1);
              mulaiCari(1);
              cari.isi = true;
            } else mulaiCari(3);
          } else {
            isiTas(3);
            mulaiCari(adaKereta() && cari.putaran % 3 === 0 ? 1 : 3);
          }
          return false;
        }
        const r = L[cari.i],
          maks = r.p === 'celah' || r.p === 'tutup' ? 40 : 16;
        if (coba(r)) {
          if (!cari.ada || calon.nilai < baik.nilai) salin(calon, baik);
          cari.ada = true;
        }
        if (++cari.n >= maks) {
          if (cari.ada && cari.r !== baik.r) {
            cari.r = baik.r;
            cari.k++;
          }
          cari.i++;
          cari.n = 0;
          if (cari.ada && (cari.i - cari.p >= 4 || cari.i >= L.length)) {
            L.splice(L.indexOf(baik.r), 1);
            return true;
          }
          if (!cari.ada) cari.p = cari.i;
        }
      }
      return false; // beberapa teknik dibandingkan, yang paling dekat dan paling lapang dipakai
    }
    function pakaiAdegan() {
      const N = pakai[(iPakai ^= 1)];
      salin(baik, N);
      S = N;
      cari.jalan = false;
      cari.putaran = 0;
      terakhir = N.r.id;
      hitung[terakhir] = (hitung[terakhir] || 0) + 1;
      if (N.tg) tgAkhir = N.tg;
      q.tR = 0;
      q.rekam = -1;
      q.tutup = 0;
      rute();
      keadaan.adegan = N.r.nama;
      keadaan.sasaran = N.ket;
      keadaan.cara = N.r.cara;
      keadaan.id = N.r.id;
      keadaan.jenis = N.r.a < 3 ? 'kereta' : 'tempat';
      keadaan.nomor++;
      if (riwayat.length > 200) riwayat.shift();
      riwayat.push(N.r.id);
    }
    // jalan ke titik awal: kalau garis lurusnya melewati benda tinggi, memutar lewat satu titik di samping
    function tinggiGaris(ax, az, bx, bz) {
      const l = hypot(bx - ax, bz - az),
        n = Math.ceil(l / 5);
      let m = TANPA;
      for (let i = 0; i <= n; i++) {
        const g = atas(ax + ((bx - ax) * i) / (n || 1), az + ((bz - az) * i) / (n || 1));
        if (g > m) m = g;
      }
      return m;
    }
    function rute() {
      S.lewat = false;
      letak(S, 0, S.T0 * 0.8);
      const bx = W[0],
        bz = W[2],
        y = max(D.p.y, W[1]),
        x = bx - D.p.x,
        z = bz - D.p.z,
        l = hypot(x, z);
      if (l < 25) return;
      let m = tinggiGaris(D.p.x, D.p.z, bx, bz);
      if (m < y + 14) return;
      let bv = m;
      for (let i = 0; i < 8; i++) {
        const w = (i & 1 ? 1 : -1) * (30 + (i >> 1) * 28),
          u = D.p.x + x * 0.5 - (z / l) * w,
          v = D.p.z + z * 0.5 + (x / l) * w;
        if (!didalam(u, v, 28)) continue;
        const n = max(tinggiGaris(D.p.x, D.p.z, u, v), tinggiGaris(u, v, bx, bz)) + abs(w) * 0.12;
        if (n < bv - 6) {
          bv = n;
          S.lewat = true;
          S.x = u;
          S.z = v;
        }
      }
    }

    // ---------- mengemudi: titik yang diminta -> percepatan halus -> stik ----------
    const tuju = { x: 0.1, y: 0.1, z: 0.1 },
      stik = new Float64Array(4),
      mau = new Float64Array(4),
      Z = new Float64Array(10);
    function kemudi(dt, mode) {
      const p = D.p,
        v = D.v,
        rekam = S && q.rekam >= 0;
      let ox,
        oy,
        oz,
        rx = 0,
        ry = 0,
        rz = 0,
        yaw = D.yaw,
        yr = 0,
        th = D.gimbal ?? -0.2,
        thr = 0,
        nY = false;
      if (S) {
        const e = max(0, q.rekam),
          r = S.r;
        letak(S, e, 0);
        for (let i = 0; i < 8; i++) Z[i] = W[i];
        const ek = rekam ? e + 0.3 : e;
        letak(S, ek, 0.3);
        ox = Z[0];
        oy = Z[1];
        oz = Z[2];
        rx = (W[0] - ox) / 0.3;
        ry = (W[1] - oy) / 0.3;
        rz = (W[2] - oz) / 0.3;
        // arah kamera dihitung dari letak drone sekarang, bukan dari titik rencananya
        const x = Z[3] - p.x,
          z = Z[5] - p.z,
          d = hypot(x, z),
          x1 = W[3] - p.x - v.x * 0.3,
          z1 = W[5] - p.z - v.z * 0.3,
          d1 = hypot(x1, z1);
        q.dSub = hypot(d, Z[4] - p.y);
        if (d > 4) {
          yaw = atan2(x, -z);
          if (d1 > 4) yr = bulat(atan2(x1, -z1) - yaw) / 0.3;
          yaw += S.bk;
          nY = true;
          th = atan2(Z[4] - p.y, d) + 0.02;
          if (d1 > 4) thr = (atan2(W[4] - p.y - v.y * 0.3, d1) - atan2(Z[4] - p.y, d)) / 0.3;
        }
        if (r.y === 1) {
          yaw = Z[6];
          yr = bulat(W[6] - Z[6]) / 0.3;
        } else if (r.y === 2) {
          yaw = S.yawT;
          yr = 0;
        } else if (r.y === 3) {
          yaw = S.a0 + S.sisi * r.yr * DR * e;
          yr = rekam ? S.sisi * r.yr * DR : 0;
        } else if (r.y === 4) {
          const w = PI / S.lama,
            f = e * w;
          yaw += S.sisi * 27 * DR * cos(f);
          yr = rekam ? -S.sisi * 27 * DR * w * sin(f) : 0;
        }
        if (r.y && d > 0.5 && x * sin(yaw) - z * cos(yaw) < 0) {
          th = -PI / 2;
          thr = 0;
        } // sasaran sudah terlewati: kamera tegak lurus, tidak balik ke depan
        if (typeof r.g === 'number') {
          th = r.g * DR;
          thr = 0;
        } else if (r.d !== undefined) {
          const f = jepit((e - 1.5) / (S.lama * 0.5), 0, 1),
            g = f * f * (3 - 2 * f);
          th = r.d * DR + (th - r.d * DR) * g;
          thr = rekam ? thr * g : 0;
        }
        th = jepit(th, -PI / 2, 17 * DR);
        if (S.lewat) {
          ox = S.x;
          oz = S.z;
          oy = max(oy, atas(S.x, S.z) + 6);
          rx = ry = rz = 0;
          if (hypot(ox - p.x, oz - p.z) < 14) S.lewat = false;
        }
      } else {
        ox = tuju.x;
        oy = tuju.y;
        oz = tuju.z;
        th = -0.2;
        if (fase === 'cari' && S === null && q.tF > 1) {
          nY = true;
        }
      }
      const m = M[mode],
        ex = ox - p.x,
        ez = oz - p.z,
        l = hypot(ex, ez),
        jauh = l > 9;
      q.ex = l;
      // makin dekat makin pelan
      const vk = min(l * 0.85, sqrt(2 * 1.25 * l), m.laju * 0.95),
        k = l > 0.01 ? vk / l : 0;
      let dx = rx + ex * k,
        dz = rz + ez * k,
        dl = hypot(dx, dz);
      const lm = m.laju * 0.97;
      if (dl > lm) {
        dx *= lm / dl;
        dz *= lm / dl;
        dl = lm;
      }
      let dy = ry + jepit((oy - p.y) * 0.9, -m.turun, m.naik);
      // ---------- menghindar: tanah, pohon, bangunan, kabel, rel, dan jalan di depan ----------
      {
        const vv = hypot(v.x, v.z),
          ux = vv > 1 ? v.x / vv : dl > 0.1 ? dx / dl : 0,
          uz = vv > 1 ? v.z / vv : dl > 0.1 ? dz / dl : 0,
          w = max(vv, dl, 1),
          mj = MJ;
        let naik = -9,
          pelan = 1;
        const di = atas(p.x, p.z) + mj - p.y;
        if (di > 0) naik = di * 1.4;
        for (let i = 1; i <= 9; i++) {
          const d = i * (2.2 + w * 0.42),
            h = atas(p.x + ux * d, p.z + uz * d) + mj - p.y;
          if (h <= 0) continue;
          const t = max(0.4, (d - 3) / w),
            u = h / t;
          if (u > naik) naik = u;
          const s = m.naik * 0.8;
          if (u > s) pelan = min(pelan, d < 7 ? 0 : s / u);
        }
        if (jauh && !rekam) {
          let a = TANPA;
          const n = min(14, Math.ceil(l / 6));
          for (let i = 1; i <= n; i++) {
            const g = atas(p.x + (ex / l) * i * 6, p.z + (ez / l) * i * 6);
            if (g > a) a = g;
          }
          const h = a + mj + 1 - p.y;
          if (h > 0) dy = max(dy, min(m.naik, h * 0.7));
          else if (dy < 0) dy = max(dy, -max(0, -h) * 0.7);
        } // sambil pindah tempat: naik lebih awal
        if (naik > 0) dy = max(dy, min(m.naik, naik * 1.15 + 0.15));
        if (pelan < 1) {
          dx *= pelan;
          dz *= pelan;
        }
        q.aman = -di + mj;
      }
      // drone pemain: perkirakan jarak terdekat dalam 3 detik, lalu menyisih (ke samping dan ke atas) supaya lewat paling dekat 5 m. Yang sengaja mengejar dengan cepat atau terus menempel tidak dihindari lagi
      {
        const x = p.x - Dp.p.x,
          y = p.y - Dp.p.y,
          z = p.z - Dp.p.z,
          d = hypot(x, y, z),
          kejar = d > 0.01 ? (Dp.v.x * x + Dp.v.y * y + Dp.v.z * z) / d : 0;
        q.jp = d;
        if (d < 8 && kejar > 1.5) q.ganggu = min(4, q.ganggu + dt);
        else if (d > 14) q.ganggu = max(0, q.ganggu - dt);
        if (d < 45 && d > 0.01 && kejar < 4 && q.ganggu < 1.5 && !Kp.keadaan.darat) {
          const a = v.x - Dp.v.x,
            b = v.y - Dp.v.y,
            c = v.z - Dp.v.z,
            w = a * a + b * b + c * c,
            t = w > 0.04 ? jepit(-(x * a + y * b + z * c) / w, 0, 3) : 0,
            mx = x + a * t,
            my = y + b * t,
            mz = z + c * t,
            md = hypot(mx, my, mz);
          if (md < 6) {
            const k = ((6 - md) * 0.9) / max(md, 0.5);
            dx += mx * k;
            dz += mz * k;
            dy = max(dy, 0) + (6 - md) * (my > -1.5 ? 0.7 : -0.4);
          }
        }
      }
      dy = min(dy, (langit - 8 - p.y + tinggi(p.x, p.z)) * 0.6);
      // percepatan dibatasi, lalu dibalik lewat sifat gas dan rem di kendali.js
      const am = rekam ? 1.9 : 2.5,
        bx = dx - q.vx,
        bz = dz - q.vz,
        bl = hypot(bx, bz),
        a = bl > 0.001 ? min(am, bl / 0.45) / bl : 0,
        f = min(1, dt / 0.28);
      q.ax += (bx * a - q.ax) * f;
      q.az += (bz * a - q.az) * f;
      q.vx += q.ax * dt;
      q.vz += q.az * dt;
      {
        const x = q.vx - v.x,
          z = q.vz - v.z,
          e = hypot(x, z);
        if (e > 2.2) {
          q.vx = v.x + (x * 2.2) / e;
          q.vz = v.z + (z * 2.2) / e;
        }
      }
      const vv = hypot(v.x, v.z),
        cx = q.ax + 1.3 * (q.vx - v.x),
        cz = q.az + 1.3 * (q.vz - v.z),
        vq = hypot(q.vx, q.vz),
        hx = vv > 0.6 ? v.x / vv : vq > 0.05 ? q.vx / vq : 0,
        hz = vv > 0.6 ? v.z / vv : vq > 0.05 ? q.vz / vq : 0,
        aw = Math.exp(-vv / m.vw),
        s = cx * hx + cz * hz,
        es = s > 0 ? s / (m.ks + (m.kw - m.ks) * aw) : s / m.kr;
      let tx = v.x + es * hx + (cx - s * hx) / m.kp,
        tz = v.z + es * hz + (cz - s * hz) / m.kp;
      const tl = hypot(tx, tz);
      if (tl > m.laju) {
        tx *= m.laju / tl;
        tz *= m.laju / tl;
      }
      q.lm += jepit(m.laju - q.lm, -5 * dt, 14 * dt);
      tahan = dl < 0.22 && vv < 0.4 && l < 1.2;
      if (tahan) {
        tx = tz = 0;
        q.vx = q.vz = q.ax = q.az = 0;
      }
      const C = cos(D.yaw),
        Sn = sin(D.yaw);
      mau[2] = (Sn * tx - C * tz) / q.lm;
      mau[3] = (C * tx + Sn * tz) / q.lm;
      dy = jepit(dy, -m.turun, m.naik);
      q.vy += jepit(dy - q.vy, -1.6 * dt, 2.2 * dt);
      if (abs(dy) < 0.06 && abs(q.vy) < 0.08 && abs(oy - p.y) < 0.35) q.vy = 0;
      mau[0] = q.vy / (q.vy > 0 ? m.naik : m.turun);
      // putar dan gimbal: laju sasaran + sedikit koreksi, percepatannya dibatasi
      if (!nY && !(S && S.r.y)) {
        yaw = D.yaw;
        yr = 0;
      }
      const e = bulat(yaw - D.yaw),
        wm = q.alih ? 0 : (rekam ? 27 : 34) * DR,
        wy = jepit(yr + jepit(e * 1.15, -wm, wm), -wm, wm),
        wa = 30 * DR * dt;
      q.wy += jepit(wy - q.wy, -wa, wa);
      if (abs(q.wy) < 0.003 && abs(e) < 0.01) q.wy = 0;
      mau[1] = q.wy / m.putar;
      const eg = th - (D.gimbal ?? 0),
        wg = jepit(thr + eg * 1.3, -20 * DR, 20 * DR),
        ga = 26 * DR * dt;
      q.wg += jepit(wg - q.wg, -ga, ga);
      K.roda(q.wg / 0.85);
    }
    function kirim(dt) {
      const c = 5 * dt;
      for (let i = 0; i < 4; i++) {
        const u = i === 1 ? balik(mau[1], 0.08, 0.45) : balik(mau[i], 0.06, 0.3);
        stik[i] += jepit(u - stik[i], -c, c);
      }
      K.tongkat(stik[1], stik[0], stik[3], stik[2]);
    }
    function pilihMode(dt) {
      q.tM += dt;
      let n = keadaan.modeMau;
      const jauh = q.ex > 30 && !(S && q.rekam >= 0);
      if ((S && S.r.a === 1) || jauh) n = 2;
      else if (S) {
        letak(S, S.lama * 0.5, 0);
        const x = W[0],
          y = W[1],
          z = W[2];
        letak(S, S.lama * 0.5 + 1, 1);
        const v = hypot(W[0] - x, W[2] - z),
          u = abs(W[1] - y);
        n = v > 6.8 || u > 1.75 ? 2 : v < 2.6 && u < 0.9 ? 0 : 1;
        if (n === 0 && q.ex > 3) n = 1;
      } else n = 1;
      q.alih = 0;
      if (n !== keadaan.modeMau && q.tM > 1.5) {
        if ((n === 0 || keadaan.modeMau === 0) && (abs(q.wy) > 2.5 * DR || abs(stik[1]) > 0.2)) q.alih = 1;
        else {
          keadaan.modeMau = n;
          q.tM = 0;
        }
      }
      return NAMA_MODE[keadaan.modeMau];
    }

    // ---------- satu langkah permainan ----------
    const keadaan = {
      fase: 'tunggu',
      adegan: '',
      sasaran: '',
      cara: '',
      id: '',
      jenis: '',
      nomor: 0,
      modeMau: 1,
      mode: 'normal',
      kecepatan: 0,
      tinggi: 0,
      merekam: false,
      jatuh: 0,
      stik,
      riwayat,
      sasaranDi: { x: 0, y: 0, z: 0, terlihat: false },
      menonton: false,
      nyala: true,
      siap: false,
    };
    function langkah(dt) {
      if (!nyala || !(dt > 0)) return;
      dt = min(dt, 0.1);
      q.t += dt;
      q.tF += dt;
      const p = D.p,
        X = p.x - Dp.p.x,
        Y = p.y - Dp.p.y,
        Zz = p.z - Dp.p.z,
        dp = X * X + Y * Y + Zz * Zz;
      if (fase === 'tunggu') {
        K.tongkat(0, 0, 0, 0);
        stik.fill(0);
        if (!isiKisi(0.22)) {
          q.tF = min(q.tF, 2);
          rawan = false;
          return;
        }
        if (!TGsiap) {
          cariGedung();
          return;
        }
        keadaan.siap = true;
        if (q.tF > 3.5) {
          K.landas();
          fase = 'naik';
          q.tF = 0;
        }
      }
      if (fase === 'naik') {
        stik.fill(0);
        if (K.keadaan.tugas === '' && !K.keadaan.darat && q.tF > 1.5) {
          fase = 'cari';
          q.tF = 0;
          tuju.x = rumah.x;
          tuju.z = rumah.z;
          tuju.y = max(atas(p.x, p.z) + 6, rumah.y + 11);
          q.vy = 0;
        } else if (q.tF > 12) letakkan();
      }
      rawan = fase === 'tunggu' || fase === 'naik' || dp < 49 || p.y - atas(p.x, p.z) < 2.2;
      if (Tb && Tb.tukar) {
        if (dp < 400 && (!o.nyata || o.nyata())) {
          Tb.letak(BADANP, Dp.p.x, Dp.p.y, Dp.p.z, Dp.yaw, 0, dt);
        } else Tb.letak(BADANP, NaN);
      }
      if (Jt && Jt.aktif && fase === 'cari') {
        q.tL = q.tL + dt;
        if (Jt.status === 'rusak' && q.tL > 0.5) {
          let n = 0;
          for (let i = 1; i < 4; i++) if (Jt.rusak[i] > Jt.rusak[n]) n = i;
          Jt.rusak[n] = 1;
        }
        if (q.tL > 12) letakkan();
      } else q.tL = 0;
      if (fase === 'cari' && !didalam(D.p.x, D.p.z, -30)) letakkan(); // bilah yang sudah terkelupas akhirnya patah, jadi drone bot yang rusak selalu jatuh, tidak melayang tak terkendali
      if (Jt && (Jt.celaka() || Jt.diam || K.keadaan.celaka) && fase !== 'jatuh' && fase !== 'tunggu') {
        fase = 'jatuh';
        q.tF = q.tJ = 0;
        keadaan.jatuh++;
        S = null;
        cari.jalan = false;
        keadaan.adegan = 'Drone jatuh';
        keadaan.sasaran = '';
        keadaan.id = '';
        keadaan.jenis = '';
        keadaan.cara = 'Lepas semua stik. Pilotnya mengambil drone lalu mulai lagi dari titik lepas landas.';
      }
      if (fase === 'jatuh') {
        K.tongkat(0, 0, 0, 0);
        stik.fill(0);
        K.roda(0);
        if (Jt.diam || K.keadaan.darat) q.tJ += dt;
        if (q.tJ > 15 || q.tF > 30) {
          letakkan();
        }
      }
      if (fase === 'cari') otak(dt);
      if (rawan && Tb && Tb.tukar) {
        Tb.hangat && Tb.hangat(p.x, p.z);
        Tb.dekatBagi(p.x, p.y, p.z, dekatB, BADAN);
        const a = Tb.tukar(dekatB);
        try {
          K.langkah(dt, D);
        } finally {
          Tb.tukar(a);
        }
      } else {
        if (dekatB.length) dekatB.length = 0;
        K.langkah(dt, D);
      }
      if (Tb && Tb.tukar) Tb.letak(BADAN, dp < 400 ? p.x : NaN, p.y, p.z, D.yaw, 0, dt);
      senggol(dt, (p.x - Dp.p.x) ** 2 + (p.y - Dp.p.y) ** 2 + (p.z - Dp.p.z) ** 2);
      keadaan.fase = fase;
      keadaan.mode = K.keadaan.mode;
      keadaan.kecepatan = hypot(D.v.x, D.v.z);
      keadaan.tinggi = max(0, p.y - tinggi(p.x, p.z));
      keadaan.merekam = !!S && q.rekam >= 0;
    }
    // Dua drone bersenggolan: yang lebih dulu merasakan sentuhan sudah terpental sebelum giliran yang lain. Jadi yang belum merasakan diberi akibat yang setara, pada rotor yang paling dekat dengan titik sentuhnya
    const sg = { p: false, b: false, tp: 0, tb: 0, w: 0, t: 0 },
      akhir = J => (J.kejadian.length ? J.kejadian[J.kejadian.length - 1].t : 0);
    function balas(J, X, k, w) {
      const x0 = k ? k.titik[0] : (D.p.x + Dp.p.x) / 2,
        z0 = k ? k.titik[2] : (D.p.z + Dp.p.z) / 2,
        x = x0 - X.p.x,
        z = z0 - X.p.z,
        S = sin(X.yaw),
        C = cos(X.yaw),
        u = C * x + S * z,
        v = -S * x + C * z;
      let n = 0,
        m = 1e9;
      for (let i = 0; i < 4; i++) {
        const r = Jatuh.ROTOR[i],
          d = hypot(r.x - u, r.z - v);
        if (d < m) {
          m = d;
          n = i;
        }
      }
      J.rusak[n] = max(J.rusak[n], w > 2.2 ? 1 : 0.12 + w * 0.22);
      J.paksa(true);
      sg.t = 0.1;
    }
    function senggol(dt, d2) {
      const Jp = o.jatuhP && o.jatuhP();
      if (!Jp || !Jt || (o.nyata && !o.nyata())) return;
      if (sg.t > 0 && (sg.t -= dt) <= 0) {
        Jp.paksa(false);
        Jt.paksa(false);
      }
      const tp = akhir(Jp),
        tb = akhir(Jt),
        kp = (Jp.aktif && !sg.p) || (tp !== sg.tp && tp > 0),
        kb = (Jt.aktif && !sg.b) || (tb !== sg.tb && tb > 0);
      if (d2 < 0.56 && kp !== kb && sg.t <= 0) {
        if (kp && !Jt.aktif) balas(Jt, D, tp !== sg.tp ? Jp.kejadian[Jp.kejadian.length - 1] : null, sg.w);
        else if (kb && !Jp.aktif)
          balas(Jp, Dp, tb !== sg.tb ? Jt.kejadian[Jt.kejadian.length - 1] : null, sg.w);
      }
      sg.p = Jp.aktif;
      sg.b = Jt.aktif;
      sg.tp = tp;
      sg.tb = tb;
      sg.w = hypot(D.v.x - Dp.v.x, D.v.y - Dp.v.y, D.v.z - Dp.v.z);
    }
    function otak(dt) {
      q.tC = S ? 0 : q.tC + dt;
      if (S) {
        const r = S.r,
          k = keretaKini();
        if (q.rekam < 0) {
          q.tR += dt;
          letak(S, 0, 0);
          const d = hypot(W[0] - D.p.x, W[2] - D.p.z),
            y = abs(W[1] - D.p.y);
          if (!S.lewat && d < 5 && y < 3 && (r.a !== 2 || q.t >= S.mulai)) q.rekam = 0;
          else if (q.tR > (r.a === 2 ? (S.mulai - q.t > -4 ? 60 : 0) : max(45, S.T0 + 25))) S = null;
        } else q.rekam += dt;
        if (S && r.a < 3) {
          if (!k || k.arah !== S.ar) S = null;
          else {
            letak(S, max(0, q.rekam), 0);
            q.tutup = W[7] ? max(0, q.tutup - dt) : q.tutup + dt;
            if (q.tutup > 3 && (q.rekam >= 0 || r.a === 1)) S = null;
          }
        }
        if (S && r.a === 3 && q.rekam < 0 && !cari.jalan && !baik.siapPakai && (q.tGanti += dt) > 2) {
          q.tGanti = 0;
          if (adaKereta()) mulaiCari(1);
        }
        if (S) {
          letak(S, max(0, q.rekam), 0);
          const s = keadaan.sasaranDi;
          s.x = W[3];
          s.y = W[4];
          s.z = W[5];
          s.terlihat = !!W[7];
          if (q.rekam >= 0) {
            const sisa = S.lama - q.rekam;
            if (sisa < 3.5 && !cari.jalan) mulaiCari(adaKereta() ? 1 : 3);
            if (sisa > 5 && r.a === 3 && q.rekam > 12 && !cari.jalan && adaKereta() && (q.tGanti += dt) > 1) {
              q.tGanti = 0;
              mulaiCari(1);
            }
          }
        }
        if (!S) {
          tuju.x = D.p.x + D.v.x * 1.2;
          tuju.z = D.p.z + D.v.z * 1.2;
          tuju.y = max(D.p.y, atas(D.p.x, D.p.z) + 5);
          keadaan.sasaranDi.terlihat = false;
        }
      }
      if (!S && !cari.jalan && hypot(D.v.x, D.v.z) < 14 && (keadaan.nomor || D.p.y > tuju.y - 3))
        mulaiCari(adaKereta() ? 1 : 3);
      if (cari.jalan && !(S && baik.siapPakai)) {
        if (lanjutCari()) baik.siapPakai = true;
      }
      if (
        baik.siapPakai &&
        (!S || q.rekam >= S.lama - 0.4 || (baik.r.a < 3 && S.r.a === 3 && (q.rekam > 12 || q.rekam < 0)))
      ) {
        baik.siapPakai = false;
        pakaiAdegan();
      }
      if (!S) {
        keadaan.adegan = 'Mencari bidikan berikutnya';
        keadaan.sasaran = '';
        keadaan.id = '';
        keadaan.cara = 'Drone dibiarkan melayang sambil memilih sudut.';
      }
      kemudi(dt, pilihMode(dt));
      K.mode(NAMA_MODE[keadaan.modeMau]);
      kirim(dt);
    }

    // ---------- gambar: model drone dan pilot ----------
    let tingkatM = null,
      model = null,
      pilot = null,
      tampakM = true,
      sJauh = null;
    const cam = o.cam;
    async function buatModel(scene) {
      // ganti isi fungsi ini untuk memakai model lain. Hasilnya {simpul, perbarui(D, dt), tampak(ya), atur?(udara), ikat?(Cahaya), buang?()}
      return Drone.pasang(scene, {
        ...o.drone,
        nama: 'bot',
        urutan: [1, 0, 3, 2],
        bayangan: tinggi,
        warna: { badan: '#1b4583', strip: '#f1ece0', aksen: '#f07a1e' },
      });
    }
    const siap = buatModel(scene)
      .then(m => {
        model = m;
        if (o.cahaya && m.ikat) m.ikat(o.cahaya);
        m.perbarui(D, 0);
        m.tampak((tampakM = false));
      })
      .catch(e => catat('bot', e));
    try {
      if (o.Pm && o.Pm.kembar) {
        pilot = o.Pm.kembar(rumah.px, rumah.pz, {
          jaket: [0.58, 0.33, 0.17, 0.1],
          celana: [0.22, 0.23, 0.25, 0.2],
          sepatu: [0.55, 0.53, 0.5, 0.2],
        });
      }
    } catch (e) {
      catat('bot', e);
    }
    function gambar(dt) {
      const e = cam.globalPosition,
        x = D.p.x - e.x,
        y = D.p.y - e.y,
        z = D.p.z - e.z,
        ya = nyala && x * x + y * y + z * z < 22500 && !(keadaan.menonton && pandang === 0 && !Dp.menu);
      if (model) {
        if (ya !== tampakM) model.tampak((tampakM = ya));
        if (ya) {
          const j = x * x + y * y + z * z < 600 && !keadaan.menonton ? 1 : null;
          if (j !== tingkatM && model.jauh) model.jauh((tingkatM = j));
          model.perbarui(D, dt);
        }
      } // tingkat paling rinci hanya saat ditonton
      if (pilot) pilot.perbarui(nyala && hypot(rumah.px - e.x, rumah.y - e.y, rumah.pz - e.z) < 110, D.p, dt);
    }

    // ---------- suara: dua nada murah, volumenya menurut jarak ----------
    let bunyi = null,
      tS = 0;
    function suara(dt) {
      if ((tS += dt) < 0.06) return;
      tS = 0;
      const Sr = o.suara && o.suara(),
        c = Sr && Sr.ctx;
      if (!c || c.state !== 'running') return;
      if (!bunyi) {
        if (!nyala) return;
        const f = c.createBiquadFilter(),
          g = c.createGain(),
          a = c.createOscillator(),
          b = c.createOscillator();
        f.type = 'lowpass';
        f.frequency.value = 1500;
        g.gain.value = 0;
        a.type = 'sawtooth';
        b.type = 'triangle';
        a.connect(f);
        b.connect(f);
        f.connect(g);
        g.connect(c.destination);
        a.start();
        b.start();
        bunyi = { a, b, f, g };
      }
      const e = cam.globalPosition,
        d = max(1.2, hypot(D.p.x - e.x, D.p.y - e.y, D.p.z - e.z)),
        r = K.keadaan.motor === false ? 0 : K.keadaan.putaran || 0,
        v = !nyala || Dp.menu || Sr.bisu || r < 0.1 || d > 90 ? 0 : min(0.05, 0.075 / d) * r * r,
        t = c.currentTime;
      if (v < 2e-5 && !bunyi.ada) return;
      bunyi.ada = v >= 2e-5;
      bunyi.g.gain.setTargetAtTime(v, t, 0.08);
      if (bunyi.ada) {
        bunyi.a.frequency.setTargetAtTime(max(20, 396 * r), t, 0.04);
        bunyi.b.frequency.setTargetAtTime(max(20, 809 * r), t, 0.04);
        bunyi.f.frequency.setTargetAtTime(500 + 2200 / (1 + d * 0.06), t, 0.1);
      }
    }

    // ---------- mode menonton ----------
    let pandang = 1;
    const simpan = { fpv: false, pemain: false, baterai: 100, t: 0 },
      el = typeof document !== 'undefined' ? panel() : null;
    function tonton(ya) {
      ya = !!ya && nyala;
      if (ya === keadaan.menonton) return ya;
      const Ms = o.misi && o.misi();
      keadaan.menonton = ya;
      document.body.classList.toggle('menonton', ya);
      if (ya) {
        simpan.fpv = Dp.fpv;
        simpan.pemain = Dp.pemain;
        simpan.baterai = Ms ? Ms.baterai : 0;
        simpan.t = Dp.t;
        Dp.fpv = Dp.pemain = false;
        World.gantiKamera && World.gantiKamera();
        Kp.roda(0);
        Kp.aktif(false);
      } else {
        Kp.aktif(true);
        Dp.fpv = simpan.fpv;
        Dp.pemain = simpan.pemain;
        World.gantiKamera && World.gantiKamera();
        World.pandangBaru && World.pandangBaru();
      }
      if (el) el.segar(true);
      return ya;
    }
    function kamera(dt) {
      K.kamera(D, dt, cam, pandang ? 'kejar' : 'fpv');
    }
    function perbarui(dt) {
      if (keadaan.menonton && !Dp.menu) {
        const Ms = o.misi && o.misi();
        if (Ms) Ms.baterai = simpan.baterai;
        Dp.t = simpan.t;
      } // selama menonton baterai dan jam lomba pemain berhenti
      gambar(dt);
      suara(dt);
      if (el) el.segar(false, dt);
    }
    function atur(ya, ingat = true) {
      ya = !!ya;
      if (ingat)
        try {
          localStorage.setItem('drone-bot', ya ? '1' : '0');
        } catch {}
      if (ya === nyala) return ya;
      if (!ya) tonton(false);
      nyala = keadaan.nyala = ya;
      if (ya) letakkan();
      else if (Tb && Tb.tukar) {
        Tb.letak(BADAN, NaN);
        Tb.letak(BADANP, NaN);
      }
      if (el) el.segar(true);
      return ya;
    }
    function panel() {
      const ui = document.getElementById('ui'),
        bar = document.querySelector('#h2 .bar');
      if (!ui || !bar) return null;
      const st = document.createElement('style');
      st.textContent = GAYA;
      document.head.append(st);
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.id = 'bot-tonton';
      tb.title = 'Tonton pemain lain (B)';
      tb.textContent = 'Tonton';
      bar.insertBefore(tb, bar.querySelector('#layar'));
      const jd = document.createElement('b');
      jd.id = 'bot-judul';
      bar.prepend(jd);
      const E = document.createElement('section');
      E.id = 'bot';
      E.setAttribute('aria-label', 'Pemain lain');
      E.innerHTML =
        '<div class="k"><div class="j"><b></b><span></span></div><p class="c"></p><p class="i" hidden>Di dunia nyata jaga jarak dari rel dan minta izin dulu.</p></div><div class="s"><figure><i><u></u></i><figcaption>Kiri</figcaption></figure><figure><i><u></u></i><figcaption>Kanan</figcaption></figure><dl class="n"><div><dt>Mode</dt><dd></dd></div><div><dt>Laju</dt><dd></dd></div><div><dt>Tinggi</dt><dd></dd></div></dl></div>';
      ui.append(E);
      const n = E.querySelector('b'),
        sb = E.querySelector('.j span'),
        c = E.querySelector('.c'),
        ing = E.querySelector('.i'),
        U = E.querySelectorAll('u'),
        dd = E.querySelectorAll('dd'),
        tulis = (e, t) => {
          if (e.textContent !== t) e.textContent = t;
        };
      let t = 0,
        tj = '';
      tb.onclick = () => {
        if (!Dp.menu) tonton(!keadaan.menonton);
      };
      const tombol = e => {
        if (!keadaan.menonton) {
          if (
            e.code === 'KeyB' &&
            !e.repeat &&
            !e.ctrlKey &&
            !e.metaKey &&
            !e.altKey &&
            !Dp.menu &&
            nyala &&
            !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')
          )
            tonton(true);
          return;
        }
        if (Dp.menu || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.code === 'KeyB' || e.code === 'Escape') {
          e.stopPropagation();
          e.preventDefault();
          if (!e.repeat) tonton(false);
        } else if (/^(Key[^CM]|Digit|Arrow|Space|Shift)/.test(e.code)) {
          e.stopPropagation();
          if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
        }
      };
      window.addEventListener('keydown', tombol, true); // tahap tangkap: selama menonton tombol terbang, foto, dan pulang tidak sampai ke drone pemain
      const roda = e => {
        if (keadaan.menonton && !Dp.menu) e.stopPropagation();
      };
      window.addEventListener('wheel', roda, { capture: true, passive: true });
      // baris menu
      const menu = document.querySelector('#menu .p'),
        baris = document.createElement('div'),
        pil = {};
      baris.className = 'suasana';
      baris.setAttribute('role', 'group');
      baris.setAttribute('aria-label', 'Pemain lain');
      baris.innerHTML = '<span>Pemain lain</span><div class="pilih"></div>';
      const kt = baris.lastChild;
      for (const [k, tx, ket] of [
        ['ada', 'Ada', 'Drone lain ikut terbang dan mengambil gambar'],
        ['tidak', 'Tidak', 'Terbang sendirian'],
        ['tonton', 'Tonton dia', 'Lihat caranya menerbangkan drone'],
      ]) {
        const b = (pil[k] = document.createElement('button'));
        b.type = 'button';
        b.title = ket;
        b.textContent = tx;
        if (k !== 'tonton') b.setAttribute('aria-pressed', 'false');
        b.onclick = () => {
          if (k !== 'tonton') return void atur(k === 'ada');
          atur(true);
          const Ms = o.misi && o.misi();
          act(Ms && !Ms.jalan ? 'fly' : 'menu');
          tonton(true);
        };
        kt.append(b);
      }
      if (menu) {
        const ctl = menu.querySelector('.ctl'),
          ket = menu.querySelector('.ket');
        if (ket) ket.after(baris);
        else menu.insertBefore(baris, ctl);
        if (ctl && ctl.firstChild) {
          for (const x of ctl.childNodes)
            if (x.nodeType === 3 && /R ulang,/.test(x.data)) {
              x.data = x.data.replace('R ulang,', 'R ulang, B tonton pemain lain,');
              break;
            }
        }
      }
      return {
        segar(paksa, dt = 0) {
          if (paksa) {
            pil.ada.setAttribute('aria-pressed', nyala);
            pil.tidak.setAttribute('aria-pressed', !nyala);
            tb.hidden = !nyala;
            tulis(tb, keadaan.menonton ? 'Kembali terbang' : 'Tonton');
            t = 9;
          }
          if (!keadaan.menonton || Dp.menu) return;
          const m = K.keadaan.masukan;
          for (let i = 0; i < 2; i++) {
            const x = i ? m[3] : m[1],
              y = i ? m[2] : m[0];
            U[i].style.transform = `translate(${(x * 100).toFixed(0)}%,${(-y * 100).toFixed(0)}%)`;
          }
          if ((t += dt) < 0.2) return;
          t = 0;
          if (tj !== keadaan.adegan + keadaan.sasaran + keadaan.merekam) {
            tj = keadaan.adegan + keadaan.sasaran + keadaan.merekam;
            tulis(n, fase === 'tunggu' || fase === 'naik' ? 'Bersiap lepas landas' : keadaan.adegan);
            tulis(
              sb,
              keadaan.sasaran
                ? keadaan.merekam
                  ? keadaan.sasaran
                  : keadaan.sasaran + ', menuju posisi'
                : '',
            );
            tulis(
              c,
              fase === 'tunggu' || fase === 'naik'
                ? 'Naik dulu setinggi mata, periksa keadaan sekitar, baru terbang.'
                : keadaan.cara,
            );
            ing.hidden = keadaan.jenis !== 'kereta' || !keadaan.id;
          }
          tulis(jd, pandang ? 'Pemain lain, dari belakang' : 'Pemain lain, kamera drone');
          tulis(dd[0], HURUF[keadaan.mode] || '');
          tulis(dd[1], keadaan.kecepatan.toFixed(1).replace('.', ',') + ' m/dtk');
          tulis(dd[2], Math.round(keadaan.tinggi) + ' m');
        },
        buang() {
          window.removeEventListener('keydown', tombol, true);
          window.removeEventListener('wheel', roda, true);
          E.remove();
          tb.remove();
          jd.remove();
          baris.remove();
          st.remove();
        },
      };
    }

    letakkan();
    if (o.nyala === false) {
      nyala = keadaan.nyala = false;
    }
    if (el) el.segar(true);
    return {
      langkah,
      perbarui,
      kamera,
      tonton,
      atur,
      adaKereta,
      gantiPandangan() {
        if (!keadaan.menonton) return false;
        pandang ^= 1;
        if (el) el.segar(true);
        return true;
      },
      pandang: v => {
        if (v !== undefined) pandang = v ? 1 : 0;
        return pandang;
      },
      keadaan,
      D,
      K,
      siap,
      rumah,
      TEKNIK,
      sasaran: TG,
      benih: n => {
        benih = n | 0;
        for (const k in hitung) delete hitung[k];
        isiTas(1);
        isiTas(3);
      },
      get rawan() {
        return rawan;
      },
      get adegan() {
        return S;
      },
      get jatuh() {
        return Jt;
      },
      get pilot() {
        return pilot;
      },
      get model() {
        return model;
      },
      mulaiLagi: letakkan,
      uji: {
        TG,
        atas,
        tutup,
        letak: (e, dt) => {
          if (S) letak(S, e, dt);
          return W;
        },
        coba,
        q,
        tas,
        cari,
        calon,
        isiKisi,
        puncak,
        halangan: o.halangan,
      },
      atasi: u => {
        if (model && model.atur) model.atur(u);
      },
      buang() {
        tonton(false);
        if (el) el.buang();
        K.buang();
        if (model && model.buang) model.buang();
        if (pilot) pilot.buang();
        if (bunyi) {
          bunyi.a.stop();
          bunyi.b.stop();
          bunyi.g.disconnect();
        }
        if (Tb && Tb.tukar) {
          Tb.gerak(BADAN, null);
          Tb.gerak(BADANP, null);
        }
      },
    };
  }
  const GAYA = `#ui #bot{display:none;position:absolute;inset:auto auto 16px 16px;width:min(430px,46vw);padding:12px 14px;border-radius:8px;background:#191a18c8;color:#fff;font-size:14px;line-height:1.4}
.menonton #ui #bot{display:block}#bot .j{display:flex;flex-wrap:wrap;gap:0 10px;align-items:baseline}#bot .j b{font-size:16px}#bot .j span{color:#d4d4cc}#bot p{margin:4px 0 0}#bot .i{color:#ffc9a8}
#bot .s{display:flex;gap:14px;align-items:center;margin-top:10px}#bot figure{margin:0;text-align:center;flex:none}#bot figcaption{font-size:12px;color:#d4d4cc;margin-top:3px}#bot figure i{display:block;position:relative;width:58px;height:58px;border-radius:50%;border:1.5px solid #ffffffb0;background:linear-gradient(#ffffff50,#ffffff50) 50% 50%/1px 100% no-repeat,linear-gradient(#ffffff50,#ffffff50) 50% 50%/100% 1px no-repeat}#bot u{position:absolute;left:19px;top:19px;width:17px;height:17px;border-radius:50%;background:#fff}
#bot dl{display:flex;gap:16px;margin:0;white-space:nowrap}#bot dt{font-size:12px;color:#d4d4cc}#bot dd{margin:0;font-size:17px;font-weight:500}
#bot-judul{display:none}.menonton #bot-judul{display:inline}.menonton .h2 .bar>:not(#bot-judul):not(#bot-tonton):not([data-a=cam]):not([data-a=menu]):not(.sp){display:none!important}.menonton #mini,.menonton .h2 .tele,.menonton #aksi,.menonton #hasil,.menonton #pesan,.menonton #mark,.menonton #titik,.menonton .st,.menonton #rusak,.menonton #layar{display:none!important}
@media(max-width:700px){#ui #bot{left:10px;right:10px;bottom:12px;width:auto}}
@media(max-height:480px){#ui #bot{width:min(400px,50vw);padding:9px 12px;font-size:13px;line-height:1.32;bottom:10px;left:10px}#bot .j b{font-size:15px}#bot .s{margin-top:7px}#bot figure i{width:46px;height:46px}#bot u{left:14px;top:14px;width:15px;height:15px}#bot dd{font-size:15px}}
@media(max-width:480px){.menonton .h2 .bar>#bot-judul{display:none}.menonton .h2 .bar{justify-content:flex-end}#bot-tonton{white-space:nowrap}}`;
  return { pasang, TEKNIK };
})();

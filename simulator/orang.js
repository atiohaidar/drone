// Orang, hewan, dan benda garapan. Satu nama global: Orang.
// O = Orang.pasang({scene, cam, paket, tinggi, kelas, halangan, sunDir, jalur, rel, petak, udara, mutu}) -> {perbarui(dt, waktu, mata, drone), atur(udara), ikat(C), mutu(m), buang, jumlah, segitiga()}
// Dua panggilan gambar untuk semuanya: (1) semua badan, (2) semua bayangan kaki.
//   Badan: tiap bentuk dipecah jadi kelompok 64 segitiga di tekstur bentukT, dan tiap instance = satu kelompok milik satu pelaku. Jadi orang, kerbau, motor, dan layang-layang digambar sekaligus,
//   CPU hanya memilih mana yang tampak, rincian mana yang dipakai (3 tingkat), dan di mana letaknya. Langkah kaki, ayunan tangan, bungkuk, dan kibaran dihitung di vertex shader.
//   Bayangan: 8 kapsul (paha, betis, badan, lengan, kepala) digerakkan rumus yang sama lalu dijatuhkan ke tanah searah matahari. Satu bidang per pelaku.
// Depan badan = +z. Arah hadap h: maju = (sin h, cos h) di x,z.
window.Orang = (() => {
const B = BABYLON, KLP = 192, TX = 1024;
const v3 = a => new B.Vector3(a[0], a[1], a[2]), halus = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const bungkus = (r, g, b) => Math.round(r * 255) * 65536 + Math.round(g * 255) * 256 + Math.round(b * 255);
// nomor anggota badan (cara bergerak) dan bahan
const G = { badan: 0, kepala: 1, kaki: 2, tangan: 3, rok: 4, atas: 5, kaki4: 6, leher4: 7, ekor: 8, sayap: 9, roda: 10, kibar: 11, diam: 12, layang: 13, benang: 14, badan4: 15, leherU: 16, kakiU: 17, stang: 18 };
const M = { kulit: 0, baju: 1, celana: 2, kepala: 3, caping: 4, kain: 5, cat: 6, kayu: 7, besi: 8, karet: 9, bulu: 10, halus: 11, plastik: 12, jerami: 13, karung: 14, anyam: 15, sepatu: 16, lampu: 17, batik: 18, benang: 19 };
const C1 = -1, C2 = -2, C3 = -3;                                     // warna diambil dari pelaku, bukan dari bentuk

// ---------- pembuat bentuk ----------
// titik: 16 angka = posisi, anggota*64+bahan | arah, warna | bobot sendi 1, bobot sendi 2, gelap sentuh, sisi | sendi1 y,z, sendi2 y,z
function bentuk(q) {                                                 // q = rincian 0 dekat, 1 sedang, 2 jauh
  const D = [], nol = [0, 0, 0, 0], rc = a => q < 3 ? a[q] : Math.max(1, Math.ceil(a[2] * .6)), rs = a => q < 3 ? a[q] : Math.max(3, a[2] - 1);
  const titik = (p, n, o) => { const w = o.w ? o.w(p) : [0, 0], s = o.sendi || nol; D.push(p[0], p[1], p[2], o.g * 64 + o.m, n[0], n[1], n[2], o.c == null ? C1 : o.c, w[0], w[1], o.ao ? o.ao(p) : 1, o.sisi || 0, s[0], s[1], s[2], s[3]); };
  const tiga = (a, b, c, na, nb, nc, o) => { titik(a, na, o); titik(b, nb, o); titik(c, nc, o); };
  const satu = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, sil = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], kur = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  // pipa: potongan [sepanjang sumbu, jari a, jari b, tengah a, tengah b] dihaluskan. sumbu y: a=x b=z; sumbu z: a=x b=y. o.n dan o.s = banyak cincin dan sisi tiap rincian. o.ubah(p) menggeser titik
  function pipa(K, o) {
    const nr = rc(o.n), ns = rs(o.s), Z = o.sumbu === 'z', P = [], e = o.kotak || 2, t0 = o.dari || 0, ujung = K.length - 1;
    for (let i = 0; i <= nr; i++) { const t = i / nr * ujung, k = Math.min(ujung - 1, t | 0), f = t - k, a = K[Math.max(0, k - 1)], b = K[k], c = K[k + 1], d = K[Math.min(ujung, k + 2)], r = b.map((_, j) => { const m1 = (c[j] - a[j]) / 2, m2 = (d[j] - b[j]) / 2, u = f * f, v = u * f; return o.lurus ? b[j] + (c[j] - b[j]) * f : (2 * v - 3 * u + 1) * b[j] + (v - 2 * u + f) * m1 + (3 * u - 2 * v) * c[j] + (v - u) * m2; }), R = [];
      for (let j = 0; j < ns; j++) { const w = (j + t0) / ns * 6.28319, cs = Math.cos(w), sn = Math.sin(w), l = e === 2 ? 1 : 1 / Math.pow(Math.pow(Math.abs(cs), e) + Math.pow(Math.abs(sn), e), 1 / e); let x = (r[3] || 0) + Math.max(r[1], .001) * cs * l, y = (r[4] || 0) + Math.max(r[2], .001) * sn * l; let p = Z ? [x, y, r[0]] : [x, r[0], y]; if (o.ubah) p = o.ubah(p) || p; R.push(p); } P.push(R); }
    const N = P.map((R, i) => R.map((p, j) => { const a = R[(j + 1) % ns], b = R[(j + ns - 1) % ns], c = P[Math.min(nr, i + 1)][j], d = P[Math.max(0, i - 1)][j]; let n = sil(kur(a, b), kur(c, d)); const T = R.reduce((s, v) => [s[0] + v[0] / ns, s[1] + v[1] / ns, s[2] + v[2] / ns], [0, 0, 0]), k = kur(p, T); if (n[0] * k[0] + n[1] * k[1] + n[2] * k[2] < 0) n = [-n[0], -n[1], -n[2]]; return satu(n); }));
    for (let i = 0; i < nr; i++) for (let j = 0; j < ns; j++) { const k = (j + 1) % ns; tiga(P[i][j], P[i + 1][j], P[i + 1][k], N[i][j], N[i + 1][j], N[i + 1][k], o); tiga(P[i][j], P[i + 1][k], P[i][k], N[i][j], N[i + 1][k], N[i][k], o); }
    if (o.tutup !== false) for (const [i, s] of [[0, 1], [nr, -1]]) { if (o.tutup === 'awal' && i) continue; if (o.tutup === 'akhir' && !i) continue; const R = P[i], c = R.reduce((s, v) => [s[0] + v[0] / ns, s[1] + v[1] / ns, s[2] + v[2] / ns], [0, 0, 0]), S = P[i ? nr - 1 : 1][0], n = Z ? [0, 0, Math.sign(c[2] - S[2]) || 1] : [0, Math.sign(c[1] - S[1]) || 1, 0]; if (Math.hypot(...kur(R[0], c)) < .004) continue; for (let j = 0; j < ns; j++) tiga(R[j], R[(j + 1) % ns], c, n, n, n, o); }
  }
  function batang(a, b, r, o, r2 = r, sisi) { const ns = sisi || [7, 5, 3, 3][q], u = satu(kur(b, a)), t = satu(sil(u, Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), s = sil(u, t), P = [], N = []; for (let j = 0; j < ns; j++) { const w = j / ns * 6.28319, n = [0, 1, 2].map(k => t[k] * Math.cos(w) + s[k] * Math.sin(w)); N.push(n); P.push([a.map((v, k) => v + n[k] * r), b.map((v, k) => v + n[k] * r2)]); }
    for (let j = 0; j < ns; j++) { const k = (j + 1) % ns; tiga(P[j][0], P[j][1], P[k][1], N[j], N[j], N[k], o); tiga(P[j][0], P[k][1], P[k][0], N[j], N[k], N[k], o); } }
  function rantai(T, r, o, r2 = r) { for (let i = 1; i < T.length; i++) batang(T[i - 1], T[i], r + (r2 - r) * (i - 1) / (T.length - 1), o, r + (r2 - r) * i / (T.length - 1)); }
  function bola(c, r, o) { const R = typeof r === 'number' ? [r, r, r] : r; pipa([[-1], [-.92], [-.6], [0], [.6], [.92], [1]].map(([t]) => { const k = Math.sqrt(1 - t * t); return [c[1] + t * R[1], R[0] * k, R[2] * k, c[0], c[2]]; }), { n: [8, 5, 3], s: [10, 7, 5], ...o, tutup: false }); }
  function kotak(c, u, o, miring = 0) { const cs = Math.cos(miring), sn = Math.sin(miring), T = p => [c[0] + p[0], c[1] + p[1] * cs - p[2] * sn, c[2] + p[1] * sn + p[2] * cs], N = n => [n[0], n[1] * cs - n[2] * sn, n[1] * sn + n[2] * cs]; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = (a + 1) % 3, d = (a + 2) % 3, n = [0, 0, 0]; n[a] = s; const v = (i, j) => { const p = [0, 0, 0]; p[a] = s * u[a] / 2; p[b] = i * u[b] / 2; p[d] = j * u[d] / 2; return T(p); }, m = N(n); tiga(v(-1, -1), v(1, -1), v(1, 1), m, m, m, o); tiga(v(-1, -1), v(1, 1), v(-1, 1), m, m, m, o); } }
  function roda(c, R, r, o, jari = 8) { const nu = [18, 12, 8, 6][q], nv = [6, 5, 3, 3][q], P = (i, j) => { const a = i / nu * 6.28319, b = j / nv * 6.28319, k = R + r * Math.cos(b); return [[c[0] + r * 1.1 * Math.sin(b), c[1] + k * Math.sin(a), c[2] + k * Math.cos(a)], [Math.sin(b), Math.cos(b) * Math.sin(a), Math.cos(b) * Math.cos(a)]]; }, s = { ...o, g: G.roda, w: () => [1, 0], sendi: [c[1], c[2], 0, 0] };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1); tiga(a[0], b[0], d[0], a[1], b[1], d[1], s); tiga(a[0], d[0], e[0], a[1], d[1], e[1], s); }
    if (q < 2) for (let i = 0; i < jari; i++) { const a = i / jari * 6.28319; batang(c, [c[0], c[1] + R * Math.sin(a), c[2] + R * Math.cos(a)], o.rj || .006, { ...s, m: M.besi, c: bungkus(.55, .55, .55) }, o.rj || .006, 3); } }
  // kain datar: kisi a..b, fungsi letak(u,v)
  function lembar(nu, nv, f, o) { const n = (u, v) => { const e = .01, a = kur(f(u + e, v), f(u - e, v)), b = kur(f(u, v + e), f(u, v - e)); return satu(sil(a, b)); }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = [i / nu, j / nv], b = [(i + 1) / nu, j / nv], c = [(i + 1) / nu, (j + 1) / nv], d = [i / nu, (j + 1) / nv], T = [a, b, c, a, c, d], ww = o.wuv; for (const t of T) titik(f(...t), n(...t), ww ? { ...o, w: () => ww(...t) } : o); } }
  return { D, q, titik, tiga, pipa, batang, rantai, bola, kotak, roda, lembar };
}

// ---------- badan manusia, tinggi 1,66 m, berdiri tegak dengan tangan lurus ke bawah ----------
const SD = { kaki: [.88, 0, .47, .004], tangan: [1.365, -.008, 1.085, -.012], kepala: [1.43, -.008, 0, 0] };
const cincinBadan = [[1.452, .058, .056, 0, -.012], [1.428, .088, .070, 0, -.010], [1.402, .140, .086, 0, -.006], [1.365, .170, .100, 0, -.002], [1.31, .174, .110, 0, .003], [1.24, .166, .112, 0, .006], [1.13, .152, .104, 0, .006], [1.04, .147, .102, 0, .004], [.95, .168, .122, 0, -.002], [.885, .186, .138, 0, -.006], [.850, .188, .140, 0, -.006]];
const orang = {
  tubuh(b) {
    b.pipa(cincinBadan, { g: G.badan, m: M.baju, kotak: 2.35, n: [16, 8, 4], s: [16, 9, 6], ao: p => .78 + .28 * halus(.13, .19, Math.abs(p[0]) + Math.abs(p[2]) * .5) * 1 });
    b.pipa([[1.0, .138, .098], [.92, .156, .110, 0, -.004], [.86, .158, .112, 0, -.008], [.79, .13, .09, 0, -.004]], { g: G.badan, m: M.celana, c: C2, kotak: 2.3, n: [4, 3, 2], s: [16, 8, 5], ao: () => .75 });
    // leher dan kepala: dahi, pipi, dagu, sedikit hidung
    if (b.q < 3) b.pipa([[1.53, .046, .048, 0, -.012], [1.47, .047, .049, 0, -.012], [1.43, .056, .055, 0, -.014], [1.40, .07, .06, 0, -.014]], { g: G.kepala, m: M.kulit, c: 0, w: p => [halus(1.41, 1.49, p[1]), 0], sendi: SD.kepala, n: [4, 2, 1], s: [12, 7, 5], ao: () => .7, tutup: false });
    b.pipa([[1.447, .020, .018, 0, .052], [1.458, .040, .046, 0, .036], [1.49, .058, .072, 0, .014], [1.53, .068, .086, 0, .004], [1.57, .0735, .093, 0, -.002], [1.61, .0735, .094, 0, -.006], [1.645, .061, .078, 0, -.010], [1.665, .040, .050, 0, -.012], [1.674, .006, .008, 0, -.012]], { g: G.kepala, m: M.kepala, c: 0, w: () => [1, 0], sendi: SD.kepala, n: [14, 8, 4], s: [16, 9, 5], tutup: false,
      ubah: p => { if (b.q > 1 || p[2] < .05) return p; const h = Math.exp(-(((p[0]) / .013) ** 2)) * halus(1.575, 1.525, p[1]) * halus(1.508, 1.522, p[1]) * .019, m = Math.exp(-(((Math.abs(p[0]) - .03) / .016) ** 2) - ((p[1] - 1.563) / .013) ** 2) * .007; return [p[0], p[1], p[2] + h - m]; } });
    if (b.q < 2) for (const s of [-1, 1]) b.bola([s * .075, 1.548, -.008], [.009, .028, .017], { g: G.kepala, m: M.kulit, c: 0, w: () => [1, 0], sendi: SD.kepala, n: [4, 3, 2], s: [6, 5, 4] });
    for (const s of [-1, 1]) {
      const x = s * .172;
      b.pipa([[1.402, .016, .02, x - s * .045, -.008], [1.388, .045, .046, x - s * .022, -.008], [1.35, .058, .060, x - s * .002, -.008], [1.28, .053, .056, x + s * .004, -.010], [1.17, .049, .050, x + s * .006, -.012], [1.085, .044, .046, x + s * .008, -.014], [1.0, .042, .044, x + s * .008, -.008], [.92, .034, .036, x + s * .006, 0], [.862, .027, .025, x + s * .004, .004], [.845, .025, .024, x + s * .004, .004]],
        { g: G.tangan, m: M.baju, sisi: s, w: p => [halus(1.425, 1.33, p[1]), halus(1.13, 1.04, p[1])], sendi: SD.tangan, n: [15, 7, 3], s: [10, 7, 4], ao: p => p[1] < 1.33 && p[0] * s < .15 ? .7 : 1 });
      if (b.q < 3) b.pipa([[.862, .021, .024, x + s * .004, .004], [.82, .017, .034, x + s * .002, .006], [.775, .017, .038, x, .010], [.735, .016, .034, x - s * .004, .014], [.695, .013, .026, x - s * .008, .018], [.675, .006, .012, x - s * .01, .02]], { g: G.tangan, m: M.kulit, c: 0, sisi: s, w: () => [1, 1], sendi: SD.tangan, n: [7, 4, 2], s: [10, 6, 4] });
      if (!b.q) b.pipa([[.815, .010, .011, x - s * .006, .034], [.78, .010, .012, x - s * .010, .050], [.748, .006, .007, x - s * .013, .056]], { g: G.tangan, m: M.kulit, c: 0, sisi: s, w: () => [1, 1], sendi: SD.tangan, n: [3, 2, 1], s: [6, 4, 3] });
      const k = s * .088;
      b.pipa([[.945, .060, .080, k, -.004], [.88, .080, .096, k, -.006], [.80, .083, .096, k, -.004], [.68, .073, .082, k, .002], [.55, .062, .068, k, .006], [.47, .058, .062, k, .008], [.40, .056, .062, k, -.002], [.30, .055, .060, k, -.008], [.19, .049, .050, k, -.006], [.10, .046, .046, k, -.004], [.075, .046, .047, k, -.004]],
        { g: G.kaki, m: M.celana, c: C2, sisi: s, w: p => [halus(.96, .82, p[1]), halus(.54, .40, p[1])], sendi: SD.kaki, n: [15, 8, 4], s: [11, 7, 4], ao: p => p[0] * s < .06 && p[1] > .5 ? .6 : .94 });
      b.pipa([[-.062, .026, .024, k, .036], [-.045, .037, .038, k, .045], [0, .040, .046, k + s * .002, .050], [.06, .043, .036, k + s * .005, .038], [.12, .045, .025, k + s * .008, .027], [.165, .036, .017, k + s * .008, .019], [.182, .016, .010, k + s * .006, .014]], { sumbu: 'z', g: G.kaki, m: M.sepatu, c: 0, sisi: s, w: () => [1, 1], sendi: SD.kaki, n: [9, 5, 2], s: [10, 6, 4], ao: p => .55 + .45 * halus(0, .06, p[1]) });
    }
  },
  rambut(b) { b.pipa([[1.47, .050, .030, 0, -.070], [1.50, .070, .055, 0, -.050], [1.55, .0815, .078, 0, -.026], [1.60, .083, .095, 0, -.014], [1.64, .072, .088, 0, -.012], [1.668, .050, .062, 0, -.014], [1.686, .010, .012, 0, -.014]], { g: G.kepala, m: M.halus, c: bungkus(.075, .062, .055), w: () => [1, 0], sendi: SD.kepala, n: [10, 6, 3], s: [16, 9, 6], tutup: false }); },
  caping(b) { const o = { g: G.kepala, m: M.caping, c: bungkus(.84, .76, .58), w: () => [1, 0], sendi: SD.kepala, tutup: false }, z = -.008; b.pipa([[1.782, .004, .004, 0, z], [1.758, .042, .042, 0, z], [1.70, .125, .125, 0, z], [1.645, .205, .205, 0, z], [1.612, .245, .245, 0, z], [1.606, .247, .247, 0, z]], { ...o, n: [7, 4, 2], s: [24, 12, 7] }); if (b.q < 2) b.pipa([[1.74, .035, .035, 0, z], [1.612, .240, .240, 0, z]], { ...o, n: [2, 1, 1], s: [18, 10, 6], c: bungkus(.42, .33, .2), ao: () => .5 }); },
  helm(b) { const o = { g: G.kepala, m: M.cat, c: C3, w: () => [1, 0], sendi: SD.kepala, tutup: false }; b.pipa([[1.585, .104, .124, 0, -.004], [1.60, .099, .120, 0, -.006], [1.65, .092, .112, 0, -.008], [1.69, .070, .085, 0, -.010], [1.712, .038, .046, 0, -.010], [1.718, .004, .004, 0, -.010]], { ...o, n: [9, 5, 3], s: [18, 10, 6] }); b.lembar(b.q ? 3 : 7, 1, (u, v) => { const a = (u - .5) * 2.2; return [Math.sin(a) * (.095 + v * .02), 1.593 - v * .018, -.004 + Math.cos(a) * (.115 + v * .05)]; }, o); },
  helmMotor(b) { const o = { g: G.kepala, w: () => [1, 0], sendi: SD.kepala, tutup: false }; b.pipa([[1.475, .092, .092, 0, -.022], [1.52, .110, .118, 0, -.012], [1.58, .118, .132, 0, -.008], [1.64, .108, .122, 0, -.010], [1.69, .075, .086, 0, -.012], [1.715, .006, .006, 0, -.012]], { ...o, m: M.cat, c: C3, n: [9, 5, 3], s: [16, 9, 6] }); b.lembar(b.q ? 3 : 7, 2, (u, v) => { const a = (u - .5) * 2.3; return [Math.sin(a) * .121, 1.505 + v * .095, -.006 + Math.cos(a) * (.136 - v * .003)]; }, { ...o, m: M.lampu, c: bungkus(.07, .08, .09) }); },
  topi(b) { const o = { g: G.kepala, m: M.kain, c: C3, w: () => [1, 0], sendi: SD.kepala, tutup: false }; b.pipa([[1.592, .082, .102, 0, -.008], [1.64, .079, .098, 0, -.010], [1.675, .060, .074, 0, -.012], [1.692, .008, .008, 0, -.012]], { ...o, n: [6, 4, 2], s: [16, 9, 6] }); b.lembar(b.q ? 3 : 6, 2, (u, v) => { const a = (u - .5) * 1.9; return [Math.sin(a) * .085, 1.598 - v * v * .016 - Math.abs(u - .5) * .02, .075 + Math.cos(a) * .012 + v * .085 * Math.sqrt(Math.max(.05, 1 - (2 * u - 1) ** 2))]; }, o); },
  kerudung(b) { const o = { g: G.kepala, m: M.kain, c: C3, sendi: SD.kepala, tutup: false }; b.pipa([[1.690, .008, .008, 0, -.012], [1.676, .054, .064, 0, -.012], [1.640, .084, .098, 0, -.014], [1.612, .089, .102, 0, -.014], [1.58, .093, .098, 0, -.028], [1.52, .092, .092, 0, -.034], [1.468, .090, .086, 0, -.018]], { ...o, w: () => [1, 0], n: [9, 6, 3], s: [18, 10, 6], ubah: p => p[1] < 1.606 && p[2] > .045 ? [p[0] * 1.02, p[1], .045 + (p[2] - .045) * .3] : p });
    b.pipa([[1.485, .076, .076, 0, .002], [1.45, .098, .092, 0, .002], [1.39, .152, .118, 0, .004], [1.30, .192, .134, 0, .008], [1.20, .196, .138, 0, .010]], { ...o, w: p => [halus(1.36, 1.47, p[1]), 0], kotak: 2.2, n: [7, 4, 2], s: [18, 10, 6] }); },
  rok(b) { b.pipa([[1.0, .135, .090], [.93, .155, .108, 0, -.004], [.87, .168, .120, 0, -.006], [.80, .178, .134, 0, -.006], [.55, .180, .146, 0, 0], [.30, .172, .154, 0, .004], [.13, .192, .160, 0, .006]], { g: G.rok, m: M.batik, c: C2, kotak: 2.3, sendi: SD.kaki, w: p => [halus(.95, .25, p[1]), 0], tutup: false, n: [12, 7, 3], s: [20, 11, 7], ao: p => .8 + .2 * halus(.1, .6, p[1]) }); },
  pikulan(b) { const o = { g: G.atas, m: M.kayu, c: bungkus(.62, .48, .28) }, x = -.17; b.rantai([[x, 1.42, -.95], [x, 1.455, -.45], [x, 1.465, 0], [x, 1.455, .45], [x, 1.42, .95]], .021, o); for (const z of [-.88, .88]) { for (const [a, c] of [[.17, 0], [-.17, 0], [0, .17], [0, -.17]]) b.batang([x, 1.43, z], [x + a, .62, z + c], .005, { ...o, c: bungkus(.35, .28, .18) }, .005, 3); b.pipa([[.30, .15, .15, x, z], [.36, .19, .19, x, z], [.50, .22, .22, x, z], [.62, .235, .235, x, z]], { g: G.atas, m: M.anyam, c: bungkus(.70, .56, .34), tutup: 'awal', n: [6, 3, 2], s: [16, 9, 6] }); b.bola([x, .62, z], [.21, .11, .21], { g: G.atas, m: M.jerami, c: bungkus(.40, .52, .20) }); } },
  cangkul(b) { const x = .172, o = { g: G.tangan, sisi: 1, w: () => [1, 1], sendi: SD.tangan }; b.batang([x, .98, -.14], [x, -.18, .30], .016, { ...o, m: M.kayu, c: bungkus(.55, .40, .24) }); b.kotak([x, -.17, .20], [.17, .012, .24], { ...o, m: M.besi, c: bungkus(.42, .38, .34) }, -.55); },
  bibit(b) { const x = -.172, o = { g: G.tangan, sisi: -1, w: () => [1, 1], sendi: SD.tangan, m: M.jerami, c: bungkus(.42, .66, .18) }; for (let i = 0; i < [22, 9, 4, 2][b.q]; i++) { const a = i * 2.4, r = .02 + .05 * ((i * .618) % 1); b.batang([x, .74, .02], [x + Math.cos(a) * r, .74 + Math.sin(a) * r, .02 + .20 + .05 * Math.sin(i * 1.7)], [.004, .008, .016, .03][b.q], o, .001, 3); } },
  hp(b) { b.kotak([.176, .73, .045], [.072, .14, .010], { g: G.tangan, sisi: 1, w: () => [1, 1], sendi: SD.tangan, m: M.lampu, c: bungkus(.06, .06, .07) }); },
  gulungan(b) { b.pipa([[.15, .035, .035, .176, .74], [.13, .05, .05, .176, .74], [.21, .05, .05, .176, .74], [.19, .035, .035, .176, .74]].sort((a, b) => a[0] - b[0]).map(r => [r[3] - .05 + (r[0] - .13), r[1], r[2], .02, .74]).map(r => [r[0] - .12, r[1], r[2], r[3] + .15, r[4]]), { sumbu: 'z', g: G.tangan, sisi: 1, w: () => [1, 1], sendi: SD.tangan, m: M.kayu, c: bungkus(.6, .45, .3), n: [3, 2, 1], s: [10, 6, 4] }); }
};

// ---------- hewan berkaki empat ----------
function kaki4(b, S) {
  const c = S.warna == null ? C1 : S.warna;
  b.pipa(S.badan, { sumbu: 'z', g: G.badan4, m: M.bulu, c, n: [16, 9, 5], s: [16, 9, 6], kotak: 2.2, ao: p => .62 + .38 * halus(S.perut, S.perut + S.r * 1.2, p[1]) });
  b.pipa(S.leher, { sumbu: 'z', g: G.leher4, m: M.bulu, c, n: [14, 8, 4], s: [14, 8, 5], sendi: S.sendiLeher, w: p => [halus(S.sendiLeher[1] - S.r * .3, S.sendiLeher[1] + S.r * .7, p[2]), 0] });
  for (const s of [-1, 1]) {
    for (const d of [0, 1]) { const [z, x] = d ? S.kakiDepan : S.kakiBelakang, h = S.pinggul, l = S.lutut, r = S.rk, mz = d ? 0 : -.05 * h; b.pipa([[h + r[0] * 1.1, r[0] * .5, r[0] * 1.2, x * s * .8, z], [h, r[0], r[0] * 1.9, x * s, z], [(h + l) / 2, r[1] * .9, r[1] * 1.45, x * s, z + mz * .5], [l, r[2], r[2] * 1.15, x * s, z + mz], [l * .5, r[3], r[3], x * s, z + mz * .9], [r[3] * 1.4, r[3] * 1.1, r[3] * 1.15, x * s, z + mz * .7], [r[3] * .9, r[3] * 1.3, r[3] * 1.4, x * s, z + mz * .7], [0, r[3] * 1.4, r[3] * 1.6, x * s, z + mz * .6]], { g: G.kaki4, m: M.bulu, c, sisi: s * (d ? 1 : 2), sendi: [h, z, l, z + mz], w: p => [halus(h + r[0] * .3, h - r[0] * .6, p[1]), halus(l + r[2], l - r[2], p[1])], n: [12, 6, 4], s: [10, 6, 4], ao: p => .7 + .3 * halus(0, h * .4, p[1]) }); }
    const o = { g: G.leher4, w: () => [1, 0], sendi: S.sendiLeher }, k = S.telinga; b.pipa([[0, .3, .5], [.3, 1, 1], [.7, .8, .8], [1, .1, .1]].map(([t, a, e]) => [k[1] + S.jatuh * -t * k[3], k[3] * .12 * a, k[3] * .26 * e, s * (k[0] + t * k[3] * .8), k[2] - t * k[3] * .15]), { ...o, m: M.bulu, c, n: [4, 3, 2], s: [7, 5, 3] });
    b.rantai(S.tanduk.map(p => [p[0] * s, p[1], p[2]]), S.tebalTanduk, { ...o, m: M.halus, c: bungkus(.20, .18, .16) }, S.tebalTanduk * .25);
  }
  b.rantai(S.ekor, S.tebalEkor, { g: G.ekor, m: M.bulu, c, sendi: [S.ekor[0][1], S.ekor[0][2], 0, 0], w: p => [Math.min(1, Math.max(0, (S.ekor[0][1] - p[1]) / S.r)), 0] }, S.tebalEkor * .7);
}
const KERBAU = { r: .42, perut: .44, badan: [[-1.10, .05, .09, 0, 1.05], [-1.05, .20, .23, 0, 1.00], [-.90, .31, .36, 0, .96], [-.72, .345, .43, 0, .92], [-.45, .37, .43, 0, .86], [-.05, .43, .47, 0, .82], [.30, .39, .46, 0, .86], [.55, .33, .45, 0, .93], [.75, .27, .37, 0, .98], [.92, .19, .26, 0, .99], [1.02, .10, .15, 0, .99]], leher: [[.60, .21, .32, 0, .98], [.82, .18, .27, 0, 1.01], [1.02, .145, .205, 0, 1.05], [1.14, .150, .165, 0, 1.09], [1.24, .148, .150, 0, 1.07], [1.38, .112, .125, 0, 1.0], [1.50, .092, .100, 0, .93], [1.58, .100, .092, 0, .885], [1.63, .092, .072, 0, .865], [1.66, .045, .04, 0, .86]], sendiLeher: [1.02, .78, 0, 0], kakiDepan: [.56, .165], kakiBelakang: [-.76, .165], pinggul: .74, lutut: .38, rk: [.105, .088, .068, .050], telinga: [.13, 1.08, 1.10, .25], jatuh: .25, tanduk: [[.10, 1.18, 1.15], [.24, 1.20, 1.08], [.38, 1.23, .97], [.46, 1.28, .82], [.45, 1.34, .67], [.38, 1.38, .57]], tebalTanduk: .050, ekor: [[0, 1.12, -1.08], [0, .95, -1.15], [0, .72, -1.16], [0, .48, -1.14]], tebalEkor: .025 };
const KAMBING = { r: .17, perut: .30, badan: [[-.42, .03, .05, 0, .56], [-.39, .085, .10, 0, .545], [-.30, .118, .145, 0, .52], [-.10, .142, .175, 0, .475], [.10, .138, .175, 0, .475], [.24, .108, .155, 0, .505], [.33, .070, .11, 0, .54], [.37, .03, .05, 0, .56]], leher: [[.22, .085, .14, 0, .54], [.32, .068, .110, 0, .62], [.40, .055, .085, 0, .71], [.45, .060, .080, 0, .770], [.50, .060, .074, 0, .765], [.555, .046, .056, 0, .735], [.605, .036, .040, 0, .70], [.632, .020, .02, 0, .685]], sendiLeher: [.55, .25, 0, 0], kakiDepan: [.21, .068], kakiBelakang: [-.29, .072], pinggul: .42, lutut: .23, rk: [.042, .033, .023, .018], telinga: [.05, .79, .455, .14], jatuh: .75, tanduk: [[.025, .83, .47], [.035, .88, .435], [.045, .89, .39], [.05, .875, .36]], tebalTanduk: .014, ekor: [[0, .60, -.41], [0, .65, -.47], [0, .62, -.52]], tebalEkor: .024 };

// ---------- unggas ----------
const PARUH = bungkus(.85, .52, .14);
function unggas(b, S, terbang) {
  const o = { g: G.badan4, m: M.bulu, c: C1 }, lh = { g: G.leherU, m: M.bulu, c: S.wLeher || C1, sendi: [S.leher[0][1], S.leher[0][2], 0, 0], w: p => [halus(S.leher[0][1] - .01, S.leher[0][1] + S.tl * .5, p[1]), 0] };
  b.pipa(S.badan, { sumbu: 'z', ...o, n: [9, 5, 3], s: [11, 7, 5], ao: p => .7 + .3 * halus(S.badan[2][4] - S.badan[2][2], S.badan[2][4], p[1]) });
  if (!terbang) { b.rantai(S.leher, S.rl[0], lh, S.rl[1]); const k = S.kepala, w = () => [1, 0]; b.bola(k, [S.rk * .85, S.rk, S.rk * 1.2], { ...lh, w, n: [6, 4, 2], s: [8, 6, 4] }); b.batang([k[0], k[1] - S.rk * .15, k[2] + S.rk * .8], [k[0], k[1] - S.rk * .5, k[2] + S.rk * .8 + S.paruh], S.rk * .45, { ...lh, w, m: M.halus, c: PARUH }, S.rk * .12, 4);
    if (S.jengger) b.kotak([0, k[1] + S.rk * 1.0, k[2] + S.rk * .2], [.006, S.rk * .8, S.rk * 1.5], { ...lh, w, m: M.halus, c: bungkus(.75, .10, .08) });
    for (const s of [-1, 1]) { b.batang([s * S.xk, S.tk, S.zk], [s * S.xk, 0, S.zk + .01], S.rkaki, { g: G.kakiU, m: M.halus, c: S.wk, sisi: s, sendi: [S.tk, S.zk, 0, 0], w: () => [1, 0] }, S.rkaki, 4); b.batang([s * S.xk, .006, S.zk - .01], [s * S.xk, .004, S.zk + S.tk * .25 + .03], S.rkaki * 1.6, { g: G.kakiU, m: M.halus, c: S.wk, sisi: s, sendi: [S.tk, S.zk, 0, 0], w: () => [1, 0] }, S.rkaki, 3); }
    if (S.ekor) b.lembar(b.q ? 1 : 3, b.q ? 2 : 4, (u, v) => [(u - .5) * .06 * (1.2 - v * .9) + .012 * Math.sin(u * 9), S.ekor[0] + S.ekor[2] * Math.sin(v * 1.9) - v * v * .02, S.ekor[1] - v * S.ekor[3]], { ...o, m: M.halus, c: S.wEkor });
  } else {                                                           // kuntul terbang: leher dilipat, kaki lurus ke belakang, dua sayap berbuku
    b.bola([0, .02, .22], [.028, .032, .045], o); b.batang([0, .015, .25], [0, .0, .37], .010, { ...o, m: M.halus, c: PARUH }, .002, 4); for (const s of [-1, 1]) { b.batang([s * .02, -.01, -.18], [s * .02, -.02, -.46], .005, { ...o, m: M.halus, c: S.wk }, .004, 3);
      b.lembar(b.q ? 3 : 6, 2, (u, v) => { const l = .13 * (1 - .75 * u ** 3) * (u < .06 ? .8 : 1); return [s * (.03 + u * .47), .02, .06 - (v) * l * 1.6 - u * u * .05]; }, { ...o, m: M.plastik, g: G.sayap, sisi: s, wuv: u => [1, halus(.35, .6, u)], sendi: [.02, .03, .02, .23] }); }
  }
}
const BEBEK = { badan: [[-.21, .012, .012, 0, .20], [-.15, .05, .045, 0, .175], [-.05, .078, .075, 0, .165], [.05, .075, .08, 0, .185], [.12, .045, .055, 0, .225], [.15, .02, .03, 0, .25]], leher: [[0, .22, .11], [0, .31, .145], [0, .40, .155]], rl: [.034, .022], tl: .16, kepala: [0, .415, .17], rk: .032, paruh: .055, xk: .035, tk: .11, zk: -.01, rkaki: .007, wk: PARUH };
const AYAM = { badan: [[-.15, .015, .03, 0, .27], [-.10, .05, .06, 0, .245], [-.02, .072, .085, 0, .22], [.05, .067, .082, 0, .222], [.105, .054, .068, 0, .235], [.142, .028, .038, 0, .25], [.155, .004, .005, 0, .252]], leher: [[0, .26, .09], [0, .32, .115], [0, .375, .12]], rl: [.046, .020], tl: .1, kepala: [0, .385, .125], rk: .022, paruh: .026, jengger: 1, xk: .035, tk: .16, zk: 0, rkaki: .0045, wk: bungkus(.78, .62, .25), ekor: [.27, -.11, .15, .17], wEkor: bungkus(.08, .10, .09) };
const KUNTUL = { badan: [[-.27, .012, .015, 0, .40], [-.18, .04, .045, 0, .43], [-.05, .065, .075, 0, .475], [.06, .058, .070, 0, .515], [.13, .028, .035, 0, .55]], leher: [[0, .53, .10], [0, .60, .165], [0, .68, .135], [0, .76, .115], [0, .815, .14]], rl: [.026, .015], tl: .1, kepala: [0, .825, .165], rk: .022, paruh: .10, xk: .025, tk: .42, zk: 0, rkaki: .006, wk: bungkus(.12, .12, .11) };
const KUNTUL_T = { ...KUNTUL, badan: [[-.27, .012, .015, 0, -.01], [-.18, .04, .035, 0, 0], [-.04, .062, .06, 0, 0], [.08, .058, .06, 0, .005], [.18, .035, .04, 0, .015], [.22, .02, .025, 0, .02]] };

// ---------- kendaraan dan benda ----------
const besi = { g: G.diam, m: M.besi, c: bungkus(.30, .30, .31) }, hitam = { g: G.diam, m: M.karet, c: bungkus(.075, .075, .08) }, cat = { g: G.diam, m: M.cat, c: C1 }, bambu = { g: G.diam, m: M.kayu, c: bungkus(.68, .58, .34) };
const benda = {
  motor(b) {
    for (const z of [-.60, .62]) b.roda([0, .285, z], .245, .042, { m: M.karet, c: bungkus(.07, .07, .075), rj: .009 }, 6);
    b.pipa([[-.82, .03, .03, 0, .72], [-.74, .095, .065, 0, .68], [-.45, .125, .105, 0, .62], [-.10, .115, .105, 0, .55], [.10, .085, .085, 0, .47], [.22, .06, .06, 0, .42]], { ...cat, sumbu: 'z', n: [10, 6, 3], s: [12, 8, 5], kotak: 2.6 });      // buntut dan bodi samping
    b.pipa([[-.74, .06, .02, 0, .765], [-.60, .125, .045, 0, .775], [-.20, .125, .05, 0, .765], [.06, .085, .045, 0, .735], [.14, .03, .02, 0, .72]], { ...hitam, sumbu: 'z', n: [8, 5, 3], s: [12, 8, 5], kotak: 3 });
    b.lembar(b.q > 1 ? 2 : 6, b.q > 1 ? 2 : 5, (u, v) => { const a = (u - .5) * 2, w = .19 * (1 - .25 * v * v); return [a * w, .36 + v * .56, .43 + v * -.10 - a * a * .10]; }, cat);                   // tameng kaki
    b.pipa([[.22, .05, .05, 0, .40], [.36, .06, .13, 0, .55], [.46, .06, .06, 0, .72]], { ...cat, sumbu: 'z', n: [4, 3, 2], s: [8, 6, 4] });
    b.kotak([0, .34, .0], [.20, .20, .38], besi); b.rantai([[.13, .30, .12], [.15, .22, -.2], [.16, .30, -.78]], .036, { ...besi, c: bungkus(.5, .5, .5) }, .045);
    for (const s of [-1, 1]) { b.batang([s * .062, .285, .62], [s * .055, .80, .42], .020, besi); b.batang([s * .085, .285, -.60], [s * .10, .62, -.52], .022, besi); b.batang([0, .96, .33], [s * .30, .99, .22], .013, besi); b.batang([s * .27, .985, .235], [s * .37, .99, .185], .020, hitam); if (b.q < 2) { b.batang([s * .20, .985, .25], [s * .24, 1.13, .28], .006, hitam); b.bola([s * .25, 1.16, .28], [.055, .035, .014], hitam); } b.batang([0, .30, .06], [s * .20, .29, .06], .013, hitam); }
    b.bola([0, .93, .38], [.13, .10, .11], cat); b.bola([0, .93, .455], [.085, .058, .05], { g: G.diam, m: M.lampu, c: bungkus(.92, .92, .86) }); b.bola([0, .70, -.83], [.06, .03, .025], { g: G.diam, m: M.lampu, c: bungkus(.70, .06, .05) });
    b.lembar(b.q > 1 ? 3 : 8, 1, (u, v) => { const a = -.5 + u * 2.2; return [(v - .5) * .11, .285 + .315 * Math.sin(a), .62 + .315 * Math.cos(a)]; }, cat); b.lembar(b.q > 1 ? 3 : 6, 1, (u, v) => { const a = 1.2 + u * 1.7; return [(v - .5) * .12, .285 + .325 * Math.sin(a), -.60 + .325 * Math.cos(a)]; }, hitam);
  },
  sepeda(b) {
    for (const z of [-.50, .54]) b.roda([0, .33, z], .315, .017, { m: M.karet, c: bungkus(.08, .08, .08), rj: .003 }, 10); const p = (a, c, r = .015, o = cat) => b.batang(a, c, r, o);
    p([0, .30, 0], [0, .80, -.17]); p([0, .30, 0], [0, .74, .38]); p([0, .72, -.14], [0, .80, .36]); for (const s of [-1, 1]) { p([s * .05, .33, -.50], [0, .72, -.14], .009); p([s * .05, .33, -.50], [0, .30, 0], .010); p([s * .045, .33, .54], [0, .72, .40], .012); p([0, .98, .34], [s * .26, 1.02, .24], .011, besi); p([s * .20, 1.01, .27], [s * .30, 1.03, .20], .016, hitam); p([s * .06, .30, 0], [s * .10, .30 - s * .16, s * .05], .009, besi); }
    p([0, .72, .39], [0, .98, .34], .013, besi); b.pipa([[-.34, .07, .03, 0, .87], [-.24, .085, .035, 0, .88], [-.10, .03, .025, 0, .875], [-.06, .015, .012, 0, .87]], { ...hitam, sumbu: 'z', n: [4, 3, 2], s: [8, 6, 4] }); if (b.q < 2) { b.kotak([0, .70, -.48], [.14, .015, .34], besi); b.kotak([0, .80, .60], [.30, .20, .22], { ...besi, m: M.anyam, c: bungkus(.55, .55, .52) }); }
  },
  traktor(b) {
    for (const x of [-.42, .42]) { b.roda([x, .36, 0], .34, .022, { m: M.besi, c: bungkus(.42, .34, .28), rj: .015 }, 8); b.roda([x * 1.4, .36, 0], .34, .020, { m: M.besi, c: bungkus(.42, .34, .28), rj: .012 }, 8); for (let i = 0; i < 10; i++) { const a = i * .6283; b.batang([x * .96, .36 + .34 * Math.sin(a), .34 * Math.cos(a)], [x * 1.44, .36 + .34 * Math.sin(a), .34 * Math.cos(a)], .014, { g: G.roda, m: M.besi, c: bungkus(.42, .34, .28), w: () => [1, 0], sendi: [.36, 0, 0, 0] }, .014, 3); } }
    b.batang([-.6, .36, 0], [.6, .36, 0], .03, besi); b.kotak([0, .50, .02], [.24, .34, .34], cat); b.kotak([0, .62, .46], [.38, .34, .50], cat); b.kotak([0, .84, .44], [.30, .10, .34], { ...cat, c: bungkus(.20, .20, .20) }); b.pipa([[.22, .17, .17, 0, .60], [.30, .17, .17, 0, .60]].map(r => [r[0], r[1], r[2], r[3], r[4]]), { ...besi, sumbu: 'z', n: [1, 1, 1], s: [14, 8, 5], ubah: p => [p[2] - .02, p[1], .46 + p[0]] }); b.batang([-.12, .9, .55], [-.12, 1.12, .55], .025, besi); b.kotak([0, .40, .60], [.30, .05, .60], besi);
    for (const s of [-1, 1]) { b.rantai([[s * .13, .55, -.10], [s * .20, .78, -.7], [s * .28, .96, -1.35], [s * .30, .98, -1.62]], .018, besi); b.batang([s * .295, .975, -1.5], [s * .30, .98, -1.68], .025, hitam); } b.batang([-.22, .80, -.8], [.22, .80, -.8], .014, besi);
    b.kotak([0, .16, -.62], [.75, .03, .22], { ...besi, c: bungkus(.40, .30, .22) }, .5); b.batang([0, .45, -.15], [0, .18, -.6], .03, besi);
  },
  orangan(b) {                                                       // orang-orangan sawah: palang bambu, kaus tua, kepala jerami bercaping
    b.batang([0, -.1, 0], [0, 1.62, 0], .022, bambu); b.batang([-.72, 1.28, 0], [.72, 1.31, 0], .016, bambu); const kn = { g: G.kibar, m: M.kain, c: C1, tutup: false, w: p => [.35 * halus(1.25, .75, p[1]) + .5 * halus(.35, .7, Math.abs(p[0])) * .5, p[1] * 3], n: [8, 5, 2], s: [14, 9, 5] };
    b.pipa([[1.38, .07, .05], [1.35, .20, .07], [1.2, .23, .10], [1.0, .23, .12], [.78, .27, .15]], kn); for (const s of [-1, 1]) b.pipa([[.14, .10, .11, 0, 1.28], [.40, .095, .10, 0, 1.24], [.62, .11, .13, 0, 1.20]], { ...kn, sumbu: 'z', ubah: p => [p[2] * s, p[1], p[0]] });
    b.bola([0, 1.53, 0], [.105, .125, .105], { ...bambu, m: M.kain, c: bungkus(.80, .72, .55) }); b.pipa([[1.79, .004, .004], [1.70, .14, .14], [1.61, .25, .25]], { ...bambu, m: M.caping, c: bungkus(.70, .58, .38), tutup: false, n: [4, 3, 2], s: [16, 9, 6] });
    if (b.q < 2) for (let i = 0; i < 14; i++) { const s = i & 1 ? 1 : -1, a = i * 1.3; b.batang([s * .60, 1.27, 0], [s * (.76 + .05 * Math.sin(a)), 1.22 + .07 * Math.cos(a), .06 * Math.sin(a * 2)], .005, { ...bambu, m: M.jerami, c: bungkus(.80, .68, .40) }, .002, 3); }
  },
  bendera(b) {                                                       // tali penghalau burung: tiang bambu dan plastik berkibar, sepanjang 12 m searah x
    const n = b.q > 1 ? 4 : 8, T = [], y = t => 1.75 - .34 * (1 - (((t * 2) % 1) * 2 - 1) ** 2); for (let i = 0; i <= n; i++) T.push([-6 + 12 * i / n, y(i / n >= 1 ? .99999 : i / n), 0]); for (const [x, k] of [[-6, .05], [0, -.07], [6, .04]]) b.batang([x, -.1, 0], [x + k, 2.0, k * .6], .019, bambu, .012);
    b.rantai(T, .004, { g: G.diam, m: M.halus, c: bungkus(.55, .6, .62) }); const W = [bungkus(.86, .88, .90), bungkus(.80, .16, .14), bungkus(.90, .92, .93), bungkus(.18, .38, .70), bungkus(.92, .80, .25)];
    for (let i = 0; i < 9; i++) { const x = -5.4 + i * 1.33, h = y((x + 6) / 12), L = .42 + .22 * ((i * .618) % 1), w = .13 + .06 * ((i * .37) % 1); b.lembar(b.q > 1 ? 1 : 2, b.q > 1 ? 2 : 6, (u, v) => [x + (u - .5) * w, h - v * L, 0], { g: G.kibar, m: M.plastik, c: W[i % 5], sendi: [h, 0, 0, 0], wuv: (u, v) => [v, i * 1.7 + u * .8] }); }
  },
  panji(b) { b.batang([0, -.1, 0], [.06, 2.5, .03], .02, bambu, .010); b.lembar(b.q > 1 ? 2 : 8, b.q > 1 ? 1 : 3, (u, v) => [.055 + u * .62, 2.44 - v * .40 * (1 - u * .35), .03], { g: G.kibar, m: M.plastik, c: C1, sendi: [2.4, 0, 0, 0], wuv: (u, v) => [u * .9, 3 + v * .7 + u * 3.5] }); },
  jerami(b) { const r = (p, k) => { const a = Math.atan2(p[2], p[0]), s = 1 + .07 * Math.sin(a * 5 + p[1] * 7) + .05 * Math.sin(a * 11 - p[1] * 13); return [p[0] * s, p[1] + .03 * Math.sin(a * 7), p[2] * s]; }; b.pipa([[1.28, .02, .02], [1.20, .16, .16], [1.0, .42, .40], [.70, .70, .66], [.35, .86, .82], [.05, .90, .86], [-.1, .92, .88]], { g: G.diam, m: M.jerami, c: bungkus(.76, .64, .36), n: [12, 7, 3], s: [22, 12, 7], ubah: r, ao: p => .55 + .45 * halus(0, .5, p[1]) }); b.batang([0, 1.1, 0], [.03, 1.65, .02], .022, bambu); if (b.q < 2) for (let i = 0; i < (b.q ? 14 : 44); i++) { const a = i * 2.4, h = .06 + 1.02 * ((i * .618) % 1), R = .92 * Math.sqrt(Math.max(.03, 1 - (h / 1.32) ** 1.5)); b.batang([Math.cos(a) * R * .93, h, Math.sin(a) * R * .9], [Math.cos(a) * (R + .10), h - .13, Math.sin(a) * (R + .08)], .009, { g: G.diam, m: M.jerami, c: bungkus(.84, .73, .44) }, .001, 3); } },
  karung(b) { [[-.34, .15, .02, .1], [.36, .15, -.05, -.15], [.02, .43, 0, .3]].forEach(([x, y, z, a], i) => b.pipa([[-.42, .10, .04], [-.38, .20, .09], [-.2, .27, .145], [.1, .28, .15], [.32, .23, .11], [.40, .08, .05], [.47, .11, .03]], { sumbu: 'z', g: G.diam, m: M.karung, c: i === 1 ? bungkus(.80, .78, .70) : bungkus(.86, .85, .80), n: [10, 6, 3], s: [12, 8, 5], kotak: 2.6, ubah: p => { const c = Math.cos(a), s = Math.sin(a); return [x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c]; }, ao: p => .6 + .4 * halus(0, .2, p[1]) })); },
  layang(b) { const f = (x, y) => [x, y, -.12 * x * x], o = { g: G.layang, m: M.plastik, c: C1 }, n = b.q > 1 ? 2 : 6; for (const s of [-1, 1]) { b.lembar(n, 3, (u, v) => { const x = s * u * .55; return f(x, .42 * (1 - u) * (1 - v) + (.10 * u) * (1 - v) - (.62 * (1 - u) - .10 * u) * v); }, { ...o, c: s > 0 ? C1 : C2 }); } b.batang([0, .42, .01], [0, -.64, .01], .006, { ...o, m: M.kayu, c: bungkus(.6, .5, .3) }); b.lembar(1, b.q > 1 ? 6 : 16, (u, v) => [(u - .5) * .07 * (1 - v * .4), -.62 - v * 3.2, 0], { ...o, c: C3, wuv: (u, v) => [v, 1] }); },
  benang(b) { const n = b.q ? 14 : 28; b.lembar(1, n, (u, v) => [u * 2 - 1, v, 0], { g: G.benang, m: M.benang, c: bungkus(.86, .87, .88) }); },
  tenggeran(b) { b.kotak([0, .42, 0], [1.6, .05, .42], bambu); for (const x of [-.65, .65]) for (const z of [-.15, .15]) b.batang([x, -.05, z], [x, .42, z], .025, bambu); }
};
// kapsul bayangan: [anggota, x1,y1,z1, x2,y2,z2, jari-jari, opsi]
const kO = s => ({ sendi: SD.kaki, sisi: s }), KAP = {
  orang: h => { const L = []; for (const s of [-1, 1]) { L.push([G.kaki, s * .088, .87, 0, .5, .5, s * .088, .50, .004, .5, .5, .072, SD.kaki, s, [1, 0], [1, 0]], [G.kaki, s * .088, .44, .004, 0, 0, s * .088, .05, .03, 0, 0, .046, SD.kaki, s, [1, 1], [1, 1]]); L.push([G.tangan, s * .19, 1.36, 0, 0, 0, s * .19, .72, 0, 0, 0, .040, SD.tangan, s, [1, 0], [1, 1]]); } L.push([G.badan, 0, .92, 0, 0, 0, 0, 1.33, 0, 0, 0, .135, [0, 0, 0, 0], 0, [0, 0], [0, 0]]); L.push([G.kepala, 0, h > .15 ? 1.64 : 1.56, 0, 0, 0, 0, h > .15 ? 1.66 : 1.60, 0, 0, 0, h, SD.kepala, 0, [1, 0], [1, 0]]); return L; },
  kaki4: S => { const L = []; for (const s of [-1, 1]) for (const d of [0, 1]) { const [z, x] = d ? S.kakiDepan : S.kakiBelakang; L.push([G.kaki4, x * s, S.pinggul, z, 0, 0, x * s, .03, z, 0, 0, S.rk[2] * 1.15, [S.pinggul, z, S.lutut, z], s * (d ? 1 : 2), [1, 0], [1, 1]]); } const m = S.badan, a = m[2], c = m[m.length - 3], h = S.leher; L.push([G.badan4, 0, a[4], a[0] + S.r * .3, 0, 0, 0, c[4], c[0] - S.r * .2, 0, 0, S.r * .98, [0, 0, 0, 0], 0, [0, 0], [0, 0]]); L.push([G.leher4, 0, h[1][4], h[1][0], 0, 0, 0, h[h.length - 2][4], h[h.length - 2][0], 0, 0, S.r * .30, S.sendiLeher, 0, [1, 0], [1, 0]]); return L; },
  unggas: S => { const b = S.badan, r = b[2][1]; return [[G.badan4, 0, b[2][4], b[1][0], 0, 0, 0, b[3][4], b[3][0], 0, 0, r, [0, 0, 0, 0], 0, [0, 0], [0, 0]], [G.badan4, 0, S.leher[0][1], S.leher[0][2], 0, 0, ...S.kepala, 0, 0, .024, [0, 0, 0, 0], 0, [0, 0], [0, 0]], ...[-1, 1].map(s => [G.kakiU, s * S.xk, S.tk, S.zk, 0, 0, s * S.xk, 0, S.zk, 0, 0, .012, [S.tk, S.zk, 0, 0], s, [1, 0], [1, 0]])]; },
  benda: L => L.map(l => [G.diam, l[0], l[1], l[2], 0, 0, l[3], l[4], l[5], 0, 0, l[6], [0, 0, 0, 0], 0, [0, 0], [0, 0]])
};
const KB = { motor: [[0, .28, -.62, 0, .28, -.58, .27], [0, .28, .60, 0, .28, .64, .27], [0, .62, -.65, 0, .6, .1, .14], [0, .4, 0, 0, .9, .40, .13], [-.3, .98, .25, .3, .98, .25, .025]], sepeda: [[0, .33, -.5, 0, .33, -.5, .32], [0, .33, .54, 0, .33, .54, .32], [0, .8, -.15, 0, .78, .36, .02], [0, .3, 0, 0, .86, -.2, .025], [-.26, 1.0, .26, .26, 1.0, .26, .02]], traktor: [[-.5, .36, 0, .5, .36, 0, .33], [0, .55, .3, 0, .6, .6, .22], [.15, .6, -.2, .3, .97, -1.6, .025], [-.15, .6, -.2, -.3, .97, -1.6, .025]], orangan: [[0, 0, 0, 0, 1.4, 0, .03], [-.7, 1.28, 0, .7, 1.28, 0, .08], [0, .85, 0, 0, 1.3, 0, .20], [0, 1.6, 0, 0, 1.62, 0, .22]], bendera: [[-6, 0, 0, -6, 2, 0, .02], [0, 0, 0, 0, 2, 0, .02], [6, 0, 0, 6, 2, 0, .02]], panji: [[0, 0, 0, .05, 2.4, 0, .02], [.1, 2.25, 0, .6, 2.3, 0, .12]], jerami: [[0, .1, 0, 0, .45, 0, .80], [0, .8, 0, 0, .95, 0, .36]], karung: [[-.34, .14, -.25, -.34, .14, .25, .2], [.36, .14, -.25, .36, .14, .25, .2], [0, .4, -.2, 0, .4, .2, .2]], tenggeran: [[-.7, .42, 0, .7, .42, 0, .16]] };

// ---------- semua bentuk ke satu tekstur ----------
let KAMUS = null;
function kamus() {                                                   // { nama: [[kelompok awal, jumlah] x3 rincian] }, bayang: { nama: kelompok awal }
  if (KAMUS) return KAMUS; const L = [], peta = {}, bayang = {}; let n = 0;
  const masuk = (nama, f) => { peta[nama] = [0, 1, 2, 3].map(q => { const b = bentuk(q); f(b); const j = Math.ceil(b.D.length / 16 / KLP), a = new Float32Array(j * KLP * 16); a.set(b.D); const r = [n, j]; L.push(a); n += j; return r; }); };
  for (const k in orang) masuk(k, orang[k]); for (const k in benda) masuk(k, benda[k]); masuk('kerbau', b => kaki4(b, KERBAU)); masuk('kambing', b => kaki4(b, KAMBING)); masuk('bebek', b => unggas(b, BEBEK)); masuk('ayam', b => unggas(b, AYAM)); masuk('kuntul', b => unggas(b, KUNTUL)); masuk('kuntulTerbang', b => unggas(b, KUNTUL_T, true));
  const kap = (nama, K) => { const a = new Float32Array(KLP * 16); K = K.slice(0, 8); for (let i = 0; i < 8; i++) { const k = K[i], o = i * 32; if (!k) { a[o + 4] = a[o + 20] = -1; continue; } for (const e of [0, 1]) { const j = o + e * 16, p = e ? [k[6], k[7], k[8]] : [k[1], k[2], k[3]], w = e ? k[15] : k[14]; a.set([...p, k[0] * 64, k[11], 0, 0, 0, w[0], w[1], 1, k[13], ...k[12]], j); } } bayang[nama] = n++; L.push(a); };
  // kapsul kaki orang: betis memakai titik bawah lutut
  const rapikan = K => K.map(k => k); kap('orang', rapikan(KAP.orang(.115))); kap('orangCaping', KAP.orang(.225)); kap('kerbau', KAP.kaki4(KERBAU)); kap('kambing', KAP.kaki4(KAMBING)); kap('bebek', KAP.unggas(BEBEK)); kap('ayam', KAP.unggas(AYAM)); kap('kuntul', KAP.unggas(KUNTUL)); for (const k in KB) kap(k, KAP.benda(KB[k]));
  const w = TX, h = Math.ceil(n * KLP / (TX / 4)), T = new Float32Array(w * h * 4); let o = 0; for (const a of L) { T.set(a, o); o += a.length; } return KAMUS = { peta, bayang, T, w, h, n };
}

// ---------- shader ----------
const GERAK = `
attribute vec3 position;attribute vec4 o0,o1,o2,o3;
uniform mat4 viewProjection;uniform highp sampler2D bentukT;uniform vec4 jam;
vec4 ambil(int i,int k){return texelFetch(bentukT,ivec2((i&255)*4+k,i>>8),0);}
void putar(inout vec3 p,inout vec3 n,vec2 s,float a){float c=cos(a),d=sin(a);vec2 q=p.yz-s;p.yz=s+vec2(c*q.x+d*q.y,c*q.y-d*q.x);n.yz=vec2(c*n.y+d*n.z,c*n.z-d*n.y);}
void samping(inout vec3 p,inout vec3 n,vec2 s,float a){float c=cos(a),d=sin(a);vec2 q=p.xy-s;p.xy=s+vec2(c*q.x-d*q.y,d*q.x+c*q.y);n.xy=vec2(c*n.x-d*n.y,d*n.x+c*n.y);}
void toleh(inout vec3 p,inout vec3 n,vec2 s,float a){float c=cos(a),d=sin(a);vec2 q=p.xz-s;p.xz=s+vec2(c*q.x+d*q.y,c*q.y-d*q.x);n.xz=vec2(c*n.x+d*n.z,c*n.z-d*n.x);}
// sikap orang: K = pinggul kiri, kanan, lutut kiri, kanan; T = bahu kiri, kanan, siku kiri, kanan; S = bungkuk, buka tangan kiri, kanan, angkat kepala. sisi kiri = +x
void sikap(float s,float f,float b,out vec4 K,out vec4 T,out vec4 S,out float turun){
 float a=sin(jam.x*.9+b*40.),g=sin(jam.x*.43+b*17.);K=vec4(.05+.02*a,-.05,.06,.04);T=vec4(.02+.03*a,.02-.03*a,.22,.18);S=vec4(.03+.015*a,.09,.09,0.);turun=1.;
 if(s<.5){float r=fract(b*7.31);if(r<.18){T=vec4(.16,.20,1.02,.92);S.yz=vec2(-.62,-.56);}else if(r<.34){T=vec4(.42,.34,1.60,1.42);S.yz=vec2(-.80,-.72);}else if(r<.5){T.y=.35+.15*g;T.w=1.5+.3*a;S.z=.15;}else if(r<.62){T=vec4(-.42,-.42,.55,.55);S.yz=vec2(-.18);}K.xy+=vec2(.05,-.05)*sign(g)*smoothstep(0.,.3,abs(g));}
 else if(s<1.5||s>9.5&&s<10.5){float l=s>5.?1.5:1.,u=sin(f),c=cos(f);K=vec4(.05+.44*l*u,.05-.44*l*u,.10+.80*l*pow(max(cos(f+.35),0.),1.4),.10+.80*l*pow(max(-cos(f+.35),0.),1.4));T=vec4(-.42*l*u,.42*l*u,.25+(l-1.)*2.4+.18*max(-u,0.),.25+(l-1.)*2.4+.18*max(u,0.));S.x=.05+.22*(l-1.)+.02*abs(c);}
 else if(s<2.5){float t=jam.x*1.5+b*50.,u=smoothstep(-.2,.8,sin(t)),v=sin(t*.5);K=vec4(.42+.05*v,.12-.05*v,.42,.34);T=vec4(1.35,1.62+.35*u,1.05,.08+.75*u);S=vec4(1.58+.05*u,-.10,.04-.25*u,.55);}
 else if(s<3.5){float t=fract(jam.x*.42+b*9.),u=smoothstep(0.,.45,t)*(1.-smoothstep(.62,.74,t));K=vec4(.34,-.12,.34,.16);T=vec4(mix(.95,2.25,u),mix(.80,2.1,u),mix(.35,.9,u),mix(.55,1.1,u));S=vec4(mix(.95,.18,u),-.28,-.30,.25*(1.-u));}
 else if(s<4.5){float u=sin(f);K=vec4(.05+.36*u,.05-.36*u,.14+.72*pow(max(cos(f+.35),0.),1.4),.14+.72*pow(max(-cos(f+.35),0.),1.4));T=vec4(-.35*u,1.15,.25,1.95);S.x=.10;S.z=.05;}
 else if(s<5.5){K=vec4(1.42,1.42,1.42,1.42);T=vec4(.90,.90,.40,.40);S=vec4(.10,.15,.15,.05);turun=0.;}
 else if(s<6.5){K=vec4(2.10,2.02,2.42,2.38);T=vec4(1.02,.98,.55+.1*a,.60);S=vec4(.55+.03*a,.05,.05,.35);}
 else if(s<7.5){float u=sin(jam.x*2.2+b*30.);T=vec4(1.25+.12*u,1.05-.15*u,.85-.2*u,.95+.25*u);S=vec4(-.06,-.20,-.24,0.);K=vec4(.14,-.12,.05,.05);}
 else if(s<8.5){float u=sin(f);K=vec4(1.18+.40*u,1.18-.40*u,1.30+.52*sin(f-.9),1.30-.52*sin(f-.9));T=vec4(.76,.76,.34,.34);S=vec4(.26,.06,.06,.12);turun=0.;}
 else if(s<9.5){T.y=1.18+.03*a;T.w=1.22;S.z=-.10;}
 else if(s<11.5){T.y=.1;T.w=.35+.25*sin(jam.x*7.+b*9.);S.z=2.62+.28*sin(jam.x*7.+b*9.);}
 else if(s<12.5){float u=sin(f);K=vec4(.10+.30*u,.10-.30*u,.2+.6*pow(max(cos(f+.35),0.),1.4),.2+.6*pow(max(-cos(f+.35),0.),1.4));T=vec4(.72,.72,.42,.42);S.x=.24;}
 else {K=vec4(1.48,1.40,1.42,1.18);T=vec4(.62,.55,.75,.85);S=vec4(.14+.02*a,.02,.02,.0);turun=2.;}
}
// g anggota, w bobot sendi, q sendi. p dan n diubah ke letak bergerak di kerangka pelaku (belum diputar menurut arah hadap)
void gerak(int g,vec4 w,vec4 q,inout vec3 p,inout vec3 n){
 float s=o1.w,f=o1.z,b=fract(o2.z);
 if(g<6){vec4 K,T,S;float tr;sikap(s,f,b,K,T,S,tr);float kiri=step(0.,w.w),a1=1.,a2=1.;
  if(g==2){putar(p,n,q.zw,-mix(K.w,K.z,kiri)*w.y);putar(p,n,q.xy,mix(K.y,K.x,kiri)*w.x);}
  else if(g==4){float u=smoothstep(-.11,.11,p.x),h=mix(K.y,K.x,u),l=mix(K.w,K.z,u);float r=smoothstep(.62,.30,p.y);putar(p,n,vec2(.47,0.),-l*r*.8);putar(p,n,q.xy,h*mix(w.x,1.,step(1.,abs(h))));}
  else{
   if(g==3){putar(p,n,q.zw,mix(T.w,T.z,kiri)*w.y);float bk=mix(S.z,S.y,kiri);toleh(p,n,vec2(.172*w.w,q.w),min(bk,0.)*1.6*w.w*w.y);samping(p,n,vec2(.172*w.w,q.x),max(bk,.05)*w.w*w.x);putar(p,n,q.xy,mix(T.y,T.x,kiri)*w.x);}
   else if(g==1){putar(p,n,q.xy,(o2.y+S.w)*w.x);toleh(p,n,vec2(0.,q.y),o2.x*w.x);}
   else if(g==0){a1=smoothstep(.89,1.05,p.y);a2=smoothstep(1.04,1.28,p.y);}
   else{float u=sin(f*2.+p.z*1.5);p.y+=.025*u*abs(p.z);}
   putar(p,n,vec2(1.13,0.),-S.x*.38*a2);putar(p,n,vec2(.93,-.01),-S.x*.62*a1);
   if(g==3||g==5||g==1||a2>.5)toleh(p,n,vec2(0.),(s>.5&&s<1.6)?.10*sin(f):0.);
  }
  if(tr>.5&&tr<1.5){float e=max(.41*cos(K.x)+.47*cos(K.x-K.z),.41*cos(K.y)+.47*cos(K.y-K.w));p.y-=.88-e;if(S.x>.8)p.z-=.16;}
  if(tr>1.5)p.y-=.36;
 }
 else if(g==6){float d=abs(w.w)>1.5?0.:1.,k=sign(w.w)*(d>.5?1.:-1.),u=f+(k>0.?0.:3.14159)+(d>.5?0.:.6);float j=s>30.5?1.:0.;putar(p,n,q.zw,(d>.5?-1.:1.)*j*.75*pow(max(cos(u+.4),0.),1.5)*w.y);putar(p,n,q.xy,j*.34*sin(u)*w.x);}
 else if(g==7){float m=s>30.5?.04*sin(f*2.):-(.55+.45*smoothstep(-.3,.3,sin(jam.x*.21+b*33.)))*o2.y+.03*sin(jam.x*3.+b*9.);putar(p,n,q.xy,m*w.x);toleh(p,n,vec2(0.,q.y),(o2.x+.25*sin(jam.x*.33+b*21.))*w.x);}
 else if(g==8){samping(p,n,vec2(0.,q.x),(.35*sin(jam.x*1.9+b*30.)*(.4+.6*sin(jam.x*.37+b*11.)))*w.x);}
 else if(g==9){float u=sin(f);samping(p,n,vec2(.23*w.w,q.x),w.w*(.15-.45*cos(f))*w.y);samping(p,n,vec2(.03*w.w,q.x),w.w*(.18+.62*u)*w.x);p.y-=.03*u;}
 else if(g==10){putar(p,n,q.xy,f*w.x);}
 else if(g==11){float t=jam.x*5.5+b*30.+w.y,k=.6+.4*sin(jam.x*.8+b*9.);float a=w.x;p.z+=a*(.22*k+.07*sin(t-a*4.))*1.2;p.x+=a*.05*sin(t*.73-a*3.);p.y+=a*a*.10*k;n=normalize(n+vec3(.35*cos(t*.73-a*3.),0.,.55*cos(t-a*4.)*a));}
 else if(g==13){float t=jam.x*2.6+b*20.;if(w.y>.5){p.x+=w.x*.55*sin(t-w.x*6.);p.z+=-w.x*1.3+w.x*.3*sin(t*.8-w.x*5.);}samping(p,n,vec2(0.),.28*sin(jam.x*1.3+b*9.)+.12*sin(t));putar(p,n,vec2(0.),-.75);}
 else if(g==16){float m=s>20.5?.02:0.;p.z+=w.x*m*sin(f*2.);float k=s<20.5?smoothstep(.55,.8,sin(jam.x*1.1+b*37.))*o2.y:0.;putar(p,n,q.xy,-k*w.x*(1.9+.25*sin(jam.x*9.)));}
 else if(g==17){putar(p,n,q.xy,(s>20.5&&s<21.5)?.55*sin(f+(w.w>0.?0.:3.14159)):0.);}
 if(g==15&&s>20.5&&s<21.5)samping(p,n,vec2(0.),.07*sin(f));
}
`;
const VS = u => `precision highp float;precision highp int;
${GERAK}${u.seragam}${u.udara}${u.cahaya}
uniform vec4 lihat;varying vec3 vP,vN,vL,vK;varying vec4 vC,vD,vE;
vec3 buka(float c){return vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.;}
void main(){int i=int(o1.x+.5)*${KLP}+int(position.x+.5);vec4 a=ambil(i,0),b=ambil(i,1);float gm=a.w;int g=int(gm/64.+.001);float m=gm-float(g)*64.;vec3 p=a.xyz,n=b.xyz;
 vec4 w=ambil(i,2);if(w.z<.001){gl_Position=vec4(0.,0.,-2.,1.);vP=vN=vL=vK=vec3(0.);vC=vD=vE=vec4(0.);return;}
 if(dot(n,n)<.01)n=vec3(0.,0.,1.);vec4 q=ambil(i,3);vec3 l=p;float bn=fract(o2.z),c=cos(o0.w),d=sin(o0.w);
 if(g==14){vec3 e=o3.xyz,r=o0.xyz+e*p.y;r.y-=length(e.xz)*.055*4.*p.y*(1.-p.y);r.xz+=vec2(e.z,-e.x)*.012*sin(p.y*5.+jam.x*.7);vec3 v=r-eye,s=normalize(cross(e,v));float t=length(v);p=r+s*p.x*max(.0011,t*lihat.x*.42);n=normalize(-v);vP=p;}
 else{
  float gd=(fract(bn*13.7)-.5);if(g<6){float z=1.+gd*.16+.05*step(.5,fract(bn*3.1));if(g==0||g==4)p.xz*=z;else if(g==2||g==3)p.z*=1.+gd*.12;}
  gerak(g,w,q,p,n);
  p*=o1.y;p=vec3(p.x*c+p.z*d,p.y,p.z*c-p.x*d)+o0.xyz;n=vec3(n.x*c+n.z*d,n.y,n.z*c-n.x*d);
  float t=length(p-eye);p+=n*min(t*lihat.x*.16,.03);vP=p;
 }
 vN=n;vL=l;
 vec3 kl=mix(vec3(.74,.56,.44),vec3(.56,.40,.30),fract(bn*5.3));float col=b.w;vec3 c1=buka(o3.x),c2=buka(o3.y),c3=buka(o3.z);vC=vec4(col<-2.5?c3:col<-1.5?c2:col<-.5?c1:col<.5&&g<6?kl:buka(col),m);if(g<6&&m==${M.kepala}.)vC.rgb=kl;
 float k=o3.w;vD=vec4(mod(k,8.),mod(floor(k/8.),8.),floor(k/64.),bn);
 // gelap sentuh dan caping yang menaungi wajah
 vec3 kp=g<6?vec3(0.,1.,0.):vec3(0.);float t2=caTeduh(vP,n*.6),bk=caBuka(vP);vE=vec4(t2,bk*w.z,o2.w,g==3?2.:g<6?1.:0.);vK=kl;
 // badan menaungi kaki dan lengan: sinar dari titik ini ke matahari melewati sumbu badan
 if(g<5&&g!=1){vec4 KK,TT,SS;float tr;sikap(o1.w,o1.z,bn,KK,TT,SS,tr);vec3 s=CA_MATAHARI;float ln=SS.x;vec3 pu=vec3(sin(o0.w)*sin(ln*.8),cos(ln*.8),cos(o0.w)*sin(ln*.8)),pt=o0.xyz+vec3(0.,(.92-(tr>1.5?.36:0.))*o1.y,0.)+pu*.22*o1.y;vec3 r=pt-vP;float tt=dot(r,s);float jr=length(r-s*tt-pu*clamp(dot(r-s*tt,pu),-.2,.2));if(g!=0)vE.x*=mix(1.,smoothstep(.07,.17,jr),smoothstep(.04,.16,tt));}
 gl_Position=viewProjection*vec4(vP,1.);}`;
const FS = u => `precision highp float;precision highp int;
${u.seragam}${u.udara}${u.cahaya}
varying vec3 vP,vN,vL,vK;varying vec4 vC,vD,vE;uniform vec4 lihat;
float ac(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float hl(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ac(i),ac(i+vec2(1.,0.)),f.x),mix(ac(i+vec2(0.,1.)),ac(i+vec2(1.,1.)),f.x),f.y);}
float lipat(int m,vec3 L,float bn){
 if(m==1||m==2){float a=m==1?abs(L.x)*9.+L.z*5.:atan(L.z,abs(L.x)-.088)*1.4,s1=m==1?exp(-pow((L.y-1.08)/.10,2.))+.8*exp(-pow((L.y-.95)/.09,2.))+.7*smoothstep(1.2,1.4,L.y)*step(.1,abs(L.x)):exp(-pow((L.y-.48)/.09,2.))+.9*exp(-pow((L.y-.86)/.10,2.))+.9*smoothstep(.22,.09,L.y);
  float g1=1.-abs(2.*hl(vec2(a*.75+L.y*(m==1?5.:2.5),L.y*(m==1?15.:11.)-a*.55)+bn*30.)-1.),g2=1.-abs(2.*hl(vec2(a*1.5-L.y*7.,L.y*30.+a)+bn*70.)-1.);return smoothstep(0.,1.,g1)*(.45+.6*s1)+smoothstep(0.,1.,g2)*(.08+.35*s1);}
 if(m==10)return hl(L.zy*vec2(16.,34.)+L.x*20.)*.6+.4*hl(L.zy*90.+L.x*60.);
 if(m==12)return hl(L.xy*22.+bn*9.);
 if(m==14)return hl(L.xz*9.)+.5*hl(L.xz*23.);
 float a=atan(L.z,L.x);if(m==5)return sin(a*9.+L.y*30.+4.*hl(vec2(a*2.,L.y*8.)+bn*20.))*.6+hl(vec2(a*5.,L.y*22.));
 if(m==18)return sin(a*7.+2.5*hl(vec2(a*2.,L.y*4.)+bn*20.))*smoothstep(1.0,.3,L.y)*1.3+hl(vec2(a*4.,L.y*9.));
 return hl(vec2(a*30.,L.y*7.));}
void main(){
 if(vE.z<.999&&ac(gl_FragCoord.xy)>vE.z)discard;
 vec3 v=eye-vP;float jr=length(v);v/=jr;vec3 n=normalize(vN);if(dot(n,v)<0.)n=-n;int m=int(vC.a+.5);vec3 w=vC.rgb,L=vL;float t=vE.x,l=vE.y,kil=0.,ks=.7,dk=1.-smoothstep(14.,42.,jr),tembus=0.,h=0.,kh=0.;float bn=vD.w;vec3 kd=floor(vD.xyz+.5);float jb=step(16.,kd.z);kd.z=mod(kd.z,16.);
 if(m==1||m==2){                                                  // baju dan celana. Lewat batas lengan atau kaki celana = kulit
  float bt=m==1?(kd.x<.5?1.20:kd.x<1.5?1.10:.86):(kd.y<.5?.50:kd.y<1.5?.36:kd.y<2.5?.62:.0);bool kulit=L.y<bt&&(m==2||vE.w>1.5);
  if(kulit){w=vK;if(m==2){float lp=smoothstep(.34,.10,L.y+.09*hl(L.xz*30.+bn*9.));w=mix(w,vec3(.42,.35,.26),lp*step(4.,kd.z));}ks=.55;}
  else{float po=mod(kd.z,4.);vec3 w0=w;float r=kd.z>=8.?1.:0.;
   if(m==1&&r<.5){if(po>.5&&po<1.5)w=mix(w,w*.35+.5,step(.62,fract(L.y*13.)));else if(po>1.5&&po<2.5){float a=smoothstep(.55,.62,fract(L.y*15.)),b=smoothstep(.55,.62,fract((L.x+L.z)*15.));w*=1.-.32*(a+b)*mix(.6,1.,dk);}else if(po>2.5){w=mix(w,vec3(.86,.84,.78),smoothstep(.60,.66,hl(L.xy*42.+bn*50.))*.75);}}
   if(r>.5&&m==1&&vE.w<1.5&&L.y<1.405){vec3 ro=bn>.45?vec3(.94,.36,.07):vec3(.70,.86,.12);w=ro;if(L.y<1.40&&(abs(L.y-1.05)<.026||abs(L.y-1.17)<.026||abs(abs(L.x)-.085)<.020&&L.y>1.17)){w=vec3(.80,.82,.80);kil=.5;}if(L.z>0.&&abs(L.x)<.007)w*=.45;}
   // lipatan kain: garis miring yang rapat di sendi dan pinggang
   w*=.90+.16*hl(L.xy*21.+bn*11.);kh=.0068;
   if(m==2){w*=1.-.35*smoothstep(.3,.05,L.y);if(kd.z>=4.&&kd.z<8.)w=mix(w,vec3(.42,.35,.26),smoothstep(.62,.30,L.y+.2*hl(L.xy*18.+bn*5.))*.65);}}
 }else if(m==0){ks=.5;}
 else if(m==3){vec3 q=vec3(abs(L.x),L.y-1.555,L.z);ks=.5;float rb=smoothstep(.004,-.006,L.z-.012-.9*max(L.y-1.60,0.)*0.+.55*smoothstep(1.60,1.50,L.y)*.10-.10*smoothstep(1.595,1.65,L.y));float al=smoothstep(.006,.002,abs(q.y-.034))*smoothstep(.052,.044,q.x)*smoothstep(.010,.016,q.x)*step(.03,L.z),mt=smoothstep(1.,.55,length(vec2((q.x-.030)/.0165,(q.y-.010)/.0075)))*step(.03,L.z),bb=smoothstep(1.,.4,length(vec2(q.x/.026,(q.y+.064)/.0065)))*step(.04,L.z);
  w=mix(w,vec3(.10,.075,.06),max(rb*(1.-jb),al*.5));w=mix(w,vec3(.13,.09,.075),mt*.7);w=mix(w,w*vec3(.86,.60,.56),bb*.8);w*=1.-.16*smoothstep(1.49,1.455,L.y);}
 else if(m==4){float a=atan(L.z+.008,L.x),r=length(L.xz);w*=.84+.07*sin(a*64.)*dk+.07*sin(r*430.)*dk+.05*sin(r*95.)+.14*hl(vec2(a*6.,r*20.)+bn*9.);w*=mix(1.,.72,smoothstep(.235,.243,r));tembus=.12;}
 else if(m==5){float a=atan(L.z,L.x);kh=.006;w*=.92+.14*hl(L.xy*17.);}
 else if(m==18){float a=atan(L.z,L.x);float po=mod(floor(bn*37.),4.);if(po<1.5){vec2 q=vec2(a*4.,L.y*17.);q=fract(q+vec2(.5*mod(floor(q.y),2.),0.))-.5;float d=length(q);w=mix(w,mix(vec3(.80,.66,.42),w*.4,step(d,.14)),smoothstep(.05,.0,abs(d-.27))*.85*dk+step(d,.14)*dk*.8);w*=.95;}else if(po<2.5){float s1=smoothstep(.40,.46,abs(fract(L.y*7.)-.5)),s2=smoothstep(.40,.46,abs(fract(a*3.2)-.5));w=mix(w,w*.45+.32,.55*s1);w=mix(w,w*.45+.32,.55*s2);}
  kh=.009;w*=1.-.2*smoothstep(.35,.12,L.y);}
 else if(m==6){kil=.9;ks=.18;w*=1.-.35*smoothstep(.45,.1,L.y)*hl(L.xz*9.+L.y*7.)*(1.-vE.w);}
 else if(m==7){w*=.78+.34*hl(vec2((L.x+L.z)*60.,L.y*5.));w*=1.-.35*smoothstep(.04,.0,abs(fract(L.y*3.1)-.5))*dk;}
 else if(m==8){kil=.35;ks=.45;w=mix(w,vec3(.36,.24,.15),.45*smoothstep(.45,.75,hl(L.yz*14.+L.x*9.)));}
 else if(m==9){ks=.6;kil=.10;}
 else if(m==10){float r=hl(L.zy*vec2(16.,34.)+L.x*20.)*.6+.4*hl(L.zy*90.+L.x*60.),bc=hl(L.zy*7.+bn*40.+L.x*4.);w*=.90+.20*r*mix(.5,1.,dk);if(vC.r<.9&&kd.z>.5)w=mix(w,buka2(kd.x),smoothstep(.52,.58,bc));kh=.0028;w=mix(w,vec3(.36,.31,.24),.45*smoothstep(.5,.0,L.y)*hl(L.zy*6.)*step(.5,kd.y));ks=.6;kil=.06;}
 else if(m==11){ks=.35;kil=.18;}
 else if(m==12){tembus=.55;kil=.4;ks=.3;kh=.012;}
 else if(m==13){float a=atan(L.z,L.x);w*=.62+.62*hl(vec2(a*26.,L.y*9.+a*3.));kh=.02;}
 else if(m==14){w*=.93+.07*sin(L.z*260.)*sin(L.x*260.)*dk;kh=.02;w=mix(w,vec3(.20,.42,.30),step(abs(L.z),.12)*step(.62,hl(L.xz*vec2(16.,30.)))*.5);w*=1.-.25*smoothstep(.15,.0,L.y);}
 else if(m==15){float a=atan(fract(L.z)-.5,L.x);w*=.70+.30*sin(L.x*120.+L.z*120.)*sin(L.y*120.)*dk;}
 else if(m==16){bool ny=mod(floor(kd.z/4.),2.)>.5;w=ny?mix(vK,vec3(.42,.35,.26),.65):(L.y>.036&&kd.y<2.5&&kd.z<8.&&L.z>-.04?vK:mix(vec3(.10,.09,.085),vec3(.30,.24,.18),.45*step(8.,kd.z)));}
 else if(m==17){kil=1.6;ks=.05;}
 // lipatan jadi kemiringan permukaan, hanya di dekat mata
 if(kh>0.&&dk>.01){h=lipat(m,L,bn);vec3 lx=dFdx(L),ly=dFdy(L);float hx=lipat(m,L+lx,bn)-h,hy=lipat(m,L+ly,bn)-h;vec3 X=dFdx(vP),Y=dFdy(vP),r1=cross(Y,n),r2=cross(n,X);float D=dot(X,r1);vec3 gr=(hx*r1+hy*r2)*sign(D);vec3 n2=normalize(abs(D)*n-gr*kh*dk);n=mix(n,n2,step(1e-14,abs(D)));w*=1.-.16*dk*(1.-smoothstep(.0,.45,h));}
 if(m==19){gl_FragColor=vec4(mix(vec3(.80,.81,.82),kabut,.45+.5*smoothstep(12.,90.,jr)),1.);return;}
 vec3 T=caTerang(n,t,l);
 if(m==0||m==3)T+=vec3(.055,.018,.008)*t*max(0.,1.-abs(dot(n,CA_MATAHARI)));                              // kulit: cahaya merembes tipis di batas teduh
 if(tembus>0.)T+=caTerang(-n,t,l)*tembus;
 vec3 c=caPasang(w,T);vec3 r=reflect(-v,n);float fr=pow(1.-max(dot(n,v),0.),5.);
 if(kil>0.){c=mix(c,pantulLangit(r,ks),clamp((.04+.5*fr)*kil,0.,.8)*(.4+.6*l));vec3 hv=normalize(v+CA_MATAHARI);float e=mix(12.,240.,(1.-ks)*(1.-ks));c+=vec3(1.,.96,.88)*pow(max(dot(n,hv),0.),e)*kil*t*.55;}
 else if(m==0||m==3){vec3 hv=normalize(v+CA_MATAHARI);c+=vec3(1.,.95,.88)*pow(max(dot(n,hv),0.),22.)*t*.09;}
 c+=pantulLangit(r,1.)*fr*.10*l*(1.-kil*.5);
 gl_FragColor=vec4(udara(clamp(c,0.,1.),vP),1.);}`.replace('void main(){', 'vec3 buka2(float k){return k<.5?vec3(.90,.87,.80):k<1.5?vec3(.12,.10,.09):k<2.5?vec3(.40,.25,.14):vec3(.62,.44,.26);}\nvoid main(){');
// bayangan: 8 kapsul dijatuhkan ke bidang tanah, dihitung di vertex, jaraknya di fragment. o3 = kemiringan tanah x,z, tinggi pelaku di atas tanah, kuat
const VSB = u => `precision highp float;precision highp int;
${GERAK}${u.seragam}${u.cahaya}
varying vec2 vU;varying vec3 vP;varying vec4 k0,k1,k2,k3,k4,k5,k6,k7;varying vec4 vA,vB,vF;
void main(){vec4 K[8];float R[8];vec3 s=CA_MATAHARI;float c=cos(o0.w),d=sin(o0.w),sd=max(length(s.xz),.001);vec2 a=s.xz/sd,b=vec2(-a.y,a.x);vec2 lo=vec2(1e5),hi=vec2(-1e5);float sy=s.y,pb=1./max(sy-dot(o3.xy,s.xz),.12);
 int o=int(o1.x+.5)*${KLP};
 for(int i=0;i<8;i++){vec4 r=ambil(o+i*2,1);R[i]=r.x*o1.y;if(r.x<0.){K[i]=vec4(0.);R[i]=-1.;continue;}vec4 h;for(int e=0;e<2;e++){int j=o+i*2+e;vec4 p4=ambil(j,0);vec3 p=p4.xyz,n=vec3(0.);gerak(int(p4.w/64.+.001),ambil(j,2),ambil(j,3),p,n);p*=o1.y;p=vec3(p.x*c+p.z*d,p.y+o3.z,p.z*c-p.x*d);float t=max(p.y-dot(o3.xy,p.xz),0.)*pb;vec2 q=p.xz-s.xz*t;q=vec2(dot(q,a)*sy,dot(q,b));lo=min(lo,q-R[i]);hi=max(hi,q+R[i]);if(e==0)h.xy=q;else h.zw=q;}K[i]=h;}
 lo-=.16;hi+=.16;vec2 ls=length(o3.xy)>9.?vec2(0.):vec2(0.);vec2 q=mix(lo,hi,position.xy);vU=q;vec2 x=a*(q.x/sy)+b*q.y;vec3 g=o0.xyz-vec3(0.,o3.z,0.);vP=g+vec3(x.x,dot(o3.xy,x)+.035,x.y);
 k0=K[0];k1=K[1];k2=K[2];k3=K[3];k4=K[4];k5=K[5];k6=K[6];k7=K[7];vA=vec4(R[0],R[1],R[2],R[3]);vB=vec4(R[4],R[5],R[6],R[7]);vF=vec4(caTeduh(g+vec3(0.,.35,0.),vec3(0.,1.,0.)),caBuka(g),o3.w*o2.w,sy);
 gl_Position=viewProjection*vec4(vP,1.);gl_Position.z-=min(.10,.004*length(vP-eye)+.02)*${'.32'}/max(gl_Position.w,.2);}`;
const FSB = u => `precision highp float;
${u.seragam}${u.cahaya}
varying vec2 vU;varying vec3 vP;varying vec4 k0,k1,k2,k3,k4,k5,k6,k7;varying vec4 vA,vB,vF;
float kp(vec4 k,float r){if(r<0.)return 1.;vec2 e=k.zw-k.xy,p=vU-k.xy;float t=clamp(dot(p,e)/max(dot(e,e),1e-6),0.,1.),d=length(p-e*t)-r,s=.012+.018*length(vU);return smoothstep(-s,s,d);}
void main(){float a=kp(k0,vA.x)*kp(k1,vA.y)*kp(k2,vA.z)*kp(k3,vA.w)*kp(k4,vB.x)*kp(k5,vB.y)*kp(k6,vB.z)*kp(k7,vB.w);a=(1.-a)*vF.z*.9;
 vec2 q=vec2(vU.x/vF.w,vU.y);float ks=exp(-dot(q,q)*9.)*.30*vF.z;                                         // gelap sentuh di kaki
 vec3 n=vec3(0.,1.,0.),A=caTerang(n,vF.x,vF.y),D=caTerang(n,0.,vF.y);vec3 f=mix(vec3(1.),D/A,a)*(1.-ks);f=mix(vec3(1.),f,exp(-length(vP-eye)*(haze+fogD)*1.6));gl_FragColor=vec4(f,1.);}`;

// ---------- warna pakaian ----------
const W = a => a.map(c => bungkus(...c)), BAJU = W([[.78, .77, .73], [.33, .42, .58], [.62, .25, .22], [.30, .47, .41], [.78, .63, .34], [.48, .49, .50], [.27, .30, .37], [.68, .47, .37], [.45, .57, .67], [.55, .34, .44], [.53, .52, .38], [.84, .82, .78]]), CELANA = W([[.23, .26, .33], [.36, .32, .27], [.42, .41, .38], [.19, .19, .20], [.35, .41, .50], [.47, .40, .31]]), KAIN = W([[.47, .29, .21], [.33, .30, .42], [.29, .39, .35], [.52, .41, .26], [.55, .31, .33]]), JILBAB = W([[.82, .76, .68], [.38, .43, .54], [.60, .37, .40], [.29, .30, .32], [.46, .56, .46], [.76, .52, .50]]), HELM = W([[.93, .78, .10], [.90, .90, .88], [.90, .78, .12], [.16, .36, .70], [.86, .32, .10]]), CAT = W([[.62, .07, .06], [.08, .09, .11], [.10, .22, .52], [.80, .80, .80], [.12, .34, .30], [.82, .36, .06]]);

function pasang({ scene, cam, paket, tinggi, kelas = () => 0, halangan = () => -1e9, sunDir, udara, petak, mutu = 1, bibit = 7, manusia = false }) {
  // manusia = false: tidak ada sosok orang, juga yang butuh orang (pengendara, motor berjalan, bajak berjalan, layang-layang, orang-orangan sawah). Hewan dan benda tetap ada
  const ORANG_SAJA = o => o.laku === 3 || (o.b || []).some(n => n === 'tubuh' || n === 'orangan' || n === 'layang' || n === 'benang' || n === 'traktor');
  const engine = scene.getEngine(), KM = kamus(), Ta = window.Tanah, SER = Ta && Ta.GLSL_SERAGAM || 'uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n';
  const u = { seragam: SER, udara: Ta ? Ta.GLSL_UDARA : 'vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}vec3 pantulLangit(vec3 r,float k){return kabut;}', cahaya: window.Cahaya ? Cahaya.GLSL_INTI : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}\n#define CA_MATAHARI sunDir\nvec3 caTerang(vec3 n,float t,float l){return vec3(max(dot(n,sunDir),0.)*t+.4*l);}vec3 caPasang(vec3 w,vec3 L){return w*L;}' };
  const S = B.Effect.ShadersStore; S.orangVertexShader = VS(u); S.orangFragmentShader = FS(u); S.orangBayangVertexShader = VSB(u); S.orangBayangFragmentShader = FSB(u);
  const K = B.Constants, bentukT = new B.RawTexture(KM.T, KM.w, KM.h, K.TEXTUREFORMAT_RGBA, scene, false, false, K.TEXTURE_NEAREST_SAMPLINGMODE, K.TEXTURETYPE_FLOAT);
  const eye = new B.Vector3(), sun = v3(sunDir || paket.matahari).normalize(), kabut = v3([.78, .81, .84]), jam = new B.Vector4(), lihat = new B.Vector4(.00092, 0, 0, 0);
  const opsi = { attributes: ['position', 'o0', 'o1', 'o2', 'o3'], uniforms: ['viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah', 'jam', 'lihat'], samplers: ['bentukT'], defines: [] };
  const bahan = new B.ShaderMaterial('orang', scene, { vertex: 'orang', fragment: 'orang' }, { ...opsi }), bahanB = new B.ShaderMaterial('orangBayang', scene, { vertex: 'orangBayang', fragment: 'orangBayang' }, { ...opsi, needAlphaBlending: true }); bahanB.alphaMode = K.ALPHA_MULTIPLY; bahanB.disableDepthWrite = true;
  for (const b of [bahan, bahanB]) { b.backFaceCulling = false; b.setTexture('bentukT', bentukT); b.setVector3('eye', eye); b.setVector3('sunDir', sun); b.setVector3('kabut', kabut); b.setVector4('jam', jam); b.setVector4('lihat', lihat); }
  const atur = o => { if (!o) return; if (o.kabut) kabut.set(o.kabut[0], o.kabut[1], o.kabut[2]); if (o.sunDir) sun.copyFrom(v3(o.sunDir).normalize()); for (const b of [bahan, bahanB]) for (const k of ['haze', 'fogD', 'fogK', 'udaraArah']) if (o[k] != null) b.setFloat(k, o[k]); }; atur({ haze: .00055, fogD: .00022, fogK: .022, udaraArah: 1 }); atur(udara);
  // mesh dan penyangga instance. Potongan siap pakai supaya unggahan per bingkai tidak membuat benda baru
  const MAKS = 2048, MAKSB = 192, jala = (nama, n, bhn, pos, idx) => { const m = new B.Mesh(nama, scene), v = new B.VertexData(); v.positions = pos; v.indices = idx; v.applyToMesh(m, false); m.material = bhn; m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true; m.isPickable = false; m.freezeWorldMatrix(); const d = new Float32Array(n * 16), pb = new B.Buffer(engine, d, true, 16, false, true); for (let i = 0; i < 4; i++) m.setVerticesBuffer(pb.createVertexBuffer('o' + i, i * 4, 4, 16, true)); const iris = []; for (let i = 64; i <= n; i += 64) iris.push(d.subarray(0, i * 16)); m.forcedInstanceCount = 1; m.isVisible = false; return { m, d, pb, iris, n: 0, maks: n }; };
  const pos = new Float32Array(KLP * 3), idx = new Uint16Array(KLP); for (let i = 0; i < KLP; i++) { pos[i * 3] = i; idx[i] = i; } const A = jala('orang', MAKS, bahan, pos, idx), Y = jala('orangBayang', MAKSB, bahanB, new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), [0, 1, 2, 0, 2, 3]); Y.m.alphaIndex = -4;
  const kirim = q => { const v = q.n > 0; if (q.m.isVisible !== v) q.m.isVisible = v; if (!v) return; q.m.forcedInstanceCount = q.n; q.pb.updateDirectly(q.iris[(q.n - 1) >> 6], 0); };

  // ---------- pelaku ----------
  let bh = bibit; const acak = () => { bh = (bh * 1664525 + 1013904223) >>> 0; return bh / 4294967296; }, pilih = a => a[acak() * a.length | 0], antara = (a, b) => a + (b - a) * acak();
  const P = [], hit = {}, UK = 470, jarakGaris = (t, x, z) => { let m = 1e9; for (let i = 1; i < t.length; i++) { const a = t[i - 1], b = t[i], ux = b[0] - a[0], uz = b[2] - a[2], f = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz || 1))); m = Math.min(m, Math.hypot(a[0] + ux * f - x, a[2] + uz * f - z)); } return m; };
  const RELNYA = paket.jalur.filter(j => j.jenis === 'rel').map(j => j.titik), TOL = paket.jalur.filter(j => j.jenis === 'tol').map(j => j.titik), JALAN = paket.jalur.filter(j => j.jenis === 'jalan').map(j => j.titik), GERB = [...paket.gerbang, paket.mulai];
  const boleh = (x, z, r = .5, rel = 4.2, jalan = 3.6) => {                  // kosong, di luar rel, jalan mobil, dan ruang gerbang
    if (Math.abs(x) > UK || Math.abs(z) > UK) return false; for (const g of GERB) if (Math.hypot(g[0] - x, g[1] - z) < 6.5) return false; for (const t of RELNYA) if (jarakGaris(t, x, z) < rel) return false; for (const t of JALAN) if (jarakGaris(t, x, z) < jalan) return false;
    for (let i = 0; i < 9; i++) { const a = i * .785, q = i ? r : 0, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (halangan(X, Z) > tinggi(X, Z) + .25) return false; } return Math.abs(tinggi(x + .8, z) - tinggi(x - .8, z)) < .75 && Math.abs(tinggi(x, z + .8) - tinggi(x, z - .8)) < .75;
  };
  const lintas = (x, z, ok, min, max, coba = 12) => { let b = null, bl = min; const a0 = acak() * 6.28; for (let i = 0; i < coba; i++) { const a = a0 + i * 6.2832 / coba, dx = Math.sin(a), dz = Math.cos(a); let l = 0; while (l < max && ok(x + dx * (l + .7), z + dz * (l + .7))) l += .7; if (l >= bl) { bl = l; b = [x, z, x + dx * l, z + dz * l]; if (l >= max) break; } } return b; };
  const basah = (() => { const v = petak && petak._texture && petak._texture._bufferView; if (!v) return () => true; const n = Math.round(Math.sqrt(v.length / 4)); return (x, z) => v[(Math.min(n - 1, (z + 480) / 960 * n | 0) * n + Math.min(n - 1, (x + 480) / 960 * n | 0)) * 4] < 90; })();
  // satu pelaku: b = bagian bentuk, y = kapsul bayangan, s = sikap, l = lintasan [x1,z1,x2,z2] bolak balik
  const tambah = (jenis, o) => { const p = { jenis, x: 0, y: 0, z: 0, h: 0, u: 1, s: 0, f: acak() * 6.28, b: [], k: -1, bn: acak(), c1: pilih(BAJU), c2: pilih(CELANA), c3: pilih(HELM), g: 0, ky: 0, kp: 0, sy: 0, sp: 0, turun: 0, gx: 0, gz: 0, jauh: 430, laku: 0, t: 0, v: 0, ox: 0, oz: 0, vx: 0, vz: 0, l: null, L: 0, i: 0, ka: 0, r: 1.2, ...o }; p.b = p.b.map(n => KM.peta[n]); p.k = p.k < 0 || p.k == null ? -1 : p.k; if (p.l) { p.L = Math.hypot(p.l[2] - p.l[0], p.l[3] - p.l[1]); p.t = acak() * 2 * (p.L + 1); } p.x0 = p.x; p.z0 = p.z; p.h0 = p.h; if (!manusia && ORANG_SAJA(o)) return p; if (!p.tetapY) { p.y = tinggi(p.x, p.z) - p.turun; miring(p); } p.dn = p.y; P.push(p); hit[jenis] = (hit[jenis] || 0) + 1; return p; };
  const miring = p => { const e = 1; p.gx = Math.max(-.6, Math.min(.6, (tinggi(p.x + e, p.z) - tinggi(p.x - e, p.z)) / 2)); p.gz = Math.max(-.6, Math.min(.6, (tinggi(p.x, p.z + e) - tinggi(p.x, p.z - e)) / 2)); };
  const KP = KM.bayang, petani = o => { const pr = acak() < .45; return { b: ['tubuh', 'caping', ...(pr ? ['rok'] : [])], k: KP.orangCaping, c2: pr ? pilih(KAIN) : pilih(CELANA), u: antara(.92, 1.03) * (pr ? .95 : 1), g: 2 + 8 * (acak() < .7 ? 0 : 1) + 64 * (4 + (acak() * 4 | 0)), ...o, ...(o.tb ? { b: [...(o.b || ['tubuh', 'caping', ...(pr ? ['rok'] : [])]), ...o.tb] } : {}) }; };
  const warga = (o = {}) => { const j = acak(), pr = j < .45, jb = pr && acak() < .75, anak = !pr && acak() < .15; const rk = pr && acak() < .7; return { jb, b: ['tubuh', jb ? 'kerudung' : acak() < .28 && !pr ? 'topi' : 'rambut', ...(rk ? ['rok'] : [])], k: KP.orang, c2: rk ? pilih(KAIN) : pilih(CELANA), c3: pilih(JILBAB), u: anak ? antara(.66, .8) : antara(.92, 1.06) * (pr ? .94 : 1), g: (pr ? 2 : acak() < .7 ? 0 : 2) + 8 * (pr || acak() < .7 ? 3 : 0) + 64 * ((acak() * 4 | 0) + (jb ? 16 : 0)), ...o }; };
  const pekerja = (o = {}) => ({ b: ['tubuh', 'helm'], k: KP.orang, c1: pilih(W([[.20, .27, .42], [.45, .46, .46], [.62, .60, .54], [.18, .20, .24]])), c2: pilih(CELANA), u: antara(.95, 1.06), g: 2 + 8 * 3 + 64 * (8 + (acak() < .8 ? 0 : 0)), ...o });
  const hadap = (x, z, X, Z) => Math.atan2(X - x, Z - z), mu = paket.mulai, tg = paket.gerbang.reduce((s, g) => [s[0] + g[0] / 10, s[1] + g[1] / 10], [0, 0]);
  const cari = (n, titik, f, coba = 60) => { let ada = 0; for (let i = 0; i < n; i++) for (let k = 0; k < coba; k++) { const [x, z] = titik(i, k); if (f(x, z, i)) { ada++; break; } } return ada; }, sekitar = (x, z, a, b) => { const r = Math.sqrt(antara(a * a, b * b)), w = acak() * 6.2832; return [x + Math.sin(w) * r, z + Math.cos(w) * r]; };
  const sawah = (x, z) => kelas(x, z) === 1, pem = (x, z) => kelas(x, z) === 2;

  // 1. petani menanam: barisan 3 sampai 6 orang berdampingan di petak basah, mundur pelan
  const pusatTanam = [], jauhLain = (x, z, L, d) => L.every(q => Math.hypot(q[0] - x, q[1] - z) > d);
  cari(13, i => i < 8 ? sekitar(mu[0], mu[1] * .9 + tg[1] * .1, 14, 84) : sekitar(tg[0], tg[1], 40, 240), (x, z) => {
    if (!sawah(x, z) || !basah(x, z) || !jauhLain(x, z, pusatTanam, 26)) return false; const a = acak() * 6.28, n = 3 + (acak() * 4 | 0), T = []; for (let j = 0; j < n + 2 && T.length < n; j++) { const d = (j - n / 2) * antara(1.0, 1.35), e = antara(-.35, .35), X = x + Math.cos(a) * d + Math.sin(a) * e, Z = z - Math.sin(a) * d + Math.cos(a) * e; if (sawah(X, Z) && boleh(X, Z, .4)) T.push([X, Z]); } if (T.length < 3) return false; pusatTanam.push([x, z]);
    T.forEach(([X, Z], j) => tambah('petani', petani({ x: X, z: Z, h: a + antara(-.22, .22), s: j === n - 1 && acak() < .5 ? 0 : 2, turun: .10, tb: j === n - 1 ? [] : ['bibit'], laku: 1 }))); return true; }, 160);
  // 2. pencangkul di pematang dan sawah
  cari(10, i => i < 6 ? sekitar(mu[0], mu[1] * .9 + tg[1] * .1, 10, 80) : sekitar(tg[0], tg[1], 30, 230), (x, z) => { if (!pem(x, z) && !sawah(x, z) || !boleh(x, z) || !jauhLain(x, z, pusatTanam, 8)) return false; pusatTanam.push([x, z]); tambah('petani', petani({ x, z, h: acak() * 6.28, s: 3, tb: ['cangkul'], turun: .04 })); return true; });
  // 3. pejalan di pematang, separuh membawa pikulan
  const diPem = (x, z) => pem(x, z) && boleh(x, z, .3) || false;
  cari(16, i => i < 9 ? sekitar(mu[0], mu[1] * .9 + tg[1] * .1, 8, 85) : sekitar(tg[0], tg[1], 30, 260), (x, z, i) => { if (!diPem(x, z)) return false; const l = lintas(x, z, diPem, 7, 30, 24); if (!l) return false; const pk = i % 2 === 0; tambah('petani', petani({ x, z, l, v: pk ? .95 : antara(.8, 1.15), s: pk ? 4 : 1, laku: 2, tb: pk ? ['pikulan'] : [], r: 1.6 })); return true; }, 200);
  // 4. warga di sela rumah: dekat jalur terbang lebih banyak
  const RMH = paket.bangunan.filter(b => b.jenis === 'rumah' || b.jenis === 'gugusRumah' || b.jenis === 'gubuk').map(b => ({ ...b, d: Math.min(...GERB.map(g => Math.hypot(g[0] - b.x, g[1] - b.z))) })).sort((a, b) => a.d - b.d), GUG = RMH.filter(b => b.jenis === 'gugusRumah'), RM = RMH.filter(b => b.jenis === 'rumah');
  const dRumah = i => { if (i % 3 !== 2 && GUG.length) { const g = GUG[i % GUG.length], u = antara(-.62, .62) * g.lebar, v = antara(-.8, .8) * g.panjang, c = Math.cos(g.putar), s = Math.sin(g.putar); return [g.x + u * c - v * s, g.z + u * s + v * c]; } if (!RM.length) return sekitar(tg[0], tg[1], 40, 200); const g = RM[Math.min(RM.length - 1, Math.pow(acak(), 1.6) * RM.length | 0)]; return sekitar(g.x, g.z, g.lebar * .5 + .8, g.lebar * .5 + 6); };
  const tapak = (x, z) => { const k = kelas(x, z); return k !== 1 && k !== 4 && k !== 6 && k !== 7 && k !== 8; }, diTapak = (x, z) => tapak(x, z) && boleh(x, z, .45);
  cari(66, dRumah, (x, z, i) => { if (!diTapak(x, z)) return false; if (i % 3 === 0) { const l = lintas(x, z, diTapak, 6, 26); if (!l) return false; tambah('warga', warga({ x, z, l, v: antara(.85, 1.35), s: 1, laku: 2 })); return true; }
    const n = acak() < .45 ? 1 : 2 + (acak() * 2 | 0); for (let j = 0; j < n; j++) { const a = j * 6.28 / n + acak(), r = n > 1 ? .62 : 0, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (boleh(X, Z, .35)) tambah('warga', warga({ x: X, z: Z, h: n > 1 ? a + Math.PI + antara(-.3, .3) : acak() * 6.28, s: acak() < .14 ? 6 : 0 })); } return true; });
  // 5. pekerja pabrik: helm dan rompi, berdua bertiga di halaman, sebagian berjalan
  for (const b of paket.bangunan.filter(b => b.jenis === 'pabrik')) { const yard = (x, z) => { const k = kelas(x, z); return k !== 1 && k !== 7 && k !== 4 && k !== 6 && Math.abs(tinggi(x, z) - b.y) < .5 && boleh(x, z, .55); }, kend = (x, z) => { for (let a = 0; a < 6.2; a += .8) { const h = halangan(x + Math.sin(a) * 1.7, z + Math.cos(a) * 1.7) - b.y; if (h > 1.2 && h < 6) return true; } return false; };
    cari(38, i => [b.x + antara(-.1, .95) * b.lebar, b.z + (i % 5 < 2 ? antara(-.02, .13) : i % 5 < 4 ? antara(-.55, .1) : antara(-1, .1)) * b.panjang], (x, z, i) => { if (!yard(x, z) || i % 3 && i % 5 < 4 && !kend(x, z)) return false; if (i % 3 === 0) { const l = lintas(x, z, yard, 6, 30); if (!l) return false; tambah('pekerja', pekerja({ x, z, l, v: antara(1, 1.4), s: 1, laku: 2 })); return true; } const n = 1 + (acak() * 2.6 | 0); for (let j = 0; j < n; j++) { const a = j * 6.28 / n + acak(), r = n > 1 ? .7 : 0; if (yard(x + Math.sin(a) * r, z + Math.cos(a) * r)) tambah('pekerja', pekerja({ x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, h: a + Math.PI, s: 0 })); } return true; }, 90); }
  // 6. penonton kereta di tepi rel, menghadap rel, sebagian merekam dengan HP
  const tepi = []; for (const t of RELNYA.slice(0, 1)) for (let i = 1; i < t.length; i++) { const a = t[i - 1], c = t[i], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1; if (Math.max(Math.abs(a[0]), Math.abs(a[2])) < 400) tepi.push([a[0], a[2], (c[2] - a[2]) / l, -(c[0] - a[0]) / l, Math.min(...GERB.map(g => Math.hypot(g[0] - a[0], g[1] - a[2]))), a[1]]); } tepi.sort((a, b) => a[4] - b[4]);
  const grupRel = []; if (tepi.length) cari(4, () => { const t = tepi[acak() * Math.min(60, tepi.length) | 0], s = acak() < .5 ? -1 : 1, d = antara(5.2, 8.5); return [t[0] + t[2] * s * d, t[1] + t[3] * s * d]; }, (x, z) => { if (kelas(x, z) === 1 || kelas(x, z) === 4 || !boleh(x, z, .6, 4.8) || !jauhLain(x, z, grupRel, 55)) return false; let bx = 0, bz = 0, by = 0, m = 1e9; for (const t of tepi) { const d = Math.hypot(t[0] - x, t[1] - z); if (d < m) { m = d; bx = t[0]; bz = t[1]; by = t[5]; } } if (tinggi(x, z) < by - 1.7) return false; const a = hadap(x, z, bx, bz); grupRel.push([x, z]); for (let j = 0; j < 5; j++) { const X = x + Math.cos(a) * (j - 2) * .85 + antara(-.15, .15), Z = z - Math.sin(a) * (j - 2) * .85 + antara(-.2, .2); if (!boleh(X, Z, .4, 4.4)) continue; const w = warga({ x: X, z: Z, h: hadap(X, Z, bx, bz) + antara(-.25, .25), s: j === 1 ? 9 : j === 3 ? 6 : 0, u: j === 2 || j === 4 ? antara(.62, .78) : antara(.94, 1.05) }); if (j === 1) w.b = [...w.b, 'hp']; if (j === 4) w.s = 11; tambah('penonton', w); } return true; }, 300);
  // 7. anak bermain layang-layang di padang terbuka
  const padang = (x, z) => { const k = kelas(x, z); return k === 3 || k === 2 || k === 0; }, lapang = [], LY = [];
  cari(3, i => i ? sekitar(tg[0], tg[1], 30, 230) : sekitar(mu[0] * .7 + tg[0] * .3, mu[1] * .7 + tg[1] * .3, 15, 85), (x, z) => { if (!padang(x, z) || !boleh(x, z, 1.5, 9, 9) || !jauhLain(x, z, lapang, 60)) return false; for (let i = 0; i < 12; i++) { const a = i * .5236; for (const r of [4, 9]) { const X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (halangan(X, Z) > tinggi(X, Z) + 1.5) return false; } } for (const t of TOL) if (jarakGaris(t, x, z) < 45) return false; lapang.push([x, z]); const a = 2.2 + antara(-.4, .4), d = antara(30, 46), t = antara(26, 40);
    const anak = tambah('anak', warga({ x, z, h: a, s: 7, u: antara(.70, .82), b: ['tubuh', 'rambut'], g: 0 + 8 * 0 + 64 * 1, kp: .5, atas: 1 })); LY.push([anak, x + Math.sin(a) * d, tinggi(x, z) + t, z + Math.cos(a) * d]);
    for (let j = 0; j < 3; j++) { const [X, Z] = sekitar(x, z, 1.4, 5); if (!boleh(X, Z, .4)) continue; const l = j ? lintas(X, Z, (q, w) => padang(q, w) && boleh(q, w, .4), 5, 11) : null; tambah('anak', warga({ x: X, z: Z, h: a, s: l ? 10 : 0, l, v: 2.5, laku: l ? 2 : 0, u: antara(.62, .8), b: ['tubuh', j === 1 ? 'topi' : 'rambut'], g: 0 + 64 * (acak() * 3 | 0), kp: l ? 0 : .4, atas: l ? 0 : 1 })); } return true; }, 500);
  const WL = [[[.86, .12, .10], [.96, .82, .16]], [[.10, .34, .72], [.95, .95, .93]], [[.12, .55, .30], [.95, .50, .10]]].map(w => w.map(c => bungkus(...c)));
  LY.forEach(([a, x, y, z], i) => { const q = tambah('layang', { x, z, b: ['layang'], u: 1.6, s: 50, laku: 5, h: hadap(x, z, a.x, a.z), c1: WL[i % 3][0], c2: WL[i % 3][1], c3: WL[i % 3][i & 1], jauh: 420, r: 3 }); q.y = q.dn = y; q.y0 = y; const n = tambah('benang', { x: a.x, z: a.z, b: ['benang'], s: 51, laku: 6, jauh: 135, r: 45 }); n.anak = a; n.ly = q; });
  // 8. motor dan sepeda di jalan (kiri jalan), dan yang parkir di dekat rumah
  const JL = JALAN.map(t => { const s = [0]; for (let i = 1; i < t.length; i++) s.push(s[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][2] - t[i - 1][2])); return { t, s, L: s[s.length - 1] }; }).filter(j => j.L > 60);
  const naik = (p, sepeda, sejalan) => { const w = sepeda ? warga({ s: 8 }) : warga({ s: 5 }); w.b = sepeda ? ['tubuh', acak() < .5 ? 'topi' : 'caping'] : ['tubuh', 'helmMotor']; if (sepeda && w.b[1] === 'caping') w.k = KP.orangCaping; const q = tambah('pengendara', { ...w, x: p.x, z: p.z, h: p.h, u: 1, g: 2 + 24, laku: 7 }); q.ikut = p; q.dz = sepeda ? -.10 : -.27; q.dy = sepeda ? .06 : -.02; return q; };
  for (const J of JL) for (let i = 0; i < 16; i++) { const sp = i % 4 === 3, p = tambah(sp ? 'sepeda' : 'motor', { x: 0, z: 0, b: [sp ? 'sepeda' : 'motor'], k: KP[sp ? 'sepeda' : 'motor'], c1: pilih(CAT), s: 40, laku: 3, turun: -.015, v: sp ? antara(3.2, 4.2) : antara(7, 10.5), jr: sp ? .33 : .285, r: 2 }); p.J = J; p.arah = i & 1 ? 1 : -1; p.t = (i + acak() * .7) / 16 * J.L; p.sisi = antara(2.0, 2.5); naik(p, sp); }
  cari(12, i => dRumah(i), (x, z) => { if (!diTapak(x, z) || !boleh(x, z, 1.1)) return false; tambah('motor', { x, z, h: acak() * 6.28, b: [acak() < .8 ? 'motor' : 'sepeda'], k: KP.motor, c1: pilih(CAT), s: 40 }); return true; });
  // 9. pejalan di bahu jalan
  for (const J of JL) for (let i = 0; i < 12; i++) { const t = antara(.05, .95) * J.L; let k = 1; while (k < J.s.length - 1 && J.s[k] < t) k++; const a = J.t[k - 1], c = J.t[k], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, sd = i & 1 ? 1 : -1, nx = (c[2] - a[2]) / l * sd, nz = -(c[0] - a[0]) / l * sd, x = a[0] + nx * 4.4, z = a[2] + nz * 4.4, X = c[0] + nx * 4.4, Z = c[2] + nz * 4.4; if (l < 5 || !boleh(x, z, .4, 4, 3.7) || !boleh(X, Z, .4, 4, 3.7)) continue; tambah('warga', warga({ x, z, l: [x, z, X, Z], v: antara(1, 1.4), s: 1, laku: 2 })); }
  // 10. kerbau, kambing, ayam, bebek, kuntul
  const BULU = W([[.33, .31, .30], [.38, .35, .335], [.45, .385, .35]]), KB2 = W([[.83, .79, .71], [.50, .37, .25], [.30, .25, .21], [.70, .55, .38]]);
  cari(7, i => i < 3 ? sekitar(mu[0] * .5 + tg[0] * .5, mu[1] * .5 + tg[1] * .5, 25, 90) : sekitar(tg[0], tg[1], 40, 240), (x, z) => { const k = kelas(x, z); if (k !== 3 && k !== 2 && !(k === 1 && basah(x, z)) || !boleh(x, z, 1.6, 7, 6)) return false; tambah('kerbau', { x, z, h: acak() * 6.28, b: ['kerbau'], k: KP.kerbau, c1: pilih(BULU), u: antara(.92, 1.05), s: 30, kp0: 1.0, sy: 1.0, g: 8 * 1, r: 2.4, hewan: 1, turun: k === 1 ? .12 : 0 }); return true; }, 200);
  cari(6, () => { const t = tepi.length ? tepi[acak() * Math.min(70, tepi.length) | 0] : [tg[0], tg[1], 1, 0], s = acak() < .5 ? -1 : 1, d = antara(7, 16); return [t[0] + t[2] * s * d, t[1] + t[3] * s * d]; }, (x, z) => { if (!padang(x, z) || !boleh(x, z, .8, 6, 6)) return false; for (let j = 0; j < 4; j++) { const [X, Z] = sekitar(x, z, .8, 4.5); if (padang(X, Z) && boleh(X, Z, .6, 5, 5)) tambah('kambing', { x: X, z: Z, h: acak() * 6.28, b: ['kambing'], k: KP.kambing, c1: pilih(KB2), u: antara(.72, 1.05), s: 30, sy: 1.0, g: (acak() * 4 | 0) + 64 * (acak() < .5 ? 1 : 0), hewan: 1, laku: 4, lari: 7, vm: 4 }); } return true; }, 200);
  cari(9, dRumah, (x, z) => { if (!diTapak(x, z)) return false; for (let j = 0; j < 6; j++) { const [X, Z] = sekitar(x, z, .3, 3); if (diTapak(X, Z)) tambah('ayam', { x: X, z: Z, h: acak() * 6.28, b: ['ayam'], k: KP.ayam, c1: pilih(W([[.50, .26, .12], [.80, .74, .62], [.22, .17, .14], [.62, .40, .18]])), u: antara(.85, 1.15), s: 20, sy: 1, laku: 4, lari: 9, vm: 3.4, jauh: 130, hewan: 1, ung: 1, r: .5 }); } return true; });
  cari(3, i => i < 2 ? sekitar(mu[0] * .7 + tg[0] * .3, mu[1] * .75 + tg[1] * .25, 12, 60) : sekitar(tg[0], tg[1], 30, 200), (x, z) => { if (!sawah(x, z) || !basah(x, z) || !jauhLain(x, z, pusatTanam, 12)) return false; const l = lintas(x, z, (q, w) => sawah(q, w) && boleh(q, w, .4), 12, 26, 16); if (!l) return false; pusatTanam.push([x, z]); for (let j = 0; j < 14; j++) { const p = tambah('bebek', { x, z, l, b: ['bebek'], k: KP.bebek, c1: pilih(W([[.72, .60, .46], [.62, .48, .34], [.86, .83, .76], [.50, .38, .28]])), u: antara(.92, 1.12), s: 21, v: .42, laku: 8, lari: 11, vm: 2.6, jauh: 190, turun: .035, ung: 1, r: .5 }); p.t = j * .46 + acak() * .12; p.sisi = antara(-.16, .16) + (j % 3 - 1) * .10; p.t0 = p.t; } return true; }, 260);
  const kuntul = []; cari(7, i => i < 4 ? sekitar(mu[0] * .7 + tg[0] * .3, mu[1] * .72 + tg[1] * .28, 18, 75) : sekitar(tg[0], tg[1], 40, 230), (x, z) => { if (!sawah(x, z) || !basah(x, z)) return false; for (let j = 0; j < 4; j++) { const [X, Z] = sekitar(x, z, .8, 9); if (sawah(X, Z) && boleh(X, Z, .3, 6, 8)) kuntul.push(tambah('kuntul', { x: X, z: Z, h: acak() * 6.28, b: ['kuntul'], k: KP.kuntul, c1: bungkus(.95, .95, .93), u: antara(.92, 1.08), s: 20, sy: .75, laku: 9, turun: .06, jauh: 330, ung: 1, r: 1 })); } return true; }, 200);
  // 11. benda garapan
  const diSwh = (x, z) => (sawah(x, z) || pem(x, z)) && boleh(x, z, .4), dekatMulai = i => i % 5 < 3 ? sekitar(mu[0], mu[1] * .9 + tg[1] * .1, 9, 92) : sekitar(tg[0], tg[1], 30, 250), bd = [];
  const taruh = (n, nama, f, o, d = 11) => cari(n, dekatMulai, (x, z) => { if (!f(x, z) || !boleh(x, z, .5) || !jauhLain(x, z, bd, d) || !jauhLain(x, z, pusatTanam, 4)) return false; bd.push([x, z]); tambah('benda', { x, z, h: acak() * 6.28, b: [nama], k: KP[nama] == null ? -1 : KP[nama], s: 40, u: antara(.92, 1.08), jauh: 380, turun: .02, ...(o ? o() : {}) }); return true; }, 160);
  taruh(9, 'orangan', diSwh, () => ({ c1: pilih(BAJU) })); taruh(14, 'panji', diSwh, () => ({ c1: pilih(W([[.90, .91, .92], [.82, .18, .14], [.20, .42, .74], [.92, .80, .22]])), h: antara(-.6, .6) }), 7); taruh(12, 'jerami', (x, z) => pem(x, z) || kelas(x, z) === 3, () => ({ u: antara(.7, 1.15) })); taruh(9, 'karung', (x, z) => pem(x, z) || kelas(x, z) === 3, null, 8);
  cari(9, dekatMulai, (x, z) => { const h = acak() * 3.14, a = Math.cos(h), c = -Math.sin(h); let y0 = 1e9, y1 = -1e9; for (const d of [-6, -3, 0, 3, 6]) { const X = x + a * d, Z = z + c * d; if (!diSwh(X, Z)) return false; const y = tinggi(X, Z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (y1 - y0 > .22 || !jauhLain(x, z, bd, 13)) return false; bd.push([x, z]); tambah('benda', { x, z, h, b: ['bendera'], k: KP.bendera, s: 40, jauh: 300, r: 7 }); return true; }, 400);
  cari(3, i => i < 2 ? sekitar(mu[0] * .65 + tg[0] * .35, mu[1] * .65 + tg[1] * .35, 15, 70) : sekitar(tg[0], tg[1], 40, 200), (x, z) => { if (!sawah(x, z) || !jauhLain(x, z, pusatTanam, 14)) return false; const l = lintas(x, z, (q, w) => sawah(q, w) && boleh(q, w, 1), 11, 24, 16); if (!l) return false; pusatTanam.push([x, z]); const p = tambah('traktor', { x, z, l, b: ['traktor'], k: KP.traktor, c1: pilih(W([[.70, .12, .08], [.10, .32, .24], [.80, .40, .06]])), s: 40, v: .62, laku: 2, jr: .36, turun: .10, r: 2.2 }); const q = tambah('petani', petani({ x, z, s: 12, laku: 7, turun: .08 })); q.ikut = p; q.dz = -2.02; q.dy = 0; return true; }, 260);
  // 12. duduk di bangku dekat gubuk
  for (const b of RMH.filter(b => b.jenis === 'gubuk').slice(0, 7)) { const [x, z] = sekitar(b.x, b.z, b.lebar * .5 + 1.1, b.lebar * .5 + 2.2); if (!boleh(x, z, .7)) continue; const h = acak() * 6.28; tambah('benda', { x, z, h, b: ['tenggeran'], k: KP.tenggeran, s: 40 }); for (const d of [-.42, .38]) tambah('petani', petani({ x: x + Math.cos(h) * d, z: z - Math.sin(h) * d, h: h + antara(-.2, .2), s: 13, tb: [] })); }

  // ---------- tiap bingkai ----------
  let mt = mutu, JD = 16, JS = 42, JT = 110, terpakai = 0; const aturMutu = m => { mt = m; JD = 6 + 9 * m; JS = 18 + 24 * m; JT = 50 + 60 * m; }; aturMutu(mutu);
  const sudut = a => { a %= 6.283185307; return a > 3.14159265 ? a - 6.283185307 : a < -3.14159265 ? a + 6.283185307 : a; }, TT = new Float64Array(4);
  const diJalan = (J, s, i) => { const t = J.s; while (i < t.length - 2 && t[i + 1] < s) i++; while (i > 0 && t[i] > s) i--; const a = J.t[i], c = J.t[i + 1], f = (s - t[i]) / (t[i + 1] - t[i] || 1); TT[0] = a[0] + (c[0] - a[0]) * f; TT[1] = a[2] + (c[2] - a[2]) * f; const n = Math.min(J.t.length - 1, i + 2), m = Math.max(0, i - 1), g = J.t[m], e = J.t[n], w = f < .5 ? .5 + f : 1.5 - f; let ux = (c[0] - a[0]), uz = (c[2] - a[2]), vx = f < .5 ? a[0] - g[0] : e[0] - c[0], vz = f < .5 ? a[2] - g[2] : e[2] - c[2]; ux = ux * w + vx * (1 - w); uz = uz * w + vz * (1 - w); const l = Math.hypot(ux, uz) || 1; TT[2] = ux / l; TT[3] = uz / l; return i; };
  function langkah(p, dt, waktu, dx, dy, dz) {                       // p.laku: 1 diam di sawah, 2 bolak balik, 3 kendaraan di jalan, 4 menghindar, 5 layang, 6 benang, 7 menempel, 8 iringan bebek, 9 kuntul
    const k = p.laku; if (k === 2) {
      if (p.henti > 0) { p.henti -= dt; p.sj = 0; const a = sudut(p.hd - p.h); p.h += a * Math.min(1, dt * 3.2); return; }
      p.sj = p.s; p.t += p.v * dt; const L = p.L, c = 2 * L; if (p.t >= c) p.t -= c; const maju = p.t < L, q = maju ? p.t / L : 2 - p.t / L, l = p.l; if (maju !== p.maju) { const a = maju ? hadap(l[0], l[1], l[2], l[3]) : hadap(l[2], l[3], l[0], l[1]); p.hd = a; if (p.maju === undefined) p.h = a; else p.henti = p.jr ? 1.8 : 1.2 + p.bn * 2.5; p.maju = maju; }
      p.x = l[0] + (l[2] - l[0]) * q; p.z = l[1] + (l[3] - l[1]) * q; p.f += p.v * dt * (p.jr ? 1 / p.jr : 4.5 / p.u * (p.s === 10 ? .72 : 1)); p.h += sudut(p.hd - p.h) * Math.min(1, dt * 5); p.ty = 1;
    } else if (k === 3) { p.t += p.v * p.arah * dt; const J = p.J; if (p.t > J.L) p.t -= J.L; else if (p.t < 0) p.t += J.L; p.i = diJalan(J, p.t, p.i); const a = p.arah; p.x = TT[0] + TT[3] * a * p.sisi; p.z = TT[1] - TT[2] * a * p.sisi; const h = Math.atan2(TT[2] * a, TT[3] * a); p.h = p.mulai ? p.h + sudut(h - p.h) * Math.min(1, dt * 6) : h; p.mulai = 1; p.f += p.v * dt / p.jr; p.ty = 1; }
    else if (k === 4 || k === 8) {
      if (k === 8 && !(p.kabur > 0)) { const L = p.L; p.t += p.v * dt * (Math.abs(p.ox) + Math.abs(p.oz) > .4 ? 0 : 1); const c = 2 * L; const t = p.t % c, m = t < L, q = m ? t / L : 2 - t / L, l = p.l, ux = (l[2] - l[0]) / L, uz = (l[3] - l[1]) / L; p.x0 = l[0] + (l[2] - l[0]) * q + uz * p.sisi; p.z0 = l[1] + (l[3] - l[1]) * q - ux * p.sisi; p.hd = m ? Math.atan2(ux, uz) : Math.atan2(-ux, -uz); if (p.maju === undefined) { p.h = p.hd; p.maju = 1; } }
      const X = p.x0 + p.ox - dx, Z = p.z0 + p.oz - dz, d2 = X * X + Z * Z, R = p.lari; let laju = 0; if (d2 < R * R && dy - p.y < 7 && dt > 0) { const d = Math.sqrt(d2) || .1, w = p.bn * 1.4 - .7, a = (X * Math.cos(w) + Z * Math.sin(w)) / d, b = (Z * Math.cos(w) - X * Math.sin(w)) / d; p.vx += (a * p.vm - p.vx) * Math.min(1, dt * 5); p.vz += (b * p.vm - p.vz) * Math.min(1, dt * 5); p.kabur = 2.5 + p.bn * 2; }
      else if (p.kabur > 0) { p.kabur -= dt; p.vx *= Math.max(0, 1 - dt * 1.6); p.vz *= Math.max(0, 1 - dt * 1.6); } else { const o = Math.hypot(p.ox, p.oz), v = o > .15 ? Math.min(.55, o) / o : 0; p.vx += (-p.ox * v - p.vx) * Math.min(1, dt * 2); p.vz += (-p.oz * v - p.vz) * Math.min(1, dt * 2); }
      const nx = p.ox + p.vx * dt, nz = p.oz + p.vz * dt, kl = kelas(p.x0 + nx, p.z0 + nz); if (Math.hypot(nx, nz) < 14 && kl !== 6 && kl !== 7 && halangan(p.x0 + nx, p.z0 + nz) < p.y + .4) { p.ox = nx; p.oz = nz; } else { p.vx = p.vz = 0; } laju = Math.hypot(p.vx, p.vz); p.x = p.x0 + p.ox; p.z = p.z0 + p.oz; const jl = k === 8 && !(p.kabur > 0) && laju < .1; if (jl) laju = p.v; if (laju > .06) { const a = jl ? p.hd : Math.atan2(p.vx, p.vz); p.h += sudut(a - p.h) * Math.min(1, dt * 7); p.f += laju * dt * (p.ung ? 26 : 9) / p.u; p.sj = p.ung ? 21 : 31; p.ty = 1; } else p.sj = p.ung ? 20 : 30;
    } else if (k === 5) { p.x = p.x0 + 3.2 * Math.sin(waktu * .31 + p.bn * 9) + 1.1 * Math.sin(waktu * .93); p.z = p.z0 + 2.4 * Math.sin(waktu * .27 + p.bn * 5); p.y = p.y0 + 1.6 * Math.sin(waktu * .41 + p.bn * 3) + .5 * Math.sin(waktu * 1.3); }
    else if (k === 6) { const a = p.anak, c = Math.cos(a.h), s = Math.sin(a.h); p.x = a.x + s * .42 * a.u; p.z = a.z + c * .42 * a.u; p.y = a.y + 1.25 * a.u; }
    else if (k === 7) { const q = p.ikut, s = Math.sin(q.h), c = Math.cos(q.h); p.x = q.x + s * p.dz; p.z = q.z + c * p.dz; p.h = q.h; p.tetapY = p.s !== 12; if (p.tetapY) { p.y = q.y + p.dy; p.dn = q.y; p.gx = q.gx; p.gz = q.gz; } else { p.ty = 1; } if (p.s === 8) p.f = q.f * .42; else if (p.s === 12) { p.sj = q.henti > 0 ? 9.6 : 12; p.sj = 12; if (!(q.henti > 0)) p.f += q.v * dt * 4.5; } }
    else if (k === 9) {
      if (p.terbang) { p.tt += dt / p.lama; const q = Math.min(1, p.tt), e = q * q * (3 - 2 * q); p.x = p.ax + (p.bx - p.ax) * e; p.z = p.az + (p.bz - p.az) * e; p.y = p.ay + (p.by - p.ay) * e + p.puncak * Math.sin(Math.PI * Math.pow(q, .7)); p.h += sudut(hadap(p.ax, p.az, p.bx, p.bz) - p.h) * Math.min(1, dt * 5); p.f += dt * (q < .2 ? 17 : 12); p.s = p.sj = 22; if (q >= 1) { p.terbang = 0; p.s = p.sj = 20; p.ty = 1; } }
      else { const X = p.x - dx, Z = p.z - dz, d = Math.sqrt(X * X + Z * Z + (dy - p.y) * (dy - p.y)); if (d < 25 - p.bn * 9 && dt > 0) { let bk = 0, bd = -1; for (let i = 0; i < 5; i++) { const q = kuntul[(p.bn * 997 + waktu * 13 + i * 31 | 0) % kuntul.length], e = Math.hypot(q.x0 - dx, q.z0 - dz), s = e > 45 && e < 190 ? 200 - e : e * .01; if (s > bd) { bd = s; bk = q; } } p.ax = p.x; p.ay = p.y + .4; p.az = p.z; p.bx = bk.x0 + Math.sin(p.bn * 90) * 2.6; p.bz = bk.z0 + Math.cos(p.bn * 90) * 2.6; p.by = tinggi(p.bx, p.bz) + .35; p.lama = Math.max(4, Math.hypot(p.bx - p.ax, p.bz - p.az) / 8.5); p.puncak = 9 + p.bn * 9; p.tt = 0; p.terbang = 1; } }
    }
    if (p.ty) { p.ty = 0; const y = tinggi(p.x, p.z) - p.turun, d = y - p.dn; p.dn = Math.abs(d) > .6 ? y : p.dn + d * Math.min(1, dt * (k === 3 ? 40 : 12) + .02); p.y = p.dn; p.im = (p.im || 0) + 1; if (p.im > 8) { p.im = 0; miring(p); } }
  }
  const O = {
    jumlah: P.length, hitung: hit, pelaku: P, mesh: [A.m, Y.m], bahan, bahanB, tampak: 0, bagian: KM.peta,
    atur, ikat(C) { C.ikat(bahan); C.ikat(bahanB); }, mutu: aturMutu, segitiga: () => A.n * 64 + Y.n * 2,
    perbarui(dt, waktu, mata, drone) {
      const kam = scene.activeCamera || cam, V = kam.getViewMatrix().m, fx = -V[2], fy = -V[6], fz = -V[10], tf = Math.tan((kam.fov || .92) / 2), as = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()), ck = 1 / Math.sqrt(1 + tf * tf * (1 + as * as)), sk = Math.sqrt(1 - ck * ck), ex = mata.x, ey = mata.y, ez = mata.z, d = drone || mata, dx = d.x, dy = d.y, dz = d.z; dt = Math.min(dt, .1);
      eye.copyFromFloats(ex, ey, ez); jam.x = waktu % 6000; lihat.x = 2 * tf / Math.max(1, engine.getRenderHeight()); let na = 0, ny = 0, nt = 0; const D = A.d, E = Y.d, jj = .55 + .45 * mt;
      for (let i = 0; i < P.length; i++) {
        const p = P[i]; if (p.laku > 1 && dt >= 0) langkah(p, dt, waktu, dx, dy, dz); const x = p.x - ex, y = p.y + .8 - ey, z = p.z - ez, d2 = x * x + y * y + z * z, jm = p.jauh * jj; if (d2 > jm * jm) continue; const j = Math.sqrt(d2), m = x * fx + y * fy + z * fz, r = p.r + 4; if (j > r && m * ck + Math.sqrt(Math.max(0, d2 - m * m)) * -sk < -r) continue;    // di luar kerucut pandang
        // kepala menoleh ke drone yang rendah dan dekat
        const s = p.sj === undefined ? p.s : p.sj; if (s < 20 && dt > 0) { const X = dx - p.x, Y2 = dy - p.y - 1.5 * p.u, Z = dz - p.z, q = Math.hypot(X, Z), dk = q < 32 && Y2 < 22 && s !== 2 && s !== 3 ? 1 : q < 12 && Y2 < 9 ? 1 : 0; let a = 0, b = p.atas ? .45 : 0; if (dk) { a = sudut(Math.atan2(X, Z) - p.h); if (Math.abs(a) > 1.9) a = 0; else { b = Math.min(.8, Math.atan2(Y2, q)); a = Math.max(-1.15, Math.min(1.15, a)); } } else if (s < .5) a = .5 * Math.sin(waktu * .3 + p.bn * 60); const e = Math.min(1, dt * 3.5); p.ky += (a - p.ky) * e; p.sp += (b - p.sp) * e; }
        const pd = p.laku === 6 ? 1 : Math.min(1, (jm - j) / (jm * .12)), q = j < JD * (p.ung ? .6 : 1) ? 0 : j < JS * (p.ung ? .5 : 1) ? 1 : j < JT * (p.ung ? .5 : 1) ? 2 : 3, bg = p.b, terbang = p.terbang, orangnya = s < 20 && p.laku !== 6; nt++;
        for (let g = 0; g < bg.length; g++) { const R = (terbang ? KM.peta.kuntulTerbang : bg[g])[q]; for (let c = 0; c < R[1] && na < MAKS; c++) { const o = na++ * 16; D[o] = p.x; D[o + 1] = p.y; D[o + 2] = p.z; D[o + 3] = p.h; D[o + 4] = R[0] + c; D[o + 5] = p.u; D[o + 6] = p.f; D[o + 7] = s; D[o + 8] = p.ky; D[o + 9] = orangnya ? p.sp : p.sy; D[o + 10] = p.bn; D[o + 11] = pd; if (p.laku === 6) { const l = p.ly; D[o + 12] = l.x - p.x; D[o + 13] = l.y - p.y; D[o + 14] = l.z - p.z; D[o + 15] = 0; } else { D[o + 12] = p.c1; D[o + 13] = p.c2; D[o + 14] = p.c3; D[o + 15] = p.g; } } }
        if (p.k >= 0 && ny < MAKSB && j < 230 && !terbang) { const o = ny++ * 16, H = p.y - p.dn; E[o] = p.x; E[o + 1] = p.y + p.turun; E[o + 2] = p.z; E[o + 3] = p.h; E[o + 4] = p.k; E[o + 5] = p.u; E[o + 6] = p.f; E[o + 7] = s; E[o + 8] = p.ky; E[o + 9] = orangnya ? p.sp : p.sy; E[o + 10] = p.bn; E[o + 11] = Math.min(1, (230 - j) / 40); E[o + 12] = p.gx; E[o + 13] = p.gz; E[o + 14] = H; E[o + 15] = 1; }
      }
      A.n = na; Y.n = ny; O.tampak = nt; kirim(A); kirim(Y);
    },
    buang() { for (const q of [A, Y]) { q.pb.dispose(); q.m.dispose(); } bahan.dispose(); bahanB.dispose(); bentukT.dispose(); }
  };
  A.m.isVisible = Y.m.isVisible = true;                              // dengan data kosong, supaya shader disusun selama layar muat
  return O;
}
return { pasang, kamus };
})();

// Suara drone, angin, dan kereta. Dibuat langsung oleh peramban dari ANGKA hasil ukur rekaman GoPro 7 (lepas landas Mavic Mini dan kereta lewat); tidak ada potongan rekamannya di sini.
// Kerusakan: i.D.rusak[4] (urutan depan kanan, depan kiri, belakang kanan, belakang kiri) membuat dengung rotornya timpang; S.kejadian(e, D) = satu benturan {bagian, benda, keras 0..1, titik}, S.patah(motor, titik) = bilah retak. Semua dari kode.
// Tanpa kerusakan tidak ada satu simpul suara pun yang ditambahkan. Nada, lama gema, dan kerasnya benturan = taksiran, bukan hasil ukur.
// S = Suara.pasang({ kereta: KR, jalur: J }); S.perbarui(dt, { D, K: keadaan kendali, mata, yaw, fpv, diam }) tiap bingkai. Baru berbunyi setelah pengguna menekan sesuatu. Tombol M = bisu.
window.Suara = (() => {
const W0 = 1257, NB = 1 << 17, TP = Math.PI * 2;                                  // rad/s melayang = 200 putaran/s = nada 400 Hz (dua bilah)
const PITA = [40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000];      // kerapatan bising (dB per titik jendela Hann 8192 di 24 kHz) menurut frekuensi
const BISING = { baling: [-20, -10, -2, 6, 10, 9, 11, 10, 8, 5, 2, -4, -15, -30], kereta: [30, 28, 35, 36, 31, 27.5, 22, 18, 12, 10, 4, -3, -9, -25], angin: [29, 27, 20, 13, 6, 1, -3, -8, -13, -18, -23, -32, -45, -60] };
const HARM = [38, 27, 26, 22, 20, 20, 17, 15, 13, 12, 11, 10, 9, 8, 7, 6];         // tinggi harmonik 1..16 dari nada bilah (satuan sama)
const KLAKSON = [[296, 21], [428, 30], [562, 22], [592, 17], [855, 25], [1280, 20], [1711, 14]];
const amp = dB => Math.pow(10, dB / 20) / 2048;
function balikFFT(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let l = 2; l <= n; l <<= 1) { const a = TP / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += l) { let c = 1, s = 0; for (let k = 0, h = l >> 1; k < h; k++) { const p = i + k, q = p + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; const t = c * wr - s * wi; s = c * wi + s * wr; c = t; } } } }
function bising(ctx, T, benih) {          // bising berulang tanpa sambungan: spektrum hasil ukur, fase acak
  const fs = ctx.sampleRate, re = new Float64Array(NB), im = new Float64Array(NB); let r = benih, j = 0; for (let k = 1; k < NB / 2; k++) { const f = k * fs / NB; if (f < 30) continue; while (j < PITA.length - 2 && f > PITA[j + 1]) j++; const t = Math.min(1.3, Math.log(f / PITA[j]) / Math.log(PITA[j + 1] / PITA[j])), dB = T[j] + (T[j + 1] - T[j]) * t;
    const a = Math.sqrt(2 * Math.pow(10, dB / 10) / (12000 * 3072) * fs / NB); r = Math.imul(r, 1664525) + 1013904223 | 0; const u = ((r >>> 8) + 1) / 16777217; r = Math.imul(r, 1664525) + 1013904223 | 0; const v = (r >>> 8) / 16777216 * TP, g = a * Math.sqrt(-Math.log(u)); re[k] = g * Math.cos(v); im[k] = g * Math.sin(v); }
  balikFFT(re, im); const B = ctx.createBuffer(1, NB, fs), d = B.getChannelData(0); for (let i = 0; i < NB; i++) d[i] = re[i]; return B; }

// Benturan menurut bahan. nada [Hz, kuat, lama gema s], bising [Hz tengah, Q, kuat, lama s], gebuk = dentum badan (Hz)
const BAHAN = {
  keras: { nada: [[1900, .10, .03], [3300, .06, .02]], bising: [2400, .7, .55, .035], gebuk: 165 },
  baja: { nada: [[523, .20, .55], [1391, .22, .42], [2647, .15, .28], [4170, .08, .16]], bising: [3600, .8, .45, .025], gebuk: 210 },
  kayu: { nada: [[310, .34, .07], [742, .22, .045], [1480, .08, .03]], bising: [1200, .8, .35, .03], gebuk: 150 },
  seng: { nada: [[212, .20, .40], [547, .20, .34], [983, .15, .28], [1765, .12, .20], [2930, .08, .14]], bising: [2100, .5, .60, .16], gebuk: 110 },
  kabel: { nada: [[118, .30, .50], [239, .18, .36], [361, .10, .24]], bising: [2800, 1.2, .22, .03], gebuk: 0 },
  daun: { nada: [], bising: [4200, .45, .42, .16], gebuk: 0 },
  tanah: { nada: [], bising: [520, .6, .55, .07], gebuk: 82 },
  air: { nada: [[410, .10, .10], [640, .07, .07]], bising: [1500, .35, .75, .32], gebuk: 70 }
}, URUT = [1, 0, 3, 2];          // motor ke-n di D.putaran (kiri depan, kanan depan, kiri belakang, kanan belakang) -> nomor di D.rusak

function pasang(o = {}) {
  let ctx = null, bisu = false, siap = false, tutup = false, lalu = 0, tK = 0, klaksonT = 0, klaksonKe = null, dLama = 1e9, vR = 0, wk = 0; const nada = [], bersih = [], kt = { d: 1e9, v: 0, x: 0, z: 0, ada: false }; let utama, gB, nB, gA, gM, gKr, sKr, fKr, pKr, gKl, sKl, gD, oKl = [], rodaT = 0, gR;
  const G = (v, ke) => { const g = ctx.createGain(); g.gain.value = v; g.connect(ke); return g; }, putar = (B, ke, laju = 1) => { const s = ctx.createBufferSource(); s.buffer = B; s.loop = true; s.playbackRate.value = laju; s.connect(ke); s.start(0, Math.random() * 2); return s; };
  function bangun(c) {
    ctx = c; const pres = ctx.createDynamicsCompressor(); pres.threshold.value = -14; pres.ratio.value = 5; pres.connect(ctx.destination); utama = G(0, pres); gD = G(1, utama);
    const re = new Float32Array(17), im = new Float32Array(17); for (let h = 1; h <= 16; h++) { const f = h * 2.399; re[h] = amp(HARM[h - 1]) * Math.cos(f); im[h] = amp(HARM[h - 1]) * Math.sin(f); } const P = ctx.createPeriodicWave(re, im, { disableNormalization: true });
    for (let i = 0; i < 4; i++) { const os = ctx.createOscillator(), g = G(0, gD); os.setPeriodicWave(P); os.frequency.value = 400; os.connect(g); os.start(); nada.push({ os, g, beda: [-.021, .012, .027, -.009][i], f1: 3.1 + i * .73, f2: 7.7 + i * 1.1 }); }
    gB = G(0, gD); gM = G(1, gB); nB = putar(bising(ctx, BISING.baling, 11), gM); { const m = ctx.createOscillator(), md = G(.3, gM.gain); m.frequency.value = 400; m.connect(md); m.start(); nada.m = m; }          // desis berdenyut mengikuti bilah
    gA = G(0, utama); putar(bising(ctx, BISING.angin, 23), gA);
    pKr = ctx.createStereoPanner(); pKr.connect(utama); fKr = ctx.createBiquadFilter(); fKr.type = 'lowpass'; fKr.frequency.value = 8000; fKr.connect(pKr); gKr = G(0, fKr); gR = G(1, gKr); sKr = putar(bising(ctx, BISING.kereta, 37), gR);
    gKl = G(0, fKr); for (const [f, dB] of KLAKSON) { const os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = f; os.connect(G(amp(dB) * 2.2, gKl)); os.start(); oKl.push([os, f]); }
    siap = true;
  }
  const nyalakan = () => { if (tutup) return; if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { bangun(new A({ latencyHint: 'interactive' })); } catch (e) { tutup = true; return; } } if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); };
  const on = (t, n, f) => { t.addEventListener(n, f); bersih.push(() => t.removeEventListener(n, f)); };
  if (!o.ctx) { on(window, 'pointerdown', nyalakan); on(window, 'keydown', e => { nyalakan(); if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) { bisu = !bisu; o.aksi?.(bisu); } }); on(document, 'visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); }); } else bangun(o.ctx);
  const ke = (p, v, t, s) => p.setTargetAtTime(v, t, s);
  // titik kereta terdekat ke telinga: k.q = letak kepala searah jalannya, badan membentang panjang ke belakang
  function dengarKereta(M, dt) {
    const KR = o.kereta, J = o.jalur, k = KR && KR.kini; if (!k || !J) { kt.ada = false; dLama = 1e9; klaksonKe = null; return; } tK -= dt; if (tK > 0) return; const lama = .1 - tK; tK = .1;
    const L = J.panjang, s0 = J.terdekat(M.x, M.z).s, a = k.arah > 0 ? k.q - k.t.panjang : L - k.q, b = a + k.t.panjang, s = s0 < a ? a : s0 > b ? b : s0, p = J.letak(s); kt.x = p[0]; kt.z = p[2]; kt.d = Math.hypot(p[0] - M.x, p[1] + 1.5 - M.y, p[2] - M.z); const h = J.letak(k.arah > 0 ? b : a), dh = Math.hypot(h[0] - M.x, h[1] - M.y, h[2] - M.z); vR = dLama < 1e8 ? Math.max(-40, Math.min(40, (dLama - dh) / lama)) : 0; dLama = dh; kt.v = k.v || 16; kt.ada = kt.d < 1500;
    if (klaksonKe !== k && dh < 420 && vR > 2) { klaksonKe = k; const t = ctx.currentTime + .1; for (const [m, l] of [[0, .9], [1.6, 1.5]]) { gKl.gain.setTargetAtTime(1, t + m, .03); gKl.gain.setTargetAtTime(0, t + m + l, .06); } klaksonT = t + 4; }
  }
  // ---------- benturan dan kerusakan: semua dibuat saat pertama kali diperlukan ----------
  let gT = null, pT = null, desis = null, sR = null, telinga = null, tua = 0; const akhir = {};
  function siapkanTabrak() {
    if (gT) return; pT = ctx.createStereoPanner(); pT.connect(utama); gT = G(.82, pT); const n = ctx.sampleRate | 0, d = (desis = ctx.createBuffer(1, n, n)).getChannelData(0); let r = 77; for (let i = 0; i < n; i++) { r = Math.imul(r, 1664525) + 1013904223 | 0; d[i] = r / 2147483648; }
  }
  function siapkanRusak() {          // dengung timpang (sekali tiap putaran, bukan dua kali) dan rengek motor yang bilahnya hilang
    if (sR) return; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; f.connect(gD); const a = ctx.createOscillator(), b = ctx.createOscillator(), ga = G(0, f), gb = G(0, gD); a.type = 'sawtooth'; b.type = 'triangle'; a.connect(ga); b.connect(gb); a.start(); b.start(); sR = { a, b, ga, gb };
  }
  function letakkan(p) { if (!telinga || !p) return 1; const M = telinga.mata, x = (p.x ?? p[0]) - M.x, y = (p.y ?? p[1]) - M.y, z = (p.z ?? p[2]) - M.z, l = Math.hypot(x, z) || 1; pT.pan.setTargetAtTime(telinga.fpv ? 0 : .6 * Math.min(1, l / 4) * (x * Math.cos(telinga.yaw) + z * Math.sin(telinga.yaw)) / l, ctx.currentTime, .01); return telinga.fpv ? 1 : Math.min(1.2, 1.8 / Math.max(1, Math.hypot(l, y))); }
  function desah(t, f, Q, kuat, lama, jenis = 'bandpass', geser = 1) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = G(0, gT); s.buffer = desis; b.type = jenis; b.Q.value = Q; b.frequency.setValueAtTime(f, t); if (geser !== 1) b.frequency.exponentialRampToValueAtTime(f * geser, t + lama * 2); s.connect(b); b.connect(g); g.gain.setValueAtTime(kuat, t); g.gain.setTargetAtTime(0, t + .002, lama); s.start(t, Math.random() * .5, lama * 6 + .02); s.onended = () => g.disconnect(); return g; }
  function dering(t, f, kuat, lama, jatuh = 1) { const s = ctx.createOscillator(), g = G(0, gT); s.frequency.setValueAtTime(f, t); if (jatuh !== 1) s.frequency.exponentialRampToValueAtTime(f * jatuh, t + lama * 3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuat, t + .0015); g.gain.setTargetAtTime(0, t + .002, lama); s.connect(g); s.start(t); s.stop(t + lama * 7 + .02); s.onended = () => g.disconnect(); }
  const bolehBunyi = (kunci, jeda) => { const t = ctx.currentTime; if (t - (akhir[kunci] ?? -9) < jeda) return false; akhir[kunci] = t; return true; };
  function kejadian(e, D) {
    if (!siap || !e || (!o.ctx && ctx.state !== 'running')) return; const baling = /^baling/.test(e.bagian || ''), daun = e.benda === 'daun'; if (!bolehBunyi(baling ? 'b' : 'k', baling ? .05 : .07)) return; siapkanTabrak();
    const t = ctx.currentTime + .004, B = BAHAN[e.benda] || BAHAN.keras, k = Math.max(.08, Math.min(1, +e.keras || 0)), v = letakkan(e.titik || D && D.p) * Math.pow(k, .7), acak = .94 + Math.random() * .12;
    if (baling) {          // bilah menyapu benda: rentetan ketukan seirama putaran, melambat karena rotornya tertahan
      const w = Math.max(200, D && D.putaran ? Math.max(...D.putaran) : W0), n = daun ? 5 : 3 + Math.round(6 * k); let u = t; for (let i = 0; i < n; i++) { desah(u, (daun ? 3200 : 2900) * acak * (1 - .05 * i), daun ? .5 : 1.4, (daun ? .20 : .62) * v * (1 - i / n * .6), daun ? .012 : .005); u += Math.PI / w * (1 + i * .16) * (daun ? 2 : 1); }
      for (const [f, a, l] of B.nada) dering(t, f * acak, a * v * .8, l * .7);
    } else {
      const [f, Q, a, l] = B.bising; desah(t, f * acak, Q, a * v, l, 'bandpass', e.benda === 'air' ? .35 : 1); for (const [q, c, m] of B.nada) dering(t, q * acak, c * v, m); if (B.gebuk) dering(t, B.gebuk * acak, .75 * v, .045, .55);
      if (e.benda !== 'air' && e.benda !== 'daun') { desah(t + .004, 1350 * acak, 1.6, .30 * v, .012); if (k > .35) desah(t + .028 + Math.random() * .02, 2600, 1.5, .16 * v, .010); }          // badan plastik berderak
      if (e.benda === 'air') for (let i = 0; i < 6; i++) dering(t + .12 + i * .06 + Math.random() * .05, 380 + Math.random() * 500, .05 * v, .03, 1.5);          // gelembung
    }
  }
  function patah(m, titik) { if (!siap || (!o.ctx && ctx.state !== 'running') || !bolehBunyi('p' + m, .1)) return; siapkanTabrak(); const v = letakkan(titik), t = ctx.currentTime + .004; desah(t, 3000, .7, .95 * v, .006, 'highpass'); desah(t + .011, 2200, 1.1, .55 * v, .010); dering(t, 1180, .22 * v, .012, .6); desah(t + .03, 5200, 1.5, .16 * v, .05, 'bandpass', .4); }
  function rusakkan(R, w, t) {
    let k = 0, n = 0; if (R) for (let j = 0; j < 4; j++) { const q = +R[URUT[j]] || 0; if (q > k) { k = q; n = j; } } if (!(k > .02)) { if (sR && tua) { ke(sR.ga.gain, 0, t, .03); ke(sR.gb.gain, 0, t, .03); tua = 0; } return; }
    siapkanRusak(); tua = 1; let r = 0; if (w) for (let j = 0; j < 4; j++) r = Math.max(r, w[j]); const v = (w ? w[n] : W0) / W0, a = Math.min(1.6, r / W0); ke(sR.a.frequency, Math.max(20, 200 * v), t, .02); ke(sR.ga.gain, v < .08 ? 0 : .11 * Math.min(1, k * 1.6) * Math.min(1.5, a) * (.8 + .2 * Math.sin(wk * 37)), t, .02); ke(sR.b.frequency, Math.max(40, 1400 * v), t, .02); ke(sR.gb.gain, v < .08 || k < .5 ? 0 : .045 * (k - .4) * v, t, .02);
  }
  // ---------- bunyi remote: sinyal lemah, sinyal hilang (tiga pip cepat berulang), pulang otomatis (pip panjang teratur), tersambung lagi ----------
  let tPip = 0, radio = '', gP = null;
  function pip(t, f, lama, kuat = .16) {          // nada penyuara kecil: segitiga dengan sedikit harmonik, awal dan akhir dilunakkan
    if (!gP) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 2900; b.Q.value = .8; b.connect(utama); gP = G(1, b); }
    const g = G(0, gP); for (const [n, a, jenis] of [[1, 1, 'square'], [2.01, .18, 'sine']]) { const s = ctx.createOscillator(); s.type = jenis; s.frequency.value = f * n; s.connect(G(a, g)); s.start(t); s.stop(t + lama + .03); if (n === 1) s.onended = () => g.disconnect(); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuat, t + .004); g.gain.setValueAtTime(kuat, t + lama); g.gain.linearRampToValueAtTime(0, t + lama + .012); hitungPip++;
  }
  let hitungPip = 0;
  function bunyiRemote(d, k, diam, t) {
    if (!k) return; const kini = diam ? '' : k.putus ? k.pulang ? 'putus-pulang' : 'putus' : k.pulang ? 'pulang' : k.mutu < .6 && !k.darat ? 'lemah' : ''; if (kini !== radio) { if (radio.startsWith('putus') && !k.putus && !diam) { pip(t + .02, 1900, .07); pip(t + .12, 2700, .11); tPip = 1.1; } else if (radio === 'lemah' && kini === '') tPip = 0; else tPip = Math.min(tPip, .05); radio = kini; }
    if (!kini) return; tPip -= d; if (tPip > 0) return;
    if (kini === 'lemah') { pip(t + .02, 2400, .05, .09); tPip = 2.2 - 1.2 * (1 - k.mutu); } else if (kini === 'putus') { for (let n = 0; n < 3; n++) pip(t + .02 + n * .14, 2900, .075); tPip = .95; } else { pip(t + .02, 2500, .16); if (k.putus) pip(t + .27, 2500, .16); tPip = k.status === 'mendarat' ? .55 : 1.1; }
  }
  function perbarui(dt, i) {
    if (!siap || (!o.ctx && ctx.state !== 'running')) return; lalu += dt; if (lalu < .03) return; const d = lalu; lalu = 0; wk += d; const t = ctx.currentTime, D = i.D, k = i.K, M = i.mata, w = D.putaran, Rk = D.rusak; let r = 0; telinga = i;
    ke(utama.gain, bisu ? 0 : i.diam ? .25 : .9, t, .12); const laju = k ? k.kecepatan : 0, jarak = i.fpv ? .8 : Math.max(.8, Math.hypot(M.x - D.p.x, M.y - D.p.y, M.z - D.p.z)), dekat = Math.min(1.3, 1.6 / jarak);
    for (let n = 0; n < 4; n++) { const N = nada[n], v = (w ? w[n] : W0) / W0, goyang = 1 + N.beda + .011 * Math.sin(wk * N.f1 * .4) + .006 * Math.sin(wk * N.f2 + n) + .012 * Math.min(1, laju / 12) * Math.sin(wk * (N.f2 * 1.9) + n); r += v / 4; ke(N.os.frequency, Math.max(20, 400 * v * goyang), t, .025); const k = Rk ? +Rk[URUT[n]] || 0 : 0; ke(N.g.gain, v < .1 ? 0 : .95 * Math.pow(v, 2.6) * (k ? 1 - .75 * Math.min(1, k) : 1), t, .04); }          // bilah yang hilang tidak lagi memukul udara
    ke(nada.m.frequency, Math.max(20, 400 * r), t, .03); ke(nB.playbackRate, Math.max(.2, r), t, .05); ke(gB.gain, r < .05 ? 0 : .85 * Math.pow(r, 2.8) * (1 + .5 * Math.min(1, laju / 13) + (k ? 2 * (k.daun || 0) : 0)), t, .06); ke(gD.gain, dekat, t, .08); if (Rk || sR) rusakkan(Rk, w, t);
    ke(gA.gain, .12 + (i.pemain ? 0 : Math.pow(laju / 13, 2) * (i.fpv ? .9 : .5) + Math.min(.12, (k ? k.tinggi : 0) * .0015)), t, .25);
    if (M) dengarKereta(M, d); const q = kt.ada ? Math.min(1, 9 / Math.max(9, kt.d)) : 0, dp = 343 / (343 - Math.max(-40, Math.min(40, vR))); ke(gKr.gain, q * 1.1 * Math.min(1.3, kt.v / 16), t, .15); ke(sKr.playbackRate, .85 + .15 * dp * kt.v / 16, t, .2); ke(fKr.frequency, kt.ada ? Math.max(500, 9000 * Math.exp(-kt.d / 260)) : 500, t, .2);
    if (kt.ada) { rodaT += d * kt.v / 20.92 * TP; ke(gR.gain, 1 + .22 * Math.min(1, 25 / kt.d) * Math.max(-1, Math.sin(rodaT) + .5 * Math.sin(rodaT * 2 + 1)), t, .03); const x = kt.x - M.x, z = kt.z - M.z, l = Math.hypot(x, z) || 1; ke(pKr.pan, .75 * Math.min(1, l / 15) * (x * Math.cos(i.yaw) + z * Math.sin(i.yaw)) / l, t, .1); }
    bunyiRemote(d, k, i.diam || D.auto, t);
    if (t < klaksonT) for (const [os, f] of oKl) ke(os.frequency, f * dp, t, .1);
  }
  return { perbarui, nyalakan, kejadian, patah, get pip() { return hitungPip; }, get ctx() { return ctx; }, get bisu() { return bisu; }, set bisu(v) { bisu = !!v; }, buang() { tutup = true; bersih.forEach(f => f()); if (ctx && ctx.close && !o.ctx) ctx.close(); } };
}
return { pasang };
})();

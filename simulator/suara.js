// Suara drone, angin, dan kereta. Dibuat langsung oleh peramban dari ANGKA hasil ukur rekaman GoPro 7 (lepas landas Mavic Mini dan kereta lewat); tidak ada potongan rekamannya di sini.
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
  function perbarui(dt, i) {
    if (!siap || (!o.ctx && ctx.state !== 'running')) return; lalu += dt; if (lalu < .03) return; const d = lalu; lalu = 0; wk += d; const t = ctx.currentTime, D = i.D, k = i.K, M = i.mata, w = D.putaran; let r = 0;
    ke(utama.gain, bisu ? 0 : i.diam ? .25 : .9, t, .12); const laju = k ? k.kecepatan : 0, jarak = i.fpv ? .8 : Math.max(.8, Math.hypot(M.x - D.p.x, M.y - D.p.y, M.z - D.p.z)), dekat = Math.min(1.3, 1.6 / jarak);
    for (let n = 0; n < 4; n++) { const N = nada[n], v = (w ? w[n] : W0) / W0, goyang = 1 + N.beda + .011 * Math.sin(wk * N.f1 * .4) + .006 * Math.sin(wk * N.f2 + n) + .012 * Math.min(1, laju / 12) * Math.sin(wk * (N.f2 * 1.9) + n); r += v / 4; ke(N.os.frequency, Math.max(20, 400 * v * goyang), t, .025); ke(N.g.gain, v < .1 ? 0 : .95 * Math.pow(v, 2.6), t, .04); }
    ke(nada.m.frequency, Math.max(20, 400 * r), t, .03); ke(nB.playbackRate, Math.max(.2, r), t, .05); ke(gB.gain, r < .05 ? 0 : .85 * Math.pow(r, 2.8) * (1 + .5 * Math.min(1, laju / 13) + (k ? 2 * (k.daun || 0) : 0)), t, .06); ke(gD.gain, dekat, t, .08);
    ke(gA.gain, .12 + (i.pemain ? 0 : Math.pow(laju / 13, 2) * (i.fpv ? .9 : .5) + Math.min(.12, (k ? k.tinggi : 0) * .0015)), t, .25);
    if (M) dengarKereta(M, d); const q = kt.ada ? Math.min(1, 9 / Math.max(9, kt.d)) : 0, dp = 343 / (343 - Math.max(-40, Math.min(40, vR))); ke(gKr.gain, q * 1.1 * Math.min(1.3, kt.v / 16), t, .15); ke(sKr.playbackRate, .85 + .15 * dp * kt.v / 16, t, .2); ke(fKr.frequency, kt.ada ? Math.max(500, 9000 * Math.exp(-kt.d / 260)) : 500, t, .2);
    if (kt.ada) { rodaT += d * kt.v / 20.92 * TP; ke(gR.gain, 1 + .22 * Math.min(1, 25 / kt.d) * Math.max(-1, Math.sin(rodaT) + .5 * Math.sin(rodaT * 2 + 1)), t, .03); const x = kt.x - M.x, z = kt.z - M.z, l = Math.hypot(x, z) || 1; ke(pKr.pan, .75 * Math.min(1, l / 15) * (x * Math.cos(i.yaw) + z * Math.sin(i.yaw)) / l, t, .1); }
    if (t < klaksonT) for (const [os, f] of oKl) ke(os.frequency, f * dp, t, .1);
  }
  return { perbarui, nyalakan, get ctx() { return ctx; }, get bisu() { return bisu; }, set bisu(v) { bisu = !!v; }, buang() { tutup = true; bersih.forEach(f => f()); if (ctx && ctx.close && !o.ctx) ctx.close(); } };
}
return { pasang };
})();

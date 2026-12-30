// Super ringan (mutu.js, nama hemat): gambar dibuat jauh lebih murah untuk HP lemah. Satu nama global: Hemat.
//   Hemat.siapkan(engine) dipanggil main.js sesudah mesin dibuat, sebelum modul mana pun membuat bahan. Tidak berbuat apa-apa di tingkat lain.
//   1. Semua ShaderMaterial mendapat #define HEMAT. Shader yang berat (tanah, bangunan, kampus, rel, cahaya) punya jalur pendek di balik penanda itu.
//   2. Warna akhir lensa.js dipasang di ujung tiap shader benda, jadi layar tidak perlu disalin lalu digambar sekali lagi, dan warnanya tetap sama dengan tingkat lain.
window.Hemat = (() => {
  const nyala = () => !!(window.Mutu && Mutu.p.hemat);
  function siapkan(engine) {
    if (!nyala()) return false;
    const P = BABYLON.ShaderMaterial.prototype,
      asli = P.isReady,
      H = '#define HEMAT'; // kelasnya sendiri tidak bisa diganti (ekspor Babylon hanya baca), jadi penandanya disisipkan sebelum shader disusun
    P.isReady = function (...a) {
      const d = this._options.defines;
      if (!d.includes(H)) d.push(H);
      return asli.apply(this, a);
    };
    const g = engine._gl,
      sumber = g.shaderSource.bind(g),
      W = window.Lensa && Lensa.GLSL_WARNA;
    // hanya benda di dunia (semuanya punya warna kabut); lukisan bayangan dan tekstur yang dipanggang tidak disentuh
    if (W)
      g.shaderSource = (s, t) => {
        if (
          /\buniform\s[^;]*\bkabut\b|\bkabut\b.*\buniform\b/.test(t) &&
          /out\s+vec4\s+glFragColor/.test(t) &&
          /void\s+main\s*\(/.test(t) &&
          !/hmtUtama/.test(t)
        )
          t =
            t.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void hmtUtama()') +
            '\n' +
            W +
            '\nvoid main(){hmtUtama();glFragColor.rgb=warnaLayar(glFragColor.rgb);}\n';
        sumber(s, t);
      };
    return true;
  }
  return {
    siapkan,
    get nyala() {
      return nyala();
    },
  };
})();

// Ukuran rel dan pembantu acak.

const B = BABYLON,
  PI = Math.PI,
  SEPUR = 1.067,
  KEPALA = 0.034,
  TR = SEPUR / 2 + KEPALA,
  JARAK = 0.6,
  ULANG = 9.6,
  YBANTAL = -0.166,
  YBALAS = -0.2,
  LEBAR = 2.4; // TR = tengah rel dari garis tengah, ULANG = panjang ulang tekstur (16 bantalan)
const acak = k => {
    k = Math.imul(k ^ (k >>> 15), 2246822519);
    k = Math.imul(k ^ (k >>> 13), 3266489917);
    return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
  },
  dadu = k => () => {
    k = (k + 0x6d2b79f5) | 0;
    let t = Math.imul(k ^ (k >>> 15), 1 | k);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

export { PI, acak, TR, JARAK, YBALAS, dadu, YBANTAL, B, SEPUR, ULANG, LEBAR, KEPALA };

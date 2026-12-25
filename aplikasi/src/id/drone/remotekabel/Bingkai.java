package id.drone.remotekabel;

/** Mencari paket DUML di aliran kabel HP, apa pun bungkusnya, dan membungkus permintaan dengan cara yang sama. Tanpa Android, jadi bisa diuji di komputer. */
final class Bingkai {
    interface Terima { void paket(byte[] b, int awal, int n); }

    /** Bungkus yang dikenal: 55 CC saluran 57 + panjang 4 byte. Saluran 0x4A berisi video dan dilompati. */
    static final int POLOS = 0, BUNGKUS = 1, BUNGKUS_512 = 2;
    private byte[] b = new byte[1 << 17];
    private int n; private long lompat;
    int bungkusTerlihat = -1; long byteMasuk, dilewati, paketSah;

    static int crc8(byte[] p, int o, int n) { int v = 0x77; for (int i = 0; i < n; i++) { v ^= p[o + i] & 255; for (int k = 0; k < 8; k++) v = (v & 1) != 0 ? v >> 1 ^ 0x8C : v >> 1; } return v; }
    static int crc16(byte[] p, int o, int n) { int v = 0x3692; for (int i = 0; i < n; i++) { v ^= p[o + i] & 255; for (int k = 0; k < 8; k++) v = (v & 1) != 0 ? v >> 1 ^ 0x8408 : v >> 1; } return v; }

    void masuk(byte[] d, int m, Terima t) {
        byteMasuk += m; int o = 0;
        if (lompat > 0) { int k = (int) Math.min(lompat, m); lompat -= k; o = k; }
        if (n + m - o > b.length) n = 0;
        System.arraycopy(d, o, b, n, m - o); n += m - o; int i = 0;
        while (i < n) {
            if (b[i] != 0x55) { if (b[i] != 0) dilewati++; i++; continue; }
            if (n - i < 8) break;
            if ((b[i + 1] & 255) == 0xCC && (b[i + 3] & 255) == 0x57) {
                long L = (b[i + 4] & 255L) | (b[i + 5] & 255L) << 8 | (b[i + 6] & 255L) << 16 | (b[i + 7] & 255L) << 24;
                if (L > 0 && L < 1 << 20) {
                    bungkusTerlihat = b[i + 2] & 255;
                    if ((b[i + 2] & 255) == 0x4A) { long ada = n - i - 8; if (ada >= L) i += 8 + (int) L; else { lompat = L - ada; i = n; } }
                    else i += 8;
                    continue;
                }
            }
            int p = (b[i + 1] & 255 | (b[i + 2] & 255) << 8) & 0x3FF;
            if (p < 13 || crc8(b, i, 3) != (b[i + 3] & 255)) { i++; dilewati++; continue; }
            if (n - i < p) break;
            if (crc16(b, i, p - 2) != (b[i + p - 2] & 255 | (b[i + p - 1] & 255) << 8)) { i++; dilewati++; continue; }
            paketSah++; t.paket(b, i, p); i += p;
        }
        System.arraycopy(b, i, b, 0, n - i); n -= i;
    }

    static byte[] paket(int dari, int urut, int perintah, byte[] isi) {
        int p = 13 + isi.length; byte[] d = new byte[p];
        d[0] = 0x55; d[1] = (byte) p; d[2] = (byte) (p >> 8 | 4); d[3] = (byte) crc8(d, 0, 3); d[4] = (byte) dari; d[5] = 6; d[6] = (byte) urut; d[7] = (byte) (urut >> 8); d[8] = 0x40; d[9] = 6; d[10] = (byte) perintah;
        System.arraycopy(isi, 0, d, 11, isi.length); int c = crc16(d, 0, p - 2); d[p - 2] = (byte) c; d[p - 1] = (byte) (c >> 8); return d;
    }

    static byte[] bungkus(byte[] d, int cara) {
        if (cara == POLOS) return d;
        int p = 8 + d.length; byte[] w = new byte[cara == BUNGKUS_512 ? (p + 511) / 512 * 512 : p];
        w[0] = 0x55; w[1] = (byte) 0xCC; w[2] = 0x49; w[3] = 0x57; w[4] = (byte) d.length; w[5] = (byte) (d.length >> 8); System.arraycopy(d, 0, w, 8, d.length); return w;
    }
}

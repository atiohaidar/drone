package id.drone.remotekabel;
import java.io.*; import java.util.*;
/** Aliran tiruan: tiga bungkus, video di antaranya, potongan acak, sampah. Paket yang lolos ditulis ke berkas untuk diuji remote.js */
public class TesBingkai {
    static void u16(byte[] d, int i, int v) { d[i] = (byte) v; d[i + 1] = (byte) (v >> 8); }
    static byte[] balas(int id, byte[] isi) { byte[] p = Bingkai.paket(6, 7, id, isi); p[5] = 0x0A; p[8] = (byte) 0x80; int c = Bingkai.crc16(p, 0, p.length - 2); u16(p, p.length - 2, c); return p; }
    public static void main(String[] a) throws Exception {
        Random r = new Random(5); int gagal = 0; byte[] stik = new byte[25]; for (int i : new int[]{2, 5, 8, 11, 14}) u16(stik, i, 1024); u16(stik, 5, 1684); u16(stik, 11, 364); byte[] dorong = new byte[17]; for (int i = 0; i < 10; i += 2) u16(dorong, i, 1024); u16(dorong, 0, 1354); dorong[12] = 0x40;
        try (FileOutputStream f = new FileOutputStream(a[0])) {
            for (int cara = 0; cara < 3; cara++) for (int acak = 0; acak < 200; acak++) {
                ByteArrayOutputStream s = new ByteArrayOutputStream(); byte[] sampah = new byte[r.nextInt(90)]; r.nextBytes(sampah); s.write(sampah); int kirim = 0;
                for (int k = 0; k < 12; k++) { byte[] p = k % 3 == 0 ? balas(5, dorong) : balas(1, stik); s.write(Bingkai.bungkus(p, cara)); kirim++; if (r.nextInt(3) == 0) { byte[] v = new byte[r.nextInt(40000) + 1], h = {0x55, (byte) 0xCC, 0x4A, 0x57, (byte) v.length, (byte) (v.length >> 8), 0, 0}; r.nextBytes(v); s.write(h); s.write(v); } }
                byte[] d = s.toByteArray(); Bingkai g = new Bingkai(); int[] n = {0}; ByteArrayOutputStream keluar = new ByteArrayOutputStream();
                for (int i = 0; i < d.length; ) { int m = Math.min(d.length - i, 1 + r.nextInt(16384)); g.masuk(Arrays.copyOfRange(d, i, i + m), m, (b, o, p) -> { n[0]++; keluar.write(b, o, p); }); i += m; }
                if (n[0] < kirim - (sampah.length > 0 ? 1 : 0) || n[0] > kirim) { gagal++; if (gagal < 4) System.out.println("cara " + cara + " dapat " + n[0] + " dari " + kirim); } if (acak == 0) f.write(keluar.toByteArray());
            }
            for (int id : new int[]{1, 0x24}) { StringBuilder s = new StringBuilder(); for (byte x : Bingkai.paket(0x0A, 0x34eb, id, id == 1 ? new byte[0] : new byte[]{1})) s.append(String.format("%02x", x)); System.out.println("minta " + id + " " + s); }
        }
        System.out.println(gagal == 0 ? "ok  600 aliran terbaca" : "GAGAL " + gagal); System.exit(gagal == 0 ? 0 : 1);
    }
}

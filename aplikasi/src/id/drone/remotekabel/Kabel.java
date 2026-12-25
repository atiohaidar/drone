package id.drone.remotekabel;

import android.app.PendingIntent;
import android.content.*;
import android.hardware.usb.*;
import android.os.*;
import android.util.Base64;
import java.io.*;
import java.util.*;

/** Remote DJI lewat kabel bawaannya: remote menjadi pengendali USB, HP menjadi aksesorinya. Hanya meminta letak stik dan tombol, tidak pernah mengirim perintah ke drone. */
final class Kabel {
    private static final String IZIN = "id.drone.remotekabel.IZIN";
    private final Context k; private final UsbManager usb; private final Handler utama = new Handler(Looper.getMainLooper()); final Runnable padaUbah;
    private final ArrayDeque<byte[]> antre = new ArrayDeque<>(); private final TreeMap<String, int[]> hitung = new TreeMap<>(); private final ArrayDeque<String> catatan = new ArrayDeque<>(); private final StringBuilder mentah = new StringBuilder(); private int nMentah; private boolean ditanya;
    private volatile ParcelFileDescriptor pfd; private volatile int giliran; private volatile long tJawab, tDorong, tBuka; private volatile boolean terkunci; private volatile String keadaan = "Colokkan kabel remote ke HP, lalu nyalakan remotenya."; private Bingkai bingkai = new Bingkai();
    private final long mulai = SystemClock.elapsedRealtime();

    Kabel(Context k, Runnable padaUbah) {
        this.k = k; this.padaUbah = padaUbah; usb = (UsbManager) k.getSystemService(Context.USB_SERVICE);
        IntentFilter f = new IntentFilter(IZIN); f.addAction(UsbManager.ACTION_USB_ACCESSORY_DETACHED);
        if (Build.VERSION.SDK_INT >= 33) k.registerReceiver(kabar, f, Context.RECEIVER_NOT_EXPORTED); else k.registerReceiver(kabar, f);
    }

    private final BroadcastReceiver kabar = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            if (IZIN.equals(i.getAction())) { if (i.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false)) cari(false); else setel("Izin kabel ditolak. Tekan tulisan ini untuk mencoba lagi."); }
            else { ditanya = false; tutup("Kabel remote dicabut."); }
        }
    };

    private void setel(String s) { if (!s.equals(keadaan)) { keadaan = s; catat(s); } utama.post(padaUbah); }
    void catat(String s) { synchronized (catatan) { catatan.add(String.format(Locale.US, "%7.1f  %s", (SystemClock.elapsedRealtime() - mulai) / 1000f, s)); if (catatan.size() > 80) catatan.poll(); } }
    boolean hidup() { return SystemClock.elapsedRealtime() - Math.max(tJawab, tDorong) < 600 && pfd != null; }
    String keadaan() { return keadaan; }

    /** Dipanggil saat aplikasi tampil, kabel masuk, atau pengguna menekan tulisan keadaan. */
    void cari(boolean diminta) {
        if (pfd != null) return; UsbAccessory[] L = usb.getAccessoryList();
        if (L == null || L.length == 0) { if (diminta) catat("Dicari: tidak ada aksesori"); setel("Remote belum terlihat. Colokkan kabelnya dan nyalakan remote. Kalau sudah, cabut lalu colokkan lagi."); return; }
        UsbAccessory a = L[0]; catat("Aksesori: " + a.getManufacturer() + " / " + a.getModel() + " / " + a.getDescription() + " / " + a.getVersion());
        if (!usb.hasPermission(a)) { if (ditanya && !diminta) return; ditanya = true; setel("Remote terlihat. Izinkan aplikasi ini memakainya."); int fl = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0; usb.requestPermission(a, PendingIntent.getBroadcast(k, 0, new Intent(IZIN).setPackage(k.getPackageName()), fl)); return; }
        try { ParcelFileDescriptor p = usb.openAccessory(a); if (p == null) throw new IOException("kosong"); mulaiBaca(p); }
        catch (Exception e) { catat("Gagal membuka: " + e); setel("Remote tidak bisa dibuka. Tutup DJI Fly, lalu cabut dan colokkan kabelnya lagi."); }
    }

    private void mulaiBaca(final ParcelFileDescriptor p) {
        pfd = p; bingkai = new Bingkai(); terkunci = false; giliran = 0; tJawab = tDorong = 0; tBuka = SystemClock.elapsedRealtime(); setel("Kabel terbuka, menunggu jawaban remote.");
        final Bingkai bg = bingkai; Thread baca = new Thread(() -> {
            byte[] b = new byte[16384]; FileInputStream in = new FileInputStream(p.getFileDescriptor());
            try { while (pfd == p) { int n = in.read(b); if (n < 0) break; if (n == 0) continue; if (bg.paketSah == 0 && nMentah < 768) rekamMentah(b, n); bg.masuk(b, n, this::terima); } } catch (IOException e) { catat("Baca berhenti: " + e.getMessage()); }
            if (pfd == p) tutup("Sambungan kabel terputus. Cabut lalu colokkan lagi.");
        }, "kabel-baca"), tulis = new Thread(() -> {
            FileOutputStream out = new FileOutputStream(p.getFileDescriptor()); int urut = 0x34eb, i = 0; long tMode = 0, tGanti = SystemClock.elapsedRealtime();
            try {
                while (pfd == p) {
                    long t = SystemClock.elapsedRealtime(); if (terkunci && t - tJawab > 3000) terkunci = false;
                    if (!terkunci && t - tGanti > 700) { giliran = (giliran + 1) % 6; tGanti = t; tMode = 0; }           // enam cara meminta dicoba bergantian sampai remote menjawab
                    int dari = giliran < 3 ? 0x0A : 0x02, cara = new int[]{Bingkai.BUNGKUS, Bingkai.POLOS, Bingkai.BUNGKUS_512}[giliran % 3];
                    if (t - tMode > 1000 && t - tJawab > 1000) { tMode = t; out.write(Bingkai.bungkus(Bingkai.paket(dari, urut++ & 0xFFFF, 0x24, new byte[]{1}), cara)); }
                    out.write(Bingkai.bungkus(Bingkai.paket(dari, urut++ & 0xFFFF, 0x01, new byte[0]), cara)); if (i++ % 3 == 0) out.write(Bingkai.bungkus(Bingkai.paket(dari, urut++ & 0xFFFF, 0x27, new byte[0]), cara));
                    Thread.sleep(terkunci ? 10 : 40);
                    if (!hidup() && t - tBuka > 6000) setel(bg.paketSah > 0 ? "Remote terbaca tetapi stiknya belum. Tekan di sini untuk laporan." : "Remote belum menjawab. Tekan di sini untuk laporan.");
                }
            } catch (IOException e) { catat("Tulis berhenti: " + e.getMessage()); } catch (InterruptedException ignored) { }
        }, "kabel-tulis");
        baca.setDaemon(true); tulis.setDaemon(true); baca.start(); tulis.start();
    }

    private void terima(byte[] b, int o, int n) {
        int kel = b[o + 9] & 255, id = b[o + 10] & 255; String nama = String.format("%02x>%02x %02x/%02x n%d", b[o + 4], b[o + 5], kel, id, n);
        synchronized (hitung) { int[] h = hitung.get(nama); if (h == null && hitung.size() < 60) { hitung.put(nama, h = new int[1]); if (kel == 6) catat(nama + "  " + heks(b, o + 11, Math.min(n - 13, 48))); } if (h != null) h[0]++; }
        if (kel != 6 || !(id == 1 && n == 38 || id == 0x27 && n == 58 || id == 5 && n >= 23)) return;
        boolean dulu = hidup(); long t = SystemClock.elapsedRealtime(); if (id == 5) tDorong = t; else { tJawab = t; if (!terkunci) { terkunci = true; catat("Dijawab dengan cara " + giliran); } }
        synchronized (antre) { if (antre.size() > 40) antre.poll(); antre.add(Arrays.copyOfRange(b, o, o + n)); } if (!dulu) setel("Remote tersambung.");
    }

    private void rekamMentah(byte[] b, int n) { synchronized (mentah) { int m = Math.min(n, 768 - nMentah); mentah.append(heks(b, 0, m)).append('\n'); nMentah += m; } }
    private static String heks(byte[] b, int o, int n) { StringBuilder s = new StringBuilder(); for (int i = 0; i < n; i++) s.append(String.format("%02x", b[o + i])); return s.toString(); }

    /** Paket stik dan tombol sejak panggilan terakhir, dirangkai lalu base64. */
    String ambil() { ByteArrayOutputStream s = new ByteArrayOutputStream(); synchronized (antre) { for (byte[] p; (p = antre.poll()) != null; ) s.write(p, 0, p.length); } return s.size() == 0 ? "" : Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP); }

    String laporan() {
        StringBuilder s = new StringBuilder("Laporan Remote Kabel 1\nAndroid " + Build.VERSION.RELEASE + ", " + Build.MANUFACTURER + " " + Build.MODEL + "\nKeadaan: " + keadaan + "\n"); Bingkai g = bingkai;
        s.append("Masuk ").append(g.byteMasuk).append(" byte, paket sah ").append(g.paketSah).append(", dilewati ").append(g.dilewati).append(", bungkus ").append(g.bungkusTerlihat).append(", cara ").append(giliran).append(terkunci ? " (dijawab)" : "").append("\n\nCatatan\n");
        synchronized (catatan) { for (String c : catatan) s.append(c).append('\n'); } s.append("\nPaket\n"); synchronized (hitung) { for (Map.Entry<String, int[]> e : hitung.entrySet()) s.append(e.getKey()).append("  x").append(e.getValue()[0]).append('\n'); }
        synchronized (mentah) { if (g.paketSah == 0 && mentah.length() > 0) s.append("\nData awal\n").append(mentah); } return s.toString();
    }

    void tutup(String sebab) { ParcelFileDescriptor p = pfd; pfd = null; terkunci = false; if (p != null) try { p.close(); } catch (IOException ignored) { } setel(sebab); }
    void selesai() { tutup("Selesai."); try { k.unregisterReceiver(kabar); } catch (Exception ignored) { } }
}

package id.drone.remotekabel;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;

/** Membuka simulator satu layar penuh dan meneruskan stik remote ke halamannya. */
public class Utama extends Activity {
    private static final String RUMAH = "atiohaidar.github.io", ALAMAT = "https://" + RUMAH + "/drone/"; private WebView w; private TextView st; private Kabel kabel;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        FrameLayout f = new FrameLayout(this); w = new WebView(this); w.setBackgroundColor(Color.BLACK); f.addView(w); st = new TextView(this); st.setTextColor(Color.WHITE); st.setBackgroundColor(0xCC16202A); st.setTextSize(13); int d = (int) (8 * getResources().getDisplayMetrics().density); st.setPadding(d * 2, d, d * 2, d);
        f.addView(st, new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL)); setContentView(f); kabel = new Kabel(this, this::perbarui); st.setOnClickListener(v -> menu());
        WebSettings s = w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        w.addJavascriptInterface(new Jembatan(), "RemoteKabel"); w.setWebChromeClient(new WebChromeClient());
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { Uri u = r.getUrl(); if ("https".equals(u.getScheme()) && RUMAH.equals(u.getHost())) return false; try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { } return true; }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) { kabel.catat("Halaman gagal: " + e.getDescription()); v.loadData("<body style='background:%23111;color:%23eee;font:18px sans-serif;padding:15vh 10vw'>Simulator belum bisa dimuat. Periksa internet, lalu buka lagi aplikasinya.", "text/html; charset=utf-8", null); } }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail g) { recreate(); return true; }
        });
        w.loadUrl(ALAMAT); perbarui(); kabel.cari(false);
    }

    final class Jembatan { @JavascriptInterface public String ambil() { return kabel.ambil(); } @JavascriptInterface public void cari() { runOnUiThread(() -> kabel.cari(true)); } }

    private void perbarui() { if (kabel == null) return; st.setText(kabel.keadaan()); st.setVisibility(kabel.hidup() ? View.GONE : View.VISIBLE); }
    private void menu() {
        kabel.cari(true); String l = kabel.laporan(); TextView t = new TextView(this); t.setText(l); t.setTextSize(11); t.setTypeface(android.graphics.Typeface.MONOSPACE); t.setTextIsSelectable(true); ScrollView g = new ScrollView(this); g.setPadding(40, 20, 40, 0); g.addView(t);
        new AlertDialog.Builder(this).setTitle("Remote lewat kabel").setView(g).setPositiveButton("Bagikan laporan", (a, i) -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, kabel.laporan()), "Bagikan laporan"))).setNegativeButton("Tutup", null).show();
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); kabel.cari(false); }
    @Override protected void onResume() { super.onResume(); w.onResume(); kabel.cari(false); }
    @Override protected void onPause() { w.onPause(); super.onPause(); }
    @Override protected void onDestroy() { kabel.selesai(); w.destroy(); super.onDestroy(); }
    @Override public void onBackPressed() { new AlertDialog.Builder(this).setMessage("Keluar dari simulator?").setPositiveButton("Keluar", (a, i) -> finish()).setNegativeButton("Lanjut terbang", null).show(); }
    @Override public void onWindowFocusChanged(boolean ada) { super.onWindowFocusChanged(ada); if (ada) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
}

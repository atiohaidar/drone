#!/bin/bash
# Bangun aplikasi Android tanpa Gradle. Kunci tanda tangan dibuat sekali di kunci/ (jangan masuk repo; kalau hilang, aplikasi lama harus dihapus dulu di HP)
set -e; cd "$(dirname "$0")"; unset JAVA_TOOL_OPTIONS; T=sdk/android-15; [ -x $T/aapt2 ] || T=$(dirname $(find sdk -name aapt2 | head -1)); P=$(find sdk -name android.jar | head -1); rm -rf kerja; mkdir -p kerja/kelas kunci
$T/aapt2 compile --dir res -o kerja/res.zip; $T/aapt2 link -o kerja/a.apk -I $P --manifest AndroidManifest.xml kerja/res.zip
javac -nowarn -source 11 -target 11 -classpath $P -d kerja/kelas $(find src -name '*.java') 2>&1 | grep -v "^warning\|^Note\|warnings\?$" || true
$T/d8 --release --min-api 24 --lib $P --output kerja $(find kerja/kelas -name '*.class'); (cd kerja; zip -q a.apk classes.dex); $T/zipalign -f 4 kerja/a.apk kerja/b.apk
[ -f kunci/k.jks ] || { head -c 24 /dev/urandom | base64 > kunci/sandi; keytool -genkeypair -keystore kunci/k.jks -storepass:file kunci/sandi -alias k -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Remote Kabel" 2>/dev/null; chmod 600 kunci/*; }
$T/apksigner sign --ks kunci/k.jks --ks-pass file:kunci/sandi --out remote-kabel.apk kerja/b.apk; $T/apksigner verify --print-certs remote-kabel.apk | head -1; $T/aapt2 dump badging remote-kabel.apk | head -4; ls -la remote-kabel.apk

#!/bin/bash
# Tes utama terhadap simulator/, bersamaan (uji.sh membatasi tiga peramban). Pakai: uji/utama.sh FOLDERLOG ; FOLDERLOG/kode harus 9 baris, semua 0
cd "$(dirname "$0")/.."; T=$1; rm -rf "$T"; mkdir -p "$T"; A=simulator/index.html; R=uji/utama
j(){ n=$1; shift; (uji/uji.sh $A "$@" --detik 280 --hasil "$T/$n" >"$T/$n.txt" 2>&1; echo "$n $?" >>"$T/kode")& }
node $R/kendali.cjs >"$T/kendali.txt" 2>&1; echo "kendali $?" >>"$T/kode"
j hp $R/hp.js --hp 1 --pandang 2 --w 844 --h 390 --layar tidur; j naik $R/naik.js --w 320 --h 180; j telat $R/telat.js --w 320 --h 180
j halangan $R/halangan.js --w 320 --h 180; j gerbang $R/gerbang.js --w 320 --h 180; j misi $R/misi.js --w 640 --h 360; j misi2 $R/misi2.js --w 640 --h 360
(timeout 280 node $R/pilih.mjs >"$T/pilih.txt" 2>&1; echo "pilih $?" >>"$T/kode")&
wait; cat "$T/kode"

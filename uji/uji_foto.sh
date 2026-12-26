#!/bin/bash
# Antrean tes: paling banyak tiga peramban sekaligus, mana yang kosong duluan. Pakai: alat/uji.sh ALAMAT TUGAS.js [--w 960] [--h 540] [--detik 120] [--hasil FOLDER] [--ARG nilai]
D=$(cd "$(dirname "$0")" && pwd); for i in $(seq 3000); do for s in 1 2 3; do exec 9>/tmp/uji-drone.$s; flock -n 9 && exec node "$D/uji_foto.mjs" "$@"; done; exec 9>&-; sleep 0.$((RANDOM%5+3)); done; echo 'antrean tes penuh'; exit 3

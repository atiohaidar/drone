// Fakta drone di layar memuat. Tiap isi diperiksa ke naskah sumbernya (27 Desember 2026): buku panduan DJI Mavic Mini v1.0 dan panduan siswa NASA
window.Fakta = (() => {
  const dji = h => [
      'Buku panduan DJI Mavic Mini, hal. ' + h,
      'https://dl.djicdn.com/downloads/Mavic_Mini/Mavic_Mini_User_Manual_v1.0_en.pdf#page=' + h,
    ],
    NASA = h => [
      'NASA, The Science Behind Quadcopters, hal. ' + h,
      'https://www.nasa.gov/wp-content/uploads/2020/05/aam-science-behind-quadcopters-reader-student-guide_0.pdf#page=' +
        h,
    ];
  const isi = [
    [
      'Baling-baling',
      'Dua baling-baling berputar searah jarum jam, dua lagi berlawanan.',
      'Kalau semuanya searah, badan drone ikut berputar sendiri.',
      NASA(5),
    ],
    [
      'Baling-baling',
      'Satu bilah patah? Ganti keduanya di motor itu.',
      'Pakai dua bilah dan baut dari bungkus yang sama. Jangan dicampur.',
      dji(19),
    ],
    [
      'Baut baling-baling',
      'Cek kekencangan baut baling-baling tiap 30 jam terbang.',
      'Kira-kira setiap 60 kali terbang.',
      dji(19),
    ],
    [
      'Motor',
      'Jangan pegang motor setelah mendarat, bisa panas.',
      'Lubang anginnya juga jangan sampai tertutup.',
      dji(19),
    ],
    [
      'Motor',
      'Drone tidak punya setir. Ia bergerak dengan mengubah putaran tiap baling-baling.',
      'Sisi yang berputar lebih cepat terangkat, lalu drone meluncur ke sisi lainnya.',
      NASA(4),
    ],
    [
      'Baterai',
      'Habis terbang, tunggu baterai dingin dulu baru diisi.',
      'Suhu paling bagus untuk mengisi adalah 22 sampai 28°C.',
      dji(22),
    ],
    [
      'Baterai',
      'Drone mau disimpan lebih dari 10 hari? Jangan simpan baterainya dalam keadaan penuh.',
      'Sisakan 39 sampai 75 persen.',
      dji(20),
    ],
    [
      'Baterai',
      'Baterai yang terlalu kosong bisa masuk mode tidur.',
      'Isi dayanya untuk membangunkannya lagi.',
      dji(19),
    ],
    [
      'Gimbal',
      'Gimbal menjaga kamera tetap stabil di tiga arah.',
      'Bagian dalamnya halus. Benturan, debu, atau pasir bisa membuatnya bermasalah.',
      dji(23),
    ],
    [
      'Sensor bawah',
      'Di atas air, sensor bawah drone bisa bingung.',
      'Kamera kecil di perutnya butuh permukaan yang bermotif untuk menjaga posisi.',
      dji(16),
    ],
    [
      'Kompas',
      'Kompas drone bisa terganggu logam besar.',
      'Jangan kalibrasi dekat mobil, jembatan, atau bangunan berangka baja.',
      dji(44),
    ],
  ];
  function pasang(w) {
    const buat = (t, c, x) => {
        const e = document.createElement(t);
        e.className = c;
        if (x) e.textContent = x;
        return e;
      },
      k = buat('div', 'fk'),
      j = buat('small', ''),
      b = buat('h2', ''),
      p = buat('p', ''),
      s = buat('a', '');
    s.target = '_blank';
    s.rel = 'noopener';
    const l = buat('button', '', 'Fakta lain');
    l.type = 'button';
    const kaki = buat('div', 'kk2');
    kaki.append(s, l);
    k.append(j, b, p, kaki);
    w.prepend(k);
    let n = 0;
    try {
      n = +localStorage.getItem('drone-fakta') || 0;
    } catch {}
    let t = 0;
    const u = new URLSearchParams(location.search).get('fakta');
    if (u !== null) n = +u;
    const tampil = () => {
      const f = isi[n++ % isi.length];
      j.textContent = 'Tahukah kamu? ' + f[0];
      b.textContent = f[1];
      p.textContent = f[2];
      s.textContent = 'Sumber: ' + f[3][0];
      s.href = f[3][1];
      try {
        localStorage.setItem('drone-fakta', n % isi.length);
      } catch {}
      clearTimeout(t);
      t = setTimeout(() => {
        if (!w.hidden) tampil();
      }, 9000);
    };
    l.onclick = tampil;
    tampil();
  }
  return { isi, pasang };
})();

/* Hero: debu emas dari logo membentuk candlestick yang terus berjalan.
   Hanya ilustrasi, bukan data harga sungguhan. */
(() => {
  const hero = document.getElementById('hero'), cv = hero?.querySelector('canvas');
  if (!cv) return;
  const g = cv.getContext('2d'), koin = hero.querySelector('.koin'), isi = hero.querySelector('.koin-isi');
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PER = 15, KECEPATAN = 11;
  let W, H, dpr, langkah, lebar, atas, tinggi, candle = [], bintang = [], geser = 0, harga = 50, min, max, terakhir = 0, jalan = false, waktu = 0, asal = { x: 0, y: 0 };
  const acak = (a, b) => a + Math.random() * (b - a);

  function baru(bentuk) {
    const o = harga, arah = Math.random() < .545 ? 1 : -1, badan = acak(.8, 4.4) * arah;
    const c = o + badan;
    harga = c;
    return { o, c, h: Math.max(o, c) + acak(.3, 2.4), l: Math.min(o, c) - acak(.3, 2.4), umur: bentuk, p: Array.from({ length: PER }, (_, i) => ({ x: 0, y: 0, i, s: acak(.8, 2), f: acak(0, 6.3), k: acak(2.2, 4.6) })) };
  }
  function sebar(c, awal) {
    for (const p of c.p) {
      if (awal) { p.x = acak(0, W); p.y = acak(0, H); }
      else { const a = acak(0, 6.3), r = asal.r * acak(.7, 1.05); p.x = asal.x + Math.cos(a) * r; p.y = asal.y + Math.sin(a) * r; }
    }
  }
  function ukur() {
    const r = hero.getBoundingClientRect(), k = koin.getBoundingClientRect();
    const Wl = W; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 1.75);
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    langkah = W < 760 ? 19 : 27; lebar = W < 760 ? 9 : 13;
    tinggi = Math.min(210, H * .25); if (W < 760) tinggi = 150; atas = H - tinggi - 26;
    asal = { x: k.left - r.left + k.width / 2, y: k.top - r.top + k.height * .63, r: k.width * .5 };
    if (Wl !== W) {
      const n = Math.ceil(W / langkah) + 1; geser = 0;
      for (let coba = 0; coba < 60; coba++) {   // pilih susunan awal yang naik, supaya komposisinya enak dilihat
        candle = []; harga = 50;
        for (let i = 0; i < n; i++) candle.push(baru(diam ? 9 : -.2 - i * .022));
        const lo = Math.min(...candle.map(c => c.l)), hi = Math.max(...candle.map(c => c.h));
        if ((harga - lo) / (hi - lo) > .8 && (50 - lo) / (hi - lo) < .3) break;
      }
      candle.forEach(c => sebar(c, true));
      bintang = Array.from({ length: W < 760 ? 46 : 130 }, () => ({ x: Math.random(), y: Math.random() * .85, s: acak(.7, 2.1), f: acak(0, 6.3) }));
      min = null;
    }
  }
  const Y = v => atas + (1 - (v - min) / (max - min || 1)) * tinggi;

  function gambar(dt) {
    waktu += dt; g.clearRect(0, 0, W, H);
    for (const b of bintang) { g.globalAlpha = Math.max(0, .42 + .38 * Math.sin(waktu * .8 + b.f)); g.fillStyle = '#f0cf95'; g.fillRect(b.x * W, b.y * H, b.s, b.s); }
    geser += dt * KECEPATAN;
    if (geser >= langkah) { geser -= langkah; candle.shift(); const c = baru(0); sebar(c); candle.push(c); }
    let lo = Infinity, hi = -Infinity; for (const c of candle) { lo = Math.min(lo, c.l); hi = Math.max(hi, c.h); }
    if (min == null) { min = lo; max = hi; } else { const e = 1 - Math.exp(-dt * 1.6); min += (lo - min) * e; max += (hi - max) * e; }

    candle.forEach((c, i) => {
      c.umur += dt;
      const x = i * langkah - geser + langkah * .2, tgh = x + lebar / 2, naik = c.c >= c.o;
      const yo = Y(c.o), yc = Y(c.c), yh = Y(c.h), yl = Y(c.l), a = Math.min(yo, yc), t = Math.max(3, Math.abs(yo - yc));
      const jadi = Math.max(0, Math.min(1, (c.umur - .5) / 1.3)), pudar = Math.min(1, (i + 1) / 5);
      if (jadi > 0) {
        g.globalAlpha = jadi * pudar * .8; g.strokeStyle = naik ? '#b98a43' : '#66719b'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(tgh, yh); g.lineTo(tgh, a); g.moveTo(tgh, a + t); g.lineTo(tgh, yl); g.stroke();
        if (naik) { g.fillStyle = '#d9a24c'; g.fillRect(x, a, lebar, t); } else { g.fillStyle = '#141b36'; g.fillRect(x, a, lebar, t); g.strokeRect(x + .6, a + .6, lebar - 1.2, Math.max(1, t - 1.2)); }
      }
      const e = c.umur < 0 ? 0 : 1;
      for (const p of c.p) {
        let tx, ty;
        if (p.i < 5) { tx = tgh; ty = yh + (yl - yh) * p.i / 4; }
        else { const q = (p.i - 5) / (PER - 5), kel = q * 2; tx = kel < 1 ? x : x + lebar; ty = a + t * (kel % 1); }
        if (e && !diam) { const s = 1 - Math.exp(-dt * p.k); p.x += (tx - p.x) * s; p.y += (ty - p.y) * s; } else if (diam) { p.x = tx; p.y = ty; } else { p.x += Math.sin(waktu + p.f) * .12; p.y += Math.cos(waktu + p.f) * .12; }
        if (!diam) p.x -= dt * KECEPATAN;
        const jauh = Math.min(1, (Math.abs(p.x - tx) + Math.abs(p.y - ty)) / 60);
        g.globalAlpha = (.35 + .3 * Math.sin(waktu * 2 + p.f) + .35 * jauh) * pudar;
        g.fillStyle = naik || jauh > .4 ? '#ffd98f' : '#aab4d6'; g.fillRect(p.x, p.y, p.s, p.s);
      }
    });
    g.globalAlpha = 1;
  }
  function putar(t) { if (!jalan) return; const dt = Math.min(.05, (t - terakhir) / 1000 || 0); terakhir = t; gambar(dt); requestAnimationFrame(putar); }
  const atur = b => { if (b && !jalan && !diam) { jalan = true; terakhir = performance.now(); requestAnimationFrame(putar); } else if (!b) jalan = false; };

  ukur(); if (diam) gambar(0);
  let tunda; new ResizeObserver(() => { clearTimeout(tunda); tunda = setTimeout(() => { ukur(); if (diam) gambar(0); }, 120); }).observe(hero);
  let tampak = true;
  new IntersectionObserver(e => { tampak = e[0].isIntersecting; atur(tampak && !document.hidden); }).observe(hero);
  document.addEventListener('visibilitychange', () => atur(tampak && !document.hidden));
  if (!diam && matchMedia('(hover: hover)').matches) hero.addEventListener('pointermove', e => {
    const r = koin.getBoundingClientRect();
    isi.style.setProperty('--ry', ((e.clientX - r.left - r.width / 2) / innerWidth * 16).toFixed(1) + 'deg');
    isi.style.setProperty('--rx', (-(e.clientY - r.top - r.height / 2) / innerHeight * 12).toFixed(1) + 'deg');
  }, { passive: true });
})();

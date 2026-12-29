/* Rak materi + pembaca PDF (PDF.js dimuat hanya saat materi dibuka) */
(() => {
  const { $, $$, teks, aman, besar, berkas, ukuran, muat, kosong, gagal } = SFX;
  const daftar = $('#daftar'), cari = $('#cari'), kat = $('#kategori'), dlg = $('#pembaca'), lembar = $('#lembar');
  let semua = [], pilih = '';

  function tampil() {
    const q = cari.value.trim().toLowerCase();
    const hasil = semua.filter(m => (!pilih || m.kategori === pilih) && [m.judul, m.deskripsi, m.kategori].join(' ').toLowerCase().includes(q));
    if (!semua.length) return void (daftar.innerHTML = kosong('Materi pertama sedang disiapkan', 'Ikuti channel SARJANAFX supaya langsung tahu begitu materinya terbit.', SFX.channel));
    daftar.innerHTML = hasil.map(m => `<li class="buku">
      <button class="sampul" type="button" data-baca="${aman(m.id)}" aria-label="Baca ${teks(m.judul)}">${m.cover ? `<img src="${berkas(m.cover)}" alt="" loading="lazy">` : `<span class="sampul-kosong">${teks(m.judul)}</span>`}</button>
      <h3>${teks(m.judul)}</h3><div class="info">${[m.kategori && teks(m.kategori), m.halaman && m.halaman + ' halaman', ukuran(m.ukuran)].filter(Boolean).join(', ')}</div>
      ${m.deskripsi ? `<p>${teks(m.deskripsi)}</p>` : ''}
      <div class="deret"><button class="tbl tbl-emas tbl-kecil" type="button" data-baca="${aman(m.id)}">Baca</button><a class="tbl tbl-garis tbl-kecil" href="${berkas(m.file)}" download="${aman(namaFile(m))}">Unduh</a></div></li>`).join('')
      || `<li class="kosong"><h3>Tidak ada materi yang cocok</h3><p>Coba kata kunci lain atau pilih kategori Semua.</p></li>`;
  }
  const namaFile = m => besar(m.judul).replace(/[^\w\s.-]+/g, '').trim() + '.pdf';

  muat.then(d => {
    semua = d.materi || [];
    const k = [...new Set(semua.map(m => m.kategori).filter(Boolean))];
    if (semua.length > 3 || k.length > 1) $('#alat').hidden = false;
    if (k.length > 1) kat.innerHTML = ['', ...k].map(x => `<button type="button" data-k="${aman(x)}" aria-pressed="${!x}">${x ? teks(x) : 'Semua'}</button>`).join('');
    tampil();
    const id = new URLSearchParams(location.search).get('baca'), m = semua.find(x => x.id === id);
    if (m) buka(m, false);
  }).catch(() => daftar.innerHTML = gagal);
  cari.addEventListener('input', tampil);
  kat.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pilih = b.dataset.k; $$('button', kat).forEach(x => x.setAttribute('aria-pressed', x === b)); tampil(); });
  daftar.addEventListener('click', e => { const b = e.target.closest('[data-baca]'); if (b) buka(semua.find(m => m.id === b.dataset.baca), true); });

  /* ---------- Pembaca ---------- */
  let pdfjs, dok, tugas, io, zoom = 1, sesi = 0, hal = 1, dariSini = false;
  async function buka(m, dorong) {
    const s = ++sesi; dariSini = dorong; zoom = 1; hal = 1;
    if (dorong) history.pushState({ baca: m.id }, '', '?baca=' + encodeURIComponent(m.id));
    const url = berkas(m.file);
    $('#baca-judul').textContent = besar(m.judul); $('#baca-hal').textContent = '';
    const u = $('#baca-unduh'); u.href = url; u.download = namaFile(m);
    lembar.innerHTML = '<div class="pesan" role="status">Membuka materi…</div>';
    if (!dlg.open) dlg.showModal(); document.documentElement.style.overflow = 'hidden'; lembar.focus();
    try {
      if (!pdfjs) { pdfjs = await import('../pdfjs/pdf.js'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('assets/pdfjs/pdf.worker.js', document.baseURI).href; }
      tugas = pdfjs.getDocument({ url, isEvalSupported: false, standardFontDataUrl: new URL('assets/pdfjs/standard_fonts/', document.baseURI).href });
      tugas.onProgress = p => { const e = $('.pesan', lembar); if (e && p.total && s === sesi) e.textContent = `Membuka materi… ${Math.min(100, Math.round(p.loaded / p.total * 100))}%`; };
      const d = await tugas.promise; if (s !== sesi) return;
      dok = d; await susun(s);
    } catch (err) {
      if (s !== sesi) return; console.error(err);
      lembar.innerHTML = `<div class="pesan"><p>Materi ini belum bisa dibuka di pembaca. Periksa koneksimu, atau buka file PDF-nya langsung.</p><a class="tbl tbl-emas" href="${url}" target="_blank" rel="noopener">Buka file PDF</a></div>`;
    }
  }
  const lebarHlm = () => Math.min(lembar.clientWidth - 24, 900) * zoom;
  async function susun(s) {
    const p1 = await dok.getPage(1), v = p1.getViewport({ scale: 1 }); if (s !== sesi) return;
    lembar.style.setProperty('--w', lebarHlm() + 'px');
    lembar.innerHTML = Array.from({ length: dok.numPages }, (_, i) => `<div class="hlm" data-n="${i + 1}" style="aspect-ratio:${v.width}/${v.height}" role="img" aria-label="Halaman ${i + 1}"></div>`).join('');
    lembar.scrollTop = 0; $('#baca-hal').textContent = `1 / ${dok.numPages}`;
    pantau(s);
  }
  function pantau(s) {
    io?.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? lukis(e.target, s) : e.target.replaceChildren()), { root: lembar, rootMargin: '900px 0px' });
    $$('.hlm', lembar).forEach(h => io.observe(h));
  }
  async function lukis(el, s) {
    const n = +el.dataset.n, w = lebarHlm(), tanda = el.dataset.w = String(w);
    const p = await dok.getPage(n); if (s !== sesi || el.dataset.w !== tanda) return;
    const dasar = p.getViewport({ scale: 1 }); el.style.aspectRatio = `${dasar.width}/${dasar.height}`;
    const v = p.getViewport({ scale: Math.min(w * Math.min(devicePixelRatio || 1, 2), 2400) / dasar.width });
    const c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
    try { await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; } catch { return; }
    if (s === sesi && el.dataset.w === tanda) el.replaceChildren(c);
  }
  lembar.addEventListener('scroll', () => {
    if (!dok) return; const tengah = lembar.scrollTop + lembar.clientHeight * .4;
    const h = $$('.hlm', lembar).findLast?.(x => x.offsetTop <= tengah) || $('.hlm', lembar);
    if (h && +h.dataset.n !== hal) { hal = +h.dataset.n; $('#baca-hal').textContent = `${hal} / ${dok.numPages}`; }
  }, { passive: true });
  function ubahZoom(z) {
    if (!dok) return; const r = lembar.scrollTop / lembar.scrollHeight; zoom = Math.max(.5, Math.min(3, z));
    lembar.style.setProperty('--w', lebarHlm() + 'px'); lembar.scrollTop = r * lembar.scrollHeight; pantau(sesi);
    $('[data-aksi=kecil]').disabled = zoom <= .5; $('[data-aksi=besar]').disabled = zoom >= 3;
  }
  function tutup() { sesi++; io?.disconnect(); tugas?.destroy(); dok = null; lembar.innerHTML = ''; document.documentElement.style.overflow = ''; if (dlg.open) dlg.close(); }
  function mintaTutup() { if (dariSini) history.back(); else { history.replaceState(null, '', location.pathname); tutup(); } }
  dlg.addEventListener('cancel', e => { e.preventDefault(); mintaTutup(); });
  dlg.addEventListener('click', e => { const a = e.target.closest('[data-aksi]')?.dataset.aksi; if (a === 'tutup') mintaTutup(); if (a === 'kecil') ubahZoom(zoom - .25); if (a === 'besar') ubahZoom(zoom + .25); });
  dlg.addEventListener('keydown', e => { if (e.key === '+' || e.key === '=') ubahZoom(zoom + .25); if (e.key === '-') ubahZoom(zoom - .25); });
  addEventListener('popstate', () => { const m = semua.find(x => x.id === new URLSearchParams(location.search).get('baca')); if (m) { buka(m, false); dariSini = true; } else tutup(); });
  let t, lw = innerWidth; addEventListener('resize', () => { if (innerWidth === lw || !dok) return; lw = innerWidth; clearTimeout(t); t = setTimeout(() => ubahZoom(zoom), 200); });
})();

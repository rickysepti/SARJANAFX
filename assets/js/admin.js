/* Admin SARJANAFX — semua perubahan disimpan sebagai commit ke repo GitHub pemilik.
   Token hanya dikirim ke api.github.com dan tidak pernah ditulis ke dalam repo. */
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const aman = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const besar = t => String(t ?? '').replace(/sarjanafx/gi, 'SARJANAFX');
  const ukuran = b => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
  const youtubeId = u => (String(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/) || [])[1];
  const tiktokId = u => (String(u).match(/tiktok\.com\/.*?\/video\/(\d+)/) || [])[1];
  const MAKS = 50 * 1048576, KUNCI_SIMPAN = 'sfx-admin';
  let sesi = null, data = null, tab = 'materi', ubah = null, berkas = null, sibuk = false;

  /* ---------- Penyimpanan sesi ---------- */
  const gudang = { baca() { for (const s of ['sessionStorage', 'localStorage']) try { const v = JSON.parse(window[s].getItem(KUNCI_SIMPAN)); if (v?.token) return v; } catch { } return null; },
    tulis(v, ingat) { try { window[ingat ? 'localStorage' : 'sessionStorage'].setItem(KUNCI_SIMPAN, JSON.stringify(v)); } catch { } },
    hapus() { for (const s of ['sessionStorage', 'localStorage']) try { window[s].removeItem(KUNCI_SIMPAN); } catch { } } };

  /* ---------- GitHub ---------- */
  class Galat extends Error { constructor(status, pesan) { super(pesan); this.status = status; } }
  const arti = s => s === 401 ? 'Token tidak dikenali atau sudah kedaluwarsa. Buat token baru, lalu masuk lagi.'
    : s === 403 ? 'Token ini tidak punya izin menulis. Buat token dengan izin Contents: Read and write untuk repo web ini.'
    : s === 404 ? 'Repo tidak ditemukan. Cek username dan nama repo, dan pastikan token diberi akses ke repo itu.'
    : s === 413 || s === 422 ? 'GitHub menolak file ini. Coba file yang lebih kecil.'
    : s === 429 ? 'Terlalu banyak permintaan. Tunggu beberapa menit, lalu coba lagi.' : `GitHub sedang bermasalah (kode ${s}). Coba lagi sebentar lagi.`;
  function gh(metode, jalur, isi, progres) {
    return new Promise((ok, gagal) => {
      const x = new XMLHttpRequest(), tanya = metode === 'GET' ? (jalur.includes('?') ? '&' : '?') + '_=' + Date.now() : '';
      x.open(metode, `https://api.github.com/repos/${encodeURIComponent(sesi.pemilik)}/${encodeURIComponent(sesi.repo)}${jalur}${tanya}`);
      x.setRequestHeader('Authorization', 'Bearer ' + sesi.token); x.setRequestHeader('Accept', 'application/vnd.github+json');
      if (progres) x.upload.onprogress = e => e.lengthComputable && progres(e.loaded / e.total);
      x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText || '{}'); } catch { } x.status < 300 ? ok(j) : gagal(new Galat(x.status, arti(x.status))); };
      x.onerror = () => gagal(new Galat(0, 'Tidak bisa terhubung ke GitHub. Periksa koneksi internet, lalu coba lagi.'));
      x.send(isi ? JSON.stringify(isi) : null);
    });
  }
  const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(new Error('File tidak bisa dibaca. Pilih ulang filenya.')); r.readAsDataURL(blob); });
  const dariB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const cabang = () => sesi.cabang.split('/').map(encodeURIComponent).join('/');
  async function bacaData(ref) {
    const j = await gh('GET', `/contents/${sesi.dasar}data/content.json?ref=${encodeURIComponent(ref)}`);
    const d = JSON.parse(dariB64(j.content)); for (const k of ['materi', 'video', 'product']) d[k] ||= []; d.settings ||= {}; return d;
  }

  // Satu simpan = satu commit: file baru + file yang dihapus + content.json, sekaligus atau tidak sama sekali
  async function simpan({ file = [], hapus = [], ganti, pesan, lapor = () => { } }) {
    const total = file.reduce((a, f) => a + f.blob.size, 0) || 1; let lewat = 0; const pohon = [];
    for (const f of file) {
      const r = await gh('POST', '/git/blobs', { content: await b64(f.blob), encoding: 'base64' }, p => lapor((lewat + p * f.blob.size) / total));
      lewat += f.blob.size; pohon.push({ path: sesi.dasar + f.path, mode: '100644', type: 'blob', sha: r.sha });
    }
    lapor(1);
    for (let coba = 0; ; coba++) {
      const kepala = (await gh('GET', `/git/ref/heads/${cabang()}`)).object.sha;
      const [komit, segar] = await Promise.all([gh('GET', `/git/commits/${kepala}`), bacaData(kepala)]);
      const buang = ganti(segar) || []; segar.diperbarui = new Date().toISOString();
      const ada = new Set();
      const semuaHapus = [...new Set([...hapus, ...buang])].filter(Boolean);
      if (semuaHapus.length) { const t = await gh('GET', `/git/trees/${komit.tree.sha}?recursive=1`); t.tree.forEach(x => ada.add(x.path)); }
      const isi = [...pohon, ...semuaHapus.map(p => sesi.dasar + p).filter(p => ada.has(p) && !pohon.some(x => x.path === p)).map(p => ({ path: p, mode: '100644', type: 'blob', sha: null })),
        { path: sesi.dasar + 'data/content.json', mode: '100644', type: 'blob', content: JSON.stringify(segar, null, 2) + '\n' }];
      const t = await gh('POST', '/git/trees', { base_tree: komit.tree.sha, tree: isi });
      const c = await gh('POST', '/git/commits', { message: pesan, tree: t.sha, parents: [kepala] });
      try { await gh('PATCH', `/git/refs/heads/${cabang()}`, { sha: c.sha, force: false }); } catch (e) { if (coba < 3 && (e.status === 422 || e.status === 409)) continue; throw e; }
      data = segar; tampil(); pantauTayang(segar.diperbarui); return;
    }
  }
  let jam;
  function pantauTayang(cap) {
    clearTimeout(jam); const s = $('#status'), mulai = Date.now(); s.hidden = false; s.className = 'status'; s.textContent = 'Tersimpan. Menunggu web diperbarui, biasanya sekitar 1 menit.'; scrollTo({ top: 0, behavior: 'smooth' });
    const cek = async () => {
      try { const d = await (await fetch('data/content.json?_=' + Date.now(), { cache: 'no-store' })).json(); if (d.diperbarui >= cap) { s.className = 'status beres'; s.textContent = 'Sudah tayang di web.'; return; } } catch { }
      if (Date.now() - mulai > 420000) { s.textContent = 'Tersimpan di GitHub, tapi web belum berubah. Cek tab Actions di repo untuk melihat prosesnya.'; return; }
      jam = setTimeout(cek, 6000);
    }; jam = setTimeout(cek, 6000);
  }

  /* ---------- Masuk ---------- */
  async function masuk(v) {
    sesi = { ...v, dasar: '' };
    const r = await gh('GET', ''); sesi.cabang = r.default_branch;
    await gh('POST', '/git/blobs', { content: 'cek izin', encoding: 'utf-8' });  // gagal 403 bila token hanya bisa membaca
    const t = await gh('GET', `/git/trees/${encodeURIComponent(sesi.cabang)}?recursive=1`);
    const p = t.tree.map(x => x.path).filter(x => x === 'data/content.json' || x.endsWith('/data/content.json')).sort((a, b) => a.length - b.length)[0];
    if (!p) throw new Error('Repo ditemukan, tapi file web belum ada di dalamnya. Upload dulu semua isi folder web ke repo ini.');
    sesi.dasar = p.slice(0, -'data/content.json'.length); data = await bacaData(sesi.cabang);
    $('#masuk').hidden = true; $('#ruang').hidden = false; $('#keluar').hidden = false; bukaTab('materi');
  }
  $('#form-masuk').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('button', e.target), s = $('#masuk-salah'), v = { pemilik: $('#pemilik').value.trim().replace(/^@/, ''), repo: $('#repo').value.trim().replace(/^.*github\.com\/[^/]+\//, '').replace(/\/$/, ''), token: $('#token').value.trim() };
    s.textContent = ''; b.disabled = true; b.textContent = 'Memeriksa…';
    try { await masuk(v); gudang.hapus(); gudang.tulis(v, $('#ingat').checked); $('#token').value = ''; } catch (err) { sesi = null; s.textContent = err.message; }
    b.disabled = false; b.textContent = 'Masuk';
  });
  $('#keluar').addEventListener('click', () => { gudang.hapus(); location.reload(); });
  (() => {
    const h = location.hostname.match(/^([\w-]+)\.github\.io$/i);
    if (h) { $('#pemilik').value = h[1]; const seg = location.pathname.split('/').filter(Boolean); $('#repo').value = seg.length > 1 ? seg[0] : `${h[1]}.github.io`; }
    $('#buat-token').href = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: 'Admin web SARJANAFX', description: 'Upload materi, video, dan EA dari halaman admin', expires_in: '90', contents: 'write' });
    const v = gudang.baca(); if (v) { $('#pemilik').value = v.pemilik; $('#repo').value = v.repo; $('#masuk-salah').textContent = ''; masuk(v).catch(err => { sesi = null; if (err.status === 401) gudang.hapus(); $('#masuk-salah').textContent = err.message; }); }
  })();

  /* ---------- Tab & formulir ---------- */
  const ATURAN = {
    materi: { nama: 'materi', label: 'Judul', accept: '.pdf,application/pdf', ajak: 'Pilih atau tarik file PDF ke sini', info: 'Maksimal 50 MB. Sampul dibuat otomatis dari halaman pertama.', tipe: /\.pdf$/i, salah: 'Materi harus berupa file PDF.' },
    video: { nama: 'video', label: 'Judul', accept: 'video/mp4,video/webm,.mp4,.webm', ajak: 'Pilih atau tarik file video ke sini', info: 'MP4 atau WebM, maksimal 50 MB. Untuk video panjang, pakai link YouTube supaya web tetap ringan.', tipe: /\.(mp4|webm)$/i, salah: 'Video harus berupa file MP4 atau WebM.' },
    product: { nama: 'EA', label: 'Nama EA', accept: '.ex4,.ex5,.mq4,.mq5,.zip,.rar,.set', ajak: 'Pilih atau tarik file EA ke sini', info: 'EX4, EX5, MQ4, MQ5, SET, ZIP, atau RAR. Maksimal 50 MB.', tipe: /\.(ex4|ex5|mq4|mq5|zip|rar|set)$/i, salah: 'File EA harus EX4, EX5, MQ4, MQ5, SET, ZIP, atau RAR.' },
  };
  const f = $('#form'), el = n => f.elements[n], sumber = () => tab === 'video' ? el('sumber').value : 'file';
  function bukaTab(t) { if (sibuk) return; tab = t; $$('.tab button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t)); $('#kelola').hidden = t === 'settings'; $('#form-link').hidden = t !== 'settings'; urutan = null; if (t === 'settings') isiLink(); else { bersih(); tampil(); } }
  $('.tab').addEventListener('click', e => { const b = e.target.closest('button'); if (b) bukaTab(b.dataset.tab); });
  function bersih(x = null) {
    ubah = x; berkas = null; f.reset(); $('#file').value = ''; const a = ATURAN[tab];
    $$('[data-untuk]', f).forEach(e => e.hidden = !e.dataset.untuk.split(' ').includes(tab));
    $('#form-judul').textContent = x ? `Ubah ${a.nama}` : `Tambah ${a.nama}`; $('#l-judul').textContent = a.label; $('#file').accept = a.accept; $('#file').setAttribute('aria-label', a.ajak);
    $('#simpan').textContent = x ? 'Simpan perubahan' : 'Tayangkan'; $('#batal').hidden = !x; $('#form-salah').textContent = '';
    $('#ket-kode').textContent = x?.kunci ? 'EA ini sudah dikunci. Untuk mengganti atau menghapus kodenya, pilih ulang file EA di atas.' : 'Kalau diisi, file EA dikunci dan hanya bisa dibuka dengan kode ini. Bagikan kodenya ke member di Telegram. Kalau kosong, siapa saja bisa mengunduh.';
    if (x) { for (const n of ['judul', 'kategori', 'deskripsi', 'platform', 'pair', 'timeframe', 'versi', 'link']) if (x[n] != null && el(n)) el(n).value = x[n]; if (tab === 'video') el('sumber').value = x.file ? 'file' : 'link'; }
    $('#kategori-ada').innerHTML = tab === 'product' ? '' : [...new Set((data.materi || []).map(m => m.kategori).filter(Boolean))].map(k => `<option value="${aman(k)}">`).join('');
    const ea = tab === 'product'; $('#l-deskripsi').textContent = ea ? 'Deskripsi EA (opsional)' : 'Deskripsi (opsional)'; el('deskripsi').rows = ea ? 9 : 4;
    el('deskripsi').placeholder = ea ? 'Contoh isi:\nCara kerja EA dan kapan membuka posisi\nModal minimal dan lot yang disarankan\nSetting yang perlu diubah\nRisiko yang perlu diketahui' : '';
    $('#ket-deskripsi').textContent = ea ? 'Tampil di halaman Product. Tekan Enter untuk baris baru. Untuk EA yang sudah ada di web, klik ikon pensil di daftar.' : '';
    if (tab === 'video') isiPlaylist(x);
    kotak(); aturSumber(); aturPlaylist();
  }
  const aturSumber = () => { const s = sumber(); $('#jatuh').hidden = s === 'link'; $$('[data-sumber]', f).forEach(e => e.hidden = tab !== 'video' || s !== 'link'); };
  // Playlist video: dua bawaan + yang sudah dipakai + buat baru
  const PLAYLIST = ['Materi Pemula', 'Seputar EA'], BARU = '__baru';
  const playlistDari = v => (v?.playlist || v?.kategori || '').trim();
  function isiPlaylist(x) {
    const n = [...PLAYLIST]; for (const v of data.video) { const p = playlistDari(v); if (p && !n.some(a => a.toLowerCase() === p.toLowerCase())) n.push(p); }
    const kini = playlistDari(x); el('playlist').innerHTML = (x && !kini ? '<option value="">Belum dipilih</option>' : '') + n.map(p => `<option value="${aman(p)}">${aman(p)}</option>`).join('') + `<option value="${BARU}">Buat playlist baru…</option>`;
    el('playlist').value = x ? n.find(p => p.toLowerCase() === kini.toLowerCase()) || '' : PLAYLIST[0];
  }
  const aturPlaylist = () => { $('#baris-playlist').hidden = tab !== 'video' || el('playlist').value !== BARU; };
  f.addEventListener('change', e => { if (e.target.name === 'sumber') aturSumber(); if (e.target.name === 'playlist') { aturPlaylist(); if (!$('#baris-playlist').hidden) el('playlist_baru').focus(); } });
  $('#batal').addEventListener('click', () => bersih());
  function kotak() { const a = ATURAN[tab]; $('#jatuh').classList.toggle('terisi', !!berkas); $('#jatuh-judul').textContent = berkas ? berkas.name : ubah?.file ? 'Ganti file (opsional)' : a.ajak; $('#jatuh-info').textContent = berkas ? `${ukuran(berkas.size)}. Klik untuk mengganti.` : a.info; }
  function terima(x) {
    if (!x) return; const a = ATURAN[tab], s = $('#form-salah'); s.textContent = '';
    if (!a.tipe.test(x.name)) return void (s.textContent = a.salah);
    if (x.size > MAKS) return void (s.textContent = `File ini ${ukuran(x.size)}, batasnya 50 MB.${tab === 'video' ? ' Upload ke YouTube, lalu tempel link-nya di sini.' : ' Kecilkan ukurannya dulu.'}`);
    if (!x.size) return void (s.textContent = 'File ini kosong. Pilih file lain.');
    berkas = x; if (!el('judul').value) el('judul').value = x.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').trim(); kotak();
  }
  $('#file').addEventListener('change', e => terima(e.target.files[0]));
  const jt = $('#jatuh'); ['dragenter', 'dragover'].forEach(n => jt.addEventListener(n, e => { e.preventDefault(); jt.classList.add('atas'); })); ['dragleave', 'drop'].forEach(n => jt.addEventListener(n, () => jt.classList.remove('atas')));
  jt.addEventListener('drop', e => { e.preventDefault(); terima(e.dataTransfer.files[0]); });
  ['dragover', 'drop'].forEach(n => addEventListener(n, e => e.preventDefault()));

  /* ---------- Sampul otomatis ---------- */
  const jpg = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', .84));
  async function sampulPdf(file) {
    const p = await import('../pdfjs/pdf.js'); p.GlobalWorkerOptions.workerSrc = new URL('assets/pdfjs/pdf.worker.js', document.baseURI).href;
    const d = await p.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false, standardFontDataUrl: new URL('assets/pdfjs/standard_fonts/', document.baseURI).href }).promise;
    const h = await d.getPage(1), v = h.getViewport({ scale: 560 / h.getViewport({ scale: 1 }).width }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await h.render({ canvasContext: g, viewport: v }).promise; const n = d.numPages, b = await jpg(c); d.destroy(); return { cover: b, halaman: n };
  }
  const sampulVideo = file => new Promise(ok => {
    const v = document.createElement('video'), u = URL.createObjectURL(file), selesai = r => { clearTimeout(j); URL.revokeObjectURL(u); ok(r); }, j = setTimeout(() => selesai({}), 9000);
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => v.currentTime = Math.min(1, v.duration / 3 || 0); v.onerror = () => selesai({});
    v.onseeked = async () => { const c = document.createElement('canvas'), k = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); selesai({ cover: await jpg(c), tegak: v.videoHeight > v.videoWidth }); };
    v.src = u;
  });

  /* ---------- Simpan ---------- */
  const lapor = (p, t) => { $('#maju').hidden = false; $('#maju i').style.width = Math.round(p * 100) + '%'; $('#maju span').textContent = t; };
  const kerja = b => { sibuk = b; $$('#ruang button').forEach(x => { if (b) { x.dataset.mati = x.disabled ? 1 : ''; x.disabled = true; } else if ('mati' in x.dataset) { x.disabled = !!x.dataset.mati; delete x.dataset.mati; } }); if (!b) $('#maju').hidden = true; };
  addEventListener('beforeunload', e => sibuk && e.preventDefault());
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (sibuk) return; const s = $('#form-salah'), t = tab, lama = ubah, galat = m => { s.textContent = m; }; s.textContent = '';
    const x = { judul: besar(el('judul').value.trim()), deskripsi: besar(el('deskripsi').value.trim()) }, pakaiLink = t === 'video' && sumber() === 'link', kode = el('kode').value.trim();
    if (pakaiLink) { x.link = el('link').value.trim(); if (!youtubeId(x.link) && !tiktokId(x.link)) return galat(/vm\.tiktok|vt\.tiktok|tiktok\.com\/t\//.test(x.link) ? 'Link TikTok pendek belum bisa dipakai. Buka videonya di browser, lalu salin alamat lengkap yang berisi /video/.' : 'Tempel link video YouTube atau TikTok yang lengkap.'); }
    else if (!berkas && !lama?.file) return galat(`Pilih file ${ATURAN[t].nama} dulu.`);
    if (!x.judul) return galat(`${ATURAN[t].label} belum diisi.`);
    if (t === 'product' && kode && kode.length < 8) return galat('Kode member minimal 8 karakter supaya tidak mudah ditebak.');
    if (t === 'product' && kode && !berkas) return galat('Pilih ulang file EA supaya bisa dikunci dengan kode ini.');
    if (t === 'product') for (const n of ['platform', 'pair', 'timeframe', 'versi']) x[n] = el(n).value.trim(); else if (t === 'materi') x.kategori = besar(el('kategori').value.trim());
    else { x.playlist = el('playlist').value === BARU ? besar(el('playlist_baru').value.trim()) : el('playlist').value; x.kategori = ''; if (!x.playlist) return galat(el('playlist').value === BARU ? 'Nama playlist baru belum diisi.' : 'Pilih playlist untuk video ini.'); }
    kerja(true);
    try {
      const id = lama?.id || Date.now().toString(36), file = [], hapus = [];
      if (pakaiLink) { x.file = ''; x.cover = ''; x.ukuran = 0; x.tegak = false; hapus.push(lama?.file, lama?.cover); }
      else if (berkas) {
        lapor(0, 'Menyiapkan file…'); const ext = berkas.name.split('.').pop().toLowerCase(), cap = Date.now().toString(36);
        const slug = berkas.name.replace(/\.\w+$/, '').normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'file', dasar = `files/${t}/${slug}-${cap}`;
        let isi = berkas, ket = {}; x.ukuran = berkas.size; x.link = ''; hapus.push(lama?.file, lama?.cover);
        if (t === 'materi') { try { ket = await sampulPdf(berkas); } catch (err) { console.error(err); throw new Error('PDF ini tidak bisa dibuka. Mungkin rusak atau dikunci kata sandi. Coba ekspor ulang PDF-nya.'); } x.halaman = ket.halaman; }
        if (t === 'video') { ket = await sampulVideo(berkas); x.tegak = !!ket.tegak; }
        if (t === 'product') { x.nama_file = berkas.name; x.kunci = !!kode; if (kode) isi = await KUNCI.tutup(await berkas.arrayBuffer(), kode); }
        x.file = `${dasar}.${ext}${x.kunci ? '.kunci' : ''}`; file.push({ path: x.file, blob: isi }); x.cover = '';
        if (ket.cover) { x.cover = `${dasar}-sampul.jpg`; file.push({ path: x.cover, blob: ket.cover }); }
      }
      await simpan({
        file, hapus, pesan: `${lama ? 'Ubah' : 'Tambah'} ${ATURAN[t].nama}: ${x.judul}`, lapor: p => lapor(p, p < 1 ? `Mengunggah ${Math.round(p * 100)}%` : 'Menyimpan ke GitHub…'),
        ganti: d => { const i = d[t].findIndex(m => m.id === id); if (i >= 0) d[t][i] = { ...d[t][i], ...x }; else d[t].unshift({ id, ...x, tanggal: new Date().toISOString() }); }
      });
      kerja(false); bersih(); tampil();
    } catch (err) { kerja(false); galat(err.message); }
  });

  /* ---------- Daftar isi web ---------- */
  let urutan = null;
  function tampil() {
    if (tab === 'settings') return isiLink(); const d = urutan || data[tab];
    $('#simpan-urutan').hidden = !urutan;
    $('#isi-web').innerHTML = d.map((x, i) => {
      const g = x.cover ? x.cover.split('/').map(encodeURIComponent).join('/') : youtubeId(x.link) ? `https://i.ytimg.com/vi/${youtubeId(x.link)}/default.jpg` : '', j = aman(x.judul);
      const ket = [tab === 'video' ? playlistDari(x) || 'belum masuk playlist' : x.kategori, x.platform, x.ukuran && ukuran(x.ukuran), x.kunci && 'dikunci kode', x.link && (youtubeId(x.link) ? 'YouTube' : 'TikTok')].filter(Boolean).join(', ');
      return `<li data-id="${aman(x.id)}">${g ? `<img class="gbr" src="${aman(g)}" alt="">` : `<span class="gbr">${tab === 'product' ? 'EA' : 'File'}</span>`}<div><strong>${j}</strong><small>${aman(ket)}</small></div><div class="aksi">
        <button type="button" data-a="naik" ${i ? '' : 'disabled'} aria-label="Naikkan ${j}"><svg class="ikon" viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg></button><button type="button" data-a="turun" ${i < d.length - 1 ? '' : 'disabled'} aria-label="Turunkan ${j}"><svg class="ikon" viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg></button>
        <button type="button" data-a="ubah" aria-label="Ubah ${j}"><svg class="ikon" viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/></svg></button><button type="button" class="hapus" data-a="hapus" aria-label="Hapus ${j}"><svg class="ikon" viewBox="0 0 24 24"><path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13"/></svg></button></div></li>`;
    }).join('') || `<li class="nihil">Belum ada ${ATURAN[tab].nama}. Tambahkan lewat formulir.</li>`;
    $$('#isi-web img').forEach(g => g.addEventListener('error', () => g.style.visibility = 'hidden'));
  }
  $('#isi-web').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || sibuk) return; const id = b.closest('li').dataset.id, d = urutan || [...data[tab]], i = d.findIndex(x => x.id === id), a = b.dataset.a;
    if (a === 'naik' || a === 'turun') { const j = i + (a === 'naik' ? -1 : 1);[d[i], d[j]] = [d[j], d[i]]; urutan = d; tampil(); $(`[data-id="${CSS.escape(id)}"] [data-a=${a}]`)?.focus(); }
    if (a === 'ubah') { bersih(d[i]); f.scrollIntoView({ block: 'start', behavior: 'smooth' }); el('judul').focus({ preventScroll: true }); }
    if (a === 'hapus') { akanHapus = d[i]; $('#yakin-isi').textContent = `"${d[i].judul}" akan hilang dari web untuk semua pengunjung.`; $('#yakin').showModal(); }
  });
  const aksi = async (o, s) => { kerja(true); lapor(1, 'Menyimpan ke GitHub…'); try { await simpan(o); kerja(false); urutan = null; if (tab !== 'settings') tampil(); return true; } catch (err) { kerja(false); s.textContent = err.message; } };
  let akanHapus; $('#yakin-tidak').addEventListener('click', () => $('#yakin').close());
  $('#yakin-ya').addEventListener('click', async () => { $('#yakin').close(); const x = akanHapus, t = tab; if (await aksi({ hapus: [x.file, x.cover], pesan: `Hapus ${ATURAN[t].nama}: ${x.judul}`, ganti: d => { d[t] = d[t].filter(m => m.id !== x.id); } }, $('#form-salah')) && ubah?.id === x.id) bersih(); });
  $('#simpan-urutan').addEventListener('click', () => { const t = tab, u = urutan.map(x => x.id), p = m => { const i = u.indexOf(m.id); return i < 0 ? -1 : i; }; aksi({ pesan: `Atur urutan ${ATURAN[t].nama}`, ganti: d => { d[t].sort((a, b) => p(a) - p(b)); } }, $('#form-salah')); });

  /* ---------- Link ---------- */
  const fl = $('#form-link'), NAMA = ['telegram_channel', 'telegram_diskusi', 'lirunex', 'telegram_admin', 'tiktok', 'youtube'];
  const BAWAAN = { lirunex: 'https://client.lirunex.online/auth/signup?partnerId=332514&affiliateId=38912', telegram_admin: 'https://t.me/RickyMuda' };
  const isiLink = () => NAMA.forEach(n => fl.elements[n].value = data.settings[n] || BAWAAN[n] || '');
  fl.addEventListener('submit', e => {
    e.preventDefault(); if (sibuk) return; const s = $('.salah', fl), v = {}; s.textContent = '';
    for (const n of NAMA) { v[n] = fl.elements[n].value.trim(); if (v[n] && !/^https:\/\/\S+\.\S+/i.test(v[n])) { s.textContent = `Link "${v[n]}" harus diawali https://`; fl.elements[n].focus(); return; } }
    aksi({ pesan: 'Perbarui link', ganti: d => { Object.assign(d.settings, v); delete d.settings.telegram_sinyal; } }, s);
  });
})();

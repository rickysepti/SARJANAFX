/* SARJANAFX — fungsi bersama untuk semua halaman */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const besar = t => String(t ?? '').replace(/sarjanafx/gi, 'SARJANAFX');           // nama merek selalu kapital
  const aman = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const teks = t => aman(besar(t));
  const urlAman = u => /^https:\/\//i.test(u || '') ? u : '';
  const berkas = p => String(p || '').split('/').map(encodeURIComponent).join('/');  // path file di repo → URL
  const ukuran = b => !b ? '' : b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
  const tanggal = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const toast = pesan => { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = pesan; document.body.append(d); setTimeout(() => d.remove(), 4200); };

  const muat = fetch('data/content.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });

  const youtubeId = u => (String(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/) || [])[1];
  const tiktokId = u => (String(u).match(/tiktok\.com\/.*?\/video\/(\d+)/) || [])[1];

  const kosong = (judul, isi, link) =>
    `<li class="kosong"><h3>${judul}</h3><p>${isi}</p><a class="tbl tbl-garis tbl-kecil" href="${aman(link)}" target="_blank" rel="noopener">Ikuti channel Telegram</a></li>`;
  const gagal = `<li class="kosong"><h3>Isi halaman belum bisa dimuat</h3><p>${location.protocol === 'file:'
    ? 'Halaman ini sedang dibuka langsung dari folder komputer. Daftar file baru muncul setelah web di-hosting, misalnya di GitHub Pages.'
    : 'Periksa koneksi internetmu, lalu muat ulang halaman ini.'}</p></li>`;

  window.SFX = { $, $$, teks, aman, besar, urlAman, berkas, ukuran, tanggal, toast, muat, youtubeId, tiktokId, kosong, gagal, channel: 'https://t.me/sarjanafx' };

  // Menu HP
  const menu = $('.menu'), nav = $('#nav');
  if (menu) {
    const atur = b => { nav.classList.toggle('buka', b); menu.setAttribute('aria-expanded', b); menu.setAttribute('aria-label', b ? 'Tutup menu' : 'Buka menu'); };
    menu.addEventListener('click', () => atur(!nav.classList.contains('buka')));
    addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('buka')) { atur(false); menu.focus(); } });
    addEventListener('click', e => { if (!e.target.closest('.kepala')) atur(false); });
  }
  $$('[data-tahun]').forEach(e => e.textContent = new Date().getFullYear());

  // Tombol salin pesan
  $$('[data-salin]').forEach(b => b.addEventListener('click', async () => {
    const sumber = $(b.dataset.salin);
    try { await navigator.clipboard.writeText(sumber.textContent.trim()); toast('Pesan disalin. Tempel di chat admin.'); }
    catch { getSelection().selectAllChildren(sumber); toast('Teks sudah dipilih. Tekan lama, lalu salin.'); }
  }));

  // Candle "Empat semester" terbentuk saat terlihat
  const smt = $('.semester');
  if (smt) {
    if (!('IntersectionObserver' in window)) smt.classList.add('tampil');
    else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { smt.classList.add('tampil'); o.disconnect(); } }, { rootMargin: '0px 0px -18% 0px' }).observe(smt);
  }

  // Tautan dari Pengaturan admin
  muat.then(d => {
    const s = d.settings || {};
    if (urlAman(s.telegram_channel)) SFX.channel = s.telegram_channel;
    $$('[data-link]').forEach(a => { const u = urlAman(s[a.dataset.link]); if (u) a.href = a.dataset.pesan ? u.split('?')[0] + '?text=' + encodeURIComponent(a.dataset.pesan) : u; });
    const yt = $('#yt');
    if (yt && urlAman(s.youtube)) {
      const ikon = $('.ikon', yt).outerHTML;
      yt.innerHTML = `<a href="${aman(s.youtube)}" target="_blank" rel="noopener">${ikon}<div><h2>YouTube</h2><p>Video edukasi yang lebih panjang dan lengkap.</p></div><span class="tbl tbl-emas">Buka YouTube</span></a>`;
    }
    const wadah = $('#daftar-terbaru');
    if (wadah) {
      const semua = [
        ...(d.materi || []).map(x => ({ ...x, jenis: 'Materi', url: 'materi.html?baca=' + encodeURIComponent(x.id), aksi: 'Baca materi' })),
        ...(d.video || []).map(x => ({ ...x, jenis: 'Video', url: 'video.html?putar=' + encodeURIComponent(x.id), aksi: 'Tonton video' })),
        ...(d.product || []).map(x => ({ ...x, jenis: 'EA', url: 'product.html#' + encodeURIComponent(x.id), aksi: 'Lihat EA' })),
      ].sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal))).slice(0, 3);
      if (semua.length) {
        wadah.innerHTML = semua.map(x => `<li><h3>${teks(x.judul)}</h3><p class="tiga">${teks(x.deskripsi || x.jenis)}</p><a class="tbl tbl-garis tbl-kecil" href="${aman(x.url)}">${x.aksi}</a></li>`).join('');
        $('#terbaru').hidden = false;
      }
    }
  }).catch(() => {});
})();

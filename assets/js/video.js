/* Pemutar video + playlist berjudul */
(() => {
  const { $, $$, teks, aman, urlAman, berkas, tanggal, muat, youtubeId, tiktokId, gagal } = SFX;
  const ruang = $('#ruang-video');
  const ikon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
  // Dua playlist ini selalu tampil lebih dulu. Playlist lain dari Admin muncul di bawahnya.
  const TETAP = [
    ['Materi Pemula', 'Mulai dari sini kalau kamu baru mengenal trading.'],
    ['Seputar EA', 'Cara kerja, pemasangan, dan pengujian Expert Advisor.'],
  ];
  const LAIN = 'Video lainnya';
  let semua = [], kini;
  const gbr = v => v.cover ? berkas(v.cover) : youtubeId(v.link) ? `https://i.ytimg.com/vi/${youtubeId(v.link)}/hqdefault.jpg` : '';
  const grup = v => (v.playlist || v.kategori || '').trim() || LAIN;
  const sama = (a, b) => a.toLowerCase() === b.toLowerCase();

  ruang.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);   // sampul gagal dimuat → latar polos

  function poster(v) {
    const l = $('.layar'), g = gbr(v); l.classList.toggle('tegak', !!(tiktokId(v.link) || v.tegak));
    l.innerHTML = `<button class="poster" type="button" aria-label="Putar ${teks(v.judul)}">${g ? `<img src="${aman(g)}" alt="">` : ''}<span>${ikon}</span></button>`;
  }
  function putar(v) {
    const l = $('.layar'), yt = youtubeId(v.link), tt = tiktokId(v.link);
    if (v.file) { l.innerHTML = `<video src="${berkas(v.file)}" controls autoplay playsinline ${v.cover ? `poster="${berkas(v.cover)}"` : ''}></video>`; $('video', l).focus({ preventScroll: true }); return; }
    const src = yt ? `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1` : tt ? `https://www.tiktok.com/player/v1/${tt}?autoplay=1&rel=0` : '';
    if (!src) return void (urlAman(v.link) && open(v.link, '_blank', 'noopener'));
    l.innerHTML = `<iframe src="${src}" title="${teks(v.judul)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  }
  function pilih(v, mainkan) {
    kini = v; mainkan ? ($('.layar').classList.toggle('tegak', !!(tiktokId(v.link) || v.tegak)), putar(v)) : poster(v);
    $('.tentang').innerHTML = `<h2>${teks(v.judul)}</h2><div class="info">${[grup(v) !== LAIN && teks(grup(v)), tanggal(v.tanggal)].filter(Boolean).join(', ')}</div>${v.deskripsi ? `<p>${teks(v.deskripsi)}</p>` : ''}`;
    $$('.playlist button').forEach(b => b.setAttribute('aria-current', b.dataset.id === v.id));
  }
  const kartu = v => `<li><button type="button" data-id="${aman(v.id)}"><span class="mini">${ikon}${gbr(v) ? `<img src="${aman(gbr(v))}" alt="" loading="lazy">` : ''}</span><strong>${teks(v.judul)}</strong></button></li>`;
  const bagian = (nama, ket, isi) => `<section class="playlist"><div class="playlist-kepala"><h2>${teks(nama)}</h2>${isi.length ? `<span class="info">${isi.length} video</span>` : ''}${ket ? `<p>${ket}</p>` : ''}</div>
    ${isi.length ? `<ul>${isi.map(kartu).join('')}</ul>` : `<p class="playlist-kosong">Video untuk playlist ini sedang disiapkan. <a href="${aman(SFX.channel)}" target="_blank" rel="noopener">Ikuti channel</a> supaya tahu begitu tayang.</p>`}</section>`;

  muat.then(d => {
    semua = d.video || [];
    const nama = TETAP.map(t => t[0]);
    for (const v of semua) { const g = grup(v); if (g !== LAIN && !nama.some(n => sama(n, g))) nama.push(g); }
    if (semua.some(v => grup(v) === LAIN)) nama.push(LAIN);
    const isi = nama.map(n => semua.filter(v => sama(grup(v), n))), urut = isi.flat();
    ruang.innerHTML = (urut.length ? `<div class="bioskop"><div class="layar"></div><div class="tentang" aria-live="polite"></div></div>` : '')
      + nama.map((n, i) => bagian(n, TETAP[i]?.[1], isi[i])).join('');
    if (!urut.length) return;
    const id = new URLSearchParams(location.search).get('putar');
    pilih(urut.find(v => v.id === id) || urut[0], false);
    ruang.addEventListener('click', e => {
      if (e.target.closest('.poster')) return putar(kini);
      const b = e.target.closest('.playlist button'); if (!b) return;
      const v = semua.find(x => x.id === b.dataset.id); pilih(v, true); history.replaceState(null, '', '?putar=' + encodeURIComponent(v.id));
      $('.bioskop').scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }).catch(() => ruang.innerHTML = `<ul>${gagal}</ul>`);
})();

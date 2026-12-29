/* Pemutar video + daftar putar */
(() => {
  const { $, $$, teks, aman, urlAman, berkas, besar, tanggal, muat, youtubeId, tiktokId, kosong, gagal } = SFX;
  const ruang = $('#ruang-video');
  const ikon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
  let semua = [], kini;
  const gbr = v => v.cover ? berkas(v.cover) : youtubeId(v.link) ? `https://i.ytimg.com/vi/${youtubeId(v.link)}/hqdefault.jpg` : '';

  ruang.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);   // sampul gagal dimuat → latar polos

  function poster(v) {
    const l = $('.layar'), g = gbr(v); l.classList.toggle('tegak', !!(tiktokId(v.link) || v.tegak));
    l.innerHTML = `<button class="poster" type="button" aria-label="Putar ${teks(v.judul)}">${g ? `<img src="${aman(g)}" alt="">` : ''}<span>${ikon}</span></button>`;
  }
  function putar(v) {
    const l = $('.layar'), yt = youtubeId(v.link), tt = tiktokId(v.link);
    if (v.file) { l.innerHTML = `<video src="${berkas(v.file)}" controls autoplay playsinline ${v.cover ? `poster="${berkas(v.cover)}"` : ''}></video>`; $('video', l).focus(); return; }
    const src = yt ? `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1` : tt ? `https://www.tiktok.com/player/v1/${tt}?autoplay=1&rel=0` : '';
    if (!src) return void (urlAman(v.link) && open(v.link, '_blank', 'noopener'));
    l.innerHTML = `<iframe src="${src}" title="${teks(v.judul)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  }
  function pilih(v, mainkan) {
    kini = v; mainkan ? ($('.layar').classList.toggle('tegak', !!(tiktokId(v.link) || v.tegak)), putar(v)) : poster(v);
    $('.tentang').innerHTML = `<h2>${teks(v.judul)}</h2><div class="info" style="margin-top:8px">${[v.kategori && teks(v.kategori), tanggal(v.tanggal)].filter(Boolean).join(', ')}</div>${v.deskripsi ? `<p>${teks(v.deskripsi)}</p>` : ''}`;
    $$('.putar button').forEach(b => b.setAttribute('aria-current', b.dataset.id === v.id));
  }
  muat.then(d => {
    semua = d.video || [];
    if (!semua.length) return void (ruang.innerHTML = `<ul>${kosong('Video pertama sedang disiapkan', 'Sambil menunggu, ikuti channel SARJANAFX supaya tahu begitu videonya tayang.', SFX.channel)}</ul>`);
    ruang.innerHTML = `<div class="bioskop"><div><div class="layar"></div><div class="tentang" aria-live="polite"></div></div>
      <div class="putar" ${semua.length < 2 ? 'hidden' : ''} aria-label="Daftar video">${semua.map(v => `<button type="button" data-id="${aman(v.id)}"><span class="mini">${gbr(v) ? `<img src="${aman(gbr(v))}" alt="" loading="lazy">` : ikon}</span><span><strong>${teks(v.judul)}</strong>${v.kategori ? `<span class="info">${teks(v.kategori)}</span>` : ''}</span></button>`).join('')}</div></div>`;
    if (semua.length < 2) $('.bioskop').style.gridTemplateColumns = 'minmax(0,960px)';
    const id = new URLSearchParams(location.search).get('putar');
    pilih(semua.find(v => v.id === id) || semua[0], false);
    ruang.addEventListener('click', e => {
      if (e.target.closest('.poster')) return putar(kini);
      const b = e.target.closest('.putar button'); if (!b) return;
      const v = semua.find(x => x.id === b.dataset.id); pilih(v, true); history.replaceState(null, '', '?putar=' + encodeURIComponent(v.id));
      $('.layar').scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }).catch(() => ruang.innerHTML = `<ul>${gagal}</ul>`);
})();

/* Daftar EA + unduhan (termasuk EA yang dikunci kode member) */
(() => {
  const { $, teks, aman, berkas, ukuran, toast, muat, kosong, gagal } = SFX;
  const daftar = $('#daftar'), dlg = $('#dialog-kode'), kode = $('#kode'), salah = $('#kode-salah'), tbl = $('#kode-buka');
  let semua = [], aktif;
  const gembok = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>';
  // Deskripsi panjang diringkas, sisanya dibuka dengan tombol
  const deskripsi = p => { const t = (p.deskripsi || '').trim(), panjang = t.length > 260 || t.split('\n').length > 5; return !t ? '' : `<p class="ket${panjang ? ' ringkas' : ''}" id="ket-${aman(p.id)}">${teks(t)}</p>${panjang ? `<button class="lagi" type="button" aria-expanded="false" aria-controls="ket-${aman(p.id)}">Baca deskripsi lengkap</button>` : ''}`; };
  daftar.addEventListener('click', e => { const b = e.target.closest('.lagi'); if (!b) return; const buka = b.getAttribute('aria-expanded') !== 'true'; b.previousElementSibling.classList.toggle('ringkas', !buka); b.setAttribute('aria-expanded', buka); b.textContent = buka ? 'Ringkas deskripsi' : 'Baca deskripsi lengkap'; });
  muat.then(d => {
    semua = d.product || [];
    daftar.innerHTML = semua.map(p => {
      const spek = [['Platform', p.platform], ['Pair', p.pair], ['Timeframe', p.timeframe], ['Versi', p.versi], ['Ukuran', ukuran(p.ukuran)]].filter(x => x[1]);
      return `<li id="${aman(p.id)}"><div><h3>${teks(p.judul)}</h3>${deskripsi(p)}<dl class="spek">${spek.map(([a, b]) => `<div><dt>${a}</dt><dd>${teks(b)}</dd></div>`).join('')}</dl></div>
        <div class="unduh">${p.kunci ? `<button class="tbl tbl-emas" type="button" data-kunci="${aman(p.id)}">Unduh EA</button><span class="kunci">${gembok}Perlu kode member</span>` : `<a class="tbl tbl-emas" href="${berkas(p.file)}" download="${aman(p.nama_file || '')}">Unduh EA</a>`}</div></li>`;
    }).join('') || kosong('EA pertama sedang disiapkan', 'Rilisnya diumumkan di channel SARJANAFX. Ikuti channelnya supaya tidak ketinggalan.', SFX.channel);
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }).catch(() => daftar.innerHTML = gagal);

  daftar.addEventListener('click', e => { const b = e.target.closest('[data-kunci]'); if (!b) return; aktif = semua.find(p => p.id === b.dataset.kunci); salah.textContent = ''; kode.value = ''; dlg.showModal(); kode.focus(); });
  $('#kode-batal').addEventListener('click', () => dlg.close());
  $('form', dlg).addEventListener('submit', async e => {
    e.preventDefault(); if (tbl.disabled) return; const p = aktif; tbl.disabled = true; tbl.textContent = 'Membuka…'; salah.textContent = '';
    try {
      const r = await fetch(berkas(p.file)); if (!r.ok) throw new Error('unduh');
      const isi = await r.arrayBuffer(); let hasil;
      try { hasil = await KUNCI.buka(isi, kode.value); } catch { throw new Error('kode'); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([hasil], { type: 'application/octet-stream' })); a.download = p.nama_file || 'EA'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      dlg.close(); toast('EA terunduh. Coba di akun demo dulu ya.');
    } catch (err) { salah.textContent = err.message === 'kode' ? 'Kode tidak cocok. Cek lagi kode terbaru di Telegram.' : 'File gagal diunduh. Periksa koneksi, lalu coba lagi.'; kode.select(); }
    tbl.disabled = false; tbl.textContent = 'Buka dan unduh';
  });
})();

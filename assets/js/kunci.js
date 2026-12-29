/* Enkripsi file EA dengan kode member (AES-256-GCM, kunci dari PBKDF2).
   Isi file terkunci: 16 byte salt + 12 byte iv + data. */
window.KUNCI = (() => {
  const PUTARAN = 400000, rapi = k => String(k).trim().toUpperCase();
  const kunci = async (kode, salt, guna) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PUTARAN },
    await crypto.subtle.importKey('raw', new TextEncoder().encode(rapi(kode)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [guna]);
  return {
    async tutup(buf, kode) {
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      return new Blob([salt, iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await kunci(kode, salt, 'encrypt'), buf)]);
    },
    async buka(buf, kode) {
      const u = new Uint8Array(buf);
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(16, 28) }, await kunci(kode, u.slice(0, 16), 'decrypt'), u.slice(28));
    }
  };
})();

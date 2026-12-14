'use strict';

/* ===== Pengaturan =====
   WEBHOOK (opsional): URL Google Apps Script yang menyimpan skor ke Google Sheets,
   supaya papan peringkat dipakai bersama satu kelas. Kosongkan jika tidak dipakai. */
const WEBHOOK = 'https://script.google.com/macros/s/AKfycbzcN5RQAjPD-SpqeCdNh5hLWy_viF1fnJe1VbTZ3Au69uuIAEECpr9Cj0qbW-2aL-ep/exec';
const KEY = 'chromatype-v3';
const OLD_KEYS = ['chromatype-v2', 'warna-warni-quest-v1'];

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ===== Penyimpanan & Migrasi Otomatis ===== */
const fresh = () => ({ name: '', best: {}, stars: {}, board: [], mute: false });
let S = (() => {
  try {
    const cur = localStorage.getItem(KEY);
    if (cur) return Object.assign(fresh(), JSON.parse(cur));
    for (const ok of OLD_KEYS) {
      const prev = localStorage.getItem(ok);
      if (prev) {
        const migrated = Object.assign(fresh(), JSON.parse(prev));
        localStorage.setItem(KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
    return fresh();
  } catch {
    return fresh();
  }
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* abaikan */ } };

/* ===== Ikon (SVG) ===== */
const I = {
  sound: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6m0-6-5 6"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  replay: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2.5 1.5-2.5H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
  type: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
  crown: '<path d="m3 17 2-10 5 5 2-7 2 7 5-5 2 10z"/><path d="M4 20h16"/>'
};
const ico = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

/* ===== Suara ===== */
let ac;
function beep(ok) {
  if (S.mute) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime;
    (ok ? [660, 880] : [220]).forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.15, t + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.18);
      o.connect(g).connect(ac.destination);
      o.start(t + i * 0.1); o.stop(t + i * 0.1 + 0.2);
    });
  } catch { /* abaikan */ }
}
const soundBtn = $('#sound');
function paintSound() {
  soundBtn.innerHTML = ico(S.mute ? 'mute' : 'sound');
  soundBtn.setAttribute('aria-pressed', String(!S.mute));
  soundBtn.setAttribute('aria-label', S.mute ? 'Nyalakan suara' : 'Matikan suara');
  soundBtn.title = S.mute ? 'Suara mati' : 'Suara nyala';
}
soundBtn.onclick = () => { S.mute = !S.mute; save(); paintSound(); };
paintSound();

/* ===== Kalkulasi Warna & Kontras (WCAG + HSL) ===== */
const lum = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const onHex = (bg) => (lum(bg) > 0.45 ? '#14141F' : '#FFFFFF');

function hexToHsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/* Evaluator Harmonisasi 4-Slot Warna (Mode Tantangan 1-per-1) */
function evaluateCustomPalette(mood, sel) {
  const { bg, accent, text, cta } = sel;
  if (bg === accent || bg === cta || accent === text) {
    return { ok: false, msg: 'Setiap bagian poster (Latar, Aksen, Teks, Tombol) harus memakai warna yang berbeda agar tidak menyatu.' };
  }
  if (ratio(text, bg) < 4.5) {
    return { ok: false, msg: `Kontras Teks terhadap Latar baru ${ratio(text, bg).toFixed(1)}:1 (minimal 4.5:1). Ganti warna Teks atau Latar!` };
  }
  if (ratio(cta, bg) < 2.0) {
    return { ok: false, msg: `Tombol CTA terlalu menyatu dengan Latar (${ratio(cta, bg).toFixed(1)}:1). Pilih warna tombol yang lebih menonjol!` };
  }

  const hBg = hexToHsl(bg), hAc = hexToHsl(accent), hCt = hexToHsl(cta);
  const isWarm = (c) => c.h <= 55 || c.h >= 330;
  const isCoolGreen = (c) => c.h >= 80 && c.h <= 225;
  const isBlueTrust = (c) => c.h >= 185 && c.h <= 248;
  const isGold = (c) => c.h >= 24 && c.h <= 56 && c.s >= 38 && c.l >= 32 && c.l <= 72;

  if (mood === 'warm') {
    if (hBg.l < 82 || (!isWarm(hBg) && hBg.s > 18)) return { ok: false, msg: 'Slot Latar belum terasa hangat dan cerah. Pilih nuansa krem atau persik muda.' };
    if (!isWarm(hAc) || hAc.s < 35 || hAc.l > 75 || !isWarm(hCt) || hCt.s < 35 || hCt.l > 75) {
      return { ok: false, msg: 'Aksen dan Tombol perlu memakai warna hangat (oranye, terakota, merah bata, atau kuning madu).' };
    }
  } else if (mood === 'calm') {
    if (hBg.l < 84 || (!isCoolGreen(hBg) && hBg.s > 18)) return { ok: false, msg: 'Slot Latar perlu bernuansa lembut dan sejuk (hijau mint pucat atau putih kehijauan).' };
    if (!isCoolGreen(hAc) || hAc.s < 22 || hAc.l > 72 || !isCoolGreen(hCt) || hCt.s < 22 || hCt.l > 72) {
      return { ok: false, msg: 'Pilih warna alami seperti hijau sage, daun, atau biru laut lembut untuk Aksen dan Tombol.' };
    }
  } else if (mood === 'dark_energy') {
    if (hBg.l > 22) return { ok: false, msg: 'Brief meminta latar gelap dramatis (hitam arang atau biru malam pekat).' };
    if (hAc.s < 60 || hAc.l < 35 || hAc.l > 72 || hCt.s < 60 || hCt.l < 35 || hCt.l > 72) {
      return { ok: false, msg: 'Aksen dan Tombol harus memakai warna cerah bersaturasi tinggi agar terasa energik!' };
    }
    if (accent === cta) return { ok: false, msg: 'Gunakan dua warna cerah yang berbeda untuk Aksen dan Tombol agar poster lebih dinamis.' };
  } else if (mood === 'pastel') {
    if (hBg.l < 86) return { ok: false, msg: 'Slot Latar harus sangat cerah dan lembut (pastel).' };
    if (hAc.s < 40 || hAc.l < 42 || hAc.l > 80 || hCt.s < 40 || hCt.l < 40 || hCt.l > 78) {
      return { ok: false, msg: 'Pilih warna ceria bernuansa pastel/permen yang lembut untuk Aksen dan Tombol.' };
    }
  } else if (mood === 'corporate') {
    if (hBg.l < 85 || (!isBlueTrust(hBg) && hBg.s > 15)) return { ok: false, msg: 'Slot Latar harus bersih dan profesional (putih bersih atau biru es sangat muda).' };
    if (!isBlueTrust(hAc) || hAc.s < 42 || hAc.l > 68 || !isBlueTrust(hCt) || hCt.s < 42 || hCt.l > 68) {
      return { ok: false, msg: 'Gunakan nuansa biru profesional atau biru laut pada Aksen dan Tombol untuk membangun rasa percaya.' };
    }
  } else if (mood === 'luxury') {
    const validLuxBg = (hBg.l <= 20 && hBg.s <= 28) || (hBg.l >= 88 && (isWarm(hBg) || hBg.s <= 18));
    if (!validLuxBg) return { ok: false, msg: 'Gunakan latar hitam pekat elegan atau putih gading lembut untuk kesan mewah.' };
    if (!isGold(hAc) || !isGold(hCt)) {
      return { ok: false, msg: 'Padukan latar tersebut dengan sentuhan emas, kuning kunyit, atau perunggu pada Aksen dan Tombol.' };
    }
  }
  return { ok: true };
}

/* ===== Font Dictionary ===== */
const F = {
  pf: ['Playfair Display', 'serif'],
  bb: ['Bebas Neue', 'sans-serif'],
  fr: ['Fredoka', 'sans-serif'],
  pa: ['Pacifico', 'cursive'],
  dm: ['DM Sans', 'sans-serif'],
  lr: ['Lora', 'serif']
};

/* ===== Data Misi Kelompok A: Tantangan Cepat (Eksisting) ===== */
const PALET = [
  { client: 'Kafe Senja', brief: 'ingin poster yang terasa hangat dan ramah.', a: 0,
    p: [['#E07A2F', '#F4B860', '#8C4A2F', '#FFF1DC'], ['#1B3A5C', '#2E6F95', '#9FD3E6', '#EAF6FB'], ['#111111', '#39FF14', '#FF00E5', '#00F0FF']],
    why: 'Oranye, kuning, dan cokelat adalah warna hangat yang memberi kesan akrab.' },
  { client: 'Aplikasi Tenang', brief: 'butuh tampilan aplikasi meditasi yang menenangkan.', a: 1,
    p: [['#E63946', '#FF006E', '#FFBE0B', '#222222'], ['#A8C5B5', '#DDE8E1', '#7D9C93', '#F1F6F4'], ['#8B0000', '#000000', '#FF4500', '#FFD700']],
    why: 'Hijau lembut dengan saturasi rendah terasa damai dan tidak melelahkan mata.' },
  { client: 'Rock Fest', brief: 'membuat poster konser rock yang energik dan berani.', a: 1,
    p: [['#CDE7E0', '#F5E6EE', '#E7EEF9', '#FFFFFF'], ['#111111', '#E10600', '#FFD400', '#FFFFFF'], ['#BFD7C9', '#8FB3A3', '#E6EFEA', '#5C7F72']],
    why: 'Merah, kuning, dan hitam punya kontras tinggi sehingga terasa kuat dan agresif.' },
  { client: 'Si Mungil', brief: 'memproduksi perlengkapan bayi yang lembut dan aman.', a: 0,
    p: [['#FFD6E0', '#CDEAF7', '#FFF3C4', '#FFFFFF'], ['#000000', '#B30000', '#4B0082', '#222222'], ['#FF5F00', '#00FF85', '#FF00A8', '#0033FF']],
    why: 'Warna pastel memberi kesan lembut, bersih, dan menenangkan.' },
  { client: 'Bank Nusa', brief: 'meluncurkan bank digital yang tepercaya dan profesional.', a: 0,
    p: [['#12326B', '#1F5FBF', '#E8EEF9', '#FFFFFF'], ['#FF6EC7', '#FFE600', '#7CFC00', '#FF4500'], ['#2B0A3D', '#FFB6C1', '#FFD700', '#00FFFF']],
    why: 'Biru tua identik dengan rasa aman dan stabil, jadi cocok untuk layanan keuangan.' }
];

const KONTRAS = [
  { client: 'Warung Promo', brief: 'tulisan putih di poster kuning ini susah dibaca. Pilih warna teks yang lebih jelas.', bg: '#FFD100', c: ['#FFFFFF', '#FFF3A3', '#17163A', '#D6006F', '#00A9E0', '#F5F5F5'] },
  { client: 'Malam Musik', brief: 'latar gelap ini butuh teks yang terbaca jelas dari jauh.', bg: '#17163A', c: ['#2A2960', '#FFFFFF', '#555588', '#FFD100', '#6B3FA0', '#222244'] },
  { client: 'Toko Biru', brief: 'teks putih di latar biru muda ini terasa pudar. Cari yang lebih tajam.', bg: '#00A9E0', c: ['#FFFFFF', '#17163A', '#0077A8', '#BFEFFF', '#FFD100', '#E6007E'] },
  { client: 'Butik Pink', brief: 'poster pink ini harus terbaca oleh semua orang, termasuk yang penglihatannya kurang.', bg: '#FF4FA3', c: ['#FFFFFF', '#FFD100', '#17163A', '#FF9AC8', '#B0004F', '#00A9E0'] }
];

const FONT = [
  { client: 'Butik Anggun', brief: 'butik gaun pengantin yang ingin terkesan elegan dan klasik.', o: ['pf', 'bb', 'fr', 'pa'], a: 'pf', why: 'Huruf serif dengan kontras tebal-tipis memberi kesan mewah dan klasik.' },
  { client: 'Bakso Gaspol', brief: 'warung makan kekinian yang butuh judul diskon besar dan tegas.', o: ['pa', 'bb', 'pf', 'dm'], a: 'bb', why: 'Huruf tebal yang ramping dan tinggi mudah terbaca dari jauh, cocok untuk judul promo.' },
  { client: 'Tumbuh Ceria', brief: 'toko mainan anak yang ingin tampil ramah dan menyenangkan.', o: ['fr', 'pf', 'bb', 'dm'], a: 'fr', why: 'Ujung huruf yang membulat terasa lembut dan bersahabat untuk anak-anak.' },
  { client: 'Kopi Nenek', brief: 'kedai kopi rumahan yang ingin terasa personal, seperti tulisan tangan.', o: ['bb', 'pa', 'dm', 'pf'], a: 'pa', why: 'Huruf script meniru tulisan tangan sehingga terasa hangat dan personal.' },
  { client: 'Finlytics', brief: 'startup data keuangan yang butuh tampilan bersih, modern, dan mudah dibaca.', o: ['pa', 'fr', 'dm', 'bb'], a: 'dm', why: 'Sans-serif yang netral cocok untuk teks panjang dan angka, serta terkesan modern.' }
];

/* ===== Data Misi Kelompok B: Studio Desain Poster (Paket Palet/Font) ===== */
const STUDIO_PALET = [
  {
    client: 'Kedai Kopi Senja',
    brief: 'Buatkan poster promo ngopi sore yang terasa hangat, akrab, dan menggugah selera.',
    poster: { tag: 'PROMO SORE', head: 'KOPI SENJA', sub: 'Hangatnya cerita di setiap seduhan.', cta: 'Pesan Sekarang' },
    p: [
      ['#FFF3E0', '#E07A2F', '#3E2723', '#D84315'],
      ['#E3F2FD', '#1E88E5', '#0D47A1', '#1565C0'],
      ['#14141F', '#39FF14', '#FFFFFF', '#FF00E5']
    ],
    a: 0,
    why: 'Perpaduan krem hangat, oranye terakota, dan cokelat kopi membangun suasana ramah dan nyaman.'
  },
  {
    client: 'Sari Bumi Organik',
    brief: 'Produk perawatan alami berbahan teh hijau yang menenangkan, segar, dan lembut di mata.',
    poster: { tag: '100% ALAMI', head: 'SARI BUMI', sub: 'Kesegaran daun teh hijau untuk kulit sehat.', cta: 'Coba Gratis' },
    p: [
      ['#1A1A2E', '#FF2A85', '#FFFFFF', '#E11D48'],
      ['#F1F8F4', '#52B788', '#1B4332', '#2D6A4F'],
      ['#FFF8E1', '#FF6F00', '#4E342E', '#E65100']
    ],
    a: 1,
    why: 'Palet hijau sage dan hijau daun dengan latar lembut menghadirkan ketenangan dan kesan alami.'
  },
  {
    client: 'Arena E-Sports 2026',
    brief: 'Turnamen game kompetitif antar-SMK yang butuh poster penuh energi, berani, dan modern.',
    poster: { tag: 'TURNAMEN SMK', head: 'ARENA CLASH', sub: 'Buktikan strategi tim terbaikmu di panggung utama.', cta: 'Daftar Tim' },
    p: [
      ['#FDF2F8', '#F472B6', '#831843', '#DB2777'],
      ['#F5F5F0', '#A3A380', '#3F3F37', '#6B705C'],
      ['#111827', '#FACC15', '#F9FAFB', '#EF4444']
    ],
    a: 2,
    why: 'Latar gelap yang dipadukan dengan kuning cerah dan merah menciptakan kontras tinggi yang energik.'
  },
  {
    client: 'Klinik Gigi Ceria',
    brief: 'Poster edukasi periksa gigi anak yang bersih, ramah, dan memberi rasa percaya.',
    poster: { tag: 'EDUKASI ANAK', head: 'SENYUM SEHAT', sub: 'Periksa gigi rutin tanpa rasa takut.', cta: 'Buat Janji' },
    p: [
      ['#EFF6FF', '#38BDF8', '#0F172A', '#0284C7'],
      ['#2B0909', '#991B1B', '#FEE2E2', '#DC2626'],
      ['#292524', '#78716C', '#E7E5E4', '#57534E']
    ],
    a: 0,
    why: 'Biru langit cerah dan latar putih kebiruan terasa higienis, ramah, dan menumbuhkan rasa percaya.'
  }
];

const STUDIO_FONT = [
  {
    client: 'Maison Étoile',
    brief: 'Butik parfum klasik yang menginginkan poster anggun, mewah, dan berkelas.',
    poster: { tag: 'KOLEKSI TERBATAS', head: 'MAISON ÉTOILE', sub: 'Keharuman klasik dari bunga pilihan.', cta: 'Lihat Koleksi' },
    palette: ['#FAF6F0', '#C5A059', '#2C241E', '#2C241E'],
    o: ['pf', 'bb', 'fr', 'pa'],
    a: 'pf',
    why: 'Playfair Display (Serif) punya kontras garis tebal-tipis yang memancarkan kesan mewah dan klasik.'
  },
  {
    client: 'Baja Gym',
    brief: 'Pusat kebugaran yang butuh judul promo berotot, tegas, dan terbaca jelas dari jauh.',
    poster: { tag: 'PROMO MEMBER', head: 'LATIHAN TANPA BATAS', sub: 'Diskon 40% khusus pendaftaran bulan ini.', cta: 'Gabung Sekarang' },
    palette: ['#14141F', '#FFD100', '#FFFFFF', '#FFD100'],
    o: ['pa', 'bb', 'pf', 'fr'],
    a: 'bb',
    why: 'Bebas Neue berbentuk tinggi, rapat, dan tebal sehingga sangat kuat untuk judul poster olahraga.'
  },
  {
    client: 'Roti Nenek',
    brief: 'Toko roti rumahan yang ingin terasa hangat, personal, dan seperti buatan tangan.',
    poster: { tag: 'FRESH OVEN', head: 'Roti Nenek', sub: 'Resep keluarga sejak 1985 tanpa pengawet.', cta: 'Pesan Antar' },
    palette: ['#FFF7ED', '#EA580C', '#431407', '#C2410C'],
    o: ['bb', 'fr', 'pa', 'dm'],
    a: 'pa',
    why: 'Pacifico (Script) menyerupai goresan kuas tulisan tangan yang hangat dan akrab.'
  },
  {
    client: 'PlayKidz',
    brief: 'Arena bermain anak yang ingin tampil ceria, membulat, dan bersahabat.',
    poster: { tag: 'AKHIR PEKAN', head: 'DUNIA BERMAIN', sub: 'Wahana edukatif aman untuk si kecil.', cta: 'Beli Tiket' },
    palette: ['#FEFCE8', '#38BDF8', '#1E293B', '#0284C7'],
    o: ['fr', 'pf', 'bb', 'dm'],
    a: 'fr',
    why: 'Fredoka memiliki ujung huruf membulat yang terasa ramah dan menyenangkan bagi anak-anak.'
  }
];

const STUDIO_KLIEN = [
  {
    client: 'Nusantara Craft',
    brief: 'Pameran kerajinan kayu tradisional yang butuh suasana hangat alami serta tipografi klasik elegan.',
    poster: { tag: 'PAMERAN KRIYA', head: 'NUSANTARA CRAFT', sub: 'Merawat warisan ukir kayu nusantara.', cta: 'Daftar Kunjungan' },
    p: [
      ['#F5EBE0', '#A47148', '#3D2314', '#8B5E34'],
      ['#E0F7FA', '#00ACC1', '#004D40', '#00838F'],
      ['#212121', '#FF1744', '#FFFFFF', '#D50000']
    ],
    o: ['pf', 'bb', 'fr'],
    ansP: 0,
    ansF: 'pf',
    why: 'Palet cokelat kayu alami berpadu harmonis dengan huruf Serif klasik dan kontras teks yang tajam.'
  },
  {
    client: 'Street Beat Fest',
    brief: 'Festival musik jalanan yang butuh warna berani kontras tinggi serta judul tebal yang lantang.',
    poster: { tag: 'LIVE CONCERT', head: 'STREET BEAT 2026', sub: 'Panggung musik independen dan mural kota.', cta: 'Ambil Tiket' },
    p: [
      ['#F3E8FF', '#C084FC', '#581C87', '#9333EA'],
      ['#111111', '#FFD100', '#FFFFFF', '#E10600'],
      ['#E2E8F0', '#94A3B8', '#475569', '#64748B']
    ],
    o: ['pa', 'bb', 'pf'],
    ansP: 1,
    ansF: 'bb',
    why: 'Kombinasi hitam, kuning, dan merah dengan huruf Bebas Neue memberi energi panggung yang kuat.'
  },
  {
    client: 'Es Krim Bahagia',
    brief: 'Kedai es krim keluarga dengan nuansa manis lembut serta huruf membulat yang ceria.',
    poster: { tag: 'RASA BARU', head: 'ES KRIM BAHAGIA', sub: 'Manisnya buah asli di setiap sendok.', cta: 'Lihat Menu' },
    p: [
      ['#FFF1F2', '#FB7185', '#4C0519', '#E11D48'],
      ['#0F172A', '#334155', '#E2E8F0', '#1E293B'],
      ['#FEF9C3', '#FDE047', '#FEF08A', '#EAB308']
    ],
    o: ['bb', 'fr', 'pf'],
    ansP: 0,
    ansF: 'fr',
    why: 'Palet pastel stroberi dengan teks gelap terbaca jelas dan huruf Fredoka terasa manis serta ceria.'
  },
  {
    client: 'Kopi Tulis Tangan',
    brief: 'Kedai kopi slow-bar yang mengutamakan kesan hangat personal seperti catatan tangan.',
    poster: { tag: 'MANUAL BREW', head: 'Kopi Tulis Tangan', sub: 'Diseduh perlahan dari biji pilihan petani.', cta: 'Cicipi Hari Ini' },
    p: [
      ['#ECFDF5', '#34D399', '#064E3B', '#059669'],
      ['#FAF3E0', '#D4A373', '#3E2723', '#9C6644'],
      ['#1E1B4B', '#818CF8', '#EEF2FF', '#4F46E5']
    ],
    o: ['pa', 'bb', 'dm'],
    ansP: 1,
    ansF: 'pa',
    why: 'Warna krem kertas dan cokelat kopi menyatu dengan huruf script Pacifico yang personal.'
  }
];

/* ===== Data Misi Kelompok C: Tantangan Racik Mandiri (Mode Baru 1-per-1) ===== */
const RACIK_PALET = [
  {
    client: 'Kafe Senja Nusantara',
    brief: 'Susun 4 warna secara terpisah (Latar, Aksen, Teks, Tombol) agar poster kafe terasa hangat, ramah, dan terbaca tajam.',
    poster: { tag: 'NGOPI SORE', head: 'KAFE SENJA', sub: 'Racikan kopi lokal dengan suasana hangat.', cta: 'Pesan Meja' },
    mood: 'warm',
    init: { bg: '#E3F2FD', accent: '#90CAF9', text: '#64B5F6', cta: '#BBDEFB' },
    swatches: ['#FFF3E0', '#FAF0E6', '#E07A2F', '#D84315', '#F4A261', '#3E2723', '#14141F', '#E3F2FD', '#0284C7', '#111827', '#39FF14', '#FFFFFF'],
    why: 'Latar krem hangat dipadukan dengan oranye terakota, merah bata, dan teks cokelat tua menciptakan kehangatan sekaligus kontras tinggi.'
  },
  {
    client: 'Teh Hijau Sari Bumi',
    brief: 'Racik sendiri 4 slot warna poster produk teh organik yang menenangkan, sejuk, dan alami.',
    poster: { tag: 'ORGANIK', head: 'SARI BUMI', sub: 'Ketenangan alami dari pucuk teh pilihan.', cta: 'Beli Sekarang' },
    mood: 'calm',
    init: { bg: '#FFF8E1', accent: '#FFE082', text: '#FFD54F', cta: '#FFECB3' },
    swatches: ['#F1F8F4', '#E8F5E9', '#52B788', '#2D6A4F', '#40916C', '#1B4332', '#14141F', '#FF1744', '#FFD100', '#111111', '#FF6F00', '#FFFFFF'],
    why: 'Nuansa hijau sage dan hijau daun di atas latar hijau pucat memberi efek relaksasi visual yang sejuk.'
  },
  {
    client: 'Arena E-Sports SMK',
    brief: 'Tantangan mode gelap! Pilih latar gelap dramatis dengan dua aksen warna cerah yang kontras dan energik.',
    poster: { tag: 'GRAND FINAL', head: 'ARENA CLASH', sub: 'Pertarungan tim terbaik tingkat nasional.', cta: 'Daftar Tim' },
    mood: 'dark_energy',
    init: { bg: '#F8FAFC', accent: '#CBD5E1', text: '#94A3B8', cta: '#E2E8F0' },
    swatches: ['#111827', '#18181B', '#FACC15', '#EF4444', '#06B6D4', '#EC4899', '#F9FAFB', '#FFFFFF', '#FFF3E0', '#A8C5B5', '#64748B', '#14141F'],
    why: 'Latar hitam pekat membuat aksen neon/cerah (kuning, merah, cyan) berpendar kuat dan terbaca jelas oleh teks putih.'
  },
  {
    client: 'Bank Digital Nusa',
    brief: 'Racik palet poster layanan keuangan digital yang bersih, tepercaya, dan profesional.',
    poster: { tag: 'FINANSIAL AMAN', head: 'BANK NUSA', sub: 'Kelola tabungan dan investasi dalam satu aplikasi.', cta: 'Buka Rekening' },
    mood: 'corporate',
    init: { bg: '#FFF1F2', accent: '#FECDD3', text: '#FDA4AF', cta: '#FFE4E6' },
    swatches: ['#EFF6FF', '#F8FAFC', '#1D4ED8', '#0284C7', '#2563EB', '#0F172A', '#1E293B', '#FF006E', '#FFBE0B', '#D97706', '#14141F', '#FFFFFF'],
    why: 'Kombinasi latar putih kebiruan dengan biru korporat membangun citra stabil, modern, dan tepercaya.'
  },
  {
    client: 'Maison Étoile Parfum',
    brief: 'Buat kesan mewah dan eksklusif dengan latar gelap pekat (atau gading) serta aksen keemasan.',
    poster: { tag: 'EDISI EKSKLUSIF', head: 'MAISON ÉTOILE', sub: 'Aroma klasik yang bertahan sepanjang malam.', cta: 'Koleksi VIP' },
    mood: 'luxury',
    init: { bg: '#E0F2FE', accent: '#7DD3FC', text: '#38BDF8', cta: '#BAE6FD' },
    swatches: ['#14141F', '#FAF6F0', '#D4AF37', '#B45309', '#EAB308', '#FFFFFF', '#1C1917', '#00FF85', '#38BDF8', '#F43F5E', '#64748B', '#2D6A4F'],
    why: 'Perpaduan hitam arang/gading lembut dengan aksen emas menciptakan kontras mewah khas merek parfum premium.'
  }
];

const RACIK_TYPO = [
  {
    client: 'Jurnal Seni Nusantara',
    brief: 'Atur 3 bagian tipografi (Font Judul, Font Isi, Tata Letak) untuk poster pameran seni klasik yang editorial.',
    poster: { tag: 'EDISI KURATOR', head: 'WARISAN RUPA', sub: 'Menelusuri jejak lukisan klasik dan kriya tradisional Indonesia.', cta: 'Baca Katalog' },
    palette: ['#FAF6F0', '#A47148', '#2C241E', '#8B5E34'],
    headOpts: ['pf', 'bb', 'fr', 'pa'],
    bodyOpts: ['lr', 'dm', 'pa', 'bb'],
    ansHead: 'pf',
    ansBody: 'lr',
    ansLayout: 'editorial',
    why: 'Playfair Display untuk judul dipadukan dengan Lora untuk isi dan tata letak editorial menciptakan nuansa majalah seni berkelas.'
  },
  {
    client: 'Flash Sale Sneakers',
    brief: 'Buat poster diskon sepatu olahraga yang lantang, mencolok, dan mudah dibaca cepat.',
    poster: { tag: 'DISKON 60%', head: 'SNEAKER DROP', sub: 'Stok terbatas khusus akhir pekan di seluruh gerai resmi.', cta: 'Serbu Promo' },
    palette: ['#111827', '#FACC15', '#F9FAFB', '#EF4444'],
    headOpts: ['bb', 'pf', 'pa', 'dm'],
    bodyOpts: ['dm', 'lr', 'bb', 'pa'],
    ansHead: 'bb',
    ansBody: 'dm',
    ansLayout: 'hero',
    why: 'Judul besar dengan Bebas Neue langsung menarik perhatian, sementara DM Sans menjaga keterbacaan detail promo.'
  },
  {
    client: 'DompetKu Fintech',
    brief: 'Rancang tipografi poster aplikasi keuangan yang modern, bersih, dan terstruktur rata kiri.',
    poster: { tag: 'FITUR BARU', head: 'Atur Keuangan Lebih Cerdas', sub: 'Catat pengeluaran otomatis dan capai target tabunganmu.', cta: 'Unduh Gratis' },
    palette: ['#EFF6FF', '#0284C7', '#0F172A', '#1D4ED8'],
    headOpts: ['dm', 'pa', 'pf', 'bb'],
    bodyOpts: ['dm', 'lr', 'pa', 'bb'],
    ansHead: 'dm',
    ansBody: 'dm',
    ansLayout: 'modern',
    why: 'Tipografi Sans-Serif bersih dengan perataan kiri modern memberikan tampilan antarmuka digital yang rapi.'
  },
  {
    client: 'Dapur Bolu Ibu',
    brief: 'Padukan font judul tulisan tangan yang hangat dengan font isi yang tetap mudah dibaca.',
    poster: { tag: 'HOMEMADE', head: 'Dapur Bolu Ibu', sub: 'Dipanggang setiap pagi menggunakan mentega asli pilihan.', cta: 'Pesan Sekarang' },
    palette: ['#FFF3E0', '#E07A2F', '#3E2723', '#D84315'],
    headOpts: ['pa', 'bb', 'dm', 'pf'],
    bodyOpts: ['dm', 'lr', 'pa', 'bb'],
    ansHead: 'pa',
    ansBody: 'dm',
    ansLayout: 'hero',
    why: 'Pacifico memberi karakter buatan tangan pada judul tanpa mengorbankan keterbacaan isi karena dipasangkan dengan DM Sans.'
  }
];

const TANTANGAN_FINAL = [
  {
    client: 'Kopi Slow-Bar Nusantara',
    brief: 'Edit semua 6 bagian poster (4 slot warna + font judul & isi) untuk kedai kopi hangat bergaya tulisan tangan personal.',
    poster: { tag: 'MANUAL BREW', head: 'Kopi Nusantara', sub: 'Diseduh perlahan dari biji pilihan petani lokal.', cta: 'Cicipi Hari Ini' },
    mood: 'warm',
    init: { bg: '#E0F2FE', accent: '#7DD3FC', text: '#38BDF8', cta: '#BAE6FD', headFont: 'bb', bodyFont: 'pa' },
    swatches: ['#FFF3E0', '#FAF0E6', '#E07A2F', '#D84315', '#F4A261', '#3E2723', '#14141F', '#E0F2FE', '#0284C7', '#111827', '#39FF14', '#FFFFFF'],
    headOpts: ['pa', 'bb', 'pf', 'fr'],
    bodyOpts: ['dm', 'lr', 'pa', 'bb'],
    ansHead: 'pa',
    ansBody: 'dm',
    why: 'Palet hangat + kontras tinggi berpadu harmonis dengan judul script Pacifico dan teks isi DM Sans yang bersih.'
  },
  {
    client: 'Konser Rock Malam Ini',
    brief: 'Racik poster konser musik malam berlatar gelap, aksen neon/cerah kontras tinggi, dan judul tebal yang lantang.',
    poster: { tag: 'LIVE STAGE', head: 'Malam Distorsi', sub: 'Menampilkan 8 band independen terbaik ibu kota.', cta: 'Beli Tiket' },
    mood: 'dark_energy',
    init: { bg: '#FFF1F2', accent: '#FDA4AF', text: '#FB7185', cta: '#FECDD3', headFont: 'pa', bodyFont: 'bb' },
    swatches: ['#111827', '#18181B', '#FACC15', '#EF4444', '#06B6D4', '#EC4899', '#F9FAFB', '#FFFFFF', '#FFF3E0', '#A8C5B5', '#64748B', '#14141F'],
    headOpts: ['bb', 'pa', 'fr', 'pf'],
    bodyOpts: ['dm', 'lr', 'bb', 'pa'],
    ansHead: 'bb',
    ansBody: 'dm',
    why: 'Latar gelap, aksen kuning-merah yang kontras, serta judul Bebas Neue menciptakan energi panggung musik yang kuat.'
  },
  {
    client: 'Pameran Kriya & Batik',
    brief: 'Rancang poster pameran seni klasik bernuansa mewah (gelap/gading + emas) dengan tipografi serif elegan.',
    poster: { tag: 'GALERI NASIONAL', head: 'Pesona Wastra', sub: 'Koleksi batik tulis langka dari berbagai daerah.', cta: 'Reservasi Tiket' },
    mood: 'luxury',
    init: { bg: '#ECFDF5', accent: '#6EE7B7', text: '#34D399', cta: '#A7F3D0', headFont: 'fr', bodyFont: 'pa' },
    swatches: ['#14141F', '#FAF6F0', '#D4AF37', '#B45309', '#EAB308', '#FFFFFF', '#1C1917', '#00FF85', '#38BDF8', '#F43F5E', '#64748B', '#2D6A4F'],
    headOpts: ['pf', 'bb', 'fr', 'pa'],
    bodyOpts: ['lr', 'dm', 'pa', 'bb'],
    ansHead: 'pf',
    ansBody: 'lr',
    why: 'Kombinasi hitam elegan/gading, emas, dan pasangan serif Playfair Display + Lora memancarkan wibawa seni klasik.'
  },
  {
    client: 'Dunia Anak Ceria',
    brief: 'Susun poster festival anak yang ceria dengan warna pastel lembut, judul membulat ramah, dan teks mudah dibaca.',
    poster: { tag: 'FESTIVAL KELUARGA', head: 'Taman Pelangi', sub: 'Permainan edukatif dan dongeng interaktif untuk anak.', cta: 'Daftar Sekarang' },
    mood: 'pastel',
    init: { bg: '#18181B', accent: '#3F3F46', text: '#52525B', cta: '#27272A', headFont: 'pf', bodyFont: 'bb' },
    swatches: ['#FFF1F2', '#FEFCE8', '#EFF6FF', '#FB7185', '#38BDF8', '#F59E0B', '#1E293B', '#14141F', '#000000', '#4C0519', '#FFFFFF', '#8B0000'],
    headOpts: ['fr', 'pf', 'bb', 'dm'],
    bodyOpts: ['dm', 'lr', 'fr', 'pa'],
    ansHead: 'fr',
    ansBody: 'dm',
    why: 'Latar pastel cerah dengan aksen biru langit/merah muda, teks gelap tajam, serta huruf Fredoka terasa ramah anak.'
  }
];

/* ===== Renderer Kelompok A: Tantangan Cepat ===== */
function drawPalet(r, el, answer) {
  el.innerHTML = '<div class="opts pals">' + r.p.map((pal, k) => `<button class="pal" data-k="${k}" aria-label="Palet ${k + 1}">${pal.map((c) => `<i style="background:${c}"></i>`).join('')}</button>`).join('') + '</div>';
  const bs = [...el.querySelectorAll('.pal')];
  bs.forEach((b) => (b.onclick = () => {
    const k = +b.dataset.k, right = k === r.a, st = answer(right);
    if (!right) { b.classList.add('x'); b.disabled = true; }
    if (st === 'done') { bs.forEach((x) => (x.disabled = true)); bs[r.a].classList.add('ok'); }
  }));
}

function drawFont(r, el, answer) {
  el.innerHTML = '<div class="opts">' + r.o.map((k) => `<button class="fnt" data-k="${k}" style="font-family:'${F[k][0]}',${F[k][1]}">${esc(r.client)}<small>${F[k][0]}</small></button>`).join('') + '</div>';
  const bs = [...el.querySelectorAll('.fnt')];
  bs.forEach((b) => (b.onclick = () => {
    const right = b.dataset.k === r.a, st = answer(right);
    if (!right) { b.classList.add('x'); b.disabled = true; }
    if (st === 'done') { bs.forEach((x) => (x.disabled = true)); bs.find((x) => x.dataset.k === r.a).classList.add('ok'); }
  }));
}

function drawKontras(r, el, answer) {
  let cur = r.c[0];
  el.innerHTML = `<div class="poster" id="po" style="background:${r.bg}"><h3>DISKON 50%</h3><p>Khusus siswa SMK. Berlaku 7 sampai 9 Desember.</p></div>
    <div class="meter" id="mt" aria-live="polite"></div>
    <div class="sw">${r.c.map((c) => `<button class="swatch" data-c="${c}" style="background:${c}" aria-label="Warna teks ${c}">${ico('check', 24)}</button>`).join('')}</div>
    <button class="btn" id="send">Kirim ke klien</button>`;
  const po = $('#po', el), mt = $('#mt', el), send = $('#send', el), sws = [...el.querySelectorAll('.swatch')];
  const paint = () => {
    po.style.color = cur;
    const q = ratio(cur, r.bg);
    mt.textContent = `Kontras ${q.toFixed(1)}:1 (minimal 4.5:1 agar nyaman dibaca)`;
    mt.className = 'meter ' + (q >= 4.5 ? 'good' : 'bad');
    sws.forEach((s) => s.classList.toggle('on', s.dataset.c === cur));
  };
  sws.forEach((s) => (s.onclick = () => { cur = s.dataset.c; paint(); }));
  send.onclick = () => {
    const st = answer(ratio(cur, r.bg) >= 4.5);
    if (st === 'done') {
      cur = r.c.reduce((a, b) => (ratio(b, r.bg) > ratio(a, r.bg) ? b : a));
      paint(); send.disabled = true; sws.forEach((s) => (s.disabled = true));
      sws.find((s) => s.dataset.c === cur).classList.add('ok');
    }
  };
  paint();
}

/* ===== Helper Poster Interaktif ===== */
function posterHtml(p) {
  return `<div class="mock-poster" id="mp" aria-live="polite">
    <span class="mock-tag" id="mp-tag">${esc(p.tag)}</span>
    <h3 class="mock-head" id="mp-head">${esc(p.head)}</h3>
    <p class="mock-sub" id="mp-sub">${esc(p.sub)}</p>
    <span class="mock-cta" id="mp-cta">${esc(p.cta)}</span>
  </div>`;
}

function applyPaletteToPoster(el, pal) {
  const [bg, accent, text, ctaBg] = pal;
  const mp = $('#mp', el), tag = $('#mp-tag', el), cta = $('#mp-cta', el);
  mp.style.background = bg;
  mp.style.color = text;
  tag.style.background = accent;
  tag.style.color = onHex(accent);
  cta.style.background = ctaBg;
  cta.style.color = onHex(ctaBg);
}

function applyFontToPoster(el, headKey, bodyKey = 'dm') {
  const head = $('#mp-head', el), sub = $('#mp-sub', el);
  head.style.fontFamily = `'${F[headKey][0]}', ${F[headKey][1]}`;
  if (sub) sub.style.fontFamily = `'${F[bodyKey][0]}', ${F[bodyKey][1]}`;
}

/* ===== Renderer Kelompok B: Studio Desain Poster ===== */
function drawStudioPalet(r, el, answer) {
  let sel = 0;
  el.innerHTML = `<div class="studio-wrap">
    ${posterHtml(r.poster)}
    <div class="ctrl-blk">
      <span class="ctrl-lbl">Pilih palet untuk melihat pratinjau langsung pada poster:</span>
      <div class="studio-pals">${r.p.map((pal, k) => `<button class="pal" data-k="${k}" aria-label="Palet ${k + 1}">${pal.map((c) => `<i style="background:${c}"></i>`).join('')}</button>`).join('')}</div>
    </div>
    <button class="btn" id="send">Kirim ke klien</button>
  </div>`;
  const bs = [...el.querySelectorAll('.pal')], send = $('#send', el);
  const paint = () => {
    applyPaletteToPoster(el, r.p[sel]);
    bs.forEach((b, k) => b.classList.toggle('on', k === sel));
  };
  bs.forEach((b) => (b.onclick = () => { sel = +b.dataset.k; paint(); }));
  send.onclick = () => {
    const st = answer(sel === r.a);
    if (st === 'done') {
      bs.forEach((b) => (b.disabled = true));
      bs[r.a].classList.add('ok');
      send.disabled = true;
    }
  };
  paint();
}

function drawStudioFont(r, el, answer) {
  let sel = r.o[0];
  el.innerHTML = `<div class="studio-wrap">
    ${posterHtml(r.poster)}
    <div class="ctrl-blk">
      <span class="ctrl-lbl">Pilih jenis huruf untuk diterapkan pada judul poster:</span>
      <div class="studio-fonts">${r.o.map((k) => `<button class="fnt" data-k="${k}" style="font-family:'${F[k][0]}',${F[k][1]}">${F[k][0]}<small>${F[k][1]}</small></button>`).join('')}</div>
    </div>
    <button class="btn" id="send">Kirim ke klien</button>
  </div>`;
  const bs = [...el.querySelectorAll('.fnt')], send = $('#send', el);
  applyPaletteToPoster(el, r.palette);
  const paint = () => {
    applyFontToPoster(el, sel);
    bs.forEach((b) => b.classList.toggle('on', b.dataset.k === sel));
  };
  bs.forEach((b) => (b.onclick = () => { sel = b.dataset.k; paint(); }));
  send.onclick = () => {
    const st = answer(sel === r.a);
    if (st === 'done') {
      bs.forEach((b) => (b.disabled = true));
      bs.find((b) => b.dataset.k === r.a).classList.add('ok');
      send.disabled = true;
    }
  };
  paint();
}

function drawStudioKlien(r, el, answer) {
  let selP = 0, selF = r.o[0];
  el.innerHTML = `<div class="studio-wrap">
    ${posterHtml(r.poster)}
    <div class="meter" id="mt" aria-live="polite"></div>
    <div class="ctrl-blk">
      <span class="ctrl-lbl">1. Pilih palet warna poster:</span>
      <div class="studio-pals">${r.p.map((pal, k) => `<button class="pal" data-k="${k}" aria-label="Palet ${k + 1}">${pal.map((c) => `<i style="background:${c}"></i>`).join('')}</button>`).join('')}</div>
    </div>
    <div class="ctrl-blk">
      <span class="ctrl-lbl">2. Pilih gaya huruf judul:</span>
      <div class="studio-fonts">${r.o.map((k) => `<button class="fnt" data-k="${k}" style="font-family:'${F[k][0]}',${F[k][1]}">${F[k][0]}<small>${F[k][1]}</small></button>`).join('')}</div>
    </div>
    <button class="btn" id="send">Kirim ke klien</button>
  </div>`;
  const pbs = [...el.querySelectorAll('.pal')], fbs = [...el.querySelectorAll('.fnt')], mt = $('#mt', el), send = $('#send', el);
  const paint = () => {
    const pal = r.p[selP];
    applyPaletteToPoster(el, pal);
    applyFontToPoster(el, selF);
    const q = ratio(pal[2], pal[0]);
    mt.textContent = `Kontras teks poster: ${q.toFixed(1)}:1 (minimal 4.5:1)`;
    mt.className = 'meter ' + (q >= 4.5 ? 'good' : 'bad');
    pbs.forEach((b, k) => b.classList.toggle('on', k === selP));
    fbs.forEach((b) => b.classList.toggle('on', b.dataset.k === selF));
  };
  pbs.forEach((b) => (b.onclick = () => { selP = +b.dataset.k; paint(); }));
  fbs.forEach((b) => (b.onclick = () => { selF = b.dataset.k; paint(); }));
  send.onclick = () => {
    const pal = r.p[selP];
    const okContrast = ratio(pal[2], pal[0]) >= 4.5;
    const okPal = selP === r.ansP && okContrast;
    const okFont = selF === r.ansF;
    let customMiss = '';
    if (!okContrast) customMiss = 'Kontras warna teks terlalu rendah sehingga sulit dibaca.';
    else if (!okPal && okFont) customMiss = 'Jenis hurufnya sudah pas, tetapi palet warnanya belum sesuai brief klien.';
    else if (okPal && !okFont) customMiss = 'Palet warnanya sudah cocok, tetapi gaya hurufnya belum mewakili brand.';

    const st = answer(okPal && okFont, customMiss);
    if (st === 'done') {
      pbs.forEach((b) => (b.disabled = true));
      fbs.forEach((b) => (b.disabled = true));
      pbs[r.ansP].classList.add('ok');
      fbs.find((b) => b.dataset.k === r.ansF).classList.add('ok');
      send.disabled = true;
    }
  };
  paint();
}

/* ===== Renderer Kelompok C: Tantangan Racik Mandiri (1-per-1) ===== */
const SLOTS = [
  { key: 'bg', label: '1. Latar' },
  { key: 'accent', label: '2. Aksen' },
  { key: 'text', label: '3. Teks' },
  { key: 'cta', label: '4. Tombol' }
];

function drawRacikPalet(r, el, answer) {
  const sel = { ...r.init };
  let activeSlot = 'bg';

  el.innerHTML = `<div class="studio-wrap">
    ${posterHtml(r.poster)}
    <div class="meters-row">
      <div class="meter" id="mt-txt" aria-live="polite"></div>
      <div class="meter" id="mt-cta" aria-live="polite"></div>
    </div>
    <div class="ctrl-card">
      <span class="ctrl-lbl">Pilih bagian poster yang ingin diwarnai, lalu masukkan warnanya satu per satu:</span>
      <div class="slot-tabs" id="stabs">
        ${SLOTS.map((s) => `<button class="slot-tab" data-slot="${s.key}">
          <span class="slot-dot" id="dot-${s.key}"></span>
          <span>${s.label}<small id="hex-${s.key}"></small></span>
        </button>`).join('')}
      </div>
      <div class="swatch-grid" id="sgrid">
        ${r.swatches.map((c) => `<button class="swatch-sq" data-c="${c}" style="background:${c}" aria-label="Warna ${c}">${ico('check', 20)}</button>`).join('')}
      </div>
      <div class="custom-hex">
        <span>Atau sesuaikan warna slot aktif secara bebas:</span>
        <input type="color" id="cpick" aria-label="Pemilih warna kustom">
      </div>
    </div>
    <button class="btn" id="send">Kirim ke klien</button>
  </div>`;

  const tabs = [...el.querySelectorAll('.slot-tab')];
  const sws = [...el.querySelectorAll('.swatch-sq')];
  const cpick = $('#cpick', el);
  const mtTxt = $('#mt-txt', el), mtCta = $('#mt-cta', el), send = $('#send', el);

  const paint = () => {
    applyPaletteToPoster(el, [sel.bg, sel.accent, sel.text, sel.cta]);
    SLOTS.forEach((s) => {
      $(`#dot-${s.key}`, el).style.background = sel[s.key];
      $(`#hex-${s.key}`, el).textContent = sel[s.key].toUpperCase();
    });
    tabs.forEach((t) => t.classList.toggle('on', t.dataset.slot === activeSlot));
    const curHex = sel[activeSlot].toUpperCase();
    sws.forEach((b) => b.classList.toggle('on', b.dataset.c.toUpperCase() === curHex));
    cpick.value = sel[activeSlot];

    const qTxt = ratio(sel.text, sel.bg);
    mtTxt.textContent = `Kontras Teks: ${qTxt.toFixed(1)}:1 (min. 4.5:1)`;
    mtTxt.className = 'meter ' + (qTxt >= 4.5 ? 'good' : 'bad');

    const qCta = ratio(sel.cta, sel.bg);
    mtCta.textContent = `Kontras Tombol: ${qCta.toFixed(1)}:1 (min. 2.0:1)`;
    mtCta.className = 'meter ' + (qCta >= 2.0 ? 'good' : 'bad');
  };

  tabs.forEach((t) => (t.onclick = () => { activeSlot = t.dataset.slot; paint(); }));
  sws.forEach((b) => (b.onclick = () => { sel[activeSlot] = b.dataset.c; paint(); }));
  cpick.oninput = () => { sel[activeSlot] = cpick.value; paint(); };

  send.onclick = () => {
    const res = evaluateCustomPalette(r.mood, sel);
    const st = answer(res.ok, res.msg);
    if (st === 'done') {
      tabs.forEach((t) => (t.disabled = true));
      sws.forEach((b) => (b.disabled = true));
      cpick.disabled = true;
      send.disabled = true;
    }
  };
  paint();
}

const LAYOUTS = [
  { key: 'hero', title: 'Judul Dominan', desc: 'Tengah & mencolok' },
  { key: 'editorial', title: 'Editorial Klasik', desc: 'Proporsional & elegan' },
  { key: 'modern', title: 'Modern Rata Kiri', desc: 'Tegas & terstruktur' }
];

function drawRacikTypo(r, el, answer) {
  let selHead = r.headOpts[1];
  let selBody = r.bodyOpts[2];
  let selLay = 'hero';

  el.innerHTML = `<div class="studio-wrap">
    ${posterHtml(r.poster)}
    <div class="ctrl-card">
      <div class="ctrl-blk">
        <span class="ctrl-lbl">1. Pilih Font Judul Utama (Headline):</span>
        <div class="studio-fonts" id="f-head">${r.headOpts.map((k) => `<button class="fnt" data-k="${k}" style="font-family:'${F[k][0]}',${F[k][1]}">${F[k][0]}<small>${F[k][1]}</small></button>`).join('')}</div>
      </div>
      <div class="ctrl-blk">
        <span class="ctrl-lbl">2. Pilih Font Teks Isi / Subjudul (Pairing):</span>
        <div class="studio-fonts" id="f-body">${r.bodyOpts.map((k) => `<button class="fnt" data-k="${k}" style="font-family:'${F[k][0]}',${F[k][1]}">${F[k][0]}<small>${F[k][1]}</small></button>`).join('')}</div>
      </div>
      <div class="ctrl-blk">
        <span class="ctrl-lbl">3. Pilih Hierarki & Tata Letak Teks:</span>
        <div class="layout-opts" id="f-lay">${LAYOUTS.map((l) => `<button class="lay-btn" data-k="${l.key}"><strong>${l.title}</strong><small>${l.desc}</small></button>`).join('')}</div>
      </div>
    </div>
    <button class="btn" id="send">Kirim ke klien</button>
  </div>`;

  applyPaletteToPoster(el, r.palette);
  const mp = $('#mp', el), mpHead = $('#mp-head', el), send = $('#send', el);
  const hbs = [...$('#f-head', el).querySelectorAll('.fnt')];
  const bbs = [...$('#f-body', el).querySelectorAll('.fnt')];
  const lbs = [...$('#f-lay', el).querySelectorAll('.lay-btn')];

  const paint = () => {
    applyFontToPoster(el, selHead, selBody);
    mp.classList.toggle('align-left', selLay === 'modern');
    mpHead.classList.toggle('editorial', selLay === 'editorial');
    hbs.forEach((b) => b.classList.toggle('on', b.dataset.k === selHead));
    bbs.forEach((b) => b.classList.toggle('on', b.dataset.k === selBody));
    lbs.forEach((b) => b.classList.toggle('on', b.dataset.k === selLay));
  };

  hbs.forEach((b) => (b.onclick = () => { selHead = b.dataset.k; paint(); }));
  bbs.forEach((b) => (b.onclick = () => { selBody = b.dataset.k; paint(); }));
  lbs.forEach((b) => (b.onclick = () => { selLay = b.dataset.k; paint(); }));

  send.onclick = () => {
    const legibleBody = selBody === 'dm' || selBody === 'lr';
    const okHead = selHead === r.ansHead;
    const okBody = selBody === r.ansBody;
    const okLay = selLay === r.ansLayout;

    let customMiss = '';
    if (!legibleBody) {
      customMiss = 'Font isi (subjudul) tidak boleh memakai huruf dekoratif/script karena sulit dibaca. Gunakan DM Sans atau Lora!';
    } else if (!okHead) {
      customMiss = 'Font judul belum mewakili karakter brand pada brief klien.';
    } else if (!okBody) {
      customMiss = `Pasangan font isi kurang selaras—coba gunakan ${F[r.ansBody][0]} untuk teks isi.`;
    } else if (!okLay) {
      customMiss = 'Jenis hurufnya sudah pas, tetapi hierarki tata letak poster belum sesuai gaya brief.';
    }

    const st = answer(okHead && okBody && okLay, customMiss);
    if (st === 'done') {
      [...hbs, ...bbs, ...lbs].forEach((b) => (b.disabled = true));
      hbs.find((b) => b.dataset.k === r.ansHead).classList.add('ok');
      bbs.find((b) => b.dataset.k === r.ansBody).classList.add('ok');
      send.disabled = true;
    }
  };
  paint();
}

function drawTantanganFinal(r, el, answer) {
  const sel = { ...r.init };
  let activeSlot = 'bg';

  el.innerHTML = `<div class="studio-wrap">
    ${posterHtml(r.poster)}
    <div class="meters-row">
      <div class="meter" id="mt-txt" aria-live="polite"></div>
      <div class="meter" id="mt-cta" aria-live="polite"></div>
    </div>
    <div class="ctrl-card">
      <span class="ctrl-lbl">Bagian A — Racik 4 Slot Warna (1-per-1):</span>
      <div class="slot-tabs">
        ${SLOTS.map((s) => `<button class="slot-tab" data-slot="${s.key}">
          <span class="slot-dot" id="dot-${s.key}"></span>
          <span>${s.label}<small id="hex-${s.key}"></small></span>
        </button>`).join('')}
      </div>
      <div class="swatch-grid">
        ${r.swatches.map((c) => `<button class="swatch-sq" data-c="${c}" style="background:${c}" aria-label="Warna ${c}">${ico('check', 20)}</button>`).join('')}
      </div>
      <div class="custom-hex">
        <span>Pemilih warna kustom untuk slot aktif:</span>
        <input type="color" id="cpick" aria-label="Pemilih warna kustom">
      </div>
    </div>
    <div class="ctrl-card">
      <div class="ctrl-blk">
        <span class="ctrl-lbl">Bagian B — Pilih Font Judul:</span>
        <div class="studio-fonts" id="f-head">${r.headOpts.map((k) => `<button class="fnt" data-k="${k}" style="font-family:'${F[k][0]}',${F[k][1]}">${F[k][0]}<small>${F[k][1]}</small></button>`).join('')}</div>
      </div>
      <div class="ctrl-blk">
        <span class="ctrl-lbl">Bagian C — Pilih Font Isi / Subjudul:</span>
        <div class="studio-fonts" id="f-body">${r.bodyOpts.map((k) => `<button class="fnt" data-k="${k}" style="font-family:'${F[k][0]}',${F[k][1]}">${F[k][0]}<small>${F[k][1]}</small></button>`).join('')}</div>
      </div>
    </div>
    <button class="btn" id="send">Kirim karya final ke klien</button>
  </div>`;

  const tabs = [...el.querySelectorAll('.slot-tab')];
  const sws = [...el.querySelectorAll('.swatch-sq')];
  const hbs = [...$('#f-head', el).querySelectorAll('.fnt')];
  const bbs = [...$('#f-body', el).querySelectorAll('.fnt')];
  const cpick = $('#cpick', el);
  const mtTxt = $('#mt-txt', el), mtCta = $('#mt-cta', el), send = $('#send', el);

  const paint = () => {
    applyPaletteToPoster(el, [sel.bg, sel.accent, sel.text, sel.cta]);
    applyFontToPoster(el, sel.headFont, sel.bodyFont);
    SLOTS.forEach((s) => {
      $(`#dot-${s.key}`, el).style.background = sel[s.key];
      $(`#hex-${s.key}`, el).textContent = sel[s.key].toUpperCase();
    });
    tabs.forEach((t) => t.classList.toggle('on', t.dataset.slot === activeSlot));
    const curHex = sel[activeSlot].toUpperCase();
    sws.forEach((b) => b.classList.toggle('on', b.dataset.c.toUpperCase() === curHex));
    cpick.value = sel[activeSlot];

    hbs.forEach((b) => b.classList.toggle('on', b.dataset.k === sel.headFont));
    bbs.forEach((b) => b.classList.toggle('on', b.dataset.k === sel.bodyFont));

    const qTxt = ratio(sel.text, sel.bg);
    mtTxt.textContent = `Kontras Teks: ${qTxt.toFixed(1)}:1 (min. 4.5:1)`;
    mtTxt.className = 'meter ' + (qTxt >= 4.5 ? 'good' : 'bad');

    const qCta = ratio(sel.cta, sel.bg);
    mtCta.textContent = `Kontras Tombol: ${qCta.toFixed(1)}:1 (min. 2.0:1)`;
    mtCta.className = 'meter ' + (qCta >= 2.0 ? 'good' : 'bad');
  };

  tabs.forEach((t) => (t.onclick = () => { activeSlot = t.dataset.slot; paint(); }));
  sws.forEach((b) => (b.onclick = () => { sel[activeSlot] = b.dataset.c; paint(); }));
  cpick.oninput = () => { sel[activeSlot] = cpick.value; paint(); };
  hbs.forEach((b) => (b.onclick = () => { sel.headFont = b.dataset.k; paint(); }));
  bbs.forEach((b) => (b.onclick = () => { sel.bodyFont = b.dataset.k; paint(); }));

  send.onclick = () => {
    const palRes = evaluateCustomPalette(r.mood, sel);
    const legibleBody = sel.bodyFont === 'dm' || sel.bodyFont === 'lr';
    const okHead = sel.headFont === r.ansHead;
    const okBody = sel.bodyFont === r.ansBody;

    let customMiss = '';
    if (!palRes.ok) customMiss = palRes.msg;
    else if (!legibleBody) customMiss = 'Font isi harus mudah dibaca (DM Sans atau Lora), hindari font dekoratif untuk paragraf.';
    else if (!okHead) customMiss = 'Kombinasi warnanya sudah tepat, tetapi Font Judul belum sesuai karakter brand.';
    else if (!okBody) customMiss = `Gunakan ${F[r.ansBody][0]} pada Font Isi agar berpasangan harmonis dengan judul.`;

    const st = answer(palRes.ok && okHead && okBody, customMiss);
    if (st === 'done') {
      [...tabs, ...sws, ...hbs, ...bbs].forEach((b) => (b.disabled = true));
      hbs.find((b) => b.dataset.k === r.ansHead).classList.add('ok');
      bbs.find((b) => b.dataset.k === r.ansBody).classList.add('ok');
      cpick.disabled = true;
      send.disabled = true;
    }
  };
  paint();
}

/* ===== Konfigurasi 9 Mode ===== */
const MISSIONS = {
  // Kelompok 1: Tantangan Cepat
  palet: { group: 'quiz', title: 'Misi Palet', tone: 'var(--m)', desc: 'Pilih palet warna yang cocok dengan suasana permintaan klien.', rounds: PALET, draw: drawPalet, pts: [100, 50], unlimited: false, badge: 'Mata Pelangi',
    why: (r) => r.why, miss: 'Belum cocok dengan suasana yang diminta.' },
  kontras: { group: 'quiz', title: 'Misi Kontras', tone: 'var(--c)', desc: 'Perbaiki poster yang tulisannya sulit dibaca dengan warna teks yang tepat.', rounds: KONTRAS, draw: drawKontras, pts: [100, 60, 30], unlimited: false, badge: 'Detektif Kontras',
    why: () => 'Rasio kontras minimal 4.5:1 adalah patokan keterbacaan teks biasa menurut WCAG.', miss: 'Teks masih sulit dibaca.' },
  font: { group: 'quiz', title: 'Misi Font', tone: 'var(--y)', desc: 'Pasangkan jenis huruf dengan karakter brand klien.', rounds: FONT, draw: drawFont, pts: [100, 50], unlimited: false, badge: 'Pakar Huruf',
    why: (r) => r.why, miss: 'Karakter hurufnya belum sesuai dengan brand.' },

  // Kelompok 2: Studio Desain Poster (Paket)
  studio_palet: { group: 'studio', title: 'Studio Palet', tone: '#6D28D9', desc: 'Uji kombinasi paket palet warna langsung pada kanvas poster.', rounds: STUDIO_PALET, draw: drawStudioPalet, pts: [100, 75, 50, 25], unlimited: true, badge: 'Kurator Warna',
    why: (r) => r.why, miss: 'Suasana warna poster belum sesuai dengan brief klien.' },
  studio_font: { group: 'studio', title: 'Studio Tipografi', tone: '#0F766E', desc: 'Terapkan jenis huruf langsung pada poster klien dan evaluasi karakternya.', rounds: STUDIO_FONT, draw: drawStudioFont, pts: [100, 75, 50, 25], unlimited: true, badge: 'Penata Tipografi',
    why: (r) => r.why, miss: 'Gaya tipografi pada poster belum mewakili karakter brand.' },
  studio_klien: { group: 'studio', title: 'Proyek Klien', tone: '#C2410C', desc: 'Padukan paket palet warna dan font judul dalam satu poster utuh.', rounds: STUDIO_KLIEN, draw: drawStudioKlien, pts: [100, 75, 50, 25], unlimited: true, badge: 'Art Director Studio',
    why: (r) => r.why, miss: 'Kombinasi warna dan tipografi belum sesuai dengan permintaan klien.' },

  // Kelompok 3: Tantangan Racik Mandiri (Edit 1-per-1)
  racik_palet: { group: 'challenge', title: 'Racik Palet 1-1', tone: '#BE123C', desc: 'Masukkan warna satu per satu ke slot Latar, Aksen, Teks, dan Tombol sesuai brief.', rounds: RACIK_PALET, draw: drawRacikPalet, pts: [100, 75, 50, 25], unlimited: true, badge: 'Alkemis Warna',
    why: (r) => r.why, miss: 'Susunan warna pada slot poster belum memenuhi brief klien.' },
  racik_typo: { group: 'challenge', title: 'Racik Tipografi', tone: '#1D4ED8', desc: 'Atur Font Judul, Font Isi (pairing), dan tata letak hierarki secara terpisah.', rounds: RACIK_TYPO, draw: drawRacikTypo, pts: [100, 75, 50, 25], unlimited: true, badge: 'Arsitek Huruf',
    why: (r) => r.why, miss: 'Kombinasi font dan hierarki teks belum tepat.' },
  tantangan_final: { group: 'challenge', title: 'Tantangan Master', tone: '#14141F', desc: 'Edit seluruh 6 bagian poster (4 slot warna + 2 slot font) dari nol sesuai brief klien.', rounds: TANTANGAN_FINAL, draw: drawTantanganFinal, pts: [100, 75, 50, 25], unlimited: true, badge: 'Grand Desainer DKV',
    why: (r) => r.why, miss: 'Periksa kembali harmoni warna, kontras, dan pasangan font.' }
};

const ORDER = [
  'palet', 'kontras', 'font',
  'studio_palet', 'studio_font', 'studio_klien',
  'racik_palet', 'racik_typo', 'tantangan_final'
];

const MI = {
  palet: ['palette', '#fff'],
  kontras: ['contrast', 'var(--ink)'],
  font: ['type', 'var(--ink)'],
  studio_palet: ['layers', '#fff'],
  studio_font: ['pen', '#fff'],
  studio_klien: ['briefcase', '#fff'],
  racik_palet: ['sliders', '#fff'],
  racik_typo: ['grid', '#fff'],
  tantangan_final: ['crown', '#FFD100']
};

/* ===== Skor, bintang, lencana ===== */
const total = () => ORDER.reduce((n, id) => n + (S.best[id] || 0), 0);
const starsOf = (pct) => (pct >= 80 ? 3 : pct >= 50 ? 2 : 1);
const starHtml = (n, sz = 22) => `<span class="stars" role="img" aria-label="${n} dari 3 bintang">${[1, 2, 3].map((k) => `<span class="${k <= n ? 'on' : ''}">${ico('star', sz)}</span>`).join('')}</span>`;
const badges = () => [
  ...ORDER.map((id) => ({ n: MISSIONS[id].badge, on: S.stars[id] === 3 })),
  { n: 'Desainer Junior', on: ORDER.every((id) => S.stars[id]) }
];

function record() {
  const key = S.name.trim().toLowerCase();
  S.board = S.board.filter((e) => e.n.trim().toLowerCase() !== key);
  S.board.push({ n: S.name, s: total() });
  S.board.sort((a, b) => b.s - a.s);
  S.board = S.board.slice(0, 20);
  save();
  if (WEBHOOK) fetch(WEBHOOK, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ n: S.name, s: total(), t: new Date().toISOString() }) }).catch(() => {});
}

/* ===== Layar ===== */
function show(html) { app.innerHTML = html; app.focus({ preventScroll: true }); window.scrollTo(0, 0); }

function tileHtml(id) {
  const m = MISSIONS[id];
  const badgeTag = m.group === 'studio' ? '<span class="pill-new">STUDIO</span>'
    : m.group === 'challenge' ? '<span class="pill-new">EDIT 1-1</span>' : '';
  return `<button class="tile" data-id="${id}" style="--tone:${m.tone};--on:${MI[id][1]}">
    <span class="tile-top"><span class="tico">${ico(MI[id][0], 28)}</span>${badgeTag}</span>
    <span class="tbody"><h3>${m.title}</h3><p>${m.desc}</p></span>
    <span class="tfoot">${starHtml(S.stars[id] || 0, 22)}<span class="go">${S.best[id] ? S.best[id] + ' poin' : 'Mulai'} ${ico('arrow', 18)}</span></span>
  </button>`;
}

function home() {
  if (!S.name) {
    show(`<div class="page narrow"><div class="rings" aria-hidden="true"><i class="c"></i><i class="m"></i><i class="y"></i></div>
      <h1 class="big">ChromaType</h1>
      <p class="lead">Jadi desainer junior. Selesaikan permintaan klien, kumpulkan bintang, dan buka lencana. Boleh salah, boleh coba lagi.</p>
      <form class="name-form" id="nf"><label for="nm">Nama panggilanmu</label>
        <div class="field"><input id="nm" maxlength="20" required autocomplete="nickname" placeholder="Contoh: Rani"><button class="btn">Mulai ${ico('arrow', 20)}</button></div></form></div>`);
    $('#nf').onsubmit = (e) => { e.preventDefault(); const v = $('#nm').value.trim(); if (v) { S.name = v; save(); home(); } };
    return;
  }
  const quizIds = ORDER.filter((id) => MISSIONS[id].group === 'quiz');
  const studioIds = ORDER.filter((id) => MISSIONS[id].group === 'studio');
  const challengeIds = ORDER.filter((id) => MISSIONS[id].group === 'challenge');

  show(`<div class="page">
    <div class="greet"><div><h1 class="big">Halo, ${esc(S.name)}</h1><p class="lead">Pilih tantangan cepat, studio desain, atau mode tantangan racik mandiri.</p></div>
      <div class="chips"><span class="chip">${ico('star', 18)}<b>${total()}</b> poin</span>
        <button class="ib sm" id="rn" aria-label="Ganti nama" title="Ganti nama">${ico('edit', 18)}</button></div></div>

    <div class="sec-head"><h2>1. Tantangan Cepat</h2><span class="sec-tag">3 Mode Dasar</span></div>
    <div class="tiles">${quizIds.map(tileHtml).join('')}</div>

    <div class="sec-head"><h2>2. Studio Desain Poster</h2><span class="sec-tag">3 Mode Pratinjau Paket</span></div>
    <div class="tiles">${studioIds.map(tileHtml).join('')}</div>

    <div class="sec-head"><h2>3. Tantangan Racik Mandiri</h2><span class="sec-tag pro">3 Mode Sulit • Edit Tiap Bagian 1-1</span></div>
    <div class="tiles">${challengeIds.map(tileHtml).join('')}</div>

    <h2 class="sub">Lencana (${badges().filter((b) => b.on).length}/${badges().length})</h2>
    <div class="badges">${badges().map((b) => `<span class="badge ${b.on ? 'on' : ''}">${ico('trophy', 16)}${esc(b.n)}</span>`).join('')}</div></div>`);
  app.querySelectorAll('.tile').forEach((b) => (b.onclick = () => play(b.dataset.id)));
  $('#rn').onclick = () => { S.name = ''; save(); home(); };
}

function play(id) {
  const M = MISSIONS[id], n = M.rounds.length;
  let i = 0, score = 0;

  function next() { i++; i < n ? round() : finish(id, score, n * 100); }

  function round() {
    const r = M.rounds[i];
    let tries = 0, over = false;
    show(`<div class="page stage"><div class="top">
      <button class="ib" id="bk" aria-label="Keluar ke peta misi" title="Keluar">${ico('close')}</button>
      <div class="segs" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}" aria-label="Kemajuan misi">${M.rounds.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('')}</div>
      <span class="chip">${ico('star', 18)}<b id="sc">${score}</b></span></div>
      <div class="ask"><span class="who">${esc(r.client)}</span><p>${esc(r.brief)}</p></div><div id="play"></div></div>
      <div class="sheet" id="sh" aria-live="polite" hidden></div>`);
    $('#bk').onclick = home;
    const sh = $('#sh');
    const say = (kind, head, body, label, fn) => {
      sh.className = 'sheet ' + kind; sh.hidden = false;
      sh.innerHTML = `<div class="in"><span class="sico">${ico(kind === 'good' ? 'check' : 'close', 26)}</span><strong>${esc(head)}</strong><span>${esc(body)}</span><button class="btn">${label}</button></div>`;
      const b = $('.btn', sh); b.onclick = fn; b.focus();
    };
    M.draw(r, $('#play'), (right, customMiss) => {
      if (over) return 'done';
      if (right) {
        const gain = M.pts[Math.min(tries, M.pts.length - 1)];
        score += gain; over = true; beep(true);
        $('#sc').textContent = score;
        say('good', `Klien puas! +${gain} poin`, M.why(r), i + 1 < n ? 'Lanjut' : 'Lihat hasil', next);
      } else {
        tries++; beep(false);
        const missText = customMiss || M.miss;
        if (!M.unlimited && tries >= M.pts.length) {
          over = true;
          say('bad', 'Belum tepat', `${missText} Ini jawaban yang tepat. ${M.why(r)}`, i + 1 < n ? 'Lanjut' : 'Lihat hasil', next);
        } else if (M.unlimited) {
          const nextPts = M.pts[Math.min(tries, M.pts.length - 1)];
          say('bad', 'Perlu revisi', `${missText} Silakan perbaiki bagian yang kurang tepat dan kirim lagi (poin berikutnya: +${nextPts}).`, 'Coba lagi', () => { sh.hidden = true; });
        } else {
          say('bad', missText, `Coba lagi, sisa ${M.pts.length - tries} kesempatan.`, 'Coba lagi', () => { sh.hidden = true; });
        }
      }
      return over ? 'done' : 'retry';
    });
  }
  round();
}

function finish(id, score, max) {
  const M = MISSIONS[id], pct = Math.round((score / max) * 100), st = starsOf(pct);
  S.best[id] = Math.max(S.best[id] || 0, score);
  S.stars[id] = Math.max(S.stars[id] || 0, st);
  record();
  const msg = pct >= 80 ? 'Klien sangat puas dengan hasilmu.' : pct >= 50 ? 'Lumayan. Klien minta sedikit revisi.' : 'Klien minta revisi besar. Coba lagi, kamu pasti bisa.';
  const done = ORDER.every((k) => S.stars[k]);
  show(`<div class="page narrow result">${starHtml(st, 56)}<p class="lead" style="margin:10px auto 0">${M.title} selesai</p>
    <div class="score"><b id="cnt">0</b><span>dari ${max} poin</span></div><p>${msg}</p>
    ${done ? `<p class="unlock">${ico('trophy', 20)}Lencana Desainer Junior terbuka</p>` : ''}
    <div class="row"><button class="btn" id="again">${ico('replay', 20)}Main lagi</button><button class="btn alt" id="hm">Peta misi</button>
      <button class="ib" id="lb" aria-label="Papan peringkat" title="Papan peringkat">${ico('trophy')}</button></div></div>`);
  $('#again').onclick = () => play(id);
  $('#hm').onclick = home;
  $('#lb').onclick = leaderboard;
  const el = $('#cnt'), t0 = performance.now();
  const tick = (t) => { const p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(score * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); };
  matchMedia('(prefers-reduced-motion:reduce)').matches ? (el.textContent = score) : requestAnimationFrame(tick);
}

async function leaderboard() {
  const draw = (list, note) => {
    show(`<div class="page narrow"><div class="top"><button class="ib" id="bk" aria-label="Kembali" title="Kembali">${ico('back')}</button><h2 class="ttl">Papan peringkat</h2></div>
      ${list.length ? `<ol class="board">${list.slice(0, 10).map((e, k) => `<li class="${k < 3 ? 'p' + (k + 1) : ''} ${e.n === S.name ? 'me' : ''}"><span class="rk">${k + 1}</span><span class="nm">${esc(e.n)}</span><b>${e.s}</b></li>`).join('')}</ol>`
        : `<div class="empty">${ico('trophy', 44)}<p>Belum ada skor. Selesaikan satu misi dulu.</p></div>`}
      <p class="note">${note}</p></div>`);
    $('#bk').onclick = home;
  };
  draw(S.board, WEBHOOK ? 'Memuat skor kelas...' : 'Skor tersimpan di perangkat ini. Hubungkan Google Sheets agar satu kelas berbagi papan yang sama.');
  if (!WEBHOOK) return;
  try {
    const rows = await (await fetch(WEBHOOK)).json();
    const best = new Map();
    [...rows, ...S.board].forEach((e) => { const k = String(e.n).toLowerCase(); if (!best.has(k) || best.get(k).s < e.s) best.set(k, { n: e.n, s: +e.s }); });
    draw([...best.values()].sort((a, b) => b.s - a.s), 'Skor seluruh kelas dari Google Sheets.');
  } catch { draw(S.board, 'Skor kelas belum bisa dimuat. Menampilkan skor di perangkat ini.'); }
}

$('#brand').onclick = home;
$('#hdr-lb').innerHTML = ico('trophy');
$('#hdr-lb').onclick = leaderboard;
home();
/* ════════════════════════════════════════════════════════════════
   js/config/videos.js — SAARE VIDEO LINKS EK JAGAH
   ════════════════════════════════════════════════════════════════ */
window.AWAKE_VIDEOS = {

  /* ── SHOWREEL — Hero "Watch Reel" button ── */
  showreel: 'https://player.vimeo.com/video/1040214550?h=923b5a25f6',

  /* ── PORTFOLIO CARDS ──────────────────────────────────────────
     data-vid="0" = portfolio[0] ... data-vid="5" = portfolio[5]
     
     👇 APNE VIDEO LINKS YAHAN DAALO:
     YouTube: https://youtube.com/watch?v=VIDEO_ID
     Vimeo:   https://vimeo.com/VIDEO_ID
  ────────────────────────────────────────────────────────────── */
  portfolio: [
    {
      id: 0, title: 'Awake Studio Showreel', tag: 'Showreel', category: 'video',
      // ✅ Vimeo video — aapka current work
      url: 'https://vimeo.com/1040214550',
    },
    {
      id: 1, title: 'NovaTech — Website Demo', tag: 'Web Dev', category: 'web',
      url: 'https://youtube.com/watch?v=CARD2_ID', // 👈 DAALO
    },
    {
      id: 2, title: 'Brand Reel — Product Launch', tag: 'Reel Edit', category: 'reel',
      url: 'https://youtube.com/watch?v=CARD3_ID', // 👈 DAALO
    },
    {
      id: 3, title: 'Aura — Cinematic Edit', tag: 'Video', category: 'video',
      url: 'https://youtube.com/watch?v=CARD4_ID', // 👈 DAALO
    },
    {
      id: 4, title: 'Drip — Fashion Reel', tag: 'Reel Edit', category: 'reel',
      url: 'https://youtube.com/watch?v=CARD5_ID', // 👈 DAALO
    },
    {
      id: 5, title: 'Zephyr — Web Dev', tag: 'Web Dev', category: 'web',
      url: 'https://youtube.com/watch?v=CARD6_ID', // 👈 DAALO
    },
  ],
};

/* Helper: URL → embed URL */
window.AWAKE_getEmbedUrl = function(url) {
  if (!url || url.includes('_ID')) return null;

  // Already an embed URL
  if (url.includes('player.vimeo.com') || url.includes('youtube.com/embed')) return url + (url.includes('?') ? '&autoplay=1' : '?autoplay=1');

  // Vimeo
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1&title=0&byline=0`;

  // YouTube
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&rel=0`;

  return null;
};

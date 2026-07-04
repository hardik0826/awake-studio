/* ════════════════════════════════════════════════════════════════
   js/core/main.js — SAB KUCH YAHAN SE SHURU HOTA HAI
   Loading order:
   1. Three.js CDN
   2. GSAP + ScrollTrigger + Lenis + SplitType CDN
   3. Config files (sound-config, settings, videos)
   4. Modules (core-modules, nav-work, reveal-contact)
   5. THIS FILE — sab initialize karta hai
   ════════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function() {

  /* ── 1. GSAP plugins ─────────────────────────────────────── */
  gsap.registerPlugin(ScrollTrigger);

  /* ── 2. Lenis smooth scroll ──────────────────────────────── */
  const lenis = new Lenis({
    duration:    1.3,
    easing:      t => Math.min(1, 1.001 - Math.pow(2, -10*t)),
    smoothWheel: true,
  });
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.on('scroll', ScrollTrigger.update);

  /* ── 3. Sound + Cursor always-on ────────────────────────── */
  AWAKE.initSound();
  AWAKE.initCursor();

  /* ── 4. Apply settings (email, social links) ────────────── */
  (function applySettings() {
    const s = window.AWAKE_SETTINGS || {};
    if(s.email) {
      document.querySelectorAll('.dynamic-email').forEach(el => {
        el.href = 'mailto:' + s.email;
        el.textContent = s.email;
      });
    }
    if(s.social) {
      ['instagram','youtube','linkedin','behance'].forEach(k => {
        const el = document.getElementById('social-' + k);
        if(el && s.social[k]) { el.href = s.social[k]; el.target = '_blank'; el.rel = 'noopener'; }
      });
    }
    if(s.location) {
      document.querySelectorAll('.dynamic-location').forEach(el => {
        el.textContent = '📍 ' + s.location;
      });
    }
    const num = (s.ownerEmail || '');
    if(!num || num === 'your@gmail.com') {
      console.warn('⚠️ settings.js mein ownerEmail set karo!');
    } else {
      console.log('✅ Owner email:', num);
    }
  })();

  /* ── 5. PRELOADER → then rest ─────────────────────────────
     (3D torus-knot intro screen removed — website ab seedha
     preloader se shuru hoti hai) ─────────────────────────── */
  AWAKE.initPreloader(function onPreloaderDone() {

    /* Init new cinematic hero animation (ES module, loaded via
       js/modules/hero-animation-init.js). It listens for this event
       and boots itself into #hero-anim-root. It has its own internal
       reduced-motion / no-WebGL fallback, so no extra particle
       fallback is needed here. */
    document.dispatchEvent(new CustomEvent('awake:init-hero-anim'));

    /* All sections */
    AWAKE.initHero();
    AWAKE.initNav();
    AWAKE.initTabs();
    AWAKE.initWork();
    AWAKE.initReveal();
    AWAKE.initCounters();
    AWAKE.initContactModal();

    /* Nav slide in */
    gsap.from('#main-nav', { y:-80, opacity:0, duration:.8, ease:'power3.out', delay:.2 });

    ScrollTrigger.refresh();
    console.log('✅ Awake Studio — Website fully loaded!');
  });
});

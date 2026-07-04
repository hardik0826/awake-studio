/* ════════════════════════════════════════════════════════════════
   js/modules/hero-animation-init.js
   Bridges the new cinematic HeroAnimation (ES module) into the
   existing non-module AWAKE.* script pipeline.

   The old code used to call AWAKE.initThreeHero() (a torus-knot
   canvas background). Both that and the old 3D intro screen have
   been removed entirely. This is now the only 3D animation on the
   site. js/core/main.js dispatches this event after the preloader
   finishes:

       document.dispatchEvent(new CustomEvent('awake:init-hero-anim'));

   This module listens for that event and boots the new animation
   into the #hero-anim-root container in index.html.
   ════════════════════════════════════════════════════════════════ */
import HeroAnimation from "../hero-animation.js";

document.addEventListener("awake:init-hero-anim", () => {
  const root = document.getElementById("hero-anim-root");
  if (!root) return;

  window.AWAKE_HERO_ANIM = new HeroAnimation(root, {
    onRevealStart: () => document.body.classList.add("hero-revealed"),
    onRevealComplete: () => document.body.classList.add("hero-anim-idle"),
  });
});

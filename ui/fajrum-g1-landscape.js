/* FAJRUM G1 — telefon na šířku (výška < 500 px): rozložení jako v Androidu.
   Vlevo svislá lišta záložek, uprostřed hlavička + obsah + CTA, vpravo sloupec surovin. Většinu dělá CSS (fajrum-g1-landscape.css);
   JS jen drží třídu html.fj-land a rozbaluje seznam surovin (v tomto režimu je pořád vidět). */
(function () {
  'use strict';
  const mq = window.matchMedia ? window.matchMedia('(orientation: landscape) and (max-height: 499px) and (min-width: 520px)') : null;
  const root = document.documentElement;
  function openResources() {
    if (!root.classList.contains('fj-land')) return;
    const d = document.querySelector('#app details.fj-resources');
    if (d && !d.open) d.open = true;
  }
  function sync() {
    const on = !!(mq && mq.matches);
    root.classList.toggle('fj-land', on);
    if (on) openResources();
    // Po přepnutí režimu je struktura stejná, stačí třída; skrytý/rozbalený <details> řeší openResources().
  }
  if (mq) { (mq.addEventListener ? mq.addEventListener('change', sync) : mq.addListener(sync)); }
  window.addEventListener('resize', sync);
  sync();
  window.FajrumG1 = { finish: function () { sync(); openResources(); } };
})();

/* Hinweis, wenn die Seite gar nicht startet, meist weil der Browser zu alt ist. Diese Datei muss auch er verstehen: nur
   ganz altes JavaScript, kein const, keine Pfeile, keine `…`. */
window.addEventListener('load', function () {
  if (typeof ST !== 'undefined' && ST.g) return; // app.js hat eine Welt geladen, alles gut
  var m = document.getElementById('menu');
  if (!m) return;
  m.innerHTML =
    '<div class="box"><h2>Das Spiel startet nicht</h2><p>Meist ist der Browser zu alt. Aktualisiere ihn oder nimm einen aktuellen Chrome, Edge, Firefox oder Safari.</p><p>Auf iPhone und iPad hilft das Softwareupdate in den Einstellungen.</p><p>Ist dein Browser aktuell, lade die Seite neu.</p><a class="btn" href="">Seite neu laden</a></div>';
});

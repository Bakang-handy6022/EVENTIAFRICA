// L'espace organisateur est maintenant une page séparée : organisateur.html
(function () {
  const _show = window.show;
  window.show = function (id) {
    if (id === 'organizer') { location.href = 'organisateur.html'; return; }
    return _show.apply(this, arguments);
  };
  document.addEventListener('click', function (e) {
    const a = e.target.closest && e.target.closest('a[href="#organizer"]');
    if (a) { e.preventDefault(); location.href = 'organisateur.html'; }
  });
})();

(() => {
  const profile = new URL(location.href).searchParams.get('profil');
  const blocks = [...document.querySelectorAll('.repere-contexte[data-profil]')];
  const chosen = blocks.find(block => block.dataset.profil === profile);
  if (!chosen) return;
  chosen.hidden = false;
  document.querySelectorAll('a[href^="repere-"], a[href="offres.html#profils-offres"]').forEach(link => {
    const url = new URL(link.href);
    url.searchParams.set('profil', profile);
    link.href = url.href;
  });
})();

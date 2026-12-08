"""Synchronise la navigation statique des landing pages (sans JavaScript)."""
import argparse
import re
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("dossier", type=Path)
root = parser.parse_args().dossier
reperes = [
    ("agenda", "Mon Agenda", "parent", "Découvrir l’offre Parent"),
    ("discuter", "Discuter", "parent", "Découvrir l’offre Parent"),
    ("parcours", "Mon Parcours", "solo-ia", "Comparer les offres Solo"),
    ("atelier", "L’Atelier", "gratuit", "Voir l’offre gratuite"),
]
names = ["index.html", "offres.html", *(f"repere-{slug}.html" for slug, *_ in reperes)]

def nav_link(href, label, active=False):
    return '<a href="' + href + '"' + (' aria-current="page"' if active else '') + '>' + label + '</a>'

def remplace(s, pattern, repl):
    out, n = re.subn(pattern, lambda _: repl, s, count=1, flags=re.S)
    if n != 1:
        raise ValueError(f"Marqueur introuvable : {pattern}")
    return out

for name in names:
    p = root / name
    s = p.read_text(encoding="utf-8")
    main_links = ''.join([
        nav_link("index.html", "Accueil", name == "index.html"),
        nav_link("index.html#approche", "Les repères"),
        nav_link("offres.html", "Les offres", name == "offres.html"),
        nav_link("index.html#livre", "Le livre blanc"),
    ])
    s = remplace(s, r'<nav(?: class="landing-nav")? aria-label="(?:Navigation principale|Les quatre repères)">.*?</nav>',
                  '<nav class="landing-nav" aria-label="Navigation principale">' + main_links + '</nav>')
    footer_links = ''.join(nav_link(f"repere-{slug}.html", label, name == f"repere-{slug}.html")
                           for slug, label, *_ in reperes)
    footer = ('<footer class="landing-footer"><div class="wrap"><p class="label">Explorer KermicLab</p>'
              '<nav aria-label="Plan des landing pages">' + main_links + footer_links +
              '</nav><p class="caption">Scénario de démonstration · Claire Pollenrive est un personnage fictif.</p>'
              '</div></footer>')
    s = remplace(s, r'<footer(?: class="landing-footer")?>.*?</footer>', footer)
    if name.startswith("repere-"):
        step = next(i for i, (slug, *_rest) in enumerate(reperes) if name == f"repere-{slug}.html")
        _slug, _label, plan, plan_label = reperes[step]
        story_link = [nav_link(f"repere-{slug}.html", label, i == step)
                      for i, (slug, label, *_rest) in enumerate(reperes)]
        story_nav = ('<nav class="story-nav" aria-label="Étapes de l’exposé de Claire">'
                     f'<p class="label">L’exposé de Claire · Étape {step+1} sur {len(reperes)}</p>'
                     '<ol>' + ''.join('<li>' + a + '</li>' for a in story_link) + '</ol></nav>')
        if 'class="story-nav"' in s:
            s = remplace(s, r'<nav class="story-nav".*?</nav>', story_nav)
        else:
            s = s.replace('<section class="story-hero"', story_nav + '\n<section class="story-hero"', 1)
        if 'context-offer' not in s:
            if 'href="offres.html">Voir les offres KermicLab</a>' in s:
                s = s.replace('class="text-action" href="offres.html">Voir les offres KermicLab</a>', f'class="text-action context-offer" href="offres.html#{plan}">{plan_label}</a>')
            else:
                s = remplace(s, r'(<aside class="story-side".*?)</aside>',
                    re.search(r'<aside class="story-side".*?</aside>',s,re.S).group()[:-8] +
                    f'<a class="text-action context-offer" href="offres.html#{plan}">{plan_label}</a></aside>')
        prev_href, prev_label = ("index.html#approche", "Tous les repères") if step == 0 else (
            f"repere-{reperes[step-1][0]}.html", "Précédent : " + reperes[step-1][1])
        next_href, next_label = ("offres.html", "Voir les offres") if step == len(reperes)-1 else (
            f"repere-{reperes[step+1][0]}.html", "Suivant : " + reperes[step+1][1])
        journey = ('<section class="story-end" aria-labelledby="titre-suite"><div>'
                   '<p class="label">Poursuivre la démo</p><h2 id="titre-suite">L’exposé de Claire</h2>'
                   '<div class="story-actions">' + nav_link(prev_href, prev_label) + nav_link(next_href, next_label)
                   + '</div></div><div><h2>Le livre blanc</h2><p>Des repères pour accompagner sans faire à la place.</p>'
                   '<a class="button" href="index.html#livre">Découvrir le livre blanc</a></div></section>')
        s = remplace(s, r'<section class="story-end".*?</section>', journey)
    if name == "offres.html" and 'class="offer-story-link"' not in s:
        marker = '<a href="#comparer">Comparer les offres</a>'
        s = s.replace(marker, marker + '<a class="offer-story-link" href="repere-agenda.html">Voir Claire en situation</a>', 1)
    if name == "index.html" and 'class="home-offers-link"' not in s:
        s = s.replace('<p class="caption">Livre blanc en préparation', '<a class="home-offers-link" href="offres.html">Comparer les offres</a><p class="caption">Livre blanc en préparation', 1)
    p.write_text(s, encoding="utf-8")

p = root / "confirmation.html"
s = p.read_text(encoding="utf-8")
s = remplace(s, r'(?:<nav class="confirmation-links".*?</nav>|<a class="confirmation-back".*?</a>)',
              '<nav class="confirmation-links" aria-label="Continuer sur KermicLab">'
              '<a href="index.html#livre">Retour au livre blanc</a>'
              '<a href="index.html#approche">Explorer les repères</a>'
              '<a href="offres.html">Voir les offres</a></nav>')
p.write_text(s, encoding="utf-8")

"""Ajoute les appels à l’action des landing pages sans dépendance de build."""
from pathlib import Path
import argparse
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("dossier", type=Path)
root = parser.parse_args().dossier
account = "https://www.kermiclab.online/#compte"
p = root / "index.html"
s = p.read_text(encoding="utf-8")
private = 'id="formulaire-brevo"' in s
demo = ""
if private:
    demo_source = (root / "repere-agenda.html").read_text(encoding="utf-8")
    demo_match = re.search(r'href="(https://[^"/]+/maquette-parcours)/agenda"', demo_source)
    if demo_match:
        demo = demo_match.group(1) + "/compte"
if 'class="button livre-action"' not in s:
    if private:
        s = s.replace('<div class="formcard" id="carte-inscription">', '<div class="formcard" id="carte-inscription" tabindex="-1">', 1)
        s = s.replace('</ul></div><div class="formcard"', '</ul><a class="button livre-action" href="#carte-inscription">Remplir le formulaire du livre blanc</a></div><div class="formcard"', 1)
    else:
        s = re.sub(r'<div class="formcard" id="carte-inscription">.*?</div></section>', '<div class="formcard" id="carte-inscription" tabindex="-1"><h3>Recevoir le livre blanc à sa parution</h3><!-- livre-blanc:inscription --><p>Les inscriptions ne sont pas encore ouvertes. Aucune adresse n’est collectée sur cette page.</p><!-- /livre-blanc:inscription --><a href="offres.html">Découvrir les offres KermicLab</a></div></section>', s, count=1, flags=re.S)
        s = s.replace('</ul></div><div class="formcard"', '</ul><a class="button livre-action" href="#carte-inscription">Voir comment recevoir le livre blanc</a></div><div class="formcard"',1)
    assert 'class="button livre-action"' in s
    p.write_text(s, encoding="utf-8")

for slug, plan in [("agenda","parent"),("discuter","parent"),("parcours","solo-ia"),("atelier","gratuit")]:
    p = root / f"repere-{slug}.html"
    s = p.read_text(encoding="utf-8")
    if 'class="button repere-offre"' not in s:
        if private:
            s = s.replace('<a class="button" href="index.html#livre">Découvrir le livre blanc</a>', f'<a class="button repere-offre" href="offres.html#{plan}">Voir les offres KermicLab</a><a class="livre-secondaire" href="index.html#livre">Préférer le livre blanc</a>',1)
        else:
            s = s.replace('<a class="button" href="index.html#livre">Découvrir le livre blanc</a>', f'<a class="button repere-offre" href="offres.html#{plan}">Voir les offres KermicLab</a><a class="livre-secondaire" href="index.html#livre">Découvrir le livre blanc</a>',1)
        assert 'class="button repere-offre"' in s
        p.write_text(s, encoding="utf-8")

p = root / "offres.html"
s = p.read_text(encoding="utf-8")
if 'id="parcours-application"' not in s:
    s = s.replace('<link rel="stylesheet" href="offres.css">', '<link rel="stylesheet" href="offres.css"><script defer src="offres-cycle.js"></script>',1)
    s = s.replace('<a class="button" href="' + account + '">Ouvrir mon compte</a>', '<a class="button" href="' + account + '">Aller sur l’application</a><a href="#parcours-application">Voir les étapes</a>', 1)
    s = s.replace('Le bouton ouvre Mon Compte sur le site KermicLab. Il ne lance ni essai ni paiement.', 'Le bouton ouvre Mon Compte sur le site KermicLab. Aucune offre n’est sélectionnée ni commandée par ce clic.', 1)
    tabs = '''<fieldset class="cycles" id="cycles" hidden><legend>Période de facturation</legend>
<label><input name="cycle" type="radio" value="hebdo"><span>Hebdo</span></label>
<label><input name="cycle" type="radio" value="mensuel" checked><span>Mensuel</span></label>
<label class="cycle-annuel"><input name="cycle" type="radio" value="annuel"><span>Annuel <small>2 mois économisés</small></span></label>
</fieldset><p class="cycle-info" id="cycle-info" aria-live="polite">À l’année, vous payez l’équivalent de 10 mensualités sur 12.</p>'''
    s = s.replace('<div class="offer-grid">', tabs + '<div class="offer-grid">', 1)
    plans = {"gratuit":0,"solo-base":99,"solo-ia":499,"parent":799,"enseignant":2499,"parent-prof":2999}
    for key, cents in plans.items():
        s, n = re.subn(fr'(id="{key}")>(.*?<p class="price")', fr'\1 data-month-cents="{cents}">\2', s, count=1, flags=re.S)
        assert n == 1
        s, n = re.subn(rf'(id="{key}" data-month-cents="{cents}">.*?</p>\s*<p class="quota">.*?</p>)', r'\1<p class="annual-saving" hidden></p>', s, count=1, flags=re.S)
        assert n == 1
    sandbox = (f'<p><a class="button" href="{demo}">Ouvrir Mon Compte de préprod</a></p><p class="caption">Réservé aux comptes de recette autorisés. Dans Mon Compte, ouvrir « Choisir une offre ». Utiliser uniquement des données et moyens de paiement de test.</p>' if demo else '')
    flow = f'''<section id="parcours-application" class="offer-funnel" aria-labelledby="titre-parcours">
<p class="label">DE L’INSCRIPTION AUX PREMIERS PAS</p><h2 id="titre-parcours">La suite se passe dans l’application</h2>
<ol class="funnel-steps">
<li><div><h3>Créer mon compte</h3><p>Ouvrez Mon Compte dans KermicLab et créez votre espace. Si vous avez déjà un compte, connectez-vous.</p><a href="{account}" class="button">Créer mon compte</a></div></li>
<li><div><h3>Choisir mon offre</h3><p>Comparez ici les formules. Votre choix sera à confirmer dans Mon Compte : rien n’est transmis depuis ce comparatif.</p><a href="#comparer">Comparer les formules</a></div></li>
<li id="commande"><div><h3>Passer ma commande</h3><p>Pour une offre payante, vérifiez l’offre, la période, le total et les conditions de l’essai sur le récapitulatif avant de confirmer. L’offre gratuite ne nécessite pas de paiement.</p><p class="caption">La commande n’est pas ouverte depuis cette page. Le parcours de paiement a été testé en sandbox, pas en production.</p>{sandbox}</div></li>
<li id="premiers-pas"><div><h3>Faire mes premiers pas</h3><p>Une fois le compte configuré, retrouvez vos outils selon votre profil. Le parcours de Claire donne un exemple concret pour commencer.</p><a href="repere-agenda.html">Voir un exemple dans Mon Agenda</a></div></li>
</ol></section>'''
    s, n = re.subn(r'<section class="offer-next".*?</section>', lambda _: flow, s, count=1, flags=re.S)
    assert n == 1
    p.write_text(s, encoding="utf-8")

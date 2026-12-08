import json
from pathlib import Path
from xml.sax.saxutils import escape
from PIL import Image, ImageOps
from io import BytesIO
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph

base=Path(__file__).parent
assets=base.parent.parent/'assets'
out=base.parent
preuves=json.loads((base/'captures.json').read_text(encoding='utf-8'))
out.mkdir(exist_ok=True)
W,H=A4
M=49
CW=W-2*M
navy='#172642'
muted='#46536A'
line='#CED8E5'
white='#FFFFFF'
for name,file in [('Text','DejaVuSans'),('Bold','DejaVuSans-Bold'),('Display','DejaVuSerif-Bold')]:
    pdfmetrics.registerFont(TTFont(name,f'/usr/share/fonts/truetype/dejavu/{file}.ttf'))
quick={
'parent':('Ce soir, ne changez qu’une chose.','Avant de corriger un devoir, demandez : « Qu’est-ce que tu as déjà essayé ? » Attendez la réponse et proposez seulement un premier indice.','Garder un rendez-vous court, même quand les devoirs se passent bien.'),
'enseignant':('Choisissez votre prochaine consigne.','Réécrivez-la autour d’une trace à remettre et d’un critère observable. Demandez à une personne de vous dire ce qu’elle comprend, sans lui expliquer la tâche.','Prévoir l’essai de reprise en même temps que le premier exercice.'),
'parent-enseignant':('Identifiez le rôle avant le prochain message.','Relisez un message que vous vous apprêtez à envoyer. Notez le rôle, le destinataire et ce qu’il doit faire. Si l’un est flou, changez de canal ou gardez le message en brouillon.','Garder un point de suivi par espace plutôt que de copier toutes les tâches.'),
'eleve':('Tu peux commencer en cinq minutes.','Prends ta consigne. Entoure le verbe, écris la date de remise, puis dis en une phrase ce que tu veux expliquer. Si vous êtes plusieurs, propose une date de répétition.','Garder une preuve, une idée et une limite pour chaque partie importante.'),
'solo':('Commencez par un geste de métier.','Choisissez une action vue sur une fiche métier et faites-en un tout petit essai, sans tutoriel. Gardez le résultat imparfait : c’est votre point de départ.','Réserver deux créneaux réalistes avant de vous inscrire à un nouveau cours.'),
'etablissement':('Formulez la question du pilote.','Complétez la phrase : « Avant d’étendre, nous voulons savoir si… » Puis nommez une activité, une personne responsable et un critère d’arrêt.','Tester le retour à l’organisation habituelle avant d’ajouter des classes.'),
'general':('Commencez par une preuve de progrès.','Choisissez une notion ou un projet. Écrivez ce que vous voulez pouvoir faire, à quel moment, et comment quelqu’un pourrait le constater. Gardez le premier essai.','Choisir une seule action à améliorer à la fin de chaque semaine.')
}
case_art={
'parent':('famille.jpg','Aider à trouver un premier indice, puis laisser l’élève essayer.'),
'enseignant':('discuter.webp','La préparation et la reprise font partie du même travail.'),
'parent-enseignant':('agenda.webp','Deux emplois du temps, des engagements distincts.'),
'eleve':('atelier.webp','S’entraîner ensemble avant de présenter son travail.'),
'solo':('parcours.webp','Garder une trace du premier essai et du résultat final.'),
'etablissement':('profil-classe.webp','Un groupe pilote et des observations faciles à comparer.'),
'general':('profil-bureau.webp','Une séance, un objectif, une preuve de ce qui a changé.')
}
flow={
'parent':('2 min · Choisir','6 min · Essayer','2 min · Conclure'),
'enseignant':('Repérer l’erreur','Donner un retour','Faire réessayer'),
'parent-enseignant':('Nommer son rôle','Vérifier le canal','Agir dans l’espace'),
'eleve':('Répartir','Relire ensemble','Répéter l’oral'),
'solo':('Tester le geste','Pratiquer','Faire relire'),
'etablissement':('Mesurer au départ','Jouer deux cycles','Décider ensemble'),
'general':('Expliquer','Essayer et corriger','Réutiliser ailleurs')
}
order=['general','parent','eleve','enseignant','parent-enseignant','solo','etablissement']
def read():
    books={}
    for s in (base/'collection.txt').read_text().splitlines():
        if not s: continue
        if s.startswith('@'):
            slug,p,title,sub,art,a,b=s[1:].split('|')
            g=books[slug]={'slug':slug,'persona':p,'title':title,'subtitle':sub,'image':art,'accent':'#'+a,'soft':'#'+b,'sections':[]}
        elif s.startswith(('#','*')):
            title,intro=s[1:].split('|')
            sec={'title':title,'intro':intro,'parts':[],'sheet':s.startswith('*')}
            g['sections'].append(sec)
        elif s.startswith('!'): sec['take']=s[1:]
        else: sec['parts'].append(s if sec['sheet'] else s.split('|'))
    assert list(sorted(books))==sorted(order)
    return books

def color(c,col): c.setFillColor(HexColor(col))
def rect(c,x,y,w,h,fill,r=0):
    color(c,fill)
    if r: c.roundRect(x,y,w,h,r,fill=1,stroke=0)
    else:c.rect(x,y,w,h,fill=1,stroke=0)
def txt(c,t,x,y,size=9,col=navy,font='Bold',right=False):
    c.setFont(font,size);color(c,col)
    if right: c.drawRightString(x,y,t)
    else:c.drawString(x,y,t)
def par(c,t,x,top,w=CW,size=11.8,lh=18.6,col=navy,font='Text'):
    p=Paragraph(escape(t),ParagraphStyle('P',fontName=font,textColor=HexColor(col),fontSize=size,leading=lh,splitLongWords=False))
    _,h=p.wrap(w,H)
    p.drawOn(c,x,top-h)
    return top-h
def rule(c,x1,x2,y,col=line):
    c.setStrokeColor(HexColor(col));c.setLineWidth(.7);c.line(x1,y,x2,y)
def footer(c,g,num,total,cover=False):
    rule(c,M,W-M,56)
    txt(c,'KERMICLAB  /  '+g['persona'].upper(),M,37,8.2,muted)
    if not cover and num>2:
        txt(c,'Sommaire',W-M-65,37,8.2,g['accent'],right=True)
        c.linkRect('', 'sommaire',(W-M-115,30,W-M-62,49),relative=0,thickness=0)
    txt(c,f'{num:02d} / {total:02d}',W-M,37,8.2,muted,right=True)
def header(c,g,label):
    rect(c,0,H-8,W,8,g['accent'])
    txt(c,'KERMICLAB',M,H-49,10,g['accent'])
    txt(c,label.upper(),W-M,H-49,8.8,muted,right=True)
    rule(c,M,W-M,H-62)
def callout(c,g,label,body,y):
    # Compose in a fixed-width inset with a calculated height.
    w=CW-42
    ps=ParagraphStyle('C',fontName='Bold',fontSize=11,leading=16.8,textColor=HexColor(g['accent']))
    p=Paragraph(escape(body),ps);_,h=p.wrap(w,H)
    rect(c,M,y-h-46,CW,h+46,g['soft'],11)
    rect(c,M,y-h-46,5,h+46,g['accent'])
    txt(c,label,M+21,y-20,8.5,g['accent'])
    p.drawOn(c,M+21,y-h-32)
    assert y-h-46>66,(g['slug'],label,y)
    return y-h-46


def picture(c,asset,x,y,w,h,r=10):
    with Image.open(assets/asset) as original:
        img=ImageOps.fit(original.convert('RGB'),(int(w*1.6),int(h*1.6)),Image.Resampling.LANCZOS)
    buf=BytesIO();img.save(buf,'JPEG',quality=89,optimize=True);buf.seek(0)
    c.saveState()
    clip=c.beginPath();clip.roundRect(x,y,w,h,r)
    c.clipPath(clip,stroke=0,fill=0)
    c.drawImage(ImageReader(buf),x,y,w,h)
    c.restoreState()

def diagram(c,slug,g,y):
    bw=(CW-44)/3
    labels=flow[slug]
    txt(c,'LA MÉTHODE EN TROIS GESTES',M,y-5,8.5,g['accent'])
    top=y-17
    for j,label in enumerate(labels):
        x=M+j*(bw+22)
        rect(c,x,top-55,bw,55,g['soft'],7)
        txt(c,f'{j+1:02d}',x+11,top-17,8,g['accent'])
        par(c,label,x+11,top-25,bw-18,9.3,12,g['accent'],'Bold')
        if j<2:
            yy=top-29
            rule(c,x+bw+4,x+bw+17,yy,g['accent'])
            c.line(x+bw+14,yy+3,x+bw+17,yy);c.line(x+bw+14,yy-3,x+bw+17,yy)
    assert top-55>67,(slug,y)

def page_preuve(c,g,preuve):
    header(c,g,'Le cas à l’écran')
    txt(c,'CAPTURE DE PRÉPRODUCTION  /  08 DÉCEMBRE 2026',M,H-93,9,g['accent'])
    y=par(c,preuve['titre'],M,H-109,CW,27,34,navy,'Display')
    y=par(c,preuve['chemin'],M,y-13,CW,10.5,15,g['accent'],'Bold')-22
    with Image.open(base/'captures'/preuve['fichier']) as img:
        iw,ih=img.size
    w=min(CW,282*iw/ih)
    h=w*ih/iw
    x=M+(CW-w)/2
    rect(c,x-4,y-h-4,w+8,h+8,line,7)
    c.drawImage(ImageReader(str(base/'captures'/preuve['fichier'])),x,y-h,w,h)
    y=par(c,'Application KermicLab ouverte en préproduction · données de démonstration · cadrage resserré.',M,y-h-14,CW,8.5,12,muted)-18
    for label,cle in [('Ce qu’on voit','observer'),('À essayer','essayer'),('Ce que cela ne démontre pas','limite')]:
        rule(c,M,W-M,y)
        y=par(c,label,M,y-8,CW,10.8,15.4,g['accent'],'Bold')
        y=par(c,preuve[cle],M,y-3,CW,10.4,15.6,navy)-13
    assert y>65,(g['slug'],y)

books=read()
for slug,g in ((s,books[s]) for s in order):
    cas_i=5 if slug=='general' else 2
    sections=[dict(sec,chapitre=i+1,cas=i==cas_i) for i,sec in enumerate(g['sections'])]
    sections.insert(cas_i+1,dict(title='Le cas à l’écran',sheet=False,preuve=preuves[slug]))
    total=len(sections)+2
    assert total==(12 if slug=='general' else 8)
    a,b=g['accent'],g['soft']
    c=canvas.Canvas(str(out/f'KermicLab-livre-blanc-{slug}-V4.pdf'),pagesize=A4,pageCompression=1,lang='fr')
    c.setAuthor('KermicLab')
    c.setTitle(g['title'])
    c.setSubject(g['subtitle'])
    c.bookmarkPage('couverture')
    c.addOutlineEntry(g['title'],'couverture')
    rect(c,0,0,W,H,b)
    rect(c,0,H-10,W,10,a)
    txt(c,'KERMICLAB',M,H-69,13,a)
    txt(c,'COLLECTION  /  LIVRES BLANCS',W-M,H-68,8.4,a,right=True)
    rule(c,M,W-M,H-83)
    txt(c,g['persona'].upper(),M,H-128,11,a)
    y=par(c,g['title'],M,H-151,CW,38,47,navy,'Display')
    y=par(c,g['subtitle'],M,y-15,CW-30,14.4,21.5,muted)-26
    art_h=CW/2
    picture(c,g['image'],M,y-art_h,CW,art_h,13)
    y=y-art_h-30
    rule(c,M,W-M,y)
    txt(c,'MÉTHODE  /  CAS PRATIQUE  /  FICHE À IMPRIMER',M,y-24,8.4,a)
    txt(c,'ÉDITION 04',W-M,y-24,8.4,a,right=True)
    cy=par(c,quick[slug][0],M,y-48,CW,13.2,19,a,'Bold')
    assert cy>70,(slug,cy)
    footer(c,g,1,total,True);c.showPage()

    c.bookmarkPage('sommaire')
    c.addOutlineEntry('Sommaire','sommaire',1)
    header(c,g,'Mode d’emploi')
    y=par(c,'Par où commencer ?',M,H-89,CW,30,39,navy,'Display')
    h,body,aside=quick[slug]
    y=par(c,h,M,y-13,CW,13,19,a,'Bold')
    y=par(c,body,M,y-5,CW-12,11.4,18,muted)-25
    txt(c,'DANS CE GUIDE',M,y,9,a)
    y-=17
    for i,sec in enumerate(sections,3):
        rule(c,M,W-M,y)
        title=sec['title'].split('. ',1)[-1] if not sec['sheet'] else sec['title']
        z=par(c,title,M+11,y-8,CW-65,10.6,15,navy,'Bold')
        txt(c,f'{i:02d}',W-M-10,y-19,9,a,right=True)
        depth=max(30,y-z+6)
        c.linkRect('Aller à '+title,f'p{i}',(M,y-depth,W-M,y),relative=0,thickness=0)
        y-=depth
    bottom=callout(c,g,'UN REPÈRE À GARDER',aside,y-17)
    diagram(c,slug,g,bottom-13)
    footer(c,g,2,total);c.showPage()

    for i,sec in enumerate(sections,3):
        c.bookmarkPage(f'p{i}')
        if 'preuve' in sec:
            c.addOutlineEntry(sec['title'],f'p{i}',1)
            page_preuve(c,g,sec['preuve'])
            footer(c,g,i,total);c.showPage()
            continue
        heading=sec['title'].split('. ',1)[-1] if not sec['sheet'] else sec['title']
        c.addOutlineEntry(heading,f'p{i}',1)
        header(c,g,'Fiche pratique' if sec['sheet'] else f'Chapitre {sec["chapitre"]:02d}')
        y=par(c,heading,M,H-89,CW,27,34,navy,'Display')
        cas=sec['cas']
        if cas:
            asset,caption=case_art[slug]
            aw,ah=230,97
            x=W-M-aw;top=y-14
            z=par(c,sec['intro'],M,top,CW-aw-24,11.7,18.3,muted)
            picture(c,asset,x,top-ah,aw,ah)
            cy=par(c,'ILLUSTRATION  /  '+caption,x,top-ah-7,aw,8.05,11,muted)
            y=min(cy,z)-20
        else:
            y=par(c,sec['intro'],M,y-14,CW-8,11.7,18.3,muted)-25
        if not sec['sheet']:
            for j,(label,body) in enumerate(sec['parts'],1):
                rule(c,M,W-M,y)
                rect(c,M,y-37,34,24,b,6)
                txt(c,f'{j:02d}',M+9,y-29,9,a)
                start=y-13
                y=par(c,label,M+47,start,CW-47,12.5,18.5,a,'Bold')
                y=par(c,body,M+47,y-6,CW-47,11.1 if cas else 12,17.1 if cas else 19)-(17 if cas else 23)
            bottom=callout(c,g,'À RETENIR',sec['take'],y)
        else:
            for j,label in enumerate(sec['parts'],1):
                rect(c,M,y-21,26,21,b,5)
                txt(c,f'{j:02d}',M+6,y-14,8,a)
                z=par(c,label,M+37,y-3,CW-37,10.7,15.2,navy,'Bold')
                rule(c,M+37,W-M,z-14);rule(c,M+37,W-M,z-33);rule(c,M+37,W-M,z-52)
                y=z-65
            rule(c,M,W-M,y+2)
            book=slug=='etablissement'
            label='Prendre rendez-vous pour parler du pilote' if book else 'Découvrir KermicLab'
            url='https://meet.brevo.com/mickael-kerbidi/kermiclab-appel-etablissements' if book else 'https://www.kermiclab.online/'
            cta_w=pdfmetrics.stringWidth(label,'Bold',10.4)+34
            rect(c,M,y-54,cta_w,36,a,7)
            txt(c,label,M+17,y-40,10.4,white)
            c.linkURL(url,(M,y-54,M+cta_w,y-18),relative=0,thickness=0)
            assert y-54>67,(slug,y)
        footer(c,g,i,total);c.showPage()
    c.save()
    print(slug,total)

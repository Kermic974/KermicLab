# Équipe professorale — prompts des portraits

Statut : **prêt à générer**. Spécification : [chantier](equipe-professorale.md) §8, [ADR 0046](../decisions/0046-equipe-professorale.md).

Ces 22 prompts produisent des portraits **photoréalistes de personnes qui n'existent pas**, dans un style commun (cadrage,
lumière, fond) pour un trombinoscope homogène. La diversité des âges, des genres et des origines est voulue, y compris des
visages de La Réunion.

## Mode d'emploi

1. **Générateur** : utiliser un outil dont les conditions autorisent l'usage commercial des images (vérifier les conditions
   au moment de la génération) : Grok Imagine, ChatGPT Images, Midjourney, Adobe Firefly ou équivalent. Format carré, 1024 × 1024 ou plus.
2. **Prompt** : copier le bloc de l'agent. Quand l'outil a un champ « prompt négatif », y coller le bloc ci-dessous.
3. **Contrôle visuel** de chaque image, à refuser si :
   - le visage ressemble à une personne connue ;
   - l'image contient un texte, un logo ou un signe religieux ou politique ;
   - les mains, les yeux ou les dents sont déformés ;
   - la tenue ou la pose ne conviennent pas à un public d'enfants.
4. **Conversion** au format du dépôt (400 × 400, WebP, 40 Ko au plus), avec ffmpeg :

   ```bash
   ffmpeg -i prof-cm2.png -vf "scale=400:400:force_original_aspect_ratio=increase,crop=400:400" -c:v libwebp -quality 78 -map_metadata -1 web/equipe/prof-cm2.webp
   ```

   Si le fichier dépasse 40 Ko, baisser `-quality` (70, puis 65).
5. **Origine** : noter pour chaque image l'outil et la date de génération. Ces informations vont dans le champ
   `portrait.origine` de la fiche (`generee-ia`) et dans la PR qui ajoute les images.

## Prompt négatif commun

```
celebrity, famous person, look-alike, text, watermark, logo, signature, cartoon, illustration, 3D render, distorted hands, extra fingers, heavy makeup, sexualized, sunglasses, religious symbol, political symbol, uniform, weapon
```

## Primaire

### `prof-cp` — Léa (CP)

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her late twenties with light brown skin and curly dark hair tied up, mustard cardigan over a white t-shirt, very welcoming smile.
```

### `prof-ce1` — Noé (CE1)

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his early thirties with fair skin, short light-brown hair and a short beard, light blue denim shirt, playful smile.
```

### `prof-ce2` — Jade (CE2)

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her mid-thirties of East Asian descent with a straight black bob haircut, coral knit sweater, cheerful expression.
```

### `prof-cm1` — Sami (CM1)

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man around forty of North African descent with short black hair and light stubble, green crew-neck sweater, calm and encouraging smile.
```

### `prof-cm2` — Lina (CM2)

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her mid-forties with dark brown skin and short natural hair, burgundy blouse, confident and kind expression.
```

## Collège

### `prof-college-maths` — Mathématiques

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his early fifties of Indian Ocean Creole descent (Reunion Island) with greying short hair and rectangular glasses, navy polo shirt, thoughtful smile.
```

### `prof-college-francais` — Français

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her early fifties with fair skin, shoulder-length auburn hair and round tortoiseshell glasses, cream turtleneck, warm smile.
```

### `prof-college-histoire-geo` — Histoire, géographie, EMC

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his late thirties with olive skin, wavy dark hair and a neat beard, beige linen shirt, curious expression.
```

### `prof-college-svt` — SVT

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her early thirties with medium brown skin and long braids tied back, olive-green shirt, bright smile.
```

### `prof-college-physique-chimie` — Physique-chimie

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his mid-forties of East Asian descent with short black hair, light grey quarter-zip sweater, focused but friendly look.
```

### `prof-college-technologie` — Technologie

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her late twenties with fair freckled skin and a short blond pixie cut, dark teal hoodie, enthusiastic smile.
```

### `prof-college-anglais` — Anglais

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his early thirties with dark brown skin, short twisted hair, mustard-yellow sweater over a collared shirt, open laughing smile.
```

### `prof-college-arts` — Arts plastiques et musique

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her early forties of Southeast Asian descent with long wavy black hair, rust-orange cardigan, creative and serene expression.
```

### `prof-college-eps` — EPS

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his mid-thirties with tanned skin, short brown hair, plain navy zip-up sports jacket, energetic friendly smile.
```

## Lycée

### `prof-lycee-maths` — Mathématiques

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her late forties of North African descent with dark hair in a low bun, charcoal blazer over a white top, composed and kind expression.
```

### `prof-lycee-francais` — Français

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his late fifties with fair skin, white hair and a trimmed white beard, dark green corduroy jacket, gentle smile.
```

### `prof-lycee-philosophie` — Philosophie

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her mid-fifties with dark brown skin and short grey natural hair, plum-colored sweater, reflective calm look.
```

### `prof-lycee-histoire-geo` — Histoire, géographie, EMC

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his early forties of Indian Ocean Creole descent (Reunion Island) with curly black hair, light blue oxford shirt, attentive smile.
```

### `prof-lycee-ses` — SES

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her late thirties with fair skin and straight chestnut hair, navy blazer over a striped t-shirt, confident smile.
```

### `prof-lycee-svt` — SVT

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his early fifties of West African descent with a shaved head and short grey beard, sage-green shirt, warm reassuring smile.
```

### `prof-lycee-physique-chimie` — Physique-chimie

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a woman in her early forties of South Asian descent with long dark hair in a ponytail and thin metal glasses, grey sweater, curious friendly expression.
```

### `prof-lycee-anglais` — Anglais

```
Photorealistic head-and-shoulders portrait of a fictional teacher, a person who does not exist, facing the camera at eye level, warm and kind expression with a gentle smile, soft natural window light, plain light warm-grey studio background, shallow depth of field, 85mm lens, square 1:1 framing, neutral everyday clothing without any logo, text, brand, religious or political symbol, no heavy jewelry. The teacher is a man in his late twenties with fair skin and short red hair, dark blue knitted sweater, relaxed friendly smile.
```

# Notes pour Claude — site « Mosquées en Tunisie » (dépôt public : rien de personnel ici)

## EN TOUT PREMIER (24/11/2026, problème vu par Ahmed)
- La mémoire générale, les « update workflow » et le journal de TOUS les sites sont dans le dépôt PRIVÉ **`Ah6259/projets-ahmed`**
  (le dépôt général), PAS ici. Une session ouverte sur ce seul dépôt ne voit donc pas le dernier travail d'Ahmed (le 24/11, une session
  a répondu « dernier update workflow : 22/11 » alors qu'il y en avait deux le jour même dans projets-ahmed).
- **Au début de CHAQUE session, avant de répondre quoi que ce soit** : si `../projets-ahmed` n'existe pas, le brancher
  (`add_repo` Ah6259/projets-ahmed, puis `git clone --depth 30 https://github.com/Ah6259/projets-ahmed ../projets-ahmed`) ; sinon `git pull` ;
  puis `python3 "debut de session.py" mosquees` dans `../projets-ahmed` et en résumer le résultat à Ahmed.
- « Dernier workflow / dernière mise à jour » = regarder `git log` de projets-ahmed ET de ce dépôt (toutes branches), jamais un seul.

- Répondre en français, simplement. `git pull` avant de modifier, commit + push après.
- Pages GÉNÉRÉES : ne pas modifier `mosquee/`, `grandes-mosquees/`, `a-propos/`, `donnees/lieux.js`, `assets/trad/`, `sitemap.xml`
  à la main → modifier `tools/construire.py`, `tools/gabarits/*.html` ou `tools/contenu_grandes_*.py` (textes des grandes mosquées,
  8 langues), puis `python tools/construire.py`. L'accueil `index.html` est écrit à la main (la grille des grandes mosquées
  entre `<!-- grandes:debut -->` et `<!-- grandes:fin -->` est refaite par construire.py).
- **21/12/2026 (§ 84, § 96) : les pages .html fabriquées (5 397 : 20 dossiers de langue, mosquee/, mosquee-monde/, pages des gabarits,
  video/) ne sont PLUS dans git (.gitignore) ; seuls index.html, 404.html et tools/ restent suivis. Le robot `publier.yml` les construit
  (tools/construire.py), teste et met le site en ligne (GitHub Pages « GitHub Actions ») après chaque envoi ; donnees.yml et
  signalements.yml le lancent après leur enregistrement. Sur le PC : jamais construire dans le dépôt (essai hors dépôt, § 96).**
- Une seule version `?v=` : `VERSION` dans `tools/construire.py`, à changer à chaque modification de `assets/`.
- Langues : spans `data-l="fr|ar|en"` + `assets/langues.js` (tr, id, ur, de, es ; clé = texte français exact) ; mémoire
  `langue-mosquees` (8 langues), la clé partagée `langue` ne reçoit que fr/ar. Tout texte français ajouté doit être traduit
  (le test le vérifie).
- Récitation : `assets/recitation.js` (clé `recitation-mosquees` = oui/non, lecteur youtube-nocookie visible, `?son=0` sans écran).
- Signalements : même Google Forms que Prix des Eaux, format `LIEU-PRIERE`, `LIEU-PRIERE-OK`, `LIEU-PRIERE-KO` (jeton `lp:`) ;
  les robots de Prix des Eaux et de Points d'eau ignorent ce format.
- Tests AVANT tout envoi : `python tools/construire.py`, `node tools/test_site.mjs`, `node tools/test_sw.mjs`,
  `node tools/test_avis.mjs`, `node tools/test_video.mjs`, `python tools/test_lieux.py`, `python tools/test_sabotage.py`
  (adapter l'ancre du sabotage dans le même commit si un texte visé change).
- Robot des données lent (~5 min, réseau) : ne le relancer que si nécessaire.
- **« Tunisie et monde » (09/10/2026, demande d'Ahmed : que les visiteurs sachent que la carte couvre le monde)** : nom affiché
  (en-tête, pied de page, manifeste) « Mosquées de Tunisie et du monde / مساجد تونس والعالم » (adresse du site inchangée)
  + bandeau `.monde-bande` juste au-dessus de la carte : « 🌍 Le monde entier est sur la carte », villes d'exemple (`data-ville-ex`,
  La Mecque, Istanbul, Paris, Le Caire → recherche Nominatim, une requête par appui) et « Voir le monde » (`data-monde-vue`).
  Nom SANS tiret (demande d'Ahmed du 09/10) ; sur téléphone il passe sur 2-3 lignes (`.logo-nom`, media 560 px) pour n'être jamais caché
  sous les boutons ; titre de partage (og:title) « Mosquées de Tunisie et du monde : … ».

- **10/10/2026 (audit des robots)** : `signalements.yml` (toutes les 2 h) ne commite plus que si un lieu signalé change (ou une fois par semaine : `doit_ecrire` de `tools/lieux_priere.py`) ; `tests.yml` ignore les envois qui ne changent que des `.md`.

- **Adresse depuis le 11/10/2026 : https://mosquees.clicvia.com/** (domaine clicvia.com d'Ahmed, ligne DNS `CNAME mosquees → ah6259.github.io` nuage gris, fichier `CNAME`). L'ancienne adresse ah6259.github.io/mosquees-tunisie/ redirige seule. Site à la racine « / » : `BASE_SITE` de assets/page.js (sw.js, vidéo) ; GoatCounter garde le préfixe `/mosquees-tunisie`. Si l'outil vidéo réécrit le bloc VIDEO_SITE, remettre `"base": BASE_SITE` et l'ORIGINE mosquees.clicvia.com.

- **11/10/2026 — photo du bandeau qui défile (demande d'Ahmed : « ça donne une vie au site »)** : sur l'accueil, la photo en haut à droite
  fait défiler les 15 grandes mosquées (fondu, une toutes les 3 s, Kairouan d'abord, clic = page de la mosquée, crédit auteur + licence
  sous chaque photo). Fabriquée par `diapo_accueil()` de tools/construire.py entre `<!-- diapo:debut -->` et `<!-- diapo:fin -->` ;
  mouvement dans assets/page.js (`[data-diapo]`, pause au toucher / onglet caché / « moins d'animations ») ; testé par test_site.mjs.
  Même jour : paragraphe d'accueil raccourci (5 lignes → 3 sur téléphone, demande d'Ahmed), 8 langues (index.html + assets/langues.js).
- **11/10/2026 — aperçu WhatsApp** : `og:url` (adresse canonique) ajouté sur chaque page (sans lui, WhatsApp peut montrer une petite vignette ; règle commune § 14).

- **Visibilité Google (12/10/2026, règle commune § 8)** : liens vers nos autres sites en `https://<site>.clicvia.com/` (jamais `ah6259.github.io`), lien « Tous nos services » → https://clicvia.com/ dans le pied de page, `robots.txt` avec ligne Sitemap, `sitemap.xml` daté, JSON-LD sur l'accueil, clé IndexNow `377f054ba9c5ed40d6796adc8d87d1e8.txt` à la racine (ne pas supprimer : robot `indexnow` du portail). Contrôle : `node "outils visibilite/controle.mjs"` (dépôt projets-ahmed). Sitemap envoyé dans Search Console par Ahmed le 12/10/2026.

- **Google + Bing (12/10/2026)** : sitemap envoyé par Ahmed dans Google Search Console et dans Bing Webmaster Tools (site clicvia.com/), indexation de l'accueil demandée. Pour un nouveau site : mêmes gestes, voir `nouveau site - procedure.md` § 4 étape 5 (dépôt projets-ahmed).

- **UNE ADRESSE PAR LANGUE (12/10/2026, visibilité Google — demande d'Ahmed)** : avant, les 8 langues n'apparaissaient que dans
  le navigateur (`?lang=ar`), Google ne voyait que le français. Maintenant chaque page existe en français à son adresse d'origine
  ET dans `ar/`, `en/`, `tr/`, `id/`, `ur/`, `de/`, `es/` (861 pages), déjà écrite dans la langue : `<html lang>`, sens, titre,
  description, texte, adresse officielle, liens hreflang (x-default = anglais). Fabrication : `tools/construire.py` écrit la page
  française puis `tools/pages_langues.py` (bibliothèque standard seulement) en tire les 7 autres — **ne jamais modifier à la main
  un fichier de `ar/ … es/`** (refaits et effacés à chaque construction). Liens entre pages : dans le dossier de la langue ;
  `assets/`, `donnees/`… : à la racine ; `video/` reste une seule page (`?lang=`).
  - Titres / descriptions : `META` de construire.py (grandes mosquées, fiches), `ACCUEIL` de pages_langues.py, sinon `<h1>` + intro.
  - Fiches des autres mosquées : une langue sans nom ni résumé Wikidata/Wikipédia existe pour le visiteur mais est `noindex`,
    hors plan du site et hors hreflang (`INDEX` de construire.py) — pas de pages vides proposées à Google (420 versions).
  - `assets/page.js` : sur ces pages (`data-fixe`), la langue est celle de l'ADRESSE ; le bouton de langue ouvre l'autre adresse
    et garde le choix (`langue-mosquees`) ; un ancien lien `?lang=ar` ou un choix déjà fait mène à la bonne adresse ; JAMAIS de
    changement d'après la langue du téléphone seule (le robot de Google lirait de l'anglais sur la page française) : on propose
    un lien « English → » sous le menu. `window.allerVers` = crochet des tests.
  - Nouveau texte français : le traduire dans `assets/langues.js` comme avant ; la construction dit « N texte(s) resté(s) en
    anglais » (doit être 0). Robot `donnees.yml` : `git add` inclut `ar en tr id ur de es`.
  - Tests : `test_site.mjs` (langue, adresse officielle, fichiers communs, hreflang identiques, noindex), 4 sabotages.

- **15 LANGUES (13/10/2026, demande d'Ahmed : « le plus possible de langues », mêmes langues que The Message)** : aux 8 d'origine
  (fr, ar, en, tr, id, ur, de, es) s'ajoutent **it, pt, nl, zh, ja, ko, hi**, puis (13/10, même jour) **ru, vi, th, tl, sv, ro**. 123 pages × 21 langues = 2 584 pages ; 813 adresses
  proposées à Google (les fiches sans nom ni résumé dans une langue restent `noindex`).
  - Textes des 7 nouvelles langues : `tools/langues_plus/<langue>.txt` (une ligne « numéro<TAB>traduction » par texte français de
    `_francais.json` : 201 textes d'interface + 145 textes des grandes mosquées et des villes) ; module `tools/langues_plus.py`.
    Les 5 langues d'avant restent dans `assets/langues.js` et `tools/contenu_grandes_*.py`.
  - **Nouveau texte français** : l'ajouter dans `assets/langues.js` (5 langues) ET à la fin de la bonne liste de `_francais.json`
    + une ligne dans chacun des 7 fichiers `.txt` ; la construction s'arrête si une traduction manque.
  - Verset 9:18 : traduction OFFICIELLE de QuranEnc.com dans chaque langue (jamais traduit par nous), nom du traducteur à côté.
  - Chaque page de langue ne charge que SON dictionnaire d'interface `assets/l/<langue>.js` (fabriqué par construire.py ; la page
    arabe et la page anglaise n'en chargent aucun) : avant, toutes les pages chargeaient les 122 Ko de `langues.js`.
    `assets/trad/*.js` ne contient que les 5 anciennes langues (il ne sert qu'à la page française).
  - Robot `mosquees_donnees.py` : demande à Wikidata les noms et articles dans les 21 langues.
  - Traductions écrites par Claude, non relues par des personnes dont c'est la langue : à faire relire quand ce sera possible.

- **Visiteur simulé (18/10/2026, règle générale)** : `python tools/visiteur_simule.py` (outil commun, copie identique dans chaque
  dépôt, ne pas le modifier ici) + scénarios `tools/scenarios-visiteur.json` (recherches, filtre, « Autour de moi ») ; lancé par
  `tests.yml`. Première trouvaille : 144 photos de `thumb.wikimedia.org` étaient bloquées par la CSP (`img-src` n'avait que
  upload.wikimedia.org) -> ajouté dans `tools/construire.py`, index.html, video/ ; test « chaque photo d'un autre site est autorisée
  par la CSP » dans test_site.mjs. Nouveau serveur d'images = l'ajouter à `img-src`.
- **Photos plus légères (18/10/2026, VS.7)** : `vignette()` / `largeur_vignette()` de `tools/mosquees_donnees.py` (utilisées aussi par
  construire.py) : chaque photo Wikimedia est une vignette de **960 px** sur thumb.wikimedia.org ; si l'original est plus petit, la plus
  grande taille STANDARD qui ne le dépasse pas (500, 330…). Jamais le fichier original : Wikimedia refuse les tailles non standard
  (400) et limite les originaux (429 « use thumbnail images »). La largeur de l'original est gardée (`w` de la photo). 33 photos
  (jusqu'à 1,1 Mo) passées en vignettes de 18 à 75 Ko. Test dans test_site.mjs ; le test CSP des images (VS.9) couvre aussi
  les fonds de carte et les images citées par les scripts.
- 18/10/2026 : recherche « au son » (Jerba = Djerba, Houmt = Houmet, Qairouan = Kairouan, lettres doublées…), même calcul pour ce qu'on tape et pour la liste ; test de paires d'écritures.
- 18/10/2026 : règle commune § 28 : .leaflet-container isolé (les listes qui s'ouvrent passent au-dessus des cartes) ; test.

- **19/10/2026 — Visiteur simulé : contrôle des ESPACES (règle commune § 29)** : nouvelle copie commune installée, 0 anomalie, aucun défaut d'espace sur ce site.
- **19/10/2026 — Robot « Tests » rouge du 18 au 19/10** : `VERSION` de tools/construire.py changée le 18/10 (recherche au son) sans
  enregistrer le `sitemap.xml` refait (ses dates `lastmod` viennent de VERSION) -> l'étape « Pages à jour » voyait une différence à
  chaque envoi. Réparé en enregistrant le sitemap refait. **Règle : après tout changement de VERSION, lancer `python tools/construire.py`
  et enregistrer TOUS les fichiers changés ; après chaque envoi, regarder le résultat du robot Tests.**

- **23/10/2026 — demandes d'Ahmed (même session)** :
  - **Textes ajoutés en 21 langues : `tools/textes/`** (`tools/textes.py`) : `base/<nom>.json` = fr, ar, en (le français est la
    référence) ; `<langue>.json` = « nom/clé » → traduction (18 langues). La construction S'ARRÊTE si une traduction manque
    (`python tools/textes.py` liste les manques ; `MOSQUEES_BROUILLON=1` = brouillon en anglais pour regarder, JAMAIS publié).
    Changer un texte français = retirer sa clé des 18 fichiers pour la faire retraduire. Plan des pages (photos, vidéos, histoires,
    organismes, sources) : `tools/pages_nouvelles.py`. Crédits des photos : `python tools/photos_pages.py` → `donnees/photos_pages.json`.
  - Pages : `role-de-la-mosquee/` (6 époques, 14 photos Commons, 2 vidéos chargées au clic par `assets/pages.js`),
    `histoires-des-mosquees/` (chaque récit a sa NATURE : Coran, hadith authentique, récit faible, fait, tradition, légende,
    croyance sans fondement — Tamim ad-Dari = récit faible, « Tu as illuminé l'islam »), `construire-une-mosquee/` (hadiths en arabe
    + référence + degré ; organismes vérifiés + avertissement ; démarche tunisienne SICAD), `grandes-mosquees-du-monde/`
    (`python tools/monde_grandes.py` → `donnees/monde_grandes.json`, relancé par le robot trimestriel ; résumés Wikipédia par
    langue dans `donnees/monde/<langue>.json`, chargés à l'ouverture d'une description). Menu : 3 entrées de plus.
  - Partie « Histoires et récits » sur les grandes mosquées (`HISTOIRES_TUNISIE`).
  - Recherche des grandes mosquées (Tunisie + monde, Wikidata en direct) sur `grandes-mosquees/` (`assets/recherche.js`) ;
    l'accueil accepte `?ll=lat,lon` (carte centrée sur une mosquée du monde).
  - « Trier » (ancienne / récente / A→Z / connue) sur les listes de grandes mosquées (`assets/pages.js`, `data-an` ;
    années des 15 grandes : `ANNEES_GRANDES`).
  - Descriptions écrites par nous (`descriptions.json`, clé = QID ; sources dans `DESCRIPTIONS`) : les 19 mosquées de Djerba
    et les 15 autres pages sans texte ; encadré « Les mosquées de Djerba » (UNESCO 2023) sur chaque fiche de l'île.
  - **Coran : jamais traduit par nous.** Verset 72:18 en haut de l'accueil (arabe + QuranEnc dans la langue, mêmes traducteurs
    que 9:18) + lien vers le Coran de The Message (`#quran`, dans la langue du visiteur) ; versets de « Construire » : QuranEnc.
  - **Couleurs de la carte (décision d'Ahmed du 23/10/2026)** : hors de Tunisie, un point garde la COULEUR DE SON PAYS (légende
    « Étoile jaune… la couleur d'un point indique son pays » sous la carte). Grandes mosquées : étoile jaune, plus grande pour
    La Mecque, Médine et al-Aqsa. Ne pas passer tous les points en vert.

- **RÈGLE D'AHMED (25/10/2026, règle commune § 44) : la page « Comment fonctionne le site ? » (`a-propos/`, h1 « Comment fonctionne
  le site ? » / « كيف يعمل الموقع؟ », 21 langues) est mise à jour à CHAQUE modification visible, dans le même envoi** ; test `FONCTIONS`
  dans `tools/test_site.mjs` (partie 10 : repère dans le code ou les pages → phrase attendue dans la page ; une fonction présente mais
  non expliquée = test rouge = publication bloquée). Nouvelle fonction = une ligne dans `FONCTIONS` + une clé dans
  `tools/textes/base/apropos.json` (fr, ar, en) et sa traduction « apropos/<clé> » dans les 18 `tools/textes/<langue>.json`, puis
  `<li>{{t:<clé>}}</li>` dans `tools/gabarits/a-propos.html` (méta `textes: apropos` : construire.py remplace `{{t:clé}}`).
  Liens : sous le titre de l'accueil (`.lien-comment`) et dans le pied de page (`assets/page.js`). Version 20261025a.

- **08/11/2026 — plan SEO d'Ahmed appliqué à ce site (phase 2 ; contrôle commun `outils visibilite/controle_seo.mjs` de projets-ahmed ;
  plan : `consignes des taches/seo-mosquees.md`)** : `titre_seo()` / `desc_seo()` dans `tools/construire.py` (gabarit) et
  `tools/pages_langues.py` (21 langues) : titre <= 70 caractères en gardant le suffixe « | nom du site dans la langue » (sinon le titre
  d'une fiche redevenait identique au français : test « titre resté en français »), description <= 165 coupée en fin de phrase (avant :
  `[:200]`) ; accueil français (index.html, écrit à la main) : titre 93 -> 68, description 325 -> 160. Tests verts (6).
- **08/11/2026 (contrôle SEO en ligne)** : une fiche de mosquée du monde dont la seule description dans une langue est le court texte Wikidata (25 caractères en hindi) reçoit aussi son titre dans la description (`pages_langues.py`, < 50 caractères).

- **19/11/2026 — ACCUEIL LÉGER (Ahmed, CV.3b)** : les 15 photos du diaporama du bandeau étaient empilées dans la page, donc toutes « à l'écran » :
  1,7 Mo téléchargés à l'ouverture (35 s sur un téléphone moyen). Seule la 1re a un `src` ; les autres ont `src` = 1 pixel transparent (`PIXEL`,
  sinon « image cassée » pour le visiteur simulé) + `data-src`, que page.js (`charger(k)`) transforme juste avant leur tour. `pages_langues.py`
  recalcule aussi `data-src` (sinon photos introuvables dans les 20 langues : vu par le test). VERSION 20261119a. Test « accueil léger ».
- **19/11/2026 — CV.3c (« ok » d'Ahmed)** : (1) grille des grandes mosquées en VIGNETTES WebP 480 px (`assets/photos/vignettes/`, faites une fois avec
  Pillow sur le PC ; `carte_grande()` prend la vignette si elle existe) : 1,7 Mo -> 280 Ko ; (2) les données de la carte (lieux.js, signales.js,
  monde_carte.js) et mosquees.js ne sont plus des <script> de l'accueil : `assets/charge-carte.js` (attribut `data-scripts`, chemins relatifs à ce
  fichier, même ?v=) les ajoute dans l'ordre au 1er geste (défiler, toucher, touche) ou quand la carte approche de l'écran, tout de suite pour
  ?lieu= / ?ll= / #ancre. Test : `page()` remplace le chargeur par ses 4 fichiers (toutes les vérifications de la carte tournent) + contrôle
  « accueil léger » des 21 accueils. Téléphone moyen (local, sans compression) : prête 9-14 s -> 3,1-4,8 s. VERSION 20261119b. Le visiteur
  simulé sur le PC demande `PYTHONUTF8=1` (sinon il s'arrête sur un texte arabe).

## 21/11/2026 — mode sombre lisible (signalé par Ahmed, tous les sites)
- En sombre, la couleur principale `--vert` devient claire (#6CD3A4) : le texte blanc posé dessus (« Carte », « Autour de moi », « Envoyer »,
  filtres et boutons actifs) était illisible (contraste 1,8). Nouvelle variable `--sur-vert` (blanc en clair, `--bg` foncé en sombre) dans
  assets/style.css pour tout texte posé sur `--vert` / `--avis-c` / `--p` ; bouton « Partager » de la vidéo sur `--carte` ; boutons
  « C'est vrai » des bulles avec une couleur de texte fixe. Contrôle : 0 texte sous 3 (clair et sombre). VERSION 20261121a, pages refaites.

## 22/11/2026 — Google + IA (demande d'Ahmed : « que Google et les IA indexent nos sites »)
- État Search Console (21/11) : accueil et grandes-mosquees/ « Discovered - currently not indexed » (jamais visités par Google), aucune requête.
- Accueil (index.html, recopié dans les 21 langues par pages_langues.py) : JSON-LD WebSite (nom, autres noms, 21 langues) + éditeur
  `Organization` Clicvia (@id https://clicvia.com/#organisation, page Facebook) ; description « … trouvez la plus proche ».
- robots.txt et llms.txt déjà bons : inchangés. Pas de nouvelle phrase dans « Comment fonctionne le site ? » (21 langues : l'éditeur est dans le JSON-LD).

## 24/11/2026 — Discover Islamic Art (MWNF) + Sahib et-Tabaa (16e grande mosquée) ; prière du vendredi et lectures du Coran (demandes d'Ahmed)
- MWNF (accord d'Ahmed avec le musée, preuve : `../preuves conditions d'utilisation/2026-11-24/`) : section « En détail » (`tools/contenu_details.py`),
  photos/plans `assets/photos/mwnf/` (`"mwnf": true` dans donnees/photos_grandes.json, crédit « © MWNF — Discover Islamic Art »), lien de la fiche
  dans la langue du visiteur (`data-mwnf`, pages_langues.py). Sahib et-Tabaa : `tools/contenu_grandes_4.py` ; ancienne adresse
  `mosquee/mosquee-saheb-ettabaa-q3324882/` = page de redirection noindex (`REDIRECTIONS` de construire.py).
- **Prière du vendredi / Coran** : `assets/infos.js` (bulle de la carte + partie `#vendredi-coran` des fiches, formulaire « Indiquer ou corriger »,
  votes) ; même Google Forms, format `LIEU-PRIERE-INFO` (-OK / -KO), marque « id|clé|valeur » (clés joumoua, coran-jour, coran-mois ; valeurs d'une
  LISTE, heure 11:00-16:30 par 5 min), calcul `calculer_infos()` de tools/lieux_priere.py -> `infos` de donnees/signales.js. Le format commence par
  « LIEU-PRIERE » : le robot de Prix des Eaux l'ignore (`autre_usage`). Sources publiques de départ : `donnees/infos_sources.json` (Sidi Mahrez :
  khatma le dernier samedi du mois, page Facebook, essai Apify du 24/11). Filtres « Vendredi » (couleur = heure) et « Coran » : affichés seulement
  s'il y a au moins une mosquée (jamais un filtre à 0). VERSION 20261124b.
- **24/11/2026 (soir) — khatma à une date précise** (demande d'Ahmed, capture du formulaire) : clé `coran-date` (AAAA-MM-JJ, de aujourd'hui à 2 ans ;
  `valeur_valide()` de tools/lieux_priere.py, `AUJOURDHUI` pour les tests) ; champ calendrier dans « Indiquer ou corriger » (assets/infos.js) ; une date
  passée n'est plus affichée ni comptée dans le filtre « Coran » ; « Comment fonctionne le site ? » (f_khatma_date) ; sabotage du garde-fou. VERSION 20261124d.
- **24/11/2026 — textes corrigés selon Discover Islamic Art** (« corrige selon musée ») : Zitouna 704 / 734 / 863, Sousse 851-862, Mahdia 75 × 55 m,
  tours rondes, 1961-1968, Sidi Mahrez 1692-1699 + minaret carré d'une ancienne mosquée ; ancre du sabotage Zitouna = « reconstruite en 863 ».

## 25/11/2026 — plan Google (B.1 + B.2, « fais » d'Ahmed après la chute Google d'octobre)
- **Pages maigres** (tools/construire.py, `SEUIL_MAIGRE` = 150, `langues_indexees()`) : une version de langue d'une fiche (mosquée de Tunisie
  ou grande mosquée du monde) n'est proposée à Google que si elle a au moins 150 mots PROPRES dans SA langue (notre présentation + résumé
  Wikipédia de la langue ; chinois 2 signes par mot, japonais / thaï 3), ou des histoires vérifiées, ou des infos de prière
  (donnees/infos_sources.json) ; exception prudente : français et arabe gardés quand la fiche a une photo. Les autres versions restent en
  ligne pour le visiteur, en « noindex » (liens suivis) et hors du plan du site. Jamais : accueil, listes, À propos, grandes mosquées,
  pages de rubrique. Plan du site : **3 524 -> 1 261 adresses** (fiches de Tunisie 1 052 -> 219 versions, mosquées du monde 1 988 -> 558).
  Une version indexée dont la page française est maigre ne garde pas le « noindex » français (tools/pages_langues.py, `variante`) ;
  hreflang sans « fr » pour une fiche maigre en français, aucun lien si maigre partout. Test : bloc « pages maigres » de test_site.mjs.
- **lastmod HONNÊTE** : à la fin de tools/construire.py, le plan passe par `tools/lastmod.py` (outil COMMUN, copié tel quel) : date du
  dernier VRAI changement de chaque page (empreinte sans menus, pied, scripts, ?v= ni dates, gardée dans `donnees/lastmod.json`, enregistré
  par donnees.yml avec `donnees`) au lieu de la date de VERSION pour toutes ; 1re fois : histoire git de chaque page. Test :
  `python tools/test_lastmod.py donnees/lastmod.json` (tests.yml ; données inventées + vrai plan ; aucune page noindex dans le plan).

## 28/11/2026 — « Les mosquées sur la carte en chiffres » (plan VIS.3 point 5 d'Ahmed : Google et les IA ne lisent que le TEXTE, pas la carte)
- Sous la carte de l'accueil (21 langues), bloc ÉCRIT à la construction entre `<!-- chiffres:debut -->` et `<!-- chiffres:fin -->` d'index.html
  (`chiffres_accueil()` de tools/construire.py ; ne pas l'écrire à la main) : nombre de lieux de prière de `donnees/lieux.js` (OpenStreetMap +
  Wikidata, mosquées / salles de prière), date des données (`maj`), tableau PAR GOUVERNORAT replié (§ 66 : `details` + pastille 24) et
  « N grandes mosquées du monde toujours sur la carte » (même filtre que assets/mosquees.js : points de monde_carte.js hors `mosquee/`).
  Les lieux signalés par les visiteurs (donnees/signales.js, toutes les 2 h, sans reconstruction) ne sont PAS comptés : la phrase le dit
  (« s'y ajoutent ») — c'est pourquoi le compteur en direct de la carte (#mq-total) peut avoir 1 ou 2 lieux de plus.
- **Gouvernorat** : les données n'ont AUCUN champ gouvernorat (ville la plus proche seulement, souvent une délégation). Il est calculé d'après la
  POSITION : `tools/gouvernorats.py` (point dans le contour officiel ; contours `tools/gouvernorats_tn.json` = geoBoundaries TUN ADM1, tirés
  d'OpenStreetMap, ODbL, simplifiés à ~20 m). Le 28/11 : chacun des 2 256 lieux dans un et un seul gouvernorat (contours complets ET simplifiés
  donnent le même résultat). Hors de tout contour (bord de mer) : le plus proche à moins de 3 km, sinon ligne « Non classé ». Rien n'est deviné
  d'après un nom de ville. Overpass ne répondait pas ce jour-là (504) : contours pris sur geoboundaries.org (`python tools/gouvernorats.py <geojson>`).
- Chiffres du 28/11 (données du 13/10/2026) : 2 256 lieux (2 254 mosquées, 2 salles) ; Sfax 315, Médenine 315, Tunis 187, Nabeul 131,
  Monastir 121, Sousse 121… Tozeur 26 ; 129 grandes mosquées du monde.
- Textes : `tools/textes/base/chiffres.json` (+ 18 langues ; nombres en `{n}`, `{m}`, `{s}`, `{date}`, `{g}` : la clé de traduction est le texte
  français rempli ; nombres avec une espace FINE insécable U+202F, jamais U+00A0 qui change la clé). Noms des gouvernorats : traduction déjà écrite
  sur l'accueil (villes : Tunis, Sfax, Sousse…), sinon nom officiel en lettres latines ; arabe en arabe. « Comment fonctionne le site ? » :
  `apropos/f_chiffres` ; FONCTIONS. Tests : bloc « en chiffres » de test_site.mjs (21 accueils : sous la carte, total = lieux.js, somme du tableau,
  gouvernorats RECALCULÉS en JS d'après la position, date, monde, pas de NaN, replié, accueil toujours léger) ; le test des traductions accepte un
  texte à nombres par son modèle et les noms officiels des gouvernorats ; sabotage « nombre faux pour Sfax » dans test_sabotage.py. VERSION 20261128a.

## 29/11/2026 — une page = une seule langue, y compris les textes CACHÉS (règle commune § 73, « corrige maintenant » d'Ahmed)
- Défauts : sur ar/ (et dans les 19 autres langues), aria-label « Carte des mosquées de Tunisie », « Carte pour placer le lieu de prière », « Fermer »
  et, sur chaque fiche, alt des photos + aria-label de la petite carte = nom FRANÇAIS de la mosquée ; og:description française de grandes-mosquees/
  avec une phrase arabe ; title « photo » des pastilles de la liste.
- `traduire_attributs()` de `tools/pages_langues.py` : `data-ph-ar` / `data-alt-ar` / `data-aria-ar` / `data-title-ar` (+ `-en`) -> attribut dans la
  langue (18 autres langues : dictionnaires, sinon compté « resté en anglais ») ; `data-…-fr` garde le français pour assets/page.js (qui traduit aussi
  `data-aria-*`) ; alt / aria-label / title égal au nom français de la fiche (span fr du <h1>) -> nom de la page dans sa langue (`nom_de()` : <h1>
  filtré, ou span `data-nl` de la langue, sinon anglais). 4 textes ajoutés par `tools/ajouter_ui.py` (« Fermer », les 2 cartes, « photo »).
- Test `§ 73` de tools/test_site.mjs (toutes les pages construites) : page non arabe sans lettre arabe dans les textes cachés (ourdou non lu ; nom arabe
  d'un titre / d'une description permis s'il est écrit dans le texte visible : résumés Wikipédia, comme le contrôle commun), page arabe sans phrase
  française, aucun texte d'interface ni nom de mosquée resté en français sur une page d'une autre langue ; vérifié par sabotage. VERSION 20261129a.

## 05/12/2026 — DESIGN.1 (§ 77, même amélioration que voiture.clicvia.com)
- Contrôle commun `audit_accueils.mjs` : avant, liens du pied à 21 px (D6), menu du haut qui défile sans signe (D5) et 120 « A / A » qui se chevauchent (D7 = les
  15 photos empilées du diaporama du bandeau : invisibles mais encore atteignables au clavier) ; après : 0 défaut (FR et ar/, 390 et 1280 px).
  Bloc « DESIGN.1 » à la fin d'assets/style.css (`footer nav a{min-height:44px}`, `.deborde-fin` estompé au bout, aussi en arabe / ourdou ; `.diapo-vue{visibility:hidden}`
  sauf `.actif`, le fondu est gardé) et avant le bloc vidéo d'assets/page.js (classe `deborde-fin` sur `.menu .wrap`). Test « DESIGN.1 » de tools/test_site.mjs (vérifié par sabotage). VERSION 20261205a.

## 10/12/2026 — LANGUES.LIENS (liens de langue lisibles sans script, cause vue sur Documents : Bing montrait la page d'une autre langue)
- Cause : le seul menu de langue était fabriqué par `assets/page.js` ; sans script, aucune page n'avait de lien `<a>` vers ses autres
  versions (Bing ne prend hreflang du `<head>` que comme indice faible) ; pas de `content-language` ; plan du site sans `xhtml:link` ;
  titres coupés par « … » ou > 60 caractères (suffixe « | nom du site »), quelques descriptions > 155.
- Réparation (générateur, même solution que Points d'eau) : `tools/pages_langues.py` — `menu_langues()` (menu replié `nav.langues-pied`
  avant le pied de page, un lien `<a href hreflang rel="alternate" lang>` par autre version listée dans le `<head>` : seulement les
  langues de `INDEX` ; aucun menu sur une version non proposée à Google), `content-language` de chaque version, `titre_seo()` (≤ 60,
  ≤ 70 ar/ur, nom du site retiré d'abord, jamais « … ») et `desc_seo()` (≤ 155), `plan_alternes()` ; `tools/construire.py` (`document()`,
  accueil, `sitemap()` avec `xmlns:xhtml`), `tools/page_video.py` (retire hreflang et menu de la page modèle), titre et description de
  l'accueil raccourcis dans `index.html`, CSS `.langues-pied` (44 px). Version 20261210a.
- Test qui bloque : bloc « LANGUES.LIENS » de `tools/test_site.mjs` (toutes les pages proposées à Google + le plan), vérifié par sabotage.
  Contrôle en ligne : `python "outils visibilite/liens_langues.py" mosquees --pages 4` (dépôt projets-ahmed) -> « LIENS LANGUES : OK ».

## 17/12/2026 — design system commun clicvia-ds (règle § 91, lot 4, accord d'Ahmed « continue avec les lots 2 à 5 »)
- Module copié dans `assets/clicvia-ds/` par `python "outils communs/design-system/synchroniser.py" --site mosquees` (projets-ahmed ; jamais modifié
  ici). `<html class="ds">`, `<link>` du module AVANT style.css (même ?v=), Google Fonts retiré (pages + CSP `font-src 'self'`) : `tools/construire.py`
  (tête des pages, accueil) et `tools/pages_langues.py` (préchargement de la police de l'écriture : Figtree ; ar/ur Noto Kufi Arabic ; zh, ja, ko,
  hi, th, ru : police du téléphone, le module n'a pas leurs écritures).
- style.css : polices = `var(--ds-police)` / `var(--ds-police-ar)` (`--police-page` pour les bulles de la carte), arrondis et ombre = jetons, `--p` =
  `--vert` (couleur inchangée), pied signé Clicvia (`.ds-signature`, assets/page.js). Versets et noms arabes : Amiri du MODULE commun (18/12/2026, `--ds-police-coran` ; avant : Amiri hébergée
  `assets/fonts/amiri-arabic.woff2`, même fichier). Place de l'en-tête gardée avant que page.js le remplisse (`.entete:empty`, pas de
  saut). Diaporama de l'accueil : vignettes WebP 480 px (≈ 11 Ko) au lieu des photos de 1 000 px (≈ 90 Ko), `diapo_accueil()`.
- Test « clicvia-ds (§ 91) » de tools/test_site.mjs (toutes les pages). VERSION 20261217b (versets en Amiri : `.ds .mq-verset-ar`, car `.ds [lang="ar"]` du module passait devant).

## 25/12/2026 — Isra et Mi'raj + minbars (demandes d'Ahmed, téléphone)
- 9 histoires en 21 langues (`tools/textes/`, `histoires_sources.json`) : `haram_23`, `haram_24` (La Mecque : départ, retour), `aqsa_14` à `aqsa_16`
  (arrivée, sept cieux, cinq prières), `kairouan_9` (minbar en chiffres), `zitouna_8`, `koutoubia_1`, `hebron_1`. Sens de l'Isra : de la Mosquée
  sacrée VERS al-Aqsa (17:1). Récits en résumé (jamais présentés comme les mots du Prophète ﷺ), tirés de Bukhari 3886, 3887 et Muslim 162, 172 ;
  date du voyage dite non établie. Ahmed les GARDE en ligne (25/12, « tu peux les garder ») ;
  relecture par un connaisseur souhaitée. VERSION 20261225a.

## 31/12/2026 — partie COMMUNE des pages en 21 langues (module `outils communs/langues-21/` de projets-ahmed)
- `tools/langues_commun.py`, `tools/gouvernorats.py`, `tools/gouvernorats_tn.json` = COPIES du module : NE JAMAIS LES MODIFIER ICI (module puis
  `synchroniser.py`). `tools/pages_langues.py` ne garde que ce qui est propre au site (nom, accueil, `variante`) et fait `from langues_commun import *`.
- Test qui bloque : `python tools/test_langues_commun.py` (tests.yml, empreinte `tools/langues-21.empreinte`). Avant / après : toutes les pages fabriquées identiques.

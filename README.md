# MLP TCG Pocket

Simulateur solo **100 % collection** (sans combat ni statistiques d’attaque/défense) inspiré de l’interface, du ressenti tactile et des mécaniques de *Pokémon TCG Pocket*, adapté à l’univers *My Little Pony*.

## Fonctionnalités

- **Design tactile façon *Pokémon TCG Pocket*** : surfaces nacrées néomorphiques, ciel pastel illustré (`brand/hero-sky-day.webp`), scène nocturne étoilée pour le rituel (`brand/hero-sky-night.webp`), barre inférieure flottante en verre dépoli et niveau collectionneur avec barre d’XP.
- **Architecture épurée à 4 onglets** :
  - **Accueil** : tient sur un seul écran (`430 × 932`), HUD compact (`Niv. X`, vitalité, sabliers, `+ Libre`), grande vitrine centrale du booster actif et raccourcis *Contenu & taux* / *Tous (10)*.
  - **Boosters** : catalogue complet des 10 séries classées par catégorie (*Extensions principales*, *Collections spéciales*, *Boosters Héroïnes*), accès direct à *Détails* (types, cartes vedettes, tableau des taux) et ouverture.
  - **Mes cartes** : en-tête compact (`<select>` d’extension, recherche, feuille *Filtres* avancés, échange des Points Booster) et barre rapide des 6 types pour afficher la grille dès le haut de l’écran.
  - **Profil** : *Passe Collectionneur* illustré et barre segmentée (*Vitrine & stats*, *Types & raretés*, *10 Boosters*).
- **Textures physiques & animations rares** : foil brossé (`SR`), gravure croisée *etched diamond* (`SSR` + flash lilas), vagues prismatiques + étoiles à 4 branches (`UR` + onde & rayons rotatifs), filigrane royal doré guilloché + poussière de diamant (`LR` + double onde, rayons solaires & couronne animée), et scintillement bonus pour les variantes secrètes `※`.
- **Les 10 boosters illustrés** : `BP01 · Fantasy Wonderland` (visuel officiel `BP01-a2.webp`) et sachets foil illustrés dédiés pour `BP02 · Discord!!!`, `SD01 · Friendships Begin`, `PR · Édition Promo`, et les 6 boosters Héroïnes (`SD01A` à `SD01F`).
- **Les 6 types de cartes Kayou (609 cartes, 0 stat de combat)** : `Personnage` (`Character`, 335), `Événement` (`Event`, 83), `Histoire` (`Story`, 72 — **format paysage 1075×780** non rogné), `Scène` (`Scene`, 54 — dos dédié `back_scene.webp`), `Héroïne` (`Main Character`, 36) et `Objet` (`Item`, 29), plus filtre `Variantes ※` (136 cartes alternatives/secrètes) et traits/espèces en français.
- **Vitalité Booster & sabliers** : 2 emplacements maximum, recharge automatique de 15 minutes par booster calculée par horodatage, Sabliers Booster (−5 min) et bouton `+ Libre` pour tester sans blocage.
- **Rituel d’ouverture en 5 étapes** :
  1. Roue 3D interactive de 10 boosters (inertie, aimantation, retournement recto/verso et un booster aléatoire au coin supérieur droit corné).
  2. Découpe au doigt *swipe-to-tear* le long de la ligne pointillée lumineuse (bouton accessible `Découper` en repli).
  3. Indice sur la tranche de la pile (dos `back_scene.webp` pour les Scènes, lueur dorée pour `UR`, arc-en-ciel pour `LR` ou *Booster Arc-en-Ciel*).
  4. Révélation carte par carte par glissement vers le haut (cadre paysage automatique pour les cartes `Histoire`) avec tampon `NOUVEAU`.
  5. Récapitulatif, `+5 Points Booster` animé, `+1 sablier` et animation vers le classeur.
- **Classeur numéroté** : mode *Toutes (609)* ou par extension, recherche par nom/code/espèce, filtres combinables (6 types, possession, `Variantes ※`, 5 raretés), grille paysage 2 colonnes pour `Histoire`, et échange direct des Points Booster contre n’importe quelle carte manquante.
- **Modale d’inspection 3D** : inclinaison souris/tactile/gyroscope, retournement vers le dos officiel (`back_main.webp` ou `back_scene.webp`), flèches `◀ / ▶`, métadonnées collectionneur (type, chapitre, traits, code Kayou) et reflets holographiques progressifs selon le rang.
- **Profil & vitrine** : carte *Passe Collectionneur* illustrée (`brand/hero-ponies.webp`), vitrine velours nocturne pour 3 cartes favorites, complétion par type (6 barres), par rareté (5 barres) et par booster (10 miniatures).
- **Persistance locale** : sauvegarde automatique complète dans `localStorage` (`mlp-tcg-pocket:v1`).

## Démarrage rapide

```bash
npm install
npm run dev
```

Autres commandes utiles :

```bash
npm run build      # Construit le dossier dist/ pour la production
npm run preview    # Prévisualise le build de production
npm run simulate   # Vérifie statistiquement le moteur de tirage sur 200 000 boosters
```

## Base de données incluse (`MLP-DB.json`, `cards/` et `packs/`)

Le dépôt inclut déjà la base **Kayou MLP TCG** :

- `public/data/MLP-DB.json` : **609 cartes** uniques réparties sur 10 extensions (`BP01` 173, `BP02` 191, `SD01` 68, `PR` 39, `SD01A`–`SD01F` 23 chacune).
- `public/cards/` : 609 visuels `<id>.webp` (incluant les variantes alternatives préfixées par `※`, encodées en URL) ainsi que le dos officiel `back_main.webp` (`back_scene.webp` également présent).
- `public/packs/` : visuel officiel du booster `BP01-a2.webp` (découpé directement dans le rituel *swipe-to-tear*).

En l’absence de `MLP-DB.json`, l’application bascule automatiquement sur un **mode démonstration** cohérent de 30 cartes réparties sur les 5 raretés (`R`: 12, `SR`: 8, `SSR`: 5, `UR`: 3, `LR`: 2) avec des visuels procéduraux. Toutes les statistiques de combat (`cost`, `power`, `ability`, `ability_th`) sont strictement ignorées au chargement.

### Schémas JSON acceptés

Le chargeur (`src/data/loader.js`) accepte quatre formats courants :

1. **Recommandé — objet avec `sets`** :
   ```json
   {
     "sets": [
       {
         "id": "s1",
         "name": "Série 1",
         "cards": [
           {
             "number": 1,
             "name": "Twilight Sparkle",
             "rarity": "SSR",
             "image": "s1/001.jpg"
           }
         ]
       }
     ]
   }
   ```
2. **Tableau plat de cartes** (`[ { ... }, ... ]`) regroupées par le champ `set` / `deck` / `series` / `serie` / `extension` / `setName`.
3. **Objet `{ "cards": [ ... ] }`** regroupé de la même manière.
4. **Dictionnaire indexé par nom d’extension** (`{ "Série 1": [ ... ], "Série 2": [ ... ] }`).

Les chemins d’images relatifs sont résolus depuis `cards/` (avec encodage URL par segment pour supporter les caractères Unicode comme `※`). Si aucun champ d’image explicite n’est présent mais que `id` est renseigné, l’application résout automatiquement `cards/<id>.webp`. Les URL absolues (`https://…`) sont conservées telles quelles. Si une image échoue au chargement, une face procédurale de repli est affichée.

### Alias de champs & raretés

| Champ | Clés acceptées |
| --- | --- |
| Numéro | `number`, `no`, `num`, `index` |
| Nom | `name`, `nom`, `title` |
| Rareté | `rarity`, `rarete`, `rareté`, `rank` |
| Image | `image`, `img`, `file`, `filename`, `picture` (ou auto-résolution `<id>.webp`) |
| Personnage | `character`, `pony`, `personnage` |
| Extension (format plat) | `set`, `deck`, `series`, `serie`, `extension`, `setName` |

| Rareté interne | Alias reconnus (insensibles à la casse, dont les 15 codes Kayou) |
| --- | --- |
| `R` | `R`, `rare`, `C`, `common`, `commune`, `U`, `uncommon`, `ER`, `PR` |
| `SR` | `SR`, `SPR`, `super rare`, `super-rare`, `superrare` |
| `SSR` | `SSR`, `GR`, `CR`, `※ER`, `※PR`, `super super rare`, `super-super-rare`, `supersuperrare` |
| `UR` | `UR`, `RR`, `※GR`, `※SPR`, `※SR`, `ultra rare`, `ultra-rare`, `ultrarare`, `HR`, `SP` |
| `LR` | `LR`, `※CR`, `※RR`, `legendary`, `legendary rare`, `couronne`, `crown`, `LSR`, `SGR`, `SC`, `ZR`, `XR` |

Une rareté non reconnue est normalisée en `SR` avec un avertissement unique dans la console.

## Moteur de tirage & économie

Toutes les valeurs sont centralisées dans [`src/config.js`](src/config.js).

| Emplacement | `R` | `SR` | `SSR` | `UR` | `LR` |
| --- | ---: | ---: | ---: | ---: | ---: |
| Slots 1 à 3 | 90 % | 10 % | — | — | — |
| Slot 4 | 65 % | 28 % | 7 % | — | — |
| Slot 5 (*Hit*) | — | 62 % | 25 % | 10 % | 3 % |
| Booster Arc-en-Ciel (1 % des paquets, 5 slots) | — | 35 % | 35 % | 20 % | 10 % |

| Rareté | Coût d’échange (Points Booster) |
| --- | ---: |
| `R` | 15 pts |
| `SR` | 35 pts |
| `SSR` | 70 pts |
| `UR` | 150 pts |
| `LR` | 250 pts |

Chaque booster ouvert rapporte `+5` Points Booster liés à son extension et `+1` Sablier Booster.

## Persistance

Toute la progression est stockée dans `localStorage` sous la clé `mlp-tcg-pocket:v1`. Tu peux la réinitialiser à tout moment depuis l’onglet **Profil** → **Réinitialiser la progression** (avec dialogue de confirmation).

## Déploiement sur GitHub Pages

Le projet utilise `base: './'` dans `vite.config.js` (compatible avec n’importe quel nom de dépôt) et inclut le workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

1. Crée le dépôt et pousse la branche `main` :
   ```bash
   gh repo create mlp-tcg-pocket --public --source . --push
   ```
2. Active GitHub Pages via GitHub Actions dans **Settings → Pages → Source : GitHub Actions**, ou avec la CLI :
   ```bash
   gh api -X POST repos/{owner}/{repo}/pages -f build_type=workflow
   ```
3. Chaque push sur `main` déclenche automatiquement le build et la publication.

Alternative manuelle : lance `npm run build` puis publie le contenu du dossier `dist/` sur ton hébergeur statique.

## Structure du projet

```text
index.html
vite.config.js
public/
  data/                  # MLP-DB.json
  cards/                 # Images des cartes
scripts/
  simulate-draws.mjs     # Simulation statistique (200 000 paquets)
src/
  main.js                # Amorçage, navigation et tick 1 s
  config.js              # Constantes de gameplay et alias
  paths.js               # Chemins compatibles BASE_URL
  data/                  # loader.js, demo.js
  engine/                # rng.js, draw.js, vitality.js
  state/                 # store.js (localStorage + pub/sub)
  ui/                    # shell.js, card.js, booster.js, holo.js, modal.js, toast.js, icons.js
  screens/               # home.js, binder.js, profile.js
  ritual/                # ritual.js, wheel.js, tear.js, edge.js, reveal.js, summary.js
  styles/                # tokens.css, base.css, frame.css, nav.css, home.css, binder.css, profile.css, holo.css, ritual.css
```

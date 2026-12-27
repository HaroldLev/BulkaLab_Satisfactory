# Project Overview — BulkaLab Satisfactory

> **Dernière mise à jour** : 2026-12-27
> **Version du jeu pour les assets et le calculateur** : Satisfactory **1.2.5.3**
> **Application locale** : http://localhost:5173/
> **GitHub Pages** : https://haroldlev.github.io/BulkaLab_Satisfactory/

## Vision

Créer une application web moderne et intuitive qui aide les joueurs de Satisfactory à :

1. **Consulter** les items, recettes, bâtiments et ressources ;
2. **Calculer** leurs chaînes de production avec précision ;
3. **Visualiser** les flux, les ratios et la carte des ressources ;
4. **Optimiser** leurs usines et planifier leurs expansions.

## Utilisateur cible

- Joueurs de Satisfactory, du débutant à l’expert ;
- Interface principalement francophone ;
- Utilisation sur PC, avec mise en page responsive mobile.

## État actuel de l’application

- **Stack** : Vite 6, React 18, TypeScript strict et Tailwind CSS 3 ;
- **Six onglets** : Vue d’ensemble, Items, Recettes, Bâtiments, Calculateur de production et Carte interactive ;
- **Navigation** : URLs directes `#dashboard`, `#items`, `#recipes`, `#buildings`, `#production` et `#map` ;
- **Design premium** : thème sombre, panneaux en verre, accents orange, typographies Inter / Space Grotesk / JetBrains Mono et icônes Lucide ;
- **Pages de consultation** : dataset initial de 122 items, 157 recettes et 55 bâtiments ;
- **Calculateur** : dataset officiel séparé de 169 items, 290 recettes dont 113 alternatives et 11 bâtiments ;
- **Assets locaux** : 750 icônes WebP extraites du jeu, avec 107/122 items et 53/55 bâtiments du dataset initial reliés à une icône fiable ;
- **Carte interactive** : déplacement, zoom, plein écran, recherche, couches, filtres et coordonnées monde ;
- **Cartographie** : 608 ressources, 118 disques durs, 106 somersloops et 1 242 slugs.

### Calculateur de production

- choix d’une ou plusieurs sorties et de leurs débits ;
- graphe interactif avec recettes standard/alternatives, entrées, sorties et sous-produits ;
- modification des recettes intermédiaires et déclaration de sources externes ;
- mode **Sorties pilotent** pour calculer les besoins ;
- mode **Entrées pilotent** pour mettre toute la chaîne à l’échelle selon la ressource limitante ;
- solveur linéaire intégré sans nouvelle dépendance, mutualisation des recettes et prise en compte des sous-produits ;
- bâtiments fractionnaires à 100 % et puissance classique ou moyenne pour les bâtiments variables ;
- sauvegarde locale des productions (localStorage) et chaînage : les sorties d’une production sauvegardée alimentent les entrées d’une autre (facteur ajustable, panneau Chaîne amont) ;
- réglage « Alternatives débloquées » (verrou 🔒 des 113 recettes MAM sinon) et optimisation auto des recettes (critère bâtiments ou puissance, overrides manuels prioritaires) ;
- panneau Usines à construire : bâtiments exacts et arrondis, MW, Somersloops et éclats de charge par type ;
- réglages machine par recette : Somersloops (slots/boost Docs) et cadence 1–250 % (éclats de charge requis au-delà de 100 %), puissance = base × (cadence/100)^1.321929 × boost² ;
- panneau Choix des recettes par item et coût détaillé des éclats (électrolimaces ou coupons AWESOME).

Les fallbacks à initiales sont intentionnels lorsqu’aucune icône officielle fiable n’a été identifiée. Ne pas inventer de correspondance.

## Roadmap

### Phase 1 — Fondations

- [x] Structure du projet, skills et contexte IA ;
- [x] Base de données initiale des items, recettes et bâtiments ;
- [x] Interface web de consultation à six onglets ;
- [x] Apparence premium responsive ;
- [x] Extraction locale des icônes et de la carte ;
- [x] Calculateur de production simple.

### Phase 2 — Calculateurs avancés

- [x] Chaînes avec sous-produits et sorties multiples ;
- [x] Visualisation graphique des flux ;
- [x] Optimisation automatique du choix des recettes alternatives ;
- [x] Overclocking/underclocking dans l’interface ;
- [ ] Dimensionnement des mineurs et extracteurs ;
- [ ] Gestion avancée de l’énergie ;
- [ ] Sauvegarde et partage des configurations (sauvegarde locale faite, export/partage reste à faire).

### Phase 3 — Planification

- [ ] Planificateur d’usine ;
- [ ] Import/export de blueprints ;
- [ ] Comparaison de designs ;
- [ ] Partage communautaire.

### Phase 4 — Communauté

- [ ] Comptes utilisateurs et sauvegarde cloud ;
- [ ] Partage de blueprints ;
- [ ] Votes et commentaires.

## Données et assets

- `src/data/items.json`, `recipes.json` et `buildings.json` alimentent les **pages de consultation initiales** ;
- `src/data/production-data.json` alimente **uniquement le calculateur** avec un sous-ensemble officiel validé ;
- `context/satisfactory-game-data.md` distingue ces datasets de l’extraction Docs complète ;
- `docs/production-calculator.md` documente le solveur, les modes de calcul et les limites ;
- `docs/game-assets.md` documente les sources locales, la chaîne d’extraction, la projection et les droits ;
- `public/assets/NOTICE.txt` accompagne les assets distribués avec l’application ;
- les exports bruts et outils volumineux dans `%LOCALAPPDATA%\BulkaLab\` ne doivent pas être commités.

L’extraction Docs complète contient 872 recettes, 190 items et 546 bâtiments. Elle n’alimente pas encore les pages initiales. Ne pas confondre ces trois niveaux de données.

## Liens utiles

- **Application en ligne** : https://haroldlev.github.io/BulkaLab_Satisfactory/
- **Repo GitHub** : https://github.com/HaroldLev/BulkaLab_Satisfactory
- **Wiki Satisfactory** : https://satisfactory.wiki.gg/
- **Satisfactory Calculator** : https://satisfactory-calculator.com/

## Notes de session

### Session 2026-12-27 (4) — Productions sauvegardées, recettes, usines, Somersloops et éclats

- sauvegarde des productions dans le `localStorage` (`src/lib/production/storage.ts`) avec captures des sorties nettes et besoins externes ; chaînage « sorties comme sources » : chaque entrée externe peut être liée à une production sauvegardée (facteur × ajustable) et le panneau Chaîne amont agrège récursivement les besoins bruts ;
- réglage persistant « Alternatives débloquées » (verrou 🔒 des alternatives sinon) + optimisation auto des recettes par recherche locale (critère bâtiments/puissance, 2 passes / 120 évaluations max, cache, overrides manuels prioritaires) ;
- panneau Usines à construire (exact/arrondi, MW, SOM, éclats par bâtiment) et panneau Choix des recettes par item ;
- réglages machine par recette (`machineSettings`) : Somersloops et cadence ; mécanique Docs 1.2.5.3 vérifiée : le boost Somersloop multiplie les sorties sans augmenter les ingrédients, puissance × boost² ; cadence > 100 % nécessite des éclats de charge (+50 %/éclat, 3 max) ;
- correction de l’exposant de puissance : 1.321929 (Docs `mPowerConsumptionExponent`, patch 0.7.0.0) et non 2.321928 — skills et docs mis à jour ;
- générateur étendu : `somersloopSlots`, `somersloopBoost`, `powerExponent`, `boostPowerExponent` par bâtiment + item Somersloop ; dataset régénéré (169 items, recettes inchangées, diff validé) ;
- nouveaux modules `machines.ts` (règles jeu) et `storage.ts` (persistance) ; solveur étendu (boost sur les coefficients de sortie, cadence dans l’objectif, résumés bâtiments, verrouillage alternatives, optimisation auto) ;
- tests étendus (SOM, cadence/éclats, verrou alternatives, optimisation, résumés) : `npm run test:production`, `npx tsc -b`, `npm run build` validés ; rendu SSR de la page complet validé (panneau navigateur indisponible sous Windows pour un test interactif) ; optimisation mesurée à ~55 ms sur une chaîne complexe (bâtiments 168,8 → 45,2) ;
- limites documentées : boost appliqué à toutes les sorties de la recette, optimisation locale non globale, pas d’export/import des sauvegardes, générateurs non modélisés.

### Session 2026-12-27 (3) — Déploiement GitHub Pages

- configuration de la base Vite `/BulkaLab_Satisfactory/` en production, tout en conservant `/` pour le développement local ;
- ajout de `src/lib/assets.ts` pour préfixer tous les assets avec `import.meta.env.BASE_URL` ;
- ajout du workflow `.github/workflows/deploy-pages.yml` avec tests, build et publication de `dist/` ;
- validation du build de prévisualisation sur le sous-chemin Pages : 107 icônes, quatre tuiles de carte, 608 marqueurs et calculateur fonctionnels, sans erreur HTTP ou console.

### Session 2026-12-27 (2) — Calculateur de production

- ajout de l’onglet `#production` et de son accès rapide sur le tableau de bord ;
- création de `scripts/generate_production_data.py`, sans package Python tiers, pour générer 168 items, 290 recettes et 11 bâtiments depuis les Docs officielles en lecture seule ;
- correction des données obsolètes du dataset initial dans le nouveau calculateur, notamment Recycled Plastic 1.2.5.3 ;
- implémentation d’un simplexe deux phases et d’un solveur avec sous-produits, recettes forcées et sources externes ;
- ajout des modes Sorties/Entrées, des sorties multiples et du graphe SVG/HTML responsive ;
- prise en charge de la puissance moyenne/min/max des bâtiments variables ;
- tests chiffrés Iron Plate, Plastic, sorties multiples, recyclé, entrées limitantes/excédentaires et facteur zéro ;
- tests navigateur desktop/mobile des ajouts de sorties, du mode Entrées, des recettes et des sources externes, sans erreur console ;
- `npm run test:production`, TypeScript et build de production validés ;
- aucune nouvelle dépendance ou installation ajoutée pour cette fonctionnalité.

Le bundle principal approche 1 Mo et Vite signale le seuil de 500 kB. Prévoir du code splitting pour les prochains modules lourds.

### Session 2026-12-27 — Premium, icônes et carte

- Refonte complète de l’interface avec sidebar desktop, navigation mobile, panneaux glassmorphism et icônes Lucide ;
- extraction de 750 icônes depuis l’installation Stable 1.2.5.3, optimisation WebP et fallbacks pour les correspondances incertaines ;
- extraction des quatre tuiles de carte et des positions monde, avec nettoyage des fonds noirs vers la couleur océan `#4c6f78` ;
- ajout de `MapPage.tsx`, des types de marqueurs et de `src/data/map-data.json` ;
- navigation par hash avec `pushState`, `popstate` et `hashchange` ;
- validation TypeScript, build et tests navigateur de la carte et du responsive.

### Session 2026-02-14

- Initialisation du projet, des skills Vibe et du repo GitHub ;
- création de l’application Vite + React + TypeScript + Tailwind ;
- création du dataset initial : 122 items, 157 recettes, 55 bâtiments, ressources et combustibles ;
- première interface à quatre onglets et serveur de développement sur le port 5173.

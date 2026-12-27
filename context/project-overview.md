# Project Overview — BulkaLab Satisfactory

> **Dernière mise à jour** : 2026-12-27
> **Version du jeu pour les assets** : Satisfactory **1.2.5.3**
> **Application locale** : http://localhost:5173/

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
- **Cinq onglets** : Vue d’ensemble, Items, Recettes, Bâtiments et Carte interactive ;
- **Navigation** : URLs directes `#dashboard`, `#items`, `#recipes`, `#buildings` et `#map` ;
- **Design premium** : thème sombre, panneaux en verre, accents orange, typographies Inter / Space Grotesk / JetBrains Mono et icônes Lucide ;
- **Dataset applicatif** : 122 items, 157 recettes et 55 bâtiments dans `src/data/` ;
- **Assets locaux** : 750 icônes WebP extraites du jeu, avec 107/122 items et 53/55 bâtiments reliés à une icône fiable ;
- **Carte interactive** : déplacement, zoom molette/boutons, plein écran, recherche, couches, filtres de ressource et de pureté, coordonnées monde des marqueurs ;
- **Cartographie** : 608 ressources, 118 disques durs, 106 somersloops et 1 242 slugs.

Les fallbacks à initiales sont intentionnels lorsqu’aucune icône officielle fiable n’a été identifiée. Ne pas inventer de correspondance.

## Roadmap

### Phase 1 — Fondations

- [x] Structure du projet, skills et contexte IA ;
- [x] Base de données initiale des items, recettes et bâtiments ;
- [x] Interface web de consultation à cinq onglets ;
- [x] Apparence premium responsive ;
- [x] Extraction locale des icônes et de la carte ;
- [ ] Calculateur de production simple.

### Phase 2 — Calculateurs avancés

- [ ] Calculateur de chaînes de production complexes ;
- [ ] Optimisation des ratios et de l’overclocking/underclocking ;
- [ ] Gestion de l’énergie ;
- [ ] Visualisation graphique des flux.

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

- `src/data/` est la **source de vérité de l’interface actuelle** ;
- `context/satisfactory-game-data.md` distingue le dataset applicatif de l’extraction officielle 1.2.5.3 ;
- `docs/game-assets.md` documente les sources locales, la chaîne d’extraction, la projection et les droits ;
- `public/assets/NOTICE.txt` accompagne les assets distribués avec l’application ;
- les exports bruts et outils volumineux dans `%LOCALAPPDATA%\BulkaLab\` ne doivent pas être commités.

L’extraction officielle Docs 1.2.5.3 contient davantage d’entrées (872 recettes, 190 items, 546 bâtiments), mais elle n’a pas encore été fusionnée avec le dataset applicatif. Ne pas confondre ces deux jeux de données.

## Liens utiles

- **Repo GitHub** : https://github.com/HaroldLev/BulkaLab_Satisfactory
- **Wiki Satisfactory** : https://satisfactory.wiki.gg/
- **Satisfactory Calculator** : https://satisfactory-calculator.com/

## Notes de session

### Session 2026-12-27 — Premium, icônes et carte

- Refonte complète de l’interface avec sidebar desktop, navigation mobile, panneaux glassmorphism et icônes Lucide ;
- extraction de 750 icônes depuis l’installation Stable 1.2.5.3, optimisation WebP et fallbacks pour les correspondances incertaines ;
- extraction des quatre tuiles de carte et des positions monde, avec nettoyage des fonds noirs vers la couleur océan `#4c6f78` ;
- ajout de `MapPage.tsx`, des types de marqueurs et de `src/data/map-data.json` ;
- correction de la mise à l’échelle des marqueurs : ils restent lisibles au zoom sans devenir gigantesques ;
- navigation par hash avec `pushState`, `popstate` et `hashchange` ;
- validation TypeScript et build de production réussis ;
- test navigateur de la carte : 608 marqueurs initiaux, 726 avec les disques durs, sélection d’un nœud et coordonnées affichées, aucune erreur console ;
- vérification responsive 1440 px et 390 px : aucun débordement horizontal ni image cassée ;
- après défilement, toutes les images lazy-load sont chargées : 107/107 Items, 785/785 Recettes et 53/53 Bâtiments.

Le build Vite signale seulement un chunk JavaScript supérieur à 500 kB ; ce warning est non bloquant et pourra être traité par code splitting lors de l’ajout des calculateurs.

### Session 2026-02-14

- Initialisation du projet, des skills Vibe et du repo GitHub ;
- création de l’application Vite + React + TypeScript + Tailwind ;
- création du dataset initial : 122 items, 157 recettes, 55 bâtiments, ressources et combustibles ;
- première interface à quatre onglets et serveur de développement sur le port 5173.

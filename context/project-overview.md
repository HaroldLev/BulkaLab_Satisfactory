# Project Overview — BulkaLab Satisfactory

> **Dernière mise à jour** : 2026-02-14
> **Version du jeu ciblée** : Satisfactory 1.0+

## 🎯 Vision

Créer une application web moderne et intuitive qui aide les joueurs de Satisfactory à :
1. **Calculer** leurs chaînes de production avec précision
2. **Visualiser** les flux de ressources et les ratios
3. **Optimiser** leurs usines pour un maximum d'efficacité
4. **Planifier** leurs expansions

## 👤 Utilisateur cible

- Joueurs de Satisfactory (débutants à experts)
- Francophones et anglophones
- Utilisateurs sur PC (le jeu n'est pas sur console à ce jour)

## 🏗️ Fonctionnalités prévues (roadmap)

### Phase 1 — Fondations (en cours)
- [x] Structure du projet et contexte IA
- [x] Base de données des items et recettes (122 items, 157 recettes, 55 bâtiments)
- [x] Interface web de consultation (4 onglets)
- [ ] Calculateur de production simple

### Phase 2 — Calculateurs avancés
- [ ] Calculateur de chaînes de production complexes
- [ ] Optimisation des ratios (underclocking/overclocking)
- [ ] Gestion de l'énergie (production/consommation)
- [ ] Visualisation graphique des flux

### Phase 3 — Planification
- [ ] Planificateur d'usine (layout)
- [ ] Import/export de blueprints
- [ ] Comparaison de designs
- [ ] Partage communautaire

### Phase 4 — Communauté
- [ ] Comptes utilisateurs
- [ ] Sauvegarde cloud des designs
- [ ] Partage de blueprints
- [ ] Système de votes/commentaires

## 📊 Données du jeu

Les données du jeu (items, recettes, bâtiments) sont stockées dans :
- `context/satisfactory-game-data.md` — Référence rapide
- `skills/satisfactory-data/` — Skill avec données détaillées

## 🔗 Liens utiles

- **Repo GitHub** : https://github.com/HaroldLev/BulkaLab_Satisfactory
- **Wiki Satisfactory** : https://satisfactory.wiki.gg/
- **Satisfactory Calculator** (inspiration) : https://satisfactory-calculator.com/

## 📝 Notes de session

### Session 2026-02-14 (2)
- Installation de Node.js 26.15.1 via winget
- Initialisation de l'app web : Vite 6 + React 18 + TypeScript + Tailwind CSS 3
- Création de la base de données du jeu dans `src/data/` :
  - `items.json` — 122 items (ressources, lingots, composants, fluides, combustibles, nucléaire, équipements)
  - `recipes.json` — 157 recettes (standards + alternatives MAM)
  - `buildings.json` — 55 bâtiments (production, énergie, extraction, logistique, stockage, utilitaires)
  - `resources.json` — 14 gisements avec multiplicateurs de pureté
  - `generator-fuels.json` — 15 combustibles de générateurs
- Types TypeScript dans `src/types/index.ts` avec helpers de calcul (production/min, overclocking)
- Interface web avec 4 onglets : Tableau de bord, Items, Recettes, Bâtiments
- Thème sombre aux couleurs de Satisfactory (orange #fa9549)
- Serveur dev : `npm run dev` → http://localhost:5173/
- Validation : 0 erreur de référence entre recettes/items/bâtiments, tsc OK

### Session 2026-02-14 (1)
- Initialisation du projet
- Création de la structure de dossiers
- Création des skills de base
- Connexion au repo GitHub

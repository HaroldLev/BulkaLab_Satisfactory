# BulkaLab Satisfactory

Application web communautaire dédiée à **Satisfactory** : base de connaissances, calculateur de production et carte interactive de MASSAGE-2 (AB).

## Version en ligne

- **Application** : https://haroldlev.github.io/BulkaLab_Satisfactory/
- **Calculateur** : https://haroldlev.github.io/BulkaLab_Satisfactory/#production

Le workflow `.github/workflows/deploy-pages.yml` construit, teste et déploie l’application sur GitHub Pages à chaque push sur `main`.

## Application actuelle

- **Vue d’ensemble** : statistiques, accès rapides et couverture des assets ;
- **Items** : 122 items avec recherche, catégories et icônes du jeu ;
- **Recettes** : 157 recettes standards et alternatives ;
- **Bâtiments** : 55 bâtiments avec énergie, ports et recettes associées ;
- **Calculateur de production** : graphe interactif basé sur 290 recettes officielles (dont 113 alternatives), sorties multiples, sources externes, modes Entrées/Sorties, sauvegarde et chaînage des productions, verrouillage des alternatives et optimisation auto des recettes, panneau usines à construire, Somersloops et éclats de charge réglés par machine ;
- **Carte interactive** : 608 ressources, 118 disques durs, 106 somersloops et 1 242 slugs, avec zoom, déplacement, filtres et coordonnées monde.

L’interface utilise un thème sombre premium responsive, des panneaux glassmorphism et des accents orange. Les URLs directes `#items`, `#recipes`, `#buildings`, `#production` et `#map` sont supportées.

## Démarrage

Prérequis : Node.js 20+ et npm.

```powershell
npm install
npm run dev
```

Ouvrir **http://localhost:5173/** ou directement **http://localhost:5173/#production**.

```powershell
npm run test:production
npx tsc -b
npm run build
npm run preview
```

## Stack

- React 18 + TypeScript strict ;
- Vite 6 ;
- Tailwind CSS 3 ;
- Lucide React ;
- solveur linéaire et graphe SVG/HTML internes, sans dépendance supplémentaire ;
- données JSON locales et assets WebP.

## Structure

```text
06_Satisfactory/
├── .vibe/skills/          # Skills Vibe réutilisables
├── context/               # Contexte projet, données et stack pour l'IA
├── docs/                  # Documentation des assets et du calculateur
├── public/assets/         # Icônes, carte et notice des assets
├── scripts/               # Générateur de données et tests du solveur
├── src/                   # Application React
├── AGENTS.md              # Instructions pour les agents IA
└── README.md
```

## Documentation

- [Vue d’ensemble et roadmap](context/project-overview.md)
- [Données du jeu](context/satisfactory-game-data.md)
- [Stack technique](context/tech-stack.md)
- [Calculateur de production](docs/production-calculator.md)
- [Sources, extraction et droits des assets](docs/game-assets.md)

## Licence et marques

Ce projet est un outil communautaire non officiel, non affilié à Coffee Stain Studios. **Satisfactory est une marque de Coffee Stain Studios AB.**

Les icônes et textures de carte extraites du jeu restent soumises aux droits de leurs ayants droit. Leur inclusion ne constitue pas une autorisation de redistribution ; consulter [docs/game-assets.md](docs/game-assets.md) et [public/assets/NOTICE.txt](public/assets/NOTICE.txt) avant toute diffusion publique ou commerciale.

Repo : [HaroldLev/BulkaLab_Satisfactory](https://github.com/HaroldLev/BulkaLab_Satisfactory)

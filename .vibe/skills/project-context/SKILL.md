---
name: project-context
description: Charge le contexte complet du projet BulkaLab Satisfactory. À utiliser au début de chaque session de travail sur ce projet pour comprendre les objectifs, la structure et les conventions.
---

# Project Context — BulkaLab Satisfactory

## 🎮 Le projet

**BulkaLab Satisfactory** est une application web dédiée au jeu **Satisfactory** (Coffee Stain Studios).
L'objectif est de créer des outils pour aider les joueurs à optimiser leurs usines.

- **Repo GitHub** : https://github.com/HaroldLev/BulkaLab_Satisfactory
- **Owner** : HaroldLev
- **Branche** : `main`

## 📁 Structure du projet

```
06_Satisfactory/
├── .vibe/
│   └── skills/              # Skills Vibe du projet
│       ├── project-context/     # Ce skill
│       ├── satisfactory-data/   # Données du jeu
│       └── satisfactory-calculator/ # Calculateurs
├── context/                 # Fichiers de contexte IA
│   ├── project-overview.md  # Vue d'ensemble et roadmap
│   ├── satisfactory-game-data.md # Données du jeu (items, recettes)
│   └── tech-stack.md        # Stack technique
├── docs/                    # Documentation des assets et du calculateur
├── scripts/                 # Générateur de données et tests du solveur
├── src/                     # Application React + TypeScript
├── public/assets/           # Icônes WebP, carte et NOTICE.txt
├── AGENTS.md                # Instructions pour les agents IA
└── README.md
```

## 📖 Fichiers de contexte à lire

Au début de chaque session, lis ces fichiers dans l'ordre :

1. **`context/project-overview.md`** — État actuel, roadmap et notes de session
2. **`context/satisfactory-game-data.md`** — Dataset applicatif et extraction officielle
3. **`context/tech-stack.md`** — Stack technique et conventions de code
4. **`docs/game-assets.md`** — Obligatoire avant de modifier ou redistribuer les icônes/cartes
5. **`docs/production-calculator.md`** — Obligatoire avant de modifier le solveur ou le graphe de production

## 🤖 Skills disponibles

| Skill | Quand l'utiliser |
|-------|------------------|
| `satisfactory-data` | Questions sur les items, recettes, bâtiments du jeu |
| `satisfactory-calculator` | Calculs de production, ratios, optimisation |

## 📋 Conventions

- **Code** : Anglais
- **Documentation** : Français
- **Commit messages** : Français ou Anglais

## 🔄 Mise à jour du contexte

À la fin de chaque session de travail :
1. Mettre à jour `context/project-overview.md` avec les notes de session
2. Mettre à jour `context/satisfactory-game-data.md` si de nouvelles données sont ajoutées
3. Mettre à jour les skills si nécessaire, après avoir chargé `vibe:skill-creator`
4. Vérifier TypeScript, le build et le parcours navigateur affecté
5. Proposer le commit/push ; ne publier que si l’utilisateur l’a autorisé

## ⚠️ Important

- Ce projet est un **outil communautaire non officiel**
- Satisfactory est une marque de **Coffee Stain Studios AB**
- Les pages initiales contiennent 122 items, 157 recettes et 55 bâtiments ; le calculateur utilise `production-data.json` avec 169 items, 290 recettes dont 113 alternatives et 11 bâtiments ; les assets et la carte viennent de la version **1.2.5.3**
- Ne pas confondre les pages initiales, le dataset officiel du calculateur et l’extraction Docs complète
- Pour toute modification du calculateur, lire `docs/production-calculator.md` et exécuter `npm run test:production`
- Conserver les fallbacks à initiales pour les correspondances incertaines
- Lire `docs/game-assets.md` et conserver `public/assets/NOTICE.txt` pour toute modification ou redistribution d’assets

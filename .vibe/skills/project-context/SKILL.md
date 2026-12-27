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
├── docs/                    # Documentation
├── src/                     # Code source (à venir)
├── public/                  # Assets statiques
├── AGENTS.md                # Instructions pour les agents IA
└── README.md
```

## 📖 Fichiers de contexte à lire

Au début de chaque session, lis ces fichiers dans l'ordre :

1. **`context/project-overview.md`** — Vision, roadmap, notes de session
2. **`context/satisfactory-game-data.md`** — Données du jeu (items, recettes, bâtiments)
3. **`context/tech-stack.md`** — Stack technique et conventions de code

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
3. Mettre à jour les skills si nécessaire
4. Commit et push sur GitHub

## ⚠️ Important

- Ce projet est un **outil communautaire non officiel**
- Satisfactory est une marque de **Coffee Stain Studios AB**
- Vérifier la version du jeu pour les données (actuellement 1.0+)

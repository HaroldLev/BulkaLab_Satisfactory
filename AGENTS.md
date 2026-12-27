# AGENTS.md — BulkaLab Satisfactory

## 🎮 À propos du projet

**BulkaLab Satisfactory** est une application web dédiée au jeu **Satisfactory** (Coffee Stain Studios).
L'objectif est de créer une suite d'outils pour aider les joueurs à optimiser leurs usines :
- Calculateurs de chaînes de production
- Visualisation des recettes et ratios
- Base de données des items, bâtiments et ressources
- Planificateur d'usine

## 🔗 Repository GitHub

- **URL** : https://github.com/HaroldLev/BulkaLab_Satisfactory
- **Owner** : HaroldLev
- **Branche principale** : `main`

## 📁 Structure du projet

```
06_Satisfactory/
├── .vibe/
│   ├── config.json            # Configuration Vibe
│   └── skills/                # Skills Vibe réutilisables
│       ├── project-context/   # Contexte projet partagé
│       ├── satisfactory-data/ # Données du jeu Satisfactory
│       └── satisfactory-calculator/ # Calculateurs de production
├── context/                   # Fichiers de contexte pour l'IA
│   ├── project-overview.md    # Vue d'ensemble du projet
│   ├── satisfactory-game-data.md # Données du jeu (items, recettes)
│   └── tech-stack.md          # Stack technique
├── docs/                      # Documentation utilisateur/dev
├── src/                       # Code source de l'app web
├── public/                    # Assets statiques
├── AGENTS.md                  # Ce fichier
└── README.md
```

## 🤖 Skills disponibles

Ce projet utilise des **skills Vibe** pour fournir du contexte spécialisé :

| Skill | Description | Quand l'utiliser |
|-------|-------------|------------------|
| `satisfactory-data` | Données du jeu (items, recettes, bâtiments, ressources) | Pour toute question sur les données du jeu |
| `satisfactory-calculator` | Calculateurs de production et ratios | Pour calculer des chaînes de production |
| `project-context` | Contexte général du projet BulkaLab | Au début de chaque session pour charger le contexte |

## 📋 Conventions

### Langage
- **Code** : Anglais (noms de variables, fonctions, commentaires)
- **Documentation** : Français (README, docs, contexte)
- **Commit messages** : Français ou Anglais, au choix

### Fichiers de contexte
- Les fichiers dans `context/` sont lus au début de chaque session
- Ils doivent être mis à jour à chaque évolution significative du projet
- Format : Markdown avec sections claires

### Skills
- Chaque skill dans `skills/` suit le format Vibe (SKILL.md avec frontmatter)
- Les skills sont chargés à la demande via l'outil `skill`
- Ils peuvent être mis à jour à tout moment

## 🔄 Workflow de mise à jour du contexte

À chaque session de travail :
1. Lire `context/project-overview.md` pour le contexte général
2. Charger les skills pertinents via `skill` si nécessaire
3. Mettre à jour les fichiers de contexte à la fin de la session si des changements ont été faits

## 🛠️ Stack technique (prévue)

- **Frontend** : React + TypeScript + Vite (ou Next.js)
- **Styling** : Tailwind CSS
- **State** : React Context / Zustand
- **Data** : JSON local pour les données du jeu
- **Déploiement** : Vercel

## 📚 Ressources Satisfactory

- **Wiki officiel** : https://satisfactory.wiki.gg/
- **Satisfactory Calculator** : https://satisfactory-calculator.com/
- **Données du jeu** : Voir `context/satisfactory-game-data.md`

## ⚠️ Notes importantes

- Ce projet est un **outil communautaire non officiel**
- Satisfactory est une marque de **Coffee Stain Studios AB**
- Les données du jeu peuvent changer avec les mises à jour — vérifier la version du jeu utilisée

# BulkaLab Satisfactory

Application web dédiée au jeu **Satisfactory** — outils, calculateurs et ressources pour les ingénieurs de la planète MASSAGE-2 (AB).

## 🎯 Objectif

Créer une suite d'outils web pour aider les joueurs de Satisfactory à :
- Calculer et optimiser leurs chaînes de production
- Visualiser les recettes et les ratios
- Planifier leurs usines
- Accéder aux données du jeu (items, bâtiments, ressources)

## 🔗 Liens

- **GitHub** : [HaroldLev/BulkaLab_Satisfactory](https://github.com/HaroldLev/BulkaLab_Satisfactory)
- **Jeu** : [Satisfactory](https://www.satisfactorygame.com/) par Coffee Stain Studios

## 📁 Structure du projet

```
06_Satisfactory/
├── .vibe/              # Configuration Vibe
│   ├── config.json
│   └── skills/         # Skills Vibe réutilisables
│       ├── project-context/       # Contexte projet partagé
│       ├── satisfactory-data/     # Données du jeu (items, recettes, bâtiments)
│       └── satisfactory-calculator/ # Calculateurs de production
├── context/            # Fichiers de contexte pour l'IA
│   ├── project-overview.md
│   ├── satisfactory-game-data.md
│   └── tech-stack.md
├── docs/               # Documentation
├── src/                # Code source de l'application web
├── public/             # Assets statiques
├── AGENTS.md           # Instructions pour les agents IA
└── README.md
```

## 🛠️ Stack technique (prévue)

- **Frontend** : React / Next.js / TypeScript
- **Styling** : Tailwind CSS
- **Data** : JSON local + API Satisfactory (si disponible)
- **Déploiement** : Vercel / Netlify

## 📝 Licence

Ce projet est un outil communautaire non officiel, non affilié à Coffee Stain Studios.
Satisfactory est une marque déposée de Coffee Stain Studios AB.

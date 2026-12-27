# Documentation — BulkaLab Satisfactory

## 📚 Index

- [Project Overview](../context/project-overview.md) — Vision et roadmap
- [Données du jeu](../context/satisfactory-game-data.md) — Items, recettes, bâtiments
- [Stack technique](../context/tech-stack.md) — Technologies utilisées

## 🤖 Skills Vibe

Les skills sont dans `.vibe/skills/` :

| Skill | Fichier | Description |
|-------|---------|-------------|
| `project-context` | `.vibe/skills/project-context/SKILL.md` | Contexte général du projet |
| `satisfactory-data` | `.vibe/skills/satisfactory-data/SKILL.md` | Données du jeu Satisfactory |
| `satisfactory-calculator` | `.vibe/skills/satisfactory-calculator/SKILL.md` | Calculateurs de production |

## 🚀 Démarrage rapide

### Prérequis
- Git
- Node.js 18+ (pour le développement web à venir)
- Un éditeur de code (VS Code recommandé)

### Clone du repo
```bash
git clone https://github.com/HaroldLev/BulkaLab_Satisfactory.git
cd BulkaLab_Satisfactory
```

### Structure pour l'IA

Au début de chaque session avec un agent IA :
1. L'agent lit `AGENTS.md` automatiquement
2. Charger le skill `project-context` pour le contexte complet
3. Charger les skills spécialisés selon les besoins

## 📝 Contribution

1. Créer une branche pour votre fonctionnalité
2. Commiter vos changements
3. Pousser et créer une Pull Request

## 🔄 Mise à jour du contexte

Après chaque session de travail significative :
1. Mettre à jour `context/project-overview.md` (notes de session)
2. Mettre à jour les skills si nécessaire
3. Commit et push

# Documentation — BulkaLab Satisfactory

## Index

- [Project Overview](../context/project-overview.md) — état actuel, vision et roadmap ;
- [Données du jeu](../context/satisfactory-game-data.md) — pages initiales, dataset du calculateur et extraction complète ;
- [Stack technique](../context/tech-stack.md) — technologies, navigation, solveur et projection de la carte ;
- [Calculateur de production](production-calculator.md) — usage, sauvegarde et chaînage, recettes et optimisation, usines à construire, Somersloops/éclats, algorithme, données, puissance et limites ;
- [Assets du jeu](game-assets.md) — sources locales, extraction, optimisation, droits et redistribution.

## Skills Vibe

Les skills sont dans `.vibe/skills/` :

| Skill | Fichier | Description |
|---|---|---|
| `project-context` | `.vibe/skills/project-context/SKILL.md` | Contexte général du projet |
| `satisfactory-data` | `.vibe/skills/satisfactory-data/SKILL.md` | Données du jeu Satisfactory |
| `satisfactory-calculator` | `.vibe/skills/satisfactory-calculator/SKILL.md` | Calculateurs de production |

## Démarrage rapide

Prérequis : Git, Node.js 20+ et npm.

```powershell
git clone https://github.com/HaroldLev/BulkaLab_Satisfactory.git
cd BulkaLab_Satisfactory
npm install
npm run dev
```

Application : **http://localhost:5173/**. Calculateur : **http://localhost:5173/#production**.

Vérifications :

```powershell
npm run test:production
npx tsc -b
npm run build
```

## Structure pour l’IA

Au début de chaque session :

1. lire `AGENTS.md` ;
2. charger le skill `project-context` ;
3. lire les trois fichiers de `context/` dans l’ordre indiqué par le skill ;
4. charger les skills spécialisés selon les besoins ;
5. lire `docs/production-calculator.md` avant de modifier le solveur ;
6. lire `docs/game-assets.md` avant de modifier ou redistribuer les icônes/cartes.

## Contribution

1. Créer une branche pour la fonctionnalité ;
2. vérifier TypeScript, les tests du solveur, le build et le comportement navigateur concerné ;
3. mettre à jour le contexte et les skills si nécessaire ;
4. committer puis ouvrir une Pull Request selon l’autorisation de l’utilisateur.

## Mise à jour du contexte

Après chaque session significative :

1. mettre à jour `context/project-overview.md` ;
2. mettre à jour les données, la stack et les skills concernés ;
3. documenter toute nouvelle source d’asset et sa licence ;
4. committer et pousser selon l’autorisation de l’utilisateur.

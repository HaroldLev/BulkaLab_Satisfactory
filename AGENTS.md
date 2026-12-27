# AGENTS.md — BulkaLab Satisfactory

## À propos du projet

**BulkaLab Satisfactory** est une application web communautaire dédiée à **Satisfactory** (Coffee Stain Studios). Elle aide les joueurs à :

- consulter les items, recettes, bâtiments et ressources ;
- calculer et optimiser leurs chaînes de production ;
- visualiser les flux et la carte des ressources ;
- planifier leurs usines.

## Repository GitHub

- **URL** : https://github.com/HaroldLev/BulkaLab_Satisfactory
- **Owner** : HaroldLev
- **Branche principale** : `main`

Ne pousser ou publier des changements externes que dans la limite de l’autorisation de l’utilisateur. Ne pas installer de nouvelle dépendance sans accord explicite.

## Structure du projet

```text
06_Satisfactory/
├── .vibe/skills/              # Skills Vibe réutilisables
├── context/
│   ├── project-overview.md
│   ├── satisfactory-game-data.md
│   └── tech-stack.md
├── docs/
│   ├── README.md
│   ├── game-assets.md
│   └── production-calculator.md
├── public/assets/             # Icônes WebP, carte et NOTICE.txt
├── scripts/                   # Générateur de données et tests du solveur
├── src/                       # Application React + TypeScript
├── AGENTS.md
└── README.md
```

## Skills disponibles

| Skill | Quand l’utiliser |
|---|---|
| `project-context` | Au début de chaque session sur ce projet |
| `satisfactory-data` | Items, recettes, bâtiments, ressources et sources de données |
| `satisfactory-calculator` | Calculs de production, ratios et optimisation |

Charger aussi `vibe:skill-creator` avant de créer ou modifier un `SKILL.md`.

## Conventions

- **Code** : anglais pour les identifiants et commentaires.
- **Documentation et interface** : français.
- **Commits** : français ou anglais, avec le trailer Mistral Vibe requis par l’environnement.
- Préserver le travail non commité et ne pas écraser de changements sans les avoir lus.

## Workflow de session

1. Charger `project-context`, puis lire les trois fichiers de `context/` dans l’ordre indiqué.
2. Charger les skills spécialisés nécessaires.
3. Distinguer les pages initiales, le dataset officiel du calculateur et l’extraction Docs complète.
4. Lire `docs/production-calculator.md` avant toute modification du solveur.
5. Après une évolution significative, mettre à jour le contexte et les skills concernés.
6. Vérifier les tests du solveur, TypeScript, le build et le parcours navigateur affecté.
7. Proposer le commit/push ; ne publier que si l’utilisateur l’a autorisé.

## Stack technique actuelle

- **Frontend** : React 18 + TypeScript strict + Vite 6.
- **Styling** : Tailwind CSS 3, CSS global et Lucide React.
- **État** : `useState` / `useMemo`, sans state manager global.
- **Navigation** : hash routing maison dans `src/App.tsx`, sans React Router.
- **Données** : JSON locaux dans `src/data/`.
- **Calculateur** : simplexe et graphe SVG/HTML internes dans `src/lib/production/` et `src/components/production/`.
- **Assets** : WebP dans `public/assets/`, avec fallbacks à initiales.
- **Carte** : implémentation custom dans `src/pages/MapPage.tsx`.
- **Commandes** : `npm run dev`, `npm run test:production`, `npx tsc -b`, `npm run build`, `npm run preview`.

Détails : `context/tech-stack.md` et `docs/production-calculator.md`.

## Données et assets du jeu

- Les pages initiales contiennent **122 items, 157 recettes et 55 bâtiments**.
- Le calculateur `#production` utilise `production-data.json` : **168 items, 290 recettes dont 113 alternatives et 11 bâtiments**, générés depuis les Docs officielles 1.2.5.3.
- L’extraction Docs complète est plus exhaustive mais n’alimente pas encore les pages initiales.
- Ne jamais inventer une icône, une recette ou une correspondance de classe incertaine : conserver le fallback ou signaler la limite.
- Ne pas committer les exports bruts, archives du jeu ou outils volumineux de `%LOCALAPPDATA%\BulkaLab\`.
- Lire `docs/game-assets.md` avant toute extraction, modification ou redistribution d’assets.
- Conserver `public/assets/NOTICE.txt` avec les icônes et la carte.

## Ressources Satisfactory

- **Wiki** : https://satisfactory.wiki.gg/
- **Satisfactory Calculator** : https://satisfactory-calculator.com/
- **Données projet** : `context/satisfactory-game-data.md`
- **Calculateur** : `docs/production-calculator.md`
- **Assets et droits** : `docs/game-assets.md`

## Notes importantes

- Ce projet est un **outil communautaire non officiel**.
- Satisfactory est une marque de **Coffee Stain Studios AB**.
- Les assets extraits restent soumis aux droits de leurs ayants droit ; leur présence dans le dépôt ne vaut pas autorisation de redistribution.
- Les données du jeu changent avec les mises à jour : toujours vérifier la version utilisée.

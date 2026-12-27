# Stack Technique — BulkaLab Satisfactory

> **Dernière mise à jour** : 2026-12-27
> **État** : stack réellement utilisée par l’application

## Frontend

- **React 18.3** avec **TypeScript 5.7** en mode strict ;
- **Vite 6.4** pour le développement et le build ;
- **Tailwind CSS 3.4** pour les utilitaires et le responsive ;
- **Lucide React** pour les icônes d’interface ;
- polices **Inter**, **Space Grotesk** et **JetBrains Mono** ;
- aucun router externe : navigation par hash dans `src/App.tsx`.

### Navigation

Les onglets sont `dashboard`, `items`, `recipes`, `buildings`, `production` et `map`. Les URLs directes utilisent le hash correspondant ; `#dashboard` ou l’absence de hash affichent la vue d’ensemble. La navigation synchronise `pushState`, `popstate` et `hashchange`. Sur mobile, l’onglet actif est automatiquement centré dans la barre horizontale.

### État et style

- état local avec `useState` et calculs dérivés avec `useMemo` ;
- pas de Context, Zustand ou state manager global ;
- styles globaux et composants réutilisables dans `src/index.css` ;
- sidebar fixe à partir du breakpoint `lg`, header et navigation horizontale sur mobile.

## Données

Les données sont des imports JSON locaux dans `src/data/` :

- `items.json` : 122 items pour les pages initiales ;
- `recipes.json` : 157 recettes pour les pages initiales ;
- `buildings.json` : 55 bâtiments pour les pages initiales ;
- `resources.json` et `generator-fuels.json` : références de production et d’énergie ;
- `map-data.json` : marqueurs de carte ;
- `production-data.json` : **169 items, 290 recettes dont 113 alternatives et 11 bâtiments**, généré depuis les Docs officielles 1.2.5.3 pour le calculateur uniquement.

Les types des pages initiales sont dans `src/types/index.ts`. Les types du solveur sont dans `src/lib/production/types.ts`. Ne pas mélanger les identifiants simples du dataset initial avec les classes Unreal du dataset de production.

## Calculateur de production

Implémentation sans librairie de graphe ou de calcul ajoutée :

- `src/lib/production/simplex.ts` : simplexe deux phases pour `A x ≤ b`, `x ≥ 0` ;
- `src/lib/production/solver.ts` : sélection des recettes, contraintes de bilan, sous-produits, sources externes, verrouillage des alternatives, optimisation auto, Somersloops/cadence et mise à l’échelle ;
- `src/lib/production/machines.ts` : constantes et helpers Somersloops/éclats/cadence (Docs 1.2.5.3) ;
- `src/lib/production/storage.ts` : productions sauvegardées et réglages dans le `localStorage`, besoins amont des chaînes ;
- `src/components/production/ProductionGraph.tsx` : graphe SVG/HTML avec layout en colonnes, liens courbe, icônes, badges machine, zoom et défilement ;
- `src/pages/ProductionPage.tsx` : objectifs multiples, disponibilités et sources liées, configuration des recettes et des machines, productions sauvegardées et panneaux de synthèse.

Pour chaque item interne, le solveur impose `production - consommation >= objectif`. Il minimise les bâtiments équivalents à 100 %. En mode Entrées, le facteur global est le minimum des ratios `disponibilité / besoin`, puis tous les objectifs sont recalculés.

Les recettes par défaut privilégient le produit principal, puis les recettes standard, afin d’éviter les boucles involontaires. Les ressources natives et les drops sans recette sont externes. Les bâtiments variables utilisent une puissance moyenne `constante + facteur / 2`, avec min/max conservés.

Documentation détaillée : `docs/production-calculator.md`.

## Assets statiques

- icônes WebP dans `public/assets/icons/items/` et `public/assets/icons/buildings/` ;
- tuiles WebP et aperçu dans `public/assets/map/` ;
- `GameIcon` dans `src/components/ItemBadge.tsx` avec fallback à initiales ;
- les images utilisent le lazy loading ; un test full-page doit défiler avant de conclure qu’une icône manque ;
- sources, droits et extraction : `docs/game-assets.md` et `public/assets/NOTICE.txt`.

## Carte interactive

`src/pages/MapPage.tsx` implémente la carte sans librairie cartographique externe : quatre tuiles 4096 dans un espace 8192, pan, zoom, plein écran, couches, filtres et coordonnées monde.

Constantes de projection :

```text
MAP_SIZE = 8192
TILE_SIZE = 4096
SCALE = 22.887
OFF_X = 18282.5
OFF_Y = 20480.0
DESCALE = 20
CROP_LO = 204.8
TO_HIGHRES = 5
```

```text
px = ((x / SCALE + OFF_X) / DESCALE - CROP_LO) * TO_HIGHRES
py = MAP_SIZE - ((y / SCALE + OFF_Y) / DESCALE - CROP_LO) * TO_HIGHRES
```

Placement des tuiles : `0-0 (0,0)`, `1-0 (4096,0)`, `0-1 (0,4096)`, `1-1 (4096,4096)`.

## Commandes

```powershell
npm install
npm run dev               # http://localhost:5173/
npm run test:production   # tests chiffrés du solveur
npx tsc -b                # vérification TypeScript
npm run build             # tsc -b && vite build
npm run preview           # prévisualisation du build

# Régénération optionnelle depuis les Docs officielles, en lecture seule :
py scripts/generate_production_data.py
```

Le build produit `dist/`. Le bundle principal approche 1 Mo : le warning de chunk > 500 kB est non bloquant, mais du code splitting est recommandé pour les prochains modules.

## Vérifications

- `scripts/test-production.mjs` utilise l’API Vite déjà installée pour charger les modules TypeScript, sans nouveau runner ;
- tests manuels Iron Plate/Plastic, sorties multiples, recyclé officiel, sources externes, entrées multiples, facteur zéro, puissance variable, Somersloops, cadence/éclats, verrouillage des alternatives, optimisation auto et résumés de bâtiments ;
- checks Playwright Core et Edge headless depuis les outils locaux hors dépôt : URLs, graphe, zoom, couches, recette recyclée, mode Entrées, source externe et mobile 390 px ;
- aucune erreur console ni débordement horizontal dans les parcours validés.

## Déploiement

- **URL GitHub Pages** : https://haroldlev.github.io/BulkaLab_Satisfactory/
- `vite.config.ts` conserve `/` en développement et utilise `/BulkaLab_Satisfactory/` pour les modes production (build et preview) ;
- `src/lib/assets.ts` résout les icônes, tuiles et images avec `import.meta.env.BASE_URL` ; ne pas remettre d’URLs absolues `/assets/` dans les composants ;
- `.github/workflows/deploy-pages.yml` exécute `npm ci`, `npm run test:production`, `npm run build`, puis publie `dist/` avec `actions/configure-pages`, `upload-pages-artifact` et `deploy-pages` ;
- le build local de prévisualisation a été validé sur `http://127.0.0.1:4173/BulkaLab_Satisfactory/` : 107 icônes, quatre tuiles, 608 marqueurs et aucune erreur HTTP/console.

## Structure actuelle

```text
src/
├── components/
│   ├── ItemBadge.tsx
│   └── production/ProductionGraph.tsx
├── lib/production/
│   ├── data.ts
│   ├── format.ts
│   ├── machines.ts
│   ├── simplex.ts
│   ├── solver.ts
│   ├── storage.ts
│   └── types.ts
├── pages/
│   ├── DashboardPage.tsx
│   ├── ItemsPage.tsx
│   ├── RecipesPage.tsx
│   ├── BuildingsPage.tsx
│   ├── ProductionPage.tsx
│   └── MapPage.tsx
├── data/
├── types/index.ts
├── index.css
└── App.tsx
scripts/
├── generate_production_data.py
└── test-production.mjs
public/
└── assets/
    ├── icons/
    ├── map/
    └── NOTICE.txt
```

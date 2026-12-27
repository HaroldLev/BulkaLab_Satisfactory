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

Les onglets sont `dashboard`, `items`, `recipes`, `buildings` et `map`. Les URLs directes utilisent `#items`, `#recipes`, `#buildings` et `#map` ; `#dashboard` ou l’absence de hash affichent la vue d’ensemble. La navigation synchronise `pushState`, `popstate` et `hashchange`.

### État et style

- état local avec `useState` et calculs dérivés avec `useMemo` ;
- pas de Context, Zustand ou state manager global pour le moment ;
- styles globaux et composants réutilisables dans `src/index.css` (`.glass-panel`, `.accent-button`, `.chip`, `.map-viewport`, etc.) ;
- sidebar fixe à partir du breakpoint `lg`, header et navigation horizontale sur mobile.

## Données

Les données sont des imports JSON locaux dans `src/data/` :

- `items.json` : 122 items, avec `icon` et `className` lorsqu’une correspondance officielle fiable existe ;
- `recipes.json` : 157 recettes ;
- `buildings.json` : 55 bâtiments ;
- `resources.json` et `generator-fuels.json` : références de production et d’énergie ;
- `map-data.json` : marqueurs de carte et métadonnées de la version 1.2.5.3.

Les types et helpers de calcul sont dans `src/types/index.ts`. Le dataset applicatif initial ne doit pas être confondu avec l’extraction Docs officielle plus exhaustive, documentée dans `context/satisfactory-game-data.md`.

## Assets statiques

- icônes WebP dans `public/assets/icons/items/` et `public/assets/icons/buildings/` ;
- tuiles WebP et aperçu dans `public/assets/map/` ;
- `GameIcon` dans `src/components/ItemBadge.tsx` affiche l’image officielle ou un fallback à initiales en cas d’absence/erreur ;
- les images utilisent le lazy loading ; un test visuel full-page doit faire défiler la page avant de conclure qu’une icône est manquante ;
- sources, droits et extraction : `docs/game-assets.md` et `public/assets/NOTICE.txt`.

## Carte interactive

`src/pages/MapPage.tsx` implémente la carte sans librairie cartographique externe :

- quatre tuiles positionnées dans un espace natif de **8192 × 8192** ;
- pan par glisser, zoom molette et boutons, recentrage et plein écran ;
- couches ressources/disques durs/somersloops/slugs, recherche, filtre de ressource et pureté ;
- sélection d’un marqueur avec coordonnées monde `[X, Y, Z]` en mètres ;
- mise à l’échelle des marqueurs compensée par le zoom pour conserver des icônes lisibles.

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

Projection monde → pixel carte :

```text
px = ((x / SCALE + OFF_X) / DESCALE - CROP_LO) * TO_HIGHRES
py = MAP_SIZE - ((y / SCALE + OFF_Y) / DESCALE - CROP_LO) * TO_HIGHRES
```

Placement des tuiles : `0-0 (0,0)`, `1-0 (4096,0)`, `0-1 (0,4096)`, `1-1 (4096,4096)`. Toute modification de ces constantes exige un test commun tuiles/marqueurs/coordonnées.

## Commandes

```powershell
npm install
npm run dev       # http://localhost:5173/
npx tsc -b        # vérification TypeScript
npm run build     # tsc -b && vite build
npm run preview   # prévisualisation du build
```

Le build produit le site statique dans `dist/`. Le warning actuel sur le chunk > 500 kB est non bloquant ; prévoir du code splitting avec les futurs calculateurs.

## Vérifications navigateur

Les checks E2E ont été exécutés avec **Playwright Core** et Edge headless depuis les outils locaux hors dépôt. Ils couvrent :

- les URLs directes et les cinq pages ;
- le zoom, les couches et la sélection d’un marqueur ;
- les erreurs `pageerror`/console ;
- les images cassées après défilement ;
- les débordements horizontaux en 1440 px et 390 px.

Pour de futurs tests reproductibles dans le dépôt, ajouter Playwright comme devDependency et déplacer les scripts dans `tests/` plutôt que de dépendre du dossier local `%LOCALAPPDATA%\BulkaLab\tools\browser-check\`.

## Déploiement

L’application est statique et peut être hébergée sur Vercel, Netlify ou un hébergement équivalent. Les assets sont référencés depuis la racine `/assets/` : si un déploiement sous un sous-chemin est choisi, configurer également la `base` Vite et adapter ces URLs.

## Structure actuelle

```text
src/
├── components/ItemBadge.tsx
├── pages/
│   ├── DashboardPage.tsx
│   ├── ItemsPage.tsx
│   ├── RecipesPage.tsx
│   ├── BuildingsPage.tsx
│   └── MapPage.tsx
├── data/
├── types/index.ts
├── index.css
└── App.tsx
public/
└── assets/
    ├── icons/
    ├── map/
    └── NOTICE.txt
```

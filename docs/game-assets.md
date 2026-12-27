# Assets du jeu — sources, extraction et droits

> **Dernière mise à jour** : 2026-12-27
> **Version extraite** : Satisfactory **1.2.5.3** (Unreal Engine 5.6)

## Sources locales

L’extraction utilise l’installation Stable en **lecture seule** :

- Jeu : `C:\Program Files\Epic Games\Satisfactory`
- Docs officielles : `C:\Program Files\Epic Games\Satisfactory\CommunityResources\Docs\en-US.json` et `fr.json`
- Archives : `C:\Program Files\Epic Games\Satisfactory\FactoryGame\Content\Paks\`
- Outils et exports temporaires : `C:\Users\harol\AppData\Local\BulkaLab\`

Ne jamais modifier les fichiers du jeu. Les exports bruts, les archives et les checkouts d’outils restent hors du dépôt Git.

## Assets livrés avec l’application

| Emplacement | Contenu |
|---|---|
| `public/assets/icons/items/` | Icônes d’items WebP optimisées, 128 px maximum |
| `public/assets/icons/buildings/` | Icônes de bâtiments WebP optimisées, 256 px maximum |
| `public/assets/map/tile-*.webp` | Quatre tuiles de carte nettoyées de 4096 × 4096 |
| `public/assets/map/preview.webp` | Aperçu utilisé par le tableau de bord |
| `src/data/map-data.json` | Positions monde et positions carte des marqueurs |
| `public/assets/NOTICE.txt` | Notice de droits distribuée avec les assets |

L’extraction a produit **750 icônes optimisées** (84,5 Mo de PNG ramenés à environ 7,3 Mo de WebP). Le matching avec le dataset applicatif actuel couvre **107/122 items** et **53/55 bâtiments**. Les items ou bâtiments sans correspondance fiable conservent un fallback à initiales : ne pas leur attribuer une icône approximative.

La carte contient :

- **608** nœuds de ressources ;
- **118** disques durs / crash sites ;
- **106** somersloops ;
- **1 242** slugs de puissance (596 bleus, 389 jaunes, 257 violets).

## Chaîne d’extraction utilisée

Les scripts de travail sont dans `C:\Users\harol\AppData\Local\BulkaLab\tools\` et les exports dans `C:\Users\harol\AppData\Local\BulkaLab\exports\`.

1. **Docs officielles** : `extract_docs_json.py` a produit 872 recettes, 190 items, 546 bâtiments, 13 ressources et 565 schematics dans `tools/satisfactorymap/game_data/generated/docs/`. Ces données officielles ne sont **pas** fusionnées automatiquement avec le dataset applicatif initial de 122 items, 157 recettes et 55 bâtiments.
2. **Level et world** : export des packages avec `publish\uex.exe`, puis `extract_collectables.py` et `extract_world_bounds.py`. La configuration qui fonctionne utilise `usmap: null`, `aesKey: null` et `game: GAME_UE5_6` avec la version CUE4Parse épinglée.
3. **Icônes** : `extract_icons.py`, puis optimisation WebP par `prepare_web_assets.py`.
4. **Carte** : textures sources `FactoryGame/Content/FactoryGame/Interface/UI/Assets/MapTest/SlicedMap/Map_X-Y`, nettoyage des fonds de capture puis optimisation WebP.
5. **Intégration** : `prepare_web_assets.py` écrit les assets dans `public/assets/`, enrichit `items.json` et `buildings.json` avec `icon`/`className`, et génère `src/data/map-data.json`.

Commande d’export du level déjà utilisée, depuis `C:\Users\harol\AppData\Local\BulkaLab\tools\uex` :

```powershell
.\publish\uex.exe --config .\profiles.json export --profile satisfactory-level
```

Ne pas relancer toute la chaîne sans nécessité : l’export du level représente environ 1,4 Go et l’optimisation complète réécrit tous les assets.

## Projection de la carte

La carte native fait **8192 × 8192** et les tuiles **4096 × 4096**. Les constantes et formules utilisées par `MapPage.tsx` sont documentées dans `context/tech-stack.md`. Ne pas modifier la projection sans valider simultanément les positions monde, les tuiles et les marqueurs.

## Droits, marques et redistribution

**Satisfactory est une marque de Coffee Stain Studios AB. Les icônes, textures de carte et autres assets extraits du jeu restent la propriété de leurs ayants droit, notamment Coffee Stain Studios AB.**

Ces assets ont été extraits localement depuis l’installation du jeu de l’utilisateur pour ce projet communautaire non officiel. BulkaLab ne revendique aucun droit sur eux. Leur présence dans le dépôt **ne constitue pas une licence ou une autorisation de redistribution**. Avant toute diffusion publique ou commerciale, vérifier la politique applicable de Coffee Stain Studios et obtenir les autorisations nécessaires.

## Référence technique tierce

L’outillage local d’extraction a utilisé **https://github.com/valentinps/satisfactorymap** comme référence technique. Ce projet est soumis à sa propre licence **AGPL-3.0** : consulter son dépôt et sa licence avant de copier ou redistribuer du code. Le code de l’application BulkaLab a été écrit indépendamment ; ne pas intégrer de script AGPL sans conserver les notices et obligations de licence applicables.

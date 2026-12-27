---
name: satisfactory-data
description: Fournit les données du jeu Satisfactory (items, recettes, bâtiments, ressources, ratios). À charger pour toute question sur les données du jeu, les recettes de craft, les statistiques des bâtiments ou les ressources.
---

# Satisfactory Data

Aide-mémoire pour **Satisfactory**. Les tableaux historiques ci-dessous ciblent la version 1.0+ ; les assets et la carte de BulkaLab sont extraits de la version **1.2.5.3**.

## Sources BulkaLab à consulter en premier

- **Pages initiales** : `items.json`, `recipes.json` et `buildings.json` contiennent 122 items, 157 recettes et 55 bâtiments.
- **Calculateur `#production`** : `production-data.json` contient 169 items, 290 recettes dont 113 alternatives et 11 bâtiments, générés depuis les Docs officielles 1.2.5.3. C’est la source à utiliser pour les calculs de production.
- **Extraction Docs complète** : 872 recettes, 190 items et 546 bâtiments, pas encore fusionnée avec les pages initiales. Ne pas confondre ces trois niveaux.
- **Assets** : 750 icônes WebP ; matching de 107/122 items et 53/55 bâtiments des pages initiales. Conserver le fallback à initiales lorsqu’aucune correspondance officielle fiable n’existe.
- **Carte** : `src/data/map-data.json` contient 608 ressources, 118 disques durs, 106 somersloops et 1 242 slugs.
- **Contexte détaillé** : lire `context/satisfactory-game-data.md`, `docs/production-calculator.md` pour le solveur et `docs/game-assets.md` pour les assets.

Toujours vérifier la version du jeu et la source avant de donner une valeur comme actuelle.

## 📦 Items et ressources

### Ressources brutes (Tier 0)

| Item | Stack | Obtention |
|------|-------|-----------|
| Iron Ore | 100 | Miner (Mk.1-3) sur gisement de fer |
| Copper Ore | 100 | Miner sur gisement de cuivre |
| Limestone | 100 | Miner sur gisement de calcaire |
| Coal | 100 | Miner sur gisement de charbon |
| Caterium Ore | 100 | Miner sur gisement de caterium |
| Raw Quartz | 100 | Miner sur gisement de quartz |
| Sulfur | 100 | Miner sur gisement de soufre |
| Bauxite | 100 | Miner sur gisement de bauxite |
| SAM | 100 | Miner sur gisement de SAM |
| Crude Oil | 100 | Oil Extractor sur puits de pétrole |
| Water | 100 | Water Extractor |
| Nitrogen Gas | 100 | Nitrogen Pump |

### Lingots (Ingots)

| Item | Recette | Bâtiment | Temps |
|------|---------|----------|-------|
| Iron Ingot | 1 Iron Ore | Smelter | 2s |
| Copper Ingot | 1 Copper Ore | Smelter | 2s |
| Caterium Ingot | 3 Caterium Ore | Smelter | 4s |
| Steel Ingot | 2 Iron Ore + 2 Coal | Foundry | 4s |
| Aluminum Ingot | 4 Bauxite + 2 Silica | Foundry | 4s |

### Composants courants

| Item | Recette | Bâtiment | Temps |
|------|---------|----------|-------|
| Iron Rod | 1 Iron Ingot | Constructor | 2s |
| Iron Plate | 3 Iron Ingot → 2 Iron Plate | Constructor | 6s |
| Screw | 1 Iron Rod → 4 Screw | Constructor | 6s |
| Cable | 2 Copper Ingot → 1 Cable | Constructor | 2s |
| Copper Sheet | 3 Copper Ingot → 2 Copper Sheet | Constructor | 6s |
| Concrete | 3 Limestone → 1 Concrete | Constructor | 4s |
| Steel Beam | 4 Steel Ingot → 1 Steel Beam | Constructor | 4s |
| Steel Pipe | 3 Steel Ingot → 2 Steel Pipe | Constructor | 6s |
| Wire | 1 Caterium Ingot → 3 Wire | Constructor | 2s |

## 🏭 Bâtiments de production

| Bâtiment | Énergie | Déblocage | Usage |
|----------|---------|-----------|-------|
| Smelter | 4 MW | Tier 0 | Fonte de minerais en lingots |
| Constructor | 4 MW | Tier 0 | Assemblage de base |
| Assembler | 15 MW | Tier 3 | Assemblage avancé |
| Manufacturer | 55 MW | Tier 5 | Assemblage complexe |
| Foundry | 16 MW | Tier 3 | Alliages (acier, aluminium) |
| Refinery | 30 MW | Tier 5 | Raffinage du pétrole |
| Packager | 10 MW | Tier 5 | Emballage de fluides |
| Blender | 75 MW | Tier 7 | Mélange de fluides |
| Particle Accelerator | 500 MW | Tier 7 | Recettes nucléaires |

### Vitesses d’overclocking

| Pourcentage | Multiplicateur vitesse | Multiplicateur énergie |
|-------------|------------------------|------------------------|
| 100% | 1.0x | 1.0x |
| 50% | 0.5x | 0.40x (underclock) |
| 150% | 1.5x | 1.71x |
| 200% | 2.0x | 2.50x |
| 250% | 2.5x | 3.36x |

> Formule Docs 1.2.5.3 : `énergie = base * (clock/100)^1.321929` pour les bâtiments de production (exposant `mPowerConsumptionExponent`, en vigueur depuis le patch 0.7.0.0). Au-delà de 100 %, des éclats de charge sont requis (+50 % de cadence max par éclat, 3 max → 250 %).

### Somersloops et éclats de charge (Docs 1.2.5.3)

- **Somersloop** (`Desc_WAT1_C`) : artefact extraterrestre (106 dans le monde), shard de type `PST_ProductionBoost`. Inséré dans un bâtiment de production, il multiplie la sortie du cycle **sans consommer plus d’ingrédients** ; puissance × `boost²` (jusqu’à ×4). Slots : Constructeur/Fonderie 1 (boost +100 % par SOM), Assembleuse/Fonderie avancée/Raffinerie/Convertisseur 2 (+50 %), Façonneuse/Mélangeur/Accélérateur de particules/Encodeur quantique 4 (+25 %) ; Conditionneur, mineurs, extracteurs et générateurs : 0. Slots remplis = sortie ×2.
- **Éclat de charge** (`Desc_CrystalShard_C`) : shard `PST_Overclock`, `mExtraPotential = 0.5` → +50 % de cadence max par éclat, 3 éclats max (250 %). Recettes (Constructeur/Établi) : 1 électrolimace bleue → 1 éclat (8 s), 1 jaune → 2 (12 s), 1 violette → 5 (24 s) ; boutique AWESOME : 10 coupons → 10 éclats. Recette avancée : Éclat de charge synthétique (Encodeur quantique).

## ⚡ Générateurs d'énergie

| Générateur | Puissance | Combustible | Consommation |
|------------|-----------|-------------|--------------|
| Biomass Burner | 20 MW | Biomasse | Variable |
| Coal Generator | 75 MW | Charbon | 15 ore/min |
| Coal Generator | 75 MW | Coke | 12 ore/min |
| Fuel Generator | 150 MW | Carburant | 12 m³/min |
| Fuel Generator | 150 MW | Turbofuel | 4.5 m³/min |
| Nuclear Plant | 2500 MW | Uranium | 0.1 barre/min |
| Geothermal Plant | 200 MW | Eau | Illimité |

## ⛏️ Mineurs (Miners)

| Mineur | Débit (ore/min) | Énergie | Déblocage |
|--------|-----------------|---------|-----------|
| Miner Mk.1 | 60 | 5 MW | Tier 0 |
| Miner Mk.2 | 120 | 10 MW | Tier 3 |
| Miner Mk.3 | 240 | 20 MW | Tier 5 |

> Le débit réel dépend de la pureté du gisement : Impure (0.5x), Normal (1.0x), Pure (2.0x)

## 🔄 Recettes alternatives (Alternates)

Les recettes alternatives sont débloquées dans le **MAM** avec des **Hard Drives**.

### Exemples populaires

| Alternate | Recette normale | Recette alterne | Avantage |
|-----------|-----------------|-----------------|----------|
| Cast Screw | 1 Rod → 4 Screw | 5 Rod → 20 Screw | Moins de bâtiments |
| Stitched Iron Plate | 3 Ingot → 2 Plate | 4 Plate + 10 Wire → 9 Plate | Économie d'énergie |
| Steel Rotor | 5 Pipe + 5 Wire → 1 Rotor | 10 Pipe + 20 Wire → 2 Rotor | Ratio optimisé |
| Cast Pipe | 3 Ingot → 2 Pipe | 10 Ingot → 8 Pipe | Moins de bâtiments |

> Liste complète sur : https://satisfactory.wiki.gg/wiki/Alternate_recipes

## 📊 Ratios de base (exemples)

### Production de fer (Iron)
```
1 Miner Mk.1 (60 ore/min, pureté normale)
  → 1 Smelter (30 ingots/min)
    → 2 Constructor (30 rods/min OU 20 plates/min)
```

### Production de cuivre (Copper)
```
1 Miner Mk.1 (60 ore/min)
  → 1 Smelter (30 ingots/min)
    → 3 Constructor (15 cable/min OU 20 sheet/min)
```

### Production d'acier (Steel)
```
2 Miner fer (60 ore/min chacun) + 1 Miner charbon (60 ore/min)
  → 2 Foundry (30 steel ingots/min)
    → 2 Constructor (15 beams/min OU 20 pipes/min)
```

## 🔗 Ressources externes

- **Wiki officiel** : https://satisfactory.wiki.gg/
- **Base de données** : https://satisfactory-calculator.com/
- **Outils communautaires** : https://satisfactorytools.github.io/

## 📝 Notes

- Les données sont pour la version **1.0+** du jeu
- Les ratios peuvent varier avec les mises à jour
- Toujours vérifier sur le wiki pour les données à jour
- Pour des calculs précis, utiliser le skill `satisfactory-calculator`

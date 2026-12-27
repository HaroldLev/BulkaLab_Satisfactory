# Satisfactory — Données du jeu

> **Dernière mise à jour** : 2026-12-27
> **Assets et carte** : Satisfactory **1.2.5.3**

## Sources de vérité dans BulkaLab

Il existe actuellement **trois niveaux de données distincts** :

1. **Dataset des pages initiales**, dans `items.json`, `recipes.json` et `buildings.json` : **122 items, 157 recettes et 55 bâtiments**. Il alimente les onglets Items, Recettes, Bâtiments et les statistiques associées.
2. **Dataset du calculateur**, dans `production-data.json` : **169 items, 290 recettes dont 113 alternatives et 11 bâtiments**. Il est généré par `scripts/generate_production_data.py` depuis les Docs officielles 1.2.5.3 et alimente uniquement `#production`.
3. **Extraction Docs complète 1.2.5.3** : **872 recettes, 190 items, 546 bâtiments, 13 ressources, 546 catégories et 565 schematics**. Elle n’est pas encore fusionnée avec les pages initiales.

Les assets locaux contiennent **750 icônes optimisées**. Le matching actuel relie **107/122 items** et **53/55 bâtiments** ; les autres entrées utilisent volontairement un fallback à initiales. La carte contient **608 ressources, 118 disques durs, 106 somersloops et 1 242 slugs**.

Pour toute modification :

- utiliser le JSON correspondant à la page concernée, sans mélanger les identifiants ;
- ne pas présenter l’extraction Docs complète comme intégrée aux pages initiales ;
- utiliser `production-data.json` pour tout calcul effectué par `#production` ;
- vérifier la version du jeu avant de modifier une recette, une puissance ou un ratio ;
- consulter `docs/production-calculator.md` pour le solveur et `docs/game-assets.md` pour les assets.

## Aide-mémoire historique 1.0+

> **Source historique** : Wiki Satisfactory (https://satisfactory.wiki.gg/)

Les tableaux ci-dessous sont un aide-mémoire initial pour la version 1.0+, **pas une extraction exhaustive ni la source de vérité 1.2.5.3**. Vérifier les valeurs dans les JSON applicatifs ou les Docs officielles avant de les utiliser dans un calcul.

## 📦 Items de base (Tiers 0-1)

### Ressources brutes
| Item | Tier | Stack | Description |
|------|------|-------|-------------|
| Iron Ore | 0 | 100 | Minerai de fer brut |
| Copper Ore | 0 | 100 | Minerai de cuivre brut |
| Limestone | 0 | 100 | Calcaire brut |
| Coal | 0 | 100 | Charbon brut |
| Caterium Ore | 0 | 100 | Minerai de caterium |
| Raw Quartz | 0 | 100 | Quartz brut |
| Sulfur | 0 | 100 | Soufre brut |
| Bauxite | 0 | 100 | Bauxite brute |
| SAM | 0 | 100 | Matière SAM |
| Crude Oil | 0 | 100 | Pétrole brut (fluide) |
| Water | 0 | 100 | Eau (fluide) |
| Nitrogen Gas | 0 | 100 | Azote (fluide) |

### Items transformés (exemples)
| Item | Recette | Bâtiment |
|------|---------|----------|
| Iron Ingot | 1 Iron Ore → 1 Iron Ingot | Smelter |
| Copper Ingot | 1 Copper Ore → 1 Copper Ingot | Smelter |
| Cable | 2 Copper Ingot → 1 Cable | Constructor |
| Iron Rod | 1 Iron Ingot → 1 Iron Rod | Constructor |
| Iron Plate | 3 Iron Ingot → 2 Iron Plate | Constructor |
| Concrete | 3 Limestone → 1 Concrete | Constructor |
| Steel Ingot | 2 Iron Ore + 2 Coal → 1 Steel Ingot | Foundry |
| Steel Beam | 4 Steel Ingot → 1 Steel Beam | Constructor |
| Steel Pipe | 3 Steel Ingot → 2 Steel Pipe | Constructor |

## 🏭 Bâtiments de production

| Bâtiment | Tier | Énergie (MW) | Usage |
|----------|------|--------------|-------|
| Smelter | 0 | 4 | Fonte de minerais |
| Constructor | 0 | 4 | Assemblage simple |
| Assembler | 0 | 15 | Assemblage avancé |
| Manufacturer | 0 | 55 | Assemblage complexe |
| Foundry | 0 | 16 | Alliages (acier, aluminium) |
| Refinery | 0 | 30 | Raffinage du pétrole |
| Packager | 0 | 10 | Emballage de fluides |
| Blender | 0 | 75 | Mélange de fluides |
| Particle Accelerator | 0 | 500 | Accélération de particules |

## ⚡ Générateurs d'énergie

| Générateur | Tier | Puissance (MW) | Combustible |
|------------|------|----------------|-------------|
| Biomass Burner | 0 | 20 | Biomasse |
| Coal Generator | 0 | 75 | Charbon |
| Fuel Generator | 0 | 150 | Carburant |
| Nuclear Power Plant | 0 | 2500 | Barres d'uranium |

## 🔧 Outils et équipements

| Item | Description |
|------|-------------|
| Portable Miner | Mineur portable |
| Jetpack | Jetpack |
| Parachute | Parachute |
| Zipline | Tyrolienne |

## 📐 Ratios courants (à vérifier)

### Fer
- 1 Mineur (60 ore/min) → 1 Fonderie (30 lingots/min) → 2 Constructeurs (30 tiges/min)

### Cuivre
- 1 Mineur (60 ore/min) → 1 Fonderie (30 lingots/min) → 3 Constructeurs (15 câbles/min)

### Acier
- 2 Mineurs fer (60 ore/min) + 1 Mineur charbon (60 ore/min) → 2 Fonderies (30 lingots/min)

> ⚠️ **Note** : Ces ratios sont des exemples simplifiés. Utilisez le skill `satisfactory-calculator` pour des calculs précis.

## 🔄 Alternates (recettes alternatives)

Les recettes alternatives (Alternates) sont débloquées dans le MAM et permettent des ratios différents.
Exemples :
- **Cast Screw** : 5 Iron Rod → 20 Screw (au lieu de 1 Rod → 4 Screw)
- **Stitched Iron Plate** : 4 Iron Plate + 10 Wire → 9 Stitched Iron Plate
- **Steel Rotor** : 5 Steel Pipe + 5 Wire → 1 Steel Rotor

> Consultez le wiki pour la liste complète des alternates.

## Somersloops et éclats de charge (Docs officielles 1.2.5.3)

Source : propriétés des classes dans `CommunityResources/Docs` (`Desc_WAT1_C`, `Desc_CrystalShard_C`, bâtiments `Build_*`), utilisées par le calculateur via `src/lib/production/machines.ts` et les champs `somersloopSlots` / `somersloopBoost` / `powerExponent` / `boostPowerExponent` de `production-data.json`.

- **Somersloop** (`Desc_WAT1_C`, FR « Somersloop ») : shard `PST_ProductionBoost`, `mExtraProductionBoost = 1.0`, 106 exemplaires dans le monde (carte : 106 marqueurs). Inséré dans les slots de production d’un bâtiment, il multiplie la **sortie** du cycle **sans augmenter les ingrédients consommés** ; puissance × `boost^2` (`mProductionBoostPowerConsumptionExponent = 2.0`), jusqu’à ×4 slots remplis. Slots par bâtiment : Constructeur et Fonderie 1 (+100 %/SOM), Assembleuse / Fonderie avancée / Raffinerie / Convertisseur 2 (+50 %), Façonneuse / Mélangeur / Accélérateur de particules / Encodeur quantique 4 (+25 %) ; Conditionneur, mineurs, extracteurs, générateurs : 0 (`mCanChangeProductionBoost=False`). Règle lue dans les Docs : `mOverrideProductionShardSlotSize=False` → défaut 1 slot / boost 1.0 (slots remplis = sortie ×2 pour tous les bâtiments amplifiables).
- **Éclat de charge** (`Desc_CrystalShard_C`) : shard `PST_Overclock`, `mExtraPotential = 0.5` → +50 % de cadence max par éclat, 3 éclats max → 250 %. Recettes (Constructeur/Établi/Établi automatisé) : 1 électrolimace bleue (`Desc_Crystal_C`) → 1 éclat en 8 s, 1 jaune (`Desc_Crystal_mk2_C`) → 2 en 12 s, 1 violette (`Desc_Crystal_mk3_C`) → 5 en 24 s ; boutique AWESOME : 10 coupons → 10 éclats (`ResourceSink_SyntheticPowerShard_C`) ; recette avancée Éclat de charge synthétique (Encodeur quantique, `Recipe_SyntheticPowerShard_C`).
- **Puissance** : `base × (cadence/100)^1.321929 × boost^2` pour les bâtiments de production (`mPowerConsumptionExponent = 1.321929`, en vigueur depuis le patch 0.7.0.0 ; les générateurs scalent linéairement). Référence : Constructeur 4 MW → 13,43 MW à 250 %.

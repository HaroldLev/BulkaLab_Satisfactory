---
name: satisfactory-calculator
description: Outils et méthodes pour calculer les chaînes de production Satisfactory, les ratios, la consommation d'énergie et l'optimisation. À charger pour tout calcul de production, ratio de bâtiments, ou optimisation d'usine.
---

# Satisfactory Calculator

Méthodes et outils pour calculer les chaînes de production dans **Satisfactory**.

## Solveurs BulkaLab à utiliser en priorité

Pour toute modification du calculateur `#production`, lire `docs/production-calculator.md` et utiliser le dataset `src/data/production-data.json` : **169 items, 290 recettes dont 113 alternatives et 11 bâtiments**, issus des Docs officielles 1.2.5.3. Ne pas utiliser l’ancien `recipes.json` de 157 recettes pour ce module.

- `ProductionCalculator` dans `src/lib/production/solver.ts` gère les sorties multiples, les sous-produits, les recettes forcées, les sources externes, le verrouillage des recettes alternatives et l’optimisation automatique des recettes (recherche locale, critère bâtiments ou puissance) ;
- le simplexe minimise les bâtiments sous contraintes `production - consommation >= objectif` ; les Somersloops multiplient les coefficients de sortie (entrées par cycle inchangées) et la cadence divise les bâtiments par cycle ;
- réglages machine par recette (`machineSettings`) : Somersloops (slots/boost du bâtiment) et cadence 1–250 % (au-delà de 100 %, éclats de charge requis) — voir `src/lib/production/machines.ts` ;
- en mode Entrées, le facteur global est le minimum des ratios `disponibilité / besoin`, puis le graphe est recalculé ;
- les recettes par défaut privilégient le produit principal pour éviter les boucles involontaires ;
- les bâtiments variables affichent une puissance moyenne `constante + facteur / 2`, avec min/max ;
- `src/lib/production/storage.ts` persiste les productions sauvegardées (localStorage) et calcule les besoins amont des productions liées ;
- ne pas ajouter de dépendance sans demander l’autorisation explicite de l’utilisateur.

Vérifier avec `npm run test:production`, `npx tsc -b`, `npm run build` et le parcours navigateur affecté. Les tests couvrent Iron Plate, Plastic, le recyclé officiel, les sorties multiples, les entrées limitantes/excédentaires, le facteur zéro, les Somersloops, la cadence/éclats, le verrouillage des alternatives, l’optimisation auto et les résumés de bâtiments.

## 🧮 Calculs de base

### Formule de production

```
Production (items/min) = (60 / temps_recette) * quantité_produite * nombre_bâtiments * (clock/100)
```

### Formule de consommation

```
Consommation (items/min) = (60 / temps_recette) * quantité_requise * nombre_bâtiments * (clock/100)
```

### Exemple : Iron Rod
- Recette : 1 Iron Ingot → 1 Iron Rod en 2s
- 1 Constructor à 100% : (60/2) * 1 = **30 rods/min**
- Consomme : 30 iron ingots/min

## ⚡ Calculs d'énergie

### Consommation d'un bâtiment

```
Énergie (MW) = énergie_base * (clock/100)^1.321929 * boost^2
```

> Exposants Docs 1.2.5.3 : `mPowerConsumptionExponent = 1.321929` (= log2(2.5), en vigueur depuis le patch 0.7.0.0 — ne pas utiliser l’ancien 2.321928 ni 1.6) et `mProductionBoostPowerConsumptionExponent = 2.0` pour le boost Somersloop. `clock` = cadence en %, `boost` = multiplicateur de sortie des Somersloops (1 + nb × boost par slot).

### Exemples (sans Somersloop)

| Clock | Smelter (4 MW base) | Constructor (4 MW base) | Manufacturer (55 MW base) |
|-------|---------------------|-------------------------|---------------------------|
| 50% | 1.6 MW | 1.6 MW | 22 MW |
| 100% | 4 MW | 4 MW | 55 MW |
| 150% | 6.8 MW | 6.8 MW | 94 MW |
| 200% | 10 MW | 10 MW | 137.5 MW |
| 250% | 13.4 MW | 13.4 MW | 184.7 MW |

### Somersloops (production boost) et éclats de charge

- **Somersloop** (`Desc_WAT1_C`, shard `PST_ProductionBoost`, `mExtraProductionBoost = 1.0`) : inséré dans les slots de production d’un bâtiment, il multiplie la **sortie** du cycle sans augmenter les ingrédients consommés ; la puissance est multipliée par `boost^2` (jusqu’à ×4 slots remplis). 106 Somersloops dans le monde (ressource finie).
- Slots et boost par slot (Docs 1.2.5.3 ; règle : `mOverrideProductionShardSlotSize=False` → défaut 1 slot / boost 1.0 ; `mCanChangeProductionBoost=False` → 0 slot) :

| Bâtiment | Slots | Boost/SOM | Sortie max |
|----------|-------|-----------|------------|
| Constructeur, Fonderie | 1 | +100 % | ×2 |
| Assembleuse, Fonderie avancée, Raffinerie, Convertisseur | 2 | +50 % | ×2 |
| Façonneuse, Mélangeur, Accélérateur de particules, Encodeur quantique | 4 | +25 % | ×2 |
| Conditionneur, mineurs, extracteurs, générateurs | 0 | — | ×1 |

- **Éclat de charge** (`Desc_CrystalShard_C`, shard `PST_Overclock`, `mExtraPotential = 0.5`) : requis pour dépasser 100 % de cadence, +50 % de cadence max par éclat, 3 max → 250 %. Coût : 1 électrolimace bleue → 1 éclat, jaune → 2, violette → 5 (Constructeur/Établi), ou 10 coupons AWESOME → 10 éclats (boutique). Éclats requis par bâtiment = `ceil((cadence - 100) / 50)`.
- Dans le solveur BulkaLab : `machineSettings[recipeId] = { somersloops, clock }`, `shardsEnabled` plafonne la cadence à 100 % si désactivé ; les totaux SOM/éclats sont comptés sur les bâtiments arrondis à l’unité supérieure.

### Production d'énergie nécessaire

```
Nb générateurs = plafond(Consommation totale / Puissance générateur)
```

## 🔗 Calculs de chaînes de production

### Méthode : Resolution ascendante

1. **Définir l'objectif** : combien d'items finaux par minute ?
2. **Remonter la chaîne** : pour chaque recette, calculer les ingrédients nécessaires
3. **Compter les bâtiments** : diviser par la production d'un bâtiment à 100%
4. **Ajuster** : overclocker/underclocker pour des ratios exacts

### Exemple : 60 Iron Plates/min

```
Objectif : 60 Iron Plates/min

Recette : 3 Iron Ingot → 2 Iron Plate (6s)
Production par Constructor : (60/6) * 2 = 20 plates/min

Nb Constructors = 60 / 20 = 3 Constructors
Consommation : 3 * (60/6) * 3 = 90 Iron Ingots/min

Recette lingot : 1 Iron Ore → 1 Iron Ingot (2s)
Production par Smelter : (60/2) * 1 = 30 ingots/min

Nb Smelters = 90 / 30 = 3 Smelters
Consommation : 90 Iron Ore/min

Nb Miners = 90 / 60 = 1.5 → 2 Miners (un underclocké à 75%)
```

## 📊 Tableaux de ratios courants

### Fer (Iron)

| Produit | Recette | Bâtiments pour 60/min | Énergie |
|---------|---------|----------------------|---------|
| Iron Ingot | 1 Ore → 1 Ingot | 2 Smelter | 8 MW |
| Iron Rod | 1 Ingot → 1 Rod | 2 Constructor | 8 MW |
| Iron Plate | 3 Ingot → 2 Plate | 3 Constructor | 12 MW |
| Screw | 1 Rod → 4 Screw | 1 Constructor | 4 MW |

### Cuivre (Copper)

| Produit | Recette | Bâtiments pour 60/min | Énergie |
|---------|---------|----------------------|---------|
| Copper Ingot | 1 Ore → 1 Ingot | 2 Smelter | 8 MW |
| Cable | 2 Ingot → 1 Cable | 4 Constructor | 16 MW |
| Copper Sheet | 3 Ingot → 2 Sheet | 3 Constructor | 12 MW |
| Wire | 1 Ingot → 3 Wire | 1 Constructor | 4 MW |

### Acier (Steel)

| Produit | Recette | Bâtiments pour 60/min | Énergie |
|---------|---------|----------------------|---------|
| Steel Ingot | 2 Ore + 2 Coal → 1 Ingot | 4 Foundry | 64 MW |
| Steel Beam | 4 Ingot → 1 Beam | 4 Constructor | 16 MW |
| Steel Pipe | 3 Ingot → 2 Pipe | 3 Constructor | 12 MW |

## 🎛️ Optimisation par overclocking

### Quand overclocker ?
- Quand le ratio n'est pas entier (ex: 1.5 bâtiments)
- Pour économiser de l'espace
- Pour équilibrer une chaîne

### Quand underclocker ?
- Pour économiser de l'énergie (rendement énergétique meilleur < 100%)
- Pour des ratios précis

### Rendement énergétique

| Clock | Puissance par unité produite (vs 100 %) |
|-------|------------------------------------------|
| 50% | 0.80× (underclock plus efficace) |
| 100% | 1.00× (base) |
| 150% | 1.14× |
| 200% | 1.25× |
| 250% | 1.34× |

> Formule : `(clock/100)^1.321929 / (clock/100)` = `(clock/100)^0.321929`. **Règle d'or** : underclocker reste plus efficace énergétiquement ; côté Somersloops, la puissance par unité produite est multipliée par `boost`.

## 🔢 Outils de calcul

### Calculateur manuel (formules)

```typescript
// Production par bâtiment
function productionPerBuilding(
  recipeTime: number,      // secondes
  outputAmount: number,    // items produits
  clock: number = 100      // pourcentage
): number {
  return (60 / recipeTime) * outputAmount * (clock / 100);
}

// Nombre de bâtiments nécessaires
function buildingsNeeded(
  targetPerMin: number,
  recipeTime: number,
  outputAmount: number,
  clock: number = 100
): number {
  const perBuilding = productionPerBuilding(recipeTime, outputAmount, clock);
  return targetPerMin / perBuilding;
}

// Consommation d'énergie (Docs 1.2.5.3)
function powerConsumption(
  basePower: number,
  clock: number,        // pourcentage
  boost: number = 1     // multiplicateur de sortie Somersloop
): number {
  return basePower * Math.pow(clock / 100, 1.321929) * Math.pow(boost, 2);
}
```

### Résolution de chaînes complexes

Pour les chaînes avec boucles (ex: aluminium avec acide sulfurique recyclé) :
1. Identifier les boucles de rétroaction
2. Résoudre le système d'équations linéaires
3. Vérifier les ratios

## 📐 Exemples de chaînes complètes

### Chaîne : Reinforced Iron Plate (60/min)

```
Objectif : 60 Reinforced Iron Plates/min

Recette : 6 Iron Plate + 12 Screw → 1 RIP (12s)
Production/Assembler : (60/12) * 1 = 5 RIP/min
Nb Assemblers : 60/5 = 12 Assemblers

Besoins :
- Iron Plate : 12 * (60/12) * 6 = 360 plates/min
- Screw : 12 * (60/12) * 12 = 720 screws/min

--- Iron Plates (360/min) ---
Recette : 3 Ingot → 2 Plate (6s)
Production/Constructor : 20/min
Nb Constructors : 360/20 = 18
Consommation : 540 Iron Ingots/min

--- Screws (720/min) ---
Recette : 1 Rod → 4 Screw (6s)
Production/Constructor : 40/min
Nb Constructors : 720/40 = 18
Consommation : 180 Iron Rods/min

--- Iron Rods (180/min) ---
Recette : 1 Ingot → 1 Rod (2s)
Production/Constructor : 30/min
Nb Constructors : 180/30 = 6
Consommation : 180 Iron Ingots/min

--- Total Iron Ingots ---
540 + 180 = 720 ingots/min

--- Smelters ---
Production/Smelter : 30/min
Nb Smelters : 720/30 = 24
Consommation : 720 Iron Ore/min

--- Miners ---
Nb Miners Mk.1 : 720/60 = 12 Miners

--- Énergie totale ---
12 Assemblers * 15 MW = 180 MW
18+18+6 Constructors * 4 MW = 168 MW
24 Smelters * 4 MW = 96 MW
12 Miners * 5 MW = 60 MW
TOTAL : ~504 MW
```

## 🔗 Ressources

- **Satisfactory Calculator** : https://satisfactory-calculator.com/
- **Wiki - Overclocking** : https://satisfactory.wiki.gg/wiki/Overclocking
- **Wiki - Recipes** : https://satisfactory.wiki.gg/wiki/Recipes

## 📝 Notes

- Toujours vérifier les temps de recette sur le wiki (peuvent changer)
- Les calculs supposent des bâtiments à 100% sauf indication
- Pour les alternates, les ratios changent significantly

# Calculateur de production

> **Accès** : http://localhost:5173/#production
> **Données** : Docs officielles Satisfactory 1.2.5.3

## Fonctionnement utilisateur

L’onglet **Calculateur de production** génère un graphe à partir d’un ou plusieurs objectifs :

1. choisir un item et son débit dans **Item à produire**, puis **Ajouter la sortie** ;
2. répéter l’opération pour combiner plusieurs produits finaux ;
3. modifier le débit d’une sortie pour recalculer toute la chaîne ;
4. cliquer sur une carte du graphe pour changer la recette d’un intermédiaire, le déclarer **Source externe**, ou régler ses **Somersloops** et sa **cadence** ;
5. modifier la **Disponibilité** d’une entrée, ou la lier à une **production sauvegardée**, pour passer en mode **Entrées pilotent** ;
6. sauvegarder la configuration dans **Mes productions** et réutiliser ses sorties comme sources d’une autre production ;
7. consulter **Usines à construire** (bâtiments, MW, Somersloops, éclats), **Choix des recettes par item** et **Chaîne amont**.

Les cartes orange sont des recettes alternatives MAM, les cartes sombres des recettes standard, les entrées sont grises, les sorties vertes et les sous-produits excédentaires bleus. Les liens affichent les débits. Le graphe se zoome et se défile horizontalement, notamment sur mobile. Les cartes recette affichent des badges `SOM ×n`, `cadence %` et `⚡éclats` lorsqu’ils sont réglés.

## Deux modes de calcul

### Sorties pilotent

L’utilisateur fixe les débits finaux. Le solveur calcule :

- les recettes actives et leurs cycles par minute ;
- les bâtiments fractionnaires (avec cadence et Somersloops réglés par recette) ;
- les consommations et productions intermédiaires ;
- les ressources externes requises ;
- les sous-produits excédentaires ;
- la puissance électrique ;
- les résumés par bâtiment (usines à construire) et les totaux Somersloops/éclats.

### Entrées pilotent

Le solveur calcule d’abord les besoins de référence, puis pour chaque entrée externe :

```text
ratio = disponibilité utilisateur / besoin de référence
facteur global = minimum des ratios
```

Tous les objectifs sont multipliés par ce facteur et le graphe est recalculé. L’entrée au plus petit ratio est limitante ; les autres peuvent conserver un excédent. Une disponibilité à zéro produit un facteur zéro et arrête proprement la chaîne.

## Sauvegarde et chaînage des productions

Le panneau **Mes productions** persiste la configuration courante dans le `localStorage` du navigateur (clé `bulklab.satisfactory.productions.v1`, module `src/lib/production/storage.ts`) : sorties, recettes forcées, sources externes, disponibilités, liens, mode, réglages (alternatives, optimisation, éclats) et réglages machine par recette. À la sauvegarde, les **sorties nettes** (objectifs + sous-produits excédentaires) et les **besoins externes** du graphe sont capturés dans la fiche.

Dans le panneau **Entrées externes**, chaque entrée possède un sélecteur **Source** : saisie manuelle (disponibilité) ou production sauvegardée qui produit cet item. Le débit fourni = sortie sauvegardée × facteur ajustable, et le mode Entrées s’active. Le panneau **Chaîne amont** agrège récursivement les besoins externes des productions liées (avec leurs facteurs, cycles ignorés) pour connaître le total de ressources brutes de toute la chaîne.

## Recettes : verrouillage des alternatives et optimisation auto

- Le réglage **Alternatives débloquées** (persisté) déclare que toutes les recettes MAM sont débloquées. Désactivé, les 113 alternatives sont verrouillées (🔒, non sélectionnables) et exclues des recettes par défaut et des overrides.
- Le réglage **Optimisation auto** lance une recherche locale dans le solveur : pour chaque item interne (hors overrides manuels, qui gagnent toujours), chaque recette candidate est essayée et conservée si l’objectif s’améliore — critère **Minimiser les bâtiments** ou **Minimiser la puissance**. Les recettes de packaging non pertinentes sont exclues des candidates. Plafond : 2 passes, 120 évaluations, avec cache par configuration.
- Le panneau **Choix des recettes par item** liste les recettes de chaque item du graphe (★ alternatif, 🔒 verrouillé) ; une sélection manuelle pose un override et sort l’item de l’optimisation (bouton de retour auto).

## Usines à construire

Le panneau **Usines à construire** agrège les nœuds recette par type de bâtiment : nombre exact (fractionnaire), nombre **à construire** (somme des plafonds par recette), MW, Somersloops et éclats de charge. Les Somersloops et éclats sont des items physiques comptés sur les bâtiments arrondis à l’unité supérieure. Un avertissement s’affiche si le total de Somersloops dépasse les 106 présents dans le monde, et le **coût des éclats** est détaillé (électrolimaces bleues/jaunes/violettes au choix, ou packs de 10 coupons AWESOME).

## Somersloops et cadence (éclats de charge)

Réglages **par recette** (panneau Configuration, section Machine), stockés dans `machineSettings[recipeId] = { somersloops, clock }` et bornés par le bâtiment (`src/lib/production/machines.ts`) :

- **Somersloops** : 0 à `somersloopSlots` du bâtiment. Le boost de sortie vaut `1 + nb × somersloopBoost` (×2 max slots remplis). Mécanique Docs 1.2.5.3 : le boost multiplie les **sorties** du cycle **sans augmenter les ingrédients** ; la puissance est multipliée par `boost^2`.
- **Cadence** : 1 à 100 % libre ; jusqu’à 250 % si **Éclats de charge** est activé (sinon plafonnée à 100 %). Éclats requis par bâtiment = `ceil((cadence - 100) / 50)` (1 éclat → 150 %, 2 → 200 %, 3 → 250 %).
- **Puissance** par bâtiment = `base × (cadence/100)^1.321929 × boost^2` (exposants Docs : `powerExponent`, `boostPowerExponent` par bâtiment ; bâtiments à puissance variable : les moyennes/min/max de la recette sont multipliées par les mêmes facteurs).

Slots Somersloop par bâtiment (Docs 1.2.5.3 ; `mOverrideProductionShardSlotSize=False` → défaut 1 slot / boost 1.0 ; `mCanChangeProductionBoost=False` → 0) : Constructeur et Fonderie 1 slot (+100 %/SOM) ; Assembleuse, Fonderie avancée, Raffinerie, Convertisseur 2 slots (+50 %) ; Façonneuse, Mélangeur, Accélérateur de particules, Encodeur quantique 4 slots (+25 %) ; Conditionneur 0.

Dans le solveur, le boost multiplie les coefficients de **sortie** de la matrice d’équilibre (les entrées par cycle restent inchangées) et la cadence divise les bâtiments par cycle dans l’objectif. Conséquence : à objectif égal, un bâtiment boosté consomme moins d’ingrédients et moins de bâtiments amont, mais plus de MW.

## Solveurs et fichiers

| Fichier | Rôle |
|---|---|
| `src/lib/production/simplex.ts` | Simplexe deux phases, sans dépendance externe |
| `src/lib/production/solver.ts` | Sélection des recettes, équilibres, sous-produits, optimisation auto, Somersloops/cadence et mise à l’échelle |
| `src/lib/production/machines.ts` | Règles jeu Somersloops/éclats/cadence (constantes Docs 1.2.5.3) et helpers de calcul |
| `src/lib/production/storage.ts` | Productions sauvegardées (localStorage), réglages persistés, besoins amont des chaînes |
| `src/lib/production/types.ts` | Types du dataset, du graphe et des options |
| `src/lib/production/data.ts` | Index et instance partagée du calculateur |
| `src/components/production/ProductionGraph.tsx` | Graphe SVG/HTML, layout, liens, badges machine et zoom |
| `src/pages/ProductionPage.tsx` | Contrôles des sorties, entrées, recettes, machines, productions sauvegardées et panneaux de synthèse |
| `src/data/production-data.json` | Dataset officiel utilisé uniquement par ce calculateur |
| `scripts/generate_production_data.py` | Générateur reproductible du dataset |
| `scripts/test-production.mjs` | Tests chiffrés du solveur |

### Formulation linéaire

Pour chaque recette sélectionnée, la variable `x` représente ses cycles par minute. Pour chaque item interne :

```text
production totale - consommation totale >= objectif final
```

Les ressources externes n’ont pas de contrainte de production. L’objectif du simplexe minimise la somme des bâtiments (cycles × temps / 60 / vitesse / facteur de cadence). Avec des Somersloops, les coefficients de **sortie** sont multipliés par le boost (les entrées par cycle sont inchangées) : le solveur économise donc ingrédients et bâtiments amont, au prix de la puissance (`boost^2`). Les sous-produits peuvent satisfaire une demande ou apparaître comme excédent au lieu d’être recalculés inutilement.

Une recette est sélectionnée par item. L’utilisateur peut la remplacer manuellement (toujours prioritaire) ; avec l’**optimisation auto**, une recherche locale essaie les recettes candidates de chaque item et garde la meilleure selon le critère choisi (bâtiments ou puissance).

### Recettes par défaut

La priorité évite les boucles involontaires :

1. pénalité pour les recettes de packaging/unpackaging non pertinentes ;
2. produit principal plutôt que simple sous-produit ;
3. recette standard plutôt qu’alternative ;
4. moins d’ingrédients ;
5. meilleur débit de l’item recherché.

Les ressources natives sont externes par défaut. Les drops ou items sans recette sont également externes et signalés dans les avertissements.

## Données officielles

Le dataset courant contient **169 items, 290 recettes dont 113 alternatives et 11 bâtiments de production**. Les identifiants sont les classes Unreal officielles, par exemple `Desc_Plastic_C` et `Recipe_Alternate_Plastic_1_C`. Les bâtiments portent aussi `somersloopSlots`, `somersloopBoost`, `powerExponent` et `boostPowerExponent` extraits des Docs ; l’item Somersloop (`Desc_WAT1_C`) est inclus pour l’interface.

Le générateur lit seulement :

- `CommunityResources/Docs/en-US.json` ;
- `CommunityResources/Docs/fr.json` ;
- les icônes WebP déjà présentes dans `public/assets/`.

Commande de régénération, avec Python déjà installé :

```powershell
py scripts/generate_production_data.py
```

Arguments disponibles : `--docs-dir`, `--project-root` et `--output`. Aucun package Python tiers n’est requis et les fichiers du jeu ne sont jamais modifiés.

Conversions et contrôles effectués :

- fluides : amounts Docs divisés par 1000 pour obtenir des m³/min ;
- noms français et recettes MAM ;
- références items/bâtiments validées ;
- recette Plastic vérifiée à 3 pétrole → 2 plastique + 1 résidu ;
- recette Recycled Plastic 1.2.5.3 vérifiée à 6 caoutchouc + 6 carburant → 12 plastique ;
- slots/boost Somersloop et exposants de puissance lus depuis les propriétés Docs des bâtiments (`mProductionShardSlotSize`, `mProductionShardBoostMultiplier`, `mPowerConsumptionExponent`, `mProductionBoostPowerConsumptionExponent`, `mCanChangeProductionBoost`, `mOverrideProductionShardSlotSize`).

## Puissance

Les bâtiments classiques utilisent leur `mPowerConsumption`. Pour les bâtiments à puissance variable, le générateur conserve :

- `powerMin = constante` ;
- `powerMax = constante + facteur` ;
- `powerAverage = constante + facteur / 2`.

Exemple : le Convertisseur oscille de 100 à 400 MW, avec 250 MW en moyenne. Le total affiche « Puissance moyenne » lorsqu’au moins une recette variable est active. Avec cadence et Somersloops, ces valeurs sont multipliées par `(cadence/100)^powerExponent × boost^boostPowerExponent`.

## Limites actuelles

- bâtiments fractionnaires (ratios exacts) ; les totaux Somersloops/éclats utilisent les bâtiments arrondis à l’unité supérieure ;
- pas de dimensionnement des mineurs, pompes et extracteurs (ressources brutes = sources externes) ;
- l’optimisation auto est une recherche locale (2 passes, 120 évaluations max), pas une optimisation globale garantie ;
- le boost Somersloop est appliqué à toutes les sorties de la recette (y compris sous-produits) ;
- les productions sauvegardées vivent dans le `localStorage` du navigateur (pas de compte ni de partage cloud ; export/import non implémenté) ;
- les drops sans recette doivent rester des sources externes ;
- la cadence des générateurs n’est pas modélisée (ils scalent linéairement dans le jeu).

## Vérifications

```powershell
npm run test:production
npx tsc -b
npm run build
```

Les tests couvrent les calculs manuels Iron Plate et Plastic, les sorties multiples, la recette recyclée officielle, les sources externes, plusieurs entrées avec excédent, le facteur zéro, la puissance variable, les Somersloops (boost de sortie, clamp des slots, totaux physiques), la cadence et les éclats de charge (exposant 1.321929, plafonnement sans le toggle, comptage des éclats), le verrouillage des alternatives, l’optimisation auto (jamais pire, overrides manuels prioritaires, alternatives verrouillées respectées) et les résumés de bâtiments. Le parcours navigateur vérifie également les interactions desktop/mobile et l’absence d’erreurs console.

# Calculateur de production

> **Accès** : http://localhost:5173/#production
> **Données** : Docs officielles Satisfactory 1.2.5.3

## Fonctionnement utilisateur

L’onglet **Calculateur de production** génère un graphe à partir d’un ou plusieurs objectifs :

1. choisir un item et son débit dans **Item à produire**, puis **Ajouter la sortie** ;
2. répéter l’opération pour combiner plusieurs produits finaux ;
3. modifier le débit d’une sortie pour recalculer toute la chaîne ;
4. cliquer sur une carte du graphe pour changer la recette d’un intermédiaire ou le déclarer **Source externe** ;
5. modifier la **Disponibilité** d’une entrée pour passer en mode **Entrées pilotent**.

Les cartes orange sont des recettes alternatives MAM, les cartes sombres des recettes standard, les entrées sont grises, les sorties vertes et les sous-produits excédentaires bleus. Les liens affichent les débits. Le graphe se zoome et se défile horizontalement, notamment sur mobile.

## Deux modes de calcul

### Sorties pilotent

L’utilisateur fixe les débits finaux. Le solveur calcule :

- les recettes actives et leurs cycles par minute ;
- les bâtiments fractionnaires équivalents à 100 % ;
- les consommations et productions intermédiaires ;
- les ressources externes requises ;
- les sous-produits excédentaires ;
- la puissance électrique.

### Entrées pilotent

Le solveur calcule d’abord les besoins de référence, puis pour chaque entrée externe :

```text
ratio = disponibilité utilisateur / besoin de référence
facteur global = minimum des ratios
```

Tous les objectifs sont multipliés par ce facteur et le graphe est recalculé. L’entrée au plus petit ratio est limitante ; les autres peuvent conserver un excédent. Une disponibilité à zéro produit un facteur zéro et arrête proprement la chaîne.

## Solveurs et fichiers

| Fichier | Rôle |
|---|---|
| `src/lib/production/simplex.ts` | Simplexe deux phases, sans dépendance externe |
| `src/lib/production/solver.ts` | Sélection des recettes, équilibres, sous-produits et mise à l’échelle |
| `src/lib/production/types.ts` | Types du dataset, du graphe et des options |
| `src/lib/production/data.ts` | Index et instance partagée du calculateur |
| `src/components/production/ProductionGraph.tsx` | Graphe SVG/HTML, layout, liens et zoom |
| `src/pages/ProductionPage.tsx` | Contrôles des sorties, entrées et recettes |
| `src/data/production-data.json` | Dataset officiel utilisé uniquement par ce calculateur |
| `scripts/generate_production_data.py` | Générateur reproductible du dataset |
| `scripts/test-production.mjs` | Tests chiffrés du solveur |

### Formulation linéaire

Pour chaque recette sélectionnée, la variable `x` représente ses cycles par minute. Pour chaque item interne :

```text
production totale - consommation totale >= objectif final
```

Les ressources externes n’ont pas de contrainte de production. L’objectif du simplexe minimise la somme des bâtiments équivalents à 100 %. Les sous-produits peuvent donc satisfaire une demande ou apparaître comme excédent au lieu d’être recalculés inutilement.

Une recette est sélectionnée par item. L’utilisateur peut la remplacer manuellement ; le solveur ne cherche pas encore automatiquement la meilleure combinaison parmi toutes les alternatives.

### Recettes par défaut

La priorité évite les boucles involontaires :

1. pénalité pour les recettes de packaging/unpackaging non pertinentes ;
2. produit principal plutôt que simple sous-produit ;
3. recette standard plutôt qu’alternative ;
4. moins d’ingrédients ;
5. meilleur débit de l’item recherché.

Les ressources natives sont externes par défaut. Les drops ou items sans recette sont également externes et signalés dans les avertissements.

## Données officielles

Le dataset courant contient **168 items, 290 recettes dont 113 alternatives et 11 bâtiments de production**. Les identifiants sont les classes Unreal officielles, par exemple `Desc_Plastic_C` et `Recipe_Alternate_Plastic_1_C`.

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
- recette Recycled Plastic 1.2.5.3 vérifiée à 6 caoutchouc + 6 carburant → 12 plastique.

## Puissance

Les bâtiments classiques utilisent leur `mPowerConsumption`. Pour les bâtiments à puissance variable, le générateur conserve :

- `powerMin = constante` ;
- `powerMax = constante + facteur` ;
- `powerAverage = constante + facteur / 2`.

Exemple : le Convertisseur oscille de 100 à 400 MW, avec 250 MW en moyenne. Le total affiche « Puissance moyenne » lorsqu’au moins une recette variable est active.

## Limites actuelles

- bâtiments fractionnaires à 100 %, sans interface d’overclocking ;
- pas de dimensionnement des mineurs, pompes et extracteurs ;
- une recette choisie par item, pas d’optimisation globale des alternatives ;
- pas de sauvegarde des configurations ;
- les drops sans recette doivent rester des sources externes.

## Vérifications

```powershell
npm run test:production
npx tsc -b
npm run build
```

Les tests couvrent les calculs manuels Iron Plate et Plastic, les sorties multiples, la recette recyclée officielle, les sources externes, plusieurs entrées avec excédent, le facteur zéro et la puissance variable. Le parcours Playwright existant vérifie également les interactions desktop/mobile et l’absence d’erreurs console.

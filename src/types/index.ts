// ============================================================================
// BulkaLab Satisfactory — Types de données du jeu
// ============================================================================

export type ItemCategory =
  | 'raw'        // Ressources brutes (minerais, fluides bruts)
  | 'ingot'      // Lingots
  | 'component'  // Pièces détachées
  | 'fluid'      // Fluides (emballés ou non)
  | 'fuel'       // Combustibles
  | 'nuclear'    // Items nucléaires
  | 'equipment'  // Équipements
  | 'ammo'       // Munitions
  | 'misc'       // Divers

export type BuildingCategory =
  | 'production' // Bâtiments de production
  | 'power'      // Générateurs d'énergie
  | 'mining'     // Extraction
  | 'logistics'  // Transport
  | 'storage'    // Stockage
  | 'utility'    // Utilitaires

export interface Item {
  id: string
  name: string
  nameFr: string
  category: ItemCategory
  tier: number
  stackSize: number
  /** MW par unité si combustible (énergie produite) */
  energyValue?: number
  /** Description courte */
  description?: string
  /** S'il s'agit d'un fluide (se transporte en pipeline) */
  isFluid?: boolean
  /** Couleur pour l'UI (hex) */
  color?: string
  /** Icône extraite des fichiers du jeu */
  icon?: string
  /** Nom de classe Unreal officiel */
  className?: string
}

export interface RecipeIO {
  item: string // item id
  amount: number
}

export interface Recipe {
  id: string
  name: string
  nameFr: string
  /** Building id où la recette est fabriquée */
  building: string
  inputs: RecipeIO[]
  outputs: RecipeIO[]
  /** Temps de craft en secondes (à 100%) */
  time: number
  /** Recette alternative (MAM) */
  alternate: boolean
  /** Tier de déblocage */
  tier: number
}

export interface Building {
  id: string
  name: string
  nameFr: string
  category: BuildingCategory
  /** Consommation électrique de base en MW (négatif = produit de l'énergie) */
  power: number
  /** Nombre de ports d'entrée/sortie (items) */
  inputPorts?: number
  outputPorts?: number
  /** Accepte les fluides en pipeline */
  hasFluidPorts?: boolean
  tier: number
  description?: string
  /** Vitesse de craft multiplicateur (ex: 1 pour la plupart) */
  craftSpeed?: number
  /** Icône extraite des fichiers du jeu */
  icon?: string
  /** Nom de classe Unreal officiel */
  className?: string
}

export interface ResourceNode {
  id: string
  name: string
  nameFr: string
  /** Item extrait */
  item: string
  /** Multiplicateurs de pureté */
  purity: {
    impure: number
    normal: number
    pure: number
  }
  /** Type de node */
  type: 'deposit' | 'well' | 'geyser'
  /** Bâtiment requis pour extraire */
  extractor: string
}

export interface GeneratorFuel {
  building: string // building id
  fuel: string // item id
  /** MW produits par bâtiment */
  powerOutput: number
  /** Consommation en items/min (ou m³/min pour fluides) */
  consumptionPerMin: number
}

export type MapMarkerType = 'resource' | 'crash' | 'somersloop' | 'slug'

export interface MapMarker {
  id: string
  type: MapMarkerType
  className?: string
  name: string
  nameFr: string
  purity?: 'impure' | 'normal' | 'pure'
  tier?: string
  color?: string
  /** Position dans l'espace de la carte native 8192 × 8192 */
  x: number
  y: number
  /** Position monde en mètres [X, Y, Z] */
  world: [number, number, number]
  icon?: string
  core?: string
  metadata?: Record<string, unknown>
}

export interface MapData {
  meta: {
    gameVersion: string
    generatedAt: string
    mapSize: number
    tileSize: number
    counts: {
      resources: number
      crashSites: number
      somersloops: number
      slugs: number
    }
  }
  resources: MapMarker[]
  crashSites: MapMarker[]
  somersloops: MapMarker[]
  slugs: MapMarker[]
  perimeter: [number, number][]
}

// ============================================================================
// Helpers de calcul
// ============================================================================

/** Production par minute d'un bâtiment pour une recette */
export function productionPerMin(recipe: Recipe, clock = 100): number {
  const mainOutput = recipe.outputs[0]
  if (!mainOutput) return 0
  return (60 / recipe.time) * mainOutput.amount * (clock / 100)
}

/** Consommation d'énergie avec overclocking (exposant 1.321929, Docs 1.2.5.3) */
export function powerWithClock(basePower: number, clock: number): number {
  return basePower * Math.pow(clock / 100, 1.321929)
}

/** Nombre de bâtiments nécessaires pour un objectif de production */
export function buildingsNeeded(
  recipe: Recipe,
  targetPerMin: number,
  clock = 100,
): number {
  const perBuilding = productionPerMin(recipe, clock)
  if (perBuilding === 0) return 0
  return targetPerMin / perBuilding
}

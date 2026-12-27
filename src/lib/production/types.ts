export interface ProductionIO {
  item: string
  amount: number
}

export interface ProductionItem {
  id: string
  className: string
  name: string
  nameFr: string
  category: string
  tier: number
  stackSize: number
  isFluid?: boolean
  color?: string
  icon?: string
  energyValue?: number
}

export interface ProductionBuilding {
  id: string
  className: string
  name: string
  nameFr: string
  power: number
  craftSpeed: number
  icon?: string
  variablePower?: boolean
  powerMin?: number
  powerMax?: number
  /** Somersloop (production boost) slots, from Docs mProductionShardSlotSize. */
  somersloopSlots?: number
  /** Output boost added by each Somersloop (item boost x building multiplier). */
  somersloopBoost?: number
  /** Power draw exponent for the clock speed (Docs mPowerConsumptionExponent). */
  powerExponent?: number
  /** Power draw exponent for the production boost (Docs mProductionBoostPowerConsumptionExponent). */
  boostPowerExponent?: number
}

export interface ProductionRecipe {
  id: string
  name: string
  nameFr: string
  building: string
  buildingOptions: string[]
  inputs: ProductionIO[]
  outputs: ProductionIO[]
  time: number
  alternate: boolean
  tier: number
  variablePower?: boolean
  powerMin?: number
  powerMax?: number
  powerAverage?: number
}

export interface ProductionData {
  meta: {
    gameVersion: string
    generatedAt: string
    source: string
    counts: {
      items: number
      recipes: number
      alternateRecipes: number
      buildings: number
    }
    skippedIncomplete: number
    missingItemIcons: number
    missingBuildingIcons: number
  }
  rawResources: string[]
  items: ProductionItem[]
  recipes: ProductionRecipe[]
  buildings: ProductionBuilding[]
}

export type ProductionMode = 'outputs' | 'inputs'

export interface OutputTarget {
  item: string
  rate: number
}

export type OptimizationCriterion = 'buildings' | 'power'

/** Per-recipe machine settings: Somersloops inserted and clock speed (%). */
export interface NodeMachineSettings {
  somersloops: number
  clock: number
}

export interface ProductionOptions {
  targets: OutputTarget[]
  recipeOverrides?: Record<string, string>
  externalOverrides?: Record<string, boolean>
  mode?: ProductionMode
  inputSupplies?: Record<string, number>
  /** When false, alternate (MAM) recipes are locked out of selection. */
  alternatesUnlocked?: boolean
  /** When true, the solver searches the best recipe per item. */
  optimizeRecipes?: boolean
  optimizationCriterion?: OptimizationCriterion
  /** When false, clock speed is capped at 100% (no overclock shards). */
  shardsEnabled?: boolean
  /** Machine settings keyed by recipe id. */
  machineSettings?: Record<string, NodeMachineSettings>
}

export interface RecipeProductionNode {
  id: string
  kind: 'recipe'
  recipeId: string
  primaryItem: string
  cyclesPerMin: number
  buildingCount: number
  powerAverage: number
  powerMin: number
  powerMax: number
  /** Somersloops inserted per building. */
  somersloops: number
  /** Clock speed (%) per building. */
  clock: number
  /** Output multiplier from Somersloops (1 + somersloops x per-slot boost). */
  outputBoost: number
  /** Overclock shards (éclats de charge) required per building. */
  shardsPerBuilding: number
}

export type ItemNodeRole = 'input' | 'output' | 'intermediate' | 'byproduct'

export interface ItemProductionNode {
  id: string
  kind: 'item'
  itemId: string
  role: ItemNodeRole
  rate: number
  external: boolean
  targetRate: number
  surplusRate: number
  supply?: number
}

export type ProductionNode = RecipeProductionNode | ItemProductionNode

export interface ProductionEdge {
  id: string
  source: string
  target: string
  item: string
  rate: number
  kind: 'input' | 'output'
}

export interface ItemBalance {
  itemId: string
  produced: number
  consumed: number
  target: number
  surplus: number
  externalRequired: number
}

export interface ExternalInput {
  item: string
  required: number
  supply: number
  balance: number
}

export interface BuildingSummary {
  buildingId: string
  recipeIds: string[]
  /** Fractional equivalent at the configured clock/boost. */
  count: number
  /** Whole machines to construct (sum of per-recipe ceilings). */
  roundedCount: number
  powerAverage: number
  powerMin: number
  powerMax: number
  /** Somersloops required (on rounded building counts). */
  somersloops: number
  /** Overclock shards required (on rounded building counts). */
  shards: number
}

export interface ProductionGraph {
  nodes: ProductionNode[]
  edges: ProductionEdge[]
  balances: Record<string, ItemBalance>
  targets: OutputTarget[]
  externalInputs: ExternalInput[]
  selectedRecipes: Record<string, string>
  externalItems: string[]
  buildingSummaries: BuildingSummary[]
  totals: {
    buildings: number
    powerAverage: number
    powerMin: number
    powerMax: number
    recipes: number
    somersloops: number
    shards: number
  }
  warnings: string[]
  error?: string
  mode: ProductionMode
  scale: number
  referenceTargets?: OutputTarget[]
}

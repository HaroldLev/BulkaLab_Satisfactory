import type { NodeMachineSettings, OptimizationCriterion, OutputTarget, ProductionMode } from './types'

/**
 * Local persistence (browser localStorage) for saved productions and for the
 * calculator settings. A saved production stores its full configuration plus
 * the net output rates and external needs captured at save time, so another
 * production can use its outputs as input sources ("chaînage").
 */

export interface InputLink {
  productionId: string
  factor: number
}

export interface SavedProductionOptions {
  targets: OutputTarget[]
  recipeOverrides: Record<string, string>
  externalOverrides: Record<string, boolean>
  inputSupplies: Record<string, number>
  inputLinks: Record<string, InputLink>
  mode: ProductionMode
  alternatesUnlocked: boolean
  optimizeRecipes: boolean
  optimizationCriterion: OptimizationCriterion
  shardsEnabled: boolean
  machineSettings: Record<string, NodeMachineSettings>
}

export interface SavedProduction {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  options: SavedProductionOptions
  /** Net output rates (final targets + surplus) captured at save time. */
  outputs: Record<string, number>
  /** External resource needs captured at save time. */
  externalInputs: { item: string; required: number }[]
}

export interface ProductionSettings {
  alternatesUnlocked: boolean
  optimizeRecipes: boolean
  optimizationCriterion: OptimizationCriterion
  shardsEnabled: boolean
}

const PRODUCTIONS_KEY = 'bulklab.satisfactory.productions.v1'
const SETTINGS_KEY = 'bulklab.satisfactory.production-settings.v1'

function storageAvailable(): boolean {
  try {
    return typeof localStorage !== 'undefined'
  } catch {
    return false
  }
}

export function loadProductions(): SavedProduction[] {
  if (!storageAvailable()) return []
  try {
    const raw = localStorage.getItem(PRODUCTIONS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is SavedProduction =>
        Boolean(entry) &&
        typeof (entry as SavedProduction).id === 'string' &&
        typeof (entry as SavedProduction).name === 'string' &&
        Boolean((entry as SavedProduction).options),
    )
  } catch {
    return []
  }
}

export function persistProductions(productions: SavedProduction[]): void {
  if (!storageAvailable()) return
  try {
    localStorage.setItem(PRODUCTIONS_KEY, JSON.stringify(productions))
  } catch {
    // Quota exceeded: keep the in-memory list, ignore the write failure.
  }
}

export function upsertProduction(record: SavedProduction): SavedProduction[] {
  const list = loadProductions()
  const index = list.findIndex((entry) => entry.id === record.id)
  if (index >= 0) list[index] = record
  else list.push(record)
  persistProductions(list)
  return list
}

export function deleteProduction(id: string): SavedProduction[] {
  const list = loadProductions().filter((entry) => entry.id !== id)
  persistProductions(list)
  return list
}

export function loadSettings(): Partial<ProductionSettings> {
  if (!storageAvailable()) return {}
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    return typeof parsed === 'object' && parsed !== null ? (parsed as Partial<ProductionSettings>) : {}
  } catch {
    return {}
  }
}

export function persistSettings(settings: ProductionSettings): void {
  if (!storageAvailable()) return
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Ignore write failures.
  }
}

export function createProductionId(): string {
  return `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Output rate of a saved production for an item (0 when the item is absent). */
export function savedOutputRate(production: SavedProduction | undefined, item: string): number {
  return production?.outputs[item] ?? 0
}

export interface UpstreamNeed {
  item: string
  rate: number
  sources: string[]
}

/**
 * Aggregates the external needs of the saved productions linked as input
 * sources, recursively (a linked production may itself link other saved
 * productions). The visited set breaks cycles; each link path is counted
 * with its own factor.
 */
export function computeUpstreamNeeds(
  productions: SavedProduction[],
  links: Record<string, InputLink>,
  depth = 0,
  visited: Set<string> = new Set(),
  factor = 1,
): UpstreamNeed[] {
  const needs = new Map<string, UpstreamNeed>()
  if (depth > 5) return []
  for (const link of Object.values(links)) {
    if (visited.has(link.productionId)) continue
    const production = productions.find((entry) => entry.id === link.productionId)
    if (!production) continue
    const linkFactor = factor * (Number.isFinite(link.factor) ? link.factor : 1)
    visited.add(link.productionId)
    for (const input of production.externalInputs ?? []) {
      const existing = needs.get(input.item) ?? { item: input.item, rate: 0, sources: [] }
      existing.rate += input.required * linkFactor
      if (!existing.sources.includes(production.name)) existing.sources.push(production.name)
      needs.set(input.item, existing)
    }
    for (const nested of computeUpstreamNeeds(productions, production.options?.inputLinks ?? {}, depth + 1, visited, linkFactor)) {
      const existing = needs.get(nested.item) ?? { item: nested.item, rate: 0, sources: [] }
      existing.rate += nested.rate
      for (const source of nested.sources) {
        if (!existing.sources.includes(source)) existing.sources.push(source)
      }
      needs.set(nested.item, existing)
    }
    visited.delete(link.productionId)
  }
  return [...needs.values()].sort((a, b) => b.rate - a.rate)
}

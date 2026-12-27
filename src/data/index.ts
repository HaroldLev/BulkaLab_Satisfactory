import itemsJson from './items.json'
import recipesJson from './recipes.json'
import buildingsJson from './buildings.json'
import resourcesJson from './resources.json'
import generatorFuelsJson from './generator-fuels.json'
import type { Item, Recipe, Building, ResourceNode, GeneratorFuel } from '../types'

export const items = itemsJson as Item[]
export const recipes = recipesJson as Recipe[]
export const buildings = buildingsJson as Building[]
export const resources = resourcesJson as ResourceNode[]
export const generatorFuels = generatorFuelsJson as GeneratorFuel[]

// Index par id pour accès rapide
export const itemsById = new Map(items.map((i) => [i.id, i]))
export const recipesById = new Map(recipes.map((r) => [r.id, r]))
export const buildingsById = new Map(buildings.map((b) => [b.id, b]))

export function getItem(id: string): Item | undefined {
  return itemsById.get(id)
}

export function getItemName(id: string): string {
  return itemsById.get(id)?.nameFr ?? itemsById.get(id)?.name ?? id
}

export function getBuilding(id: string): Building | undefined {
  return buildingsById.get(id)
}

/** Recettes qui produisent un item donné */
export function recipesProducing(itemId: string): Recipe[] {
  return recipes.filter((r) => r.outputs.some((o) => o.item === itemId))
}

/** Recettes qui consomment un item donné */
export function recipesConsuming(itemId: string): Recipe[] {
  return recipes.filter((r) => r.inputs.some((i) => i.item === itemId))
}

/** Recettes fabriquées dans un bâtiment donné */
export function recipesForBuilding(buildingId: string): Recipe[] {
  return recipes.filter((r) => r.building === buildingId)
}

export const stats = {
  items: items.length,
  recipes: recipes.length,
  recipesAlternate: recipes.filter((r) => r.alternate).length,
  buildings: buildings.length,
  resources: resources.length,
}

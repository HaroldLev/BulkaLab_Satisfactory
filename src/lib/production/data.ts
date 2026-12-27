import productionDataJson from '../../data/production-data.json'
import { ProductionCalculator } from './solver'
import type { ProductionData } from './types'

export const productionData = productionDataJson as ProductionData
export const productionCalculator = new ProductionCalculator(productionData)
export const productionItemsById = new Map(productionData.items.map((item) => [item.id, item]))
export const productionRecipesById = new Map(productionData.recipes.map((recipe) => [recipe.id, recipe]))
export const productionBuildingsById = new Map(productionData.buildings.map((building) => [building.id, building]))

export const producibleItems = productionData.items
  .filter((item) => productionCalculator.recipesForItem(item.id).length > 0)
  .sort((a, b) => a.nameFr.localeCompare(b.nameFr, 'fr'))

export const allProductionItems = [...productionData.items]
  .sort((a, b) => a.nameFr.localeCompare(b.nameFr, 'fr'))

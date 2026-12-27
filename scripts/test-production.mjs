import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const server = await createServer({
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true },
})

const approx = (actual, expected, label, tolerance = 1e-5) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, got ${actual}`)
}

try {
  const { ProductionCalculator } = await server.ssrLoadModule('/src/lib/production/solver.ts')
  const data = JSON.parse(readFileSync(new URL('../src/data/production-data.json', import.meta.url), 'utf8'))
  for (const entry of [...data.items, ...data.buildings]) {
    if (entry.icon) assert.ok(entry.icon.startsWith('/assets/'), `Invalid public asset path for ${entry.id}: ${entry.icon}`)
  }
  const calculator = new ProductionCalculator(data)
  const recipeNode = (graph, recipeId) => graph.nodes.find((node) => node.kind === 'recipe' && node.recipeId === recipeId)
  const external = (graph, item) => graph.externalInputs.find((input) => input.item === item)
  const results = {}

  // Hand calculation: 60 plates/min = 3 Constructors; 90 ingots/min =
  // 3 Smelters; 90 iron ore/min external.
  let graph = calculator.calculate({ targets: [{ item: 'Desc_IronPlate_C', rate: 60 }] })
  assert.equal(graph.error, undefined)
  const ironPlateRecipe = calculator.defaultRecipe('Desc_IronPlate_C').id
  const ironIngotRecipe = calculator.defaultRecipe('Desc_IronIngot_C').id
  approx(recipeNode(graph, ironPlateRecipe).buildingCount, 3, 'Iron plate constructors')
  approx(recipeNode(graph, ironIngotRecipe).buildingCount, 3, 'Iron ingot smelters')
  approx(external(graph, 'Desc_OreIron_C').required, 90, 'Iron ore input')
  results.ironPlate = { buildings: graph.totals.buildings, ore: external(graph, 'Desc_OreIron_C').required }

  // Hand calculation: 20 plastic/min = 1 Refinery, 30 crude oil/min,
  // 30 MW and 10 heavy oil residue/min surplus.
  graph = calculator.calculate({ targets: [{ item: 'Desc_Plastic_C', rate: 20 }] })
  assert.equal(graph.error, undefined)
  assert.equal(calculator.defaultRecipe('Desc_Plastic_C').id, 'Recipe_Plastic_C')
  approx(recipeNode(graph, 'Recipe_Plastic_C').buildingCount, 1, 'Plastic refineries')
  approx(recipeNode(graph, 'Recipe_Plastic_C').powerAverage, 30, 'Plastic power')
  approx(external(graph, 'Desc_LiquidOil_C').required, 30, 'Crude oil input')
  approx(graph.balances.Desc_HeavyOilResidue_C.surplus, 10, 'Heavy oil residue surplus')
  results.plastic = { buildings: graph.totals.buildings, oil: external(graph, 'Desc_LiquidOil_C').required }

  // Two outputs share the same external resource and aggregate buildings.
  graph = calculator.calculate({
    targets: [
      { item: 'Desc_Plastic_C', rate: 20 },
      { item: 'Desc_Rubber_C', rate: 20 },
    ],
  })
  approx(graph.totals.buildings, 2, 'Plastic + rubber refineries')
  approx(external(graph, 'Desc_LiquidOil_C').required, 60, 'Shared crude oil input')
  results.multipleOutputs = { buildings: graph.totals.buildings, oil: external(graph, 'Desc_LiquidOil_C').required }

  // Official 1.2.5.3 recipe: 6 rubber + 6 fuel -> 12 plastic in 12 s.
  // 60 plastic/min therefore needs 1 recycled-plastic Refinery,
  // 1.5 standard-rubber Refineries and 0.75 standard-fuel Refinery.
  graph = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 60 }],
    recipeOverrides: { Desc_Plastic_C: 'Recipe_Alternate_Plastic_1_C' },
  })
  assert.equal(graph.error, undefined)
  approx(recipeNode(graph, 'Recipe_Alternate_Plastic_1_C').buildingCount, 1, 'Recycled plastic refineries')
  approx(recipeNode(graph, calculator.defaultRecipe('Desc_Rubber_C').id).buildingCount, 1.5, 'Rubber refineries')
  approx(recipeNode(graph, calculator.defaultRecipe('Desc_LiquidFuel_C').id).buildingCount, 0.75, 'Fuel refineries')
  approx(external(graph, 'Desc_LiquidOil_C').required, 90, 'Recycled plastic crude oil')
  results.recycledPlastic = { buildings: graph.totals.buildings, oil: external(graph, 'Desc_LiquidOil_C').required }

  // Input-driven mode: 15 crude oil/min instead of the required 30 scales
  // the complete plastic chain by 0.5.
  graph = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 20 }],
    mode: 'inputs',
    inputSupplies: { Desc_LiquidOil_C: 15 },
  })
  approx(graph.scale, 0.5, 'Input scale')
  approx(graph.targets[0].rate, 10, 'Scaled plastic output')
  approx(recipeNode(graph, 'Recipe_Plastic_C').buildingCount, 0.5, 'Scaled refineries')
  approx(external(graph, 'Desc_LiquidOil_C').required, 15, 'Scaled crude oil requirement')
  approx(external(graph, 'Desc_LiquidOil_C').supply, 15, 'Crude oil supply')
  results.inputScaling = { scale: graph.scale, output: graph.targets[0].rate }

  // Declaring an intermediate as external removes its upstream chain.
  graph = calculator.calculate({
    targets: [{ item: 'Desc_IronPlate_C', rate: 60 }],
    externalOverrides: { Desc_IronIngot_C: true },
  })
  approx(external(graph, 'Desc_IronIngot_C').required, 90, 'External iron ingots')
  assert.equal(external(graph, 'Desc_OreIron_C'), undefined)
  assert.equal(recipeNode(graph, ironIngotRecipe), undefined)
  results.externalOverride = { ingots: external(graph, 'Desc_IronIngot_C').required }

  // Two external inputs: fuel limits the chain at 50%, while crude oil
  // remains available in excess after the whole graph is scaled.
  graph = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 60 }],
    recipeOverrides: { Desc_Plastic_C: 'Recipe_Alternate_Plastic_1_C' },
    externalOverrides: { Desc_LiquidFuel_C: true },
    mode: 'inputs',
    inputSupplies: { Desc_LiquidOil_C: 45, Desc_LiquidFuel_C: 15 },
  })
  approx(graph.scale, 0.5, 'Multiple input scale')
  approx(graph.targets[0].rate, 30, 'Multiple input scaled output')
  approx(external(graph, 'Desc_LiquidFuel_C').required, 15, 'Limiting fuel requirement')
  approx(external(graph, 'Desc_LiquidFuel_C').balance, 0, 'Limiting fuel balance')
  approx(external(graph, 'Desc_LiquidOil_C').required, 22.5, 'Scaled crude oil requirement')
  approx(external(graph, 'Desc_LiquidOil_C').balance, 22.5, 'Excess crude oil balance')
  results.multipleInputs = { scale: graph.scale, excessOil: external(graph, 'Desc_LiquidOil_C').balance }

  graph = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 20 }],
    mode: 'inputs',
    inputSupplies: { Desc_LiquidOil_C: 0 },
  })
  approx(graph.scale, 0, 'Zero input scale')
  approx(graph.targets[0].rate, 0, 'Zero input output')
  approx(graph.totals.buildings, 0, 'Zero input buildings')
  approx(external(graph, 'Desc_LiquidOil_C').required, 0, 'Zero input requirement')
  results.zeroInput = { scale: graph.scale, output: graph.targets[0].rate }

  const variableRecipe = data.recipes.find((recipe) => recipe.id === 'Recipe_TimeCrystal_C')
  approx(variableRecipe.powerMin, 100, 'Converter minimum power')
  approx(variableRecipe.powerMax, 400, 'Converter maximum power')
  approx(variableRecipe.powerAverage, 250, 'Converter average power')

  console.log(JSON.stringify({ status: 'OK', results }, null, 2))
} finally {
  await server.close()
}

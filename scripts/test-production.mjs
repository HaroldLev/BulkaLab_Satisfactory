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

  // --- Somersloops (production boost, Docs 1.2.5.3) ---
  // Constructor: 1 slot, +100% output per Somersloop. The boost multiplies
  // outputs only: 60 plates/min with 1 Somersloop on the plate recipe needs
  // 15 cycles/min (4 plates per cycle) -> 1.5 Constructors, 45 ingots/min
  // (inputs unchanged per cycle), 1.5 Smelters, 45 ore/min.
  graph = calculator.calculate({
    targets: [{ item: 'Desc_IronPlate_C', rate: 60 }],
    machineSettings: { [ironPlateRecipe]: { somersloops: 1, clock: 100 } },
  })
  assert.equal(graph.error, undefined)
  const boostedPlate = recipeNode(graph, ironPlateRecipe)
  approx(boostedPlate.buildingCount, 1.5, 'Boosted plate constructors')
  approx(boostedPlate.outputBoost, 2, 'Plate output boost')
  approx(boostedPlate.somersloops, 1, 'Plate somersloops')
  approx(boostedPlate.powerAverage, 24, 'Boosted plate power (1.5 x 4 MW x 2^2)')
  approx(recipeNode(graph, ironIngotRecipe).buildingCount, 1.5, 'Boosted ingot smelters')
  approx(external(graph, 'Desc_OreIron_C').required, 45, 'Boosted iron ore input')
  approx(graph.totals.somersloops, 2, 'Physical somersloops (ceil(1.5) x 1)')
  results.somersloop = { buildings: graph.totals.buildings, ore: external(graph, 'Desc_OreIron_C').required }

  // Somersloop count is clamped to the building slots (Smelter: 1 slot).
  graph = calculator.calculate({
    targets: [{ item: 'Desc_IronPlate_C', rate: 60 }],
    machineSettings: { [ironIngotRecipe]: { somersloops: 5, clock: 100 } },
  })
  approx(recipeNode(graph, ironIngotRecipe).somersloops, 1, 'Smelter somersloops clamped to 1 slot')
  approx(recipeNode(graph, ironIngotRecipe).outputBoost, 2, 'Smelter boost with 1 somersloop')

  // --- Clock speed and overclock shards (éclats de charge) ---
  const machines = await server.ssrLoadModule('/src/lib/production/machines.ts')
  assert.equal(machines.shardsForClock(100, true), 0, 'No shard at 100%')
  assert.equal(machines.shardsForClock(120, true), 1, 'One shard at 120%')
  assert.equal(machines.shardsForClock(150, true), 1, 'One shard at 150%')
  assert.equal(machines.shardsForClock(200, true), 2, 'Two shards at 200%')
  assert.equal(machines.shardsForClock(250, true), 3, 'Three shards at 250%')
  assert.equal(machines.shardsForClock(250, false), 0, 'No shard without the toggle')
  assert.equal(machines.clampClock(250, false), 100, 'Clock capped without the toggle')
  approx(machines.powerMultiplier(250, 1, { powerExponent: 1.321929, boostPowerExponent: 2 }), Math.pow(2.5, 1.321929), 'Clock power multiplier')
  approx(machines.powerMultiplier(100, 2, { powerExponent: 1.321929, boostPowerExponent: 2 }), 4, 'Boost power multiplier')

  // Ingot recipe at 250% with shards enabled: 90 cycles/min ->
  // 90 x 2/60/2.5 = 1.2 Smelters, 4 MW x 2.5^1.321929 per building, 3 shards each.
  graph = calculator.calculate({
    targets: [{ item: 'Desc_IronPlate_C', rate: 60 }],
    shardsEnabled: true,
    machineSettings: { [ironIngotRecipe]: { somersloops: 0, clock: 250 } },
  })
  assert.equal(graph.error, undefined)
  const clockedSmelter = recipeNode(graph, ironIngotRecipe)
  approx(clockedSmelter.buildingCount, 1.2, 'Clocked smelters')
  approx(clockedSmelter.clock, 250, 'Clocked smelter clock')
  approx(clockedSmelter.shardsPerBuilding, 3, 'Shards per building at 250%')
  approx(clockedSmelter.powerAverage, 1.2 * 4 * Math.pow(2.5, 1.321929), 'Clocked smelter power')
  approx(graph.totals.shards, 6, 'Physical shards (ceil(1.2) x 3)')
  results.clock = { buildings: clockedSmelter.buildingCount, shards: graph.totals.shards }

  // Without the shard toggle the same settings are capped at 100%.
  graph = calculator.calculate({
    targets: [{ item: 'Desc_IronPlate_C', rate: 60 }],
    shardsEnabled: false,
    machineSettings: { [ironIngotRecipe]: { somersloops: 0, clock: 250 } },
  })
  approx(recipeNode(graph, ironIngotRecipe).clock, 100, 'Clock capped without shards')
  approx(recipeNode(graph, ironIngotRecipe).buildingCount, 3, 'Unclocked smelters')
  approx(graph.totals.shards, 0, 'No shards without toggle')

  // --- Alternate recipes locking ---
  const plasticAlternates = calculator.recipesForItem('Desc_Plastic_C', true).filter((recipe) => recipe.alternate)
  assert.ok(plasticAlternates.length > 0, 'Plastic has alternate recipes')
  const lockedPlastic = calculator.recipesForItem('Desc_Plastic_C', false)
  assert.ok(lockedPlastic.length > 0, 'Locked list keeps standard recipes')
  assert.ok(lockedPlastic.every((recipe) => !recipe.alternate), 'Locked list excludes alternates')
  graph = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 20 }],
    recipeOverrides: { Desc_Plastic_C: 'Recipe_Alternate_Plastic_1_C' },
    alternatesUnlocked: false,
  })
  assert.equal(graph.error, undefined)
  assert.notEqual(graph.selectedRecipes.Desc_Plastic_C, 'Recipe_Alternate_Plastic_1_C', 'Locked alternate override ignored')
  assert.ok(graph.warnings.some((warning) => warning.includes('verrouillée')), 'Locked alternate warning')
  graph = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 20 }],
    recipeOverrides: { Desc_Plastic_C: 'Recipe_Alternate_Plastic_1_C' },
    alternatesUnlocked: true,
  })
  assert.equal(graph.selectedRecipes.Desc_Plastic_C, 'Recipe_Alternate_Plastic_1_C', 'Unlocked alternate override applied')
  results.alternateLock = { alternates: plasticAlternates.length, locked: lockedPlastic.length }

  // --- Automatic recipe optimization ---
  const baseGraph = calculator.calculate({ targets: [{ item: 'Desc_Plastic_C', rate: 20 }] })
  const optimizedGraph = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 20 }],
    optimizeRecipes: true,
    optimizationCriterion: 'buildings',
  })
  assert.equal(optimizedGraph.error, undefined)
  assert.ok(optimizedGraph.totals.buildings <= baseGraph.totals.buildings + 1e-6, 'Optimization never worsens the building count')
  const manualGraph = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 20 }],
    recipeOverrides: { Desc_Plastic_C: 'Recipe_Plastic_C' },
    optimizeRecipes: true,
  })
  assert.equal(manualGraph.selectedRecipes.Desc_Plastic_C, 'Recipe_Plastic_C', 'Manual override wins over the optimizer')
  const lockedOptimized = calculator.calculate({
    targets: [{ item: 'Desc_Plastic_C', rate: 20 }],
    optimizeRecipes: true,
    alternatesUnlocked: false,
  })
  for (const recipeId of Object.values(lockedOptimized.selectedRecipes)) {
    const recipe = data.recipes.find((entry) => entry.id === recipeId)
    assert.equal(recipe.alternate, false, `Optimizer picked alternate ${recipeId} while locked`)
  }
  results.optimization = { base: baseGraph.totals.buildings, optimized: optimizedGraph.totals.buildings }

  // --- Building summaries (usines à construire) ---
  graph = calculator.calculate({ targets: [{ item: 'Desc_IronPlate_C', rate: 60 }] })
  const summaryTotal = graph.buildingSummaries.reduce((total, entry) => total + entry.count, 0)
  approx(summaryTotal, graph.totals.buildings, 'Building summaries sum to totals')
  assert.ok(graph.buildingSummaries.every((entry) => entry.roundedCount >= entry.count - 1e-6), 'Rounded counts cover exact counts')
  const constructorSummary = graph.buildingSummaries.find((entry) => entry.buildingId === 'Build_ConstructorMk1_C')
  approx(constructorSummary.count, 3, 'Constructor summary count')
  assert.equal(constructorSummary.roundedCount, 3, 'Constructor summary rounded count')
  results.buildingSummaries = graph.buildingSummaries.map((entry) => ({ building: entry.buildingId, count: entry.count }))

  console.log(JSON.stringify({ status: 'OK', results }, null, 2))
} finally {
  await server.close()
}

import { solveLinearProgram } from './simplex'
import { clockFactor, physicalCount, powerMultiplier, resolveMachineSettings } from './machines'
import type {
  BuildingSummary,
  ExternalInput,
  ItemBalance,
  ItemProductionNode,
  OutputTarget,
  ProductionData,
  ProductionGraph,
  ProductionItem,
  ProductionNode,
  ProductionOptions,
  ProductionRecipe,
  RecipeProductionNode,
} from './types'

const EPS = 1e-7
const RATE_EPS = 1e-6
const MAX_OPTIMIZATION_EVALUATIONS = 120
const MAX_OPTIMIZATION_PASSES = 2

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const clean = (value: number) => (Math.abs(value) < EPS ? 0 : value)

function emptyGraph(targets: OutputTarget[] = [], warnings: string[] = []): ProductionGraph {
  return {
    nodes: [],
    edges: [],
    balances: {},
    targets,
    externalInputs: [],
    selectedRecipes: {},
    externalItems: [],
    buildingSummaries: [],
    totals: { buildings: 0, powerAverage: 0, powerMin: 0, powerMax: 0, recipes: 0, somersloops: 0, shards: 0 },
    warnings,
    mode: 'outputs',
    scale: 1,
  }
}

interface ResolvedMachine {
  somersloops: number
  clock: number
  boost: number
  clockFactor: number
  shardsPerBuilding: number
}

export class ProductionCalculator {
  private readonly itemsById: Map<string, ProductionItem>
  private readonly recipesById: Map<string, ProductionRecipe>
  private readonly buildingsById: Map<string, ProductionData['buildings'][number]>
  private readonly recipesByItem = new Map<string, ProductionRecipe[]>()
  private readonly defaultRecipes = new Map<string, ProductionRecipe | undefined>()
  private readonly rawResources: Set<string>
  private readonly optimizationCache = new Map<string, Record<string, string>>()

  constructor(data: ProductionData) {
    this.itemsById = new Map(data.items.map((item) => [item.id, item]))
    this.recipesById = new Map(data.recipes.map((recipe) => [recipe.id, recipe]))
    this.buildingsById = new Map(data.buildings.map((building) => [building.id, building]))
    this.rawResources = new Set(data.rawResources)
    for (const recipe of data.recipes) {
      for (const output of recipe.outputs) {
        const list = this.recipesByItem.get(output.item) ?? []
        list.push(recipe)
        this.recipesByItem.set(output.item, list)
      }
    }
  }

  recipesForItem(itemId: string, alternatesUnlocked = true): ProductionRecipe[] {
    const recipes = [...(this.recipesByItem.get(itemId) ?? [])].sort((a, b) =>
      Number(a.alternate) - Number(b.alternate) || a.nameFr.localeCompare(b.nameFr, 'fr'),
    )
    return alternatesUnlocked ? recipes : recipes.filter((recipe) => !recipe.alternate)
  }

  defaultRecipe(itemId: string, alternatesUnlocked = true): ProductionRecipe | undefined {
    const key = `${itemId}|${alternatesUnlocked ? 'all' : 'standard'}`
    if (this.defaultRecipes.has(key)) return this.defaultRecipes.get(key)
    const candidates = this.recipesForItem(itemId, alternatesUnlocked)
    const recipe = [...candidates].sort((a, b) => this.compareRecipes(a, b, itemId))[0]
    this.defaultRecipes.set(key, recipe)
    return recipe
  }

  private compareRecipes(a: ProductionRecipe, b: ProductionRecipe, itemId: string): number {
    const score = (recipe: ProductionRecipe) => {
      const id = recipe.id.toLowerCase()
      let packagingPenalty = 0
      if (id.includes('unpackage')) packagingPenalty += 1000
      if (id.includes('packaged') && !itemId.toLowerCase().includes('packaged')) packagingPenalty += 500
      const output = recipe.outputs.find((io) => io.item === itemId)
      const outputRate = output ? output.amount / recipe.time : 0
      return {
        packagingPenalty,
        alternate: Number(recipe.alternate),
        secondary: Number(recipe.outputs[0]?.item !== itemId),
        inputs: recipe.inputs.length,
        outputRate: -outputRate,
        id: recipe.id,
      }
    }
    const left = score(a)
    const right = score(b)
    return left.packagingPenalty - right.packagingPenalty ||
      left.secondary - right.secondary ||
      left.alternate - right.alternate ||
      left.inputs - right.inputs ||
      left.outputRate - right.outputRate ||
      left.id.localeCompare(right.id)
  }

  calculate(options: ProductionOptions): ProductionGraph {
    const mode = options.mode ?? 'outputs'
    const alternatesUnlocked = options.alternatesUnlocked ?? true
    const effective = options.optimizeRecipes
      ? { ...options, recipeOverrides: this.optimizedOverrides(options, alternatesUnlocked) }
      : options
    const base = this.solveBase(effective, alternatesUnlocked)
    if (mode === 'outputs' || base.error || base.externalInputs.length === 0) {
      return { ...base, mode }
    }

    const supplies = new Map<string, number>()
    for (const input of base.externalInputs) {
      const requested = options.inputSupplies?.[input.item]
      supplies.set(input.item, Number.isFinite(requested) ? Math.max(0, requested as number) : input.required)
    }

    const ratios = base.externalInputs
      .filter((input) => input.required > RATE_EPS)
      .map((input) => (supplies.get(input.item) ?? input.required) / input.required)
    const scale = ratios.length > 0 ? Math.max(0, Math.min(...ratios)) : 1
    const referenceTargets = base.targets.map((target) => ({ ...target }))

    if (scale <= RATE_EPS) {
      const scaled = scaleGraph(base, 0)
      scaled.externalInputs = base.externalInputs.map((input) => ({
        item: input.item,
        required: 0,
        supply: supplies.get(input.item) ?? 0,
        balance: supplies.get(input.item) ?? 0,
      }))
      return { ...scaled, mode, scale: 0, referenceTargets }
    }

    const scaledTargets = base.targets.map((target) => ({ item: target.item, rate: target.rate * scale }))
    const scaled = this.solveBase({ ...effective, targets: scaledTargets, mode: 'outputs' }, alternatesUnlocked)
    scaled.externalInputs = scaled.externalInputs.map((input) => {
      const supply = supplies.get(input.item) ?? input.required
      return { ...input, supply, balance: supply - input.required }
    })
    return { ...scaled, mode, scale, referenceTargets }
  }

  /**
   * Local search over recipe assignments: starting from the user's manual
   * overrides (which always win), try every candidate recipe per internal item
   * and keep the change when the objective (buildings or power) improves.
   */
  private optimizedOverrides(options: ProductionOptions, alternatesUnlocked: boolean): Record<string, string> {
    const cacheKey = JSON.stringify({
      targets: options.targets,
      recipeOverrides: options.recipeOverrides ?? {},
      externalOverrides: options.externalOverrides ?? {},
      machineSettings: options.machineSettings ?? {},
      alternatesUnlocked,
      criterion: options.optimizationCriterion ?? 'buildings',
      shardsEnabled: options.shardsEnabled ?? false,
    })
    const cached = this.optimizationCache.get(cacheKey)
    if (cached) return cached

    const userOverrides = options.recipeOverrides ?? {}
    const initial = this.solveBase({ ...options, recipeOverrides: userOverrides, mode: 'outputs' }, alternatesUnlocked)
    if (initial.error || initial.nodes.length === 0) {
      this.rememberOptimization(cacheKey, userOverrides)
      return userOverrides
    }

    const external = new Set(initial.externalItems)
    const impact = new Map<string, number>()
    for (const node of initial.nodes) {
      if (node.kind === 'recipe') {
        impact.set(node.primaryItem, (impact.get(node.primaryItem) ?? 0) + node.buildingCount)
      }
    }
    const items = Object.keys(initial.balances)
      .filter((item) => !external.has(item))
      .filter((item) => !userOverrides[item])
      .filter((item) => this.optimizationCandidates(item, alternatesUnlocked).length > 1)
      .sort((a, b) => (impact.get(b) ?? 0) - (impact.get(a) ?? 0))

    let current: Record<string, string> = { ...userOverrides }
    let best = this.scoreGraph(initial, options)
    let evaluations = 0
    for (let pass = 0; pass < MAX_OPTIMIZATION_PASSES && evaluations < MAX_OPTIMIZATION_EVALUATIONS; pass += 1) {
      let improved = false
      for (const item of items) {
        if (evaluations >= MAX_OPTIMIZATION_EVALUATIONS) break
        for (const candidate of this.optimizationCandidates(item, alternatesUnlocked)) {
          if (evaluations >= MAX_OPTIMIZATION_EVALUATIONS) break
          const currentId = current[item] ?? this.defaultRecipe(item, alternatesUnlocked)?.id
          if (candidate.id === currentId) continue
          evaluations += 1
          const trial = { ...current, [item]: candidate.id }
          const graph = this.solveBase({ ...options, recipeOverrides: trial, mode: 'outputs' }, alternatesUnlocked)
          if (graph.error) continue
          const score = this.scoreGraph(graph, options)
          if (score < best - 1e-9) {
            best = score
            current = trial
            improved = true
          }
        }
      }
      if (!improved) break
    }
    this.rememberOptimization(cacheKey, current)
    return current
  }

  private rememberOptimization(key: string, value: Record<string, string>): void {
    if (this.optimizationCache.size > 64) this.optimizationCache.clear()
    this.optimizationCache.set(key, value)
  }

  private scoreGraph(graph: ProductionGraph, options: ProductionOptions): number {
    return (options.optimizationCriterion ?? 'buildings') === 'power'
      ? graph.totals.powerAverage
      : graph.totals.buildings
  }

  private optimizationCandidates(item: string, alternatesUnlocked: boolean): ProductionRecipe[] {
    return this.recipesForItem(item, alternatesUnlocked).filter((recipe) => {
      const id = recipe.id.toLowerCase()
      if (id.includes('unpackage')) return false
      if (id.includes('packaged') && !item.toLowerCase().includes('packaged')) return false
      return recipe.outputs.some((io) => io.item === item)
    })
  }

  private solveBase(options: ProductionOptions, alternatesUnlocked: boolean): ProductionGraph {
    const warnings: string[] = []
    const targets = this.normalizeTargets(options.targets, warnings)
    if (targets.length === 0) return emptyGraph([], warnings)

    const targetMap = new Map(targets.map((target) => [target.item, target.rate]))
    const external = new Set(this.rawResources)
    for (const [item, isExternal] of Object.entries(options.externalOverrides ?? {})) {
      if (isExternal) external.add(item)
      else external.delete(item)
    }
    const shardsEnabled = options.shardsEnabled ?? false
    const machineSettings = options.machineSettings ?? {}

    const selectedRecipes: Record<string, string> = {}
    const recipeOwners = new Map<string, string>()
    const activeRecipeIds = new Set<string>()
    const queue = targets.map((target) => target.item)
    const queued = new Set(queue)

    while (queue.length > 0) {
      const itemId = queue.shift() as string
      if (external.has(itemId)) continue
      const overridden = options.recipeOverrides?.[itemId]
      const overrideRecipe = overridden ? this.recipesById.get(overridden) : undefined
      const overrideLocked = Boolean(overrideRecipe?.alternate && !alternatesUnlocked)
      const overrideValid = Boolean(
        overrideRecipe && !overrideLocked && overrideRecipe.outputs.some((io) => io.item === itemId),
      )
      if (overridden && !overrideValid) {
        warnings.push(
          overrideLocked
            ? `Recette alternative ${overridden} verrouillée pour ${this.itemName(itemId)} (recettes alternatives désactivées) ; recette par défaut utilisée.`
            : `Recette ${overridden} invalide pour ${this.itemName(itemId)} ; recette par défaut utilisée.`,
        )
      }
      const recipe = overrideValid ? overrideRecipe : this.defaultRecipe(itemId, alternatesUnlocked)
      if (!recipe) {
        external.add(itemId)
        warnings.push(`${this.itemName(itemId)} n’a pas de recette de production : ressource externe.`)
        continue
      }

      selectedRecipes[itemId] = recipe.id
      activeRecipeIds.add(recipe.id)
      if (!recipeOwners.has(recipe.id)) recipeOwners.set(recipe.id, itemId)
      for (const input of recipe.inputs) {
        if (!external.has(input.item) && !queued.has(input.item)) {
          queued.add(input.item)
          queue.push(input.item)
        }
      }
    }

    for (const target of targets) {
      if (external.has(target.item)) {
        warnings.push(`${this.itemName(target.item)} est une source externe : sa production ne peut pas être calculée.`)
      }
    }

    const activeRecipes = [...activeRecipeIds]
      .map((id) => this.recipesById.get(id))
      .filter((recipe): recipe is ProductionRecipe => Boolean(recipe))
      .sort((a, b) => a.id.localeCompare(b.id))

    // Per-recipe machine settings (Somersloops + clock), clamped to the building.
    const machines = new Map<string, ResolvedMachine>()
    for (const recipe of activeRecipes) {
      const building = this.buildingsById.get(recipe.building)
      const resolved = resolveMachineSettings(machineSettings[recipe.id], building, shardsEnabled)
      machines.set(recipe.id, { ...resolved, clockFactor: clockFactor(resolved.clock) })
    }

    const internalItems = new Set<string>()
    for (const target of targets) {
      if (!external.has(target.item)) internalItems.add(target.item)
    }
    for (const recipe of activeRecipes) {
      for (const input of recipe.inputs) {
        if (!external.has(input.item)) internalItems.add(input.item)
      }
    }

    if (activeRecipes.length === 0 || internalItems.size === 0) {
      const graph = emptyGraph(targets, warnings)
      graph.selectedRecipes = selectedRecipes
      graph.externalItems = [...external].sort()
      graph.nodes = this.targetOnlyNodes(targets, external)
      graph.error = 'Aucune recette active. Modifie les sorties ou les sources externes.'
      return graph
    }

    const internalList = [...internalItems].sort()
    // Somersloops multiply the outputs of a cycle without changing its inputs,
    // so the boost goes on the output coefficients of the balance matrix.
    const A = internalList.map((itemId) => activeRecipes.map((recipe) => {
      const machine = machines.get(recipe.id) as ResolvedMachine
      const inputs = sum(recipe.inputs.filter((io) => io.item === itemId).map((io) => io.amount))
      const outputs = sum(recipe.outputs.filter((io) => io.item === itemId).map((io) => io.amount * machine.boost))
      return inputs - outputs
    }))
    const b = internalList.map((itemId) => -(targetMap.get(itemId) ?? 0))
    const c = activeRecipes.map((recipe) => {
      const building = this.buildingsById.get(recipe.building)
      const craftSpeed = building?.craftSpeed || 1
      const machine = machines.get(recipe.id) as ResolvedMachine
      return -(recipe.time / 60 / craftSpeed / machine.clockFactor)
    })
    const solution = solveLinearProgram(A, b, c)
    const graph = emptyGraph(targets, warnings)
    graph.selectedRecipes = selectedRecipes
    graph.externalItems = [...external].sort()

    if (solution.status !== 'optimal') {
      graph.error = solution.status === 'infeasible'
        ? 'Cette combinaison de recettes est impossible sans source externe supplémentaire. Essaie une autre recette ou déclare une entrée externe.'
        : `Le solveur n’a pas pu aboutir (${solution.status}). Essaie une autre combinaison de recettes.`
      graph.nodes = this.targetOnlyNodes(targets, external)
      return graph
    }

    const cycles = solution.values.map(clean)
    for (let row = 0; row < A.length; row += 1) {
      const value = sum(A[row].map((coefficient, index) => coefficient * cycles[index]))
      const tolerance = 1e-5 * Math.max(1, Math.abs(b[row]))
      if (value > b[row] + tolerance) {
        warnings.push(`Équilibre numérique imparfait pour ${this.itemName(internalList[row])}.`)
      }
    }

    const balances: Record<string, ItemBalance> = {}
    const involvedItems = new Set<string>(targets.map((target) => target.item))
    for (const recipe of activeRecipes) {
      for (const io of [...recipe.inputs, ...recipe.outputs]) involvedItems.add(io.item)
    }
    for (const itemId of involvedItems) {
      balances[itemId] = {
        itemId,
        produced: 0,
        consumed: 0,
        target: targetMap.get(itemId) ?? 0,
        surplus: 0,
        externalRequired: 0,
      }
    }

    activeRecipes.forEach((recipe, index) => {
      const rate = cycles[index]
      if (rate <= RATE_EPS) return
      const machine = machines.get(recipe.id) as ResolvedMachine
      for (const input of recipe.inputs) balances[input.item].consumed += rate * input.amount
      for (const output of recipe.outputs) balances[output.item].produced += rate * output.amount * machine.boost
    })

    for (const balance of Object.values(balances)) {
      const net = balance.produced - balance.consumed - balance.target
      if (external.has(balance.itemId)) {
        balance.externalRequired = Math.max(0, -net)
        balance.surplus = Math.max(0, net)
      } else {
        balance.surplus = Math.max(0, net)
        if (net < -1e-5) warnings.push(`Déficit non résolu pour ${this.itemName(balance.itemId)}.`)
      }
    }

    const nodes: ProductionNode[] = []
    const recipeNodes = new Map<string, RecipeProductionNode>()
    activeRecipes.forEach((recipe, index) => {
      const cyclesPerMin = cycles[index]
      if (cyclesPerMin <= RATE_EPS) return
      const building = this.buildingsById.get(recipe.building)
      const craftSpeed = building?.craftSpeed || 1
      const machine = machines.get(recipe.id) as ResolvedMachine
      const buildingCount = cyclesPerMin * recipe.time / 60 / craftSpeed / machine.clockFactor
      const multiplier = powerMultiplier(machine.clock, machine.boost, building)
      const basePowerAverage = recipe.variablePower ? (recipe.powerAverage ?? 0) : (building?.power ?? 0)
      const basePowerMin = recipe.variablePower ? (recipe.powerMin ?? 0) : basePowerAverage
      const basePowerMax = recipe.variablePower ? (recipe.powerMax ?? 0) : basePowerAverage
      const node: RecipeProductionNode = {
        id: `recipe:${recipe.id}`,
        kind: 'recipe',
        recipeId: recipe.id,
        primaryItem: recipeOwners.get(recipe.id) ?? recipe.outputs[0]?.item ?? '',
        cyclesPerMin,
        buildingCount,
        powerAverage: basePowerAverage * multiplier * buildingCount,
        powerMin: basePowerMin * multiplier * buildingCount,
        powerMax: basePowerMax * multiplier * buildingCount,
        somersloops: machine.somersloops,
        clock: machine.clock,
        outputBoost: machine.boost,
        shardsPerBuilding: machine.shardsPerBuilding,
      }
      nodes.push(node)
      recipeNodes.set(recipe.id, node)
    })

    const itemNodes = new Map<string, ItemProductionNode>()
    for (const balance of Object.values(balances)) {
      const isExternal = external.has(balance.itemId)
      const role = isExternal && balance.externalRequired > RATE_EPS
        ? 'input'
        : balance.target > RATE_EPS
          ? 'output'
          : balance.surplus > RATE_EPS
            ? 'byproduct'
            : 'intermediate'
      if (role === 'intermediate' && balance.produced <= RATE_EPS && balance.consumed <= RATE_EPS) continue
      const rate = role === 'input'
        ? balance.externalRequired
        : role === 'output'
          ? balance.target
          : role === 'byproduct'
            ? balance.surplus
            : Math.max(balance.produced, balance.consumed)
      const node: ItemProductionNode = {
        id: `item:${balance.itemId}`,
        kind: 'item',
        itemId: balance.itemId,
        role,
        rate: clean(rate),
        external: isExternal,
        targetRate: clean(balance.target),
        surplusRate: clean(balance.surplus),
      }
      nodes.push(node)
      itemNodes.set(balance.itemId, node)
    }

    const edges: ProductionGraph['edges'] = []
    activeRecipes.forEach((recipe, index) => {
      const rate = cycles[index]
      const recipeNode = recipeNodes.get(recipe.id)
      if (rate <= RATE_EPS || !recipeNode) return
      const machine = machines.get(recipe.id) as ResolvedMachine
      for (const input of recipe.inputs) {
        const amount = rate * input.amount
        const itemNode = itemNodes.get(input.item)
        if (amount <= RATE_EPS || !itemNode) continue
        edges.push({
          id: `${itemNode.id}->${recipeNode.id}`,
          source: itemNode.id,
          target: recipeNode.id,
          item: input.item,
          rate: amount,
          kind: 'input',
        })
      }
      for (const output of recipe.outputs) {
        const amount = rate * output.amount * machine.boost
        const itemNode = itemNodes.get(output.item)
        if (amount <= RATE_EPS || !itemNode) continue
        edges.push({
          id: `${recipeNode.id}->${itemNode.id}`,
          source: recipeNode.id,
          target: itemNode.id,
          item: output.item,
          rate: amount,
          kind: 'output',
        })
      }
    })

    // Aggregate the machines to construct, grouped by building type. Somersloops
    // and overclock shards are physical items, counted on whole buildings.
    const summaries = new Map<string, BuildingSummary>()
    for (const node of recipeNodes.values()) {
      const recipe = this.recipesById.get(node.recipeId)
      const buildingId = recipe?.building ?? ''
      const entry = summaries.get(buildingId) ?? {
        buildingId,
        recipeIds: [],
        count: 0,
        roundedCount: 0,
        powerAverage: 0,
        powerMin: 0,
        powerMax: 0,
        somersloops: 0,
        shards: 0,
      }
      const physical = physicalCount(node.buildingCount)
      entry.recipeIds.push(node.recipeId)
      entry.count += node.buildingCount
      entry.roundedCount += physical
      entry.powerAverage += node.powerAverage
      entry.powerMin += node.powerMin
      entry.powerMax += node.powerMax
      entry.somersloops += physical * node.somersloops
      entry.shards += physical * node.shardsPerBuilding
      summaries.set(buildingId, entry)
    }
    const buildingSummaries = [...summaries.values()].sort((a, b) => {
      const nameA = this.buildingsById.get(a.buildingId)?.nameFr ?? a.buildingId
      const nameB = this.buildingsById.get(b.buildingId)?.nameFr ?? b.buildingId
      return nameA.localeCompare(nameB, 'fr')
    })

    graph.nodes = nodes
    graph.edges = edges
    graph.balances = balances
    graph.buildingSummaries = buildingSummaries
    graph.externalInputs = Object.values(balances)
      .filter((balance) => external.has(balance.itemId) && balance.externalRequired > RATE_EPS)
      .map((balance): ExternalInput => ({
        item: balance.itemId,
        required: clean(balance.externalRequired),
        supply: clean(balance.externalRequired),
        balance: 0,
      }))
      .sort((a, b) => this.itemName(a.item).localeCompare(this.itemName(b.item), 'fr'))
    graph.totals = {
      buildings: sum([...recipeNodes.values()].map((node) => node.buildingCount)),
      powerAverage: sum([...recipeNodes.values()].map((node) => node.powerAverage)),
      powerMin: sum([...recipeNodes.values()].map((node) => node.powerMin)),
      powerMax: sum([...recipeNodes.values()].map((node) => node.powerMax)),
      recipes: recipeNodes.size,
      somersloops: sum(buildingSummaries.map((entry) => entry.somersloops)),
      shards: sum(buildingSummaries.map((entry) => entry.shards)),
    }
    return graph
  }

  private normalizeTargets(targets: OutputTarget[], warnings: string[]): OutputTarget[] {
    const combined = new Map<string, number>()
    for (const target of targets) {
      if (!this.itemsById.has(target.item)) {
        warnings.push(`Item inconnu ignoré : ${target.item}.`)
        continue
      }
      if (!Number.isFinite(target.rate) || target.rate <= 0) continue
      combined.set(target.item, (combined.get(target.item) ?? 0) + target.rate)
    }
    return [...combined.entries()].map(([item, rate]) => ({ item, rate }))
  }

  private targetOnlyNodes(targets: OutputTarget[], external: Set<string>): ItemProductionNode[] {
    return targets.map((target) => ({
      id: `item:${target.item}`,
      kind: 'item',
      itemId: target.item,
      role: external.has(target.item) ? 'input' : 'output',
      rate: target.rate,
      external: external.has(target.item),
      targetRate: target.rate,
      surplusRate: 0,
    }))
  }

  private itemName(itemId: string): string {
    return this.itemsById.get(itemId)?.nameFr ?? itemId
  }
}

export function scaleGraph(graph: ProductionGraph, factor: number): ProductionGraph {
  const scale = (value: number) => clean(value * factor)
  return {
    ...graph,
    nodes: graph.nodes.map((node): ProductionNode => node.kind === 'recipe'
      ? {
          ...node,
          cyclesPerMin: scale(node.cyclesPerMin),
          buildingCount: scale(node.buildingCount),
          powerAverage: scale(node.powerAverage),
          powerMin: scale(node.powerMin),
          powerMax: scale(node.powerMax),
        }
      : {
          ...node,
          rate: scale(node.rate),
          targetRate: scale(node.targetRate),
          surplusRate: scale(node.surplusRate),
        }),
    edges: graph.edges.map((edge) => ({ ...edge, rate: scale(edge.rate) })),
    balances: Object.fromEntries(Object.entries(graph.balances).map(([item, balance]) => [item, {
      ...balance,
      produced: scale(balance.produced),
      consumed: scale(balance.consumed),
      target: scale(balance.target),
      surplus: scale(balance.surplus),
      externalRequired: scale(balance.externalRequired),
    }])),
    targets: graph.targets.map((target) => ({ ...target, rate: scale(target.rate) })),
    externalInputs: graph.externalInputs.map((input) => ({
      ...input,
      required: scale(input.required),
      balance: (input.supply ?? 0) - scale(input.required),
    })),
    buildingSummaries: graph.buildingSummaries.map((entry) => ({
      ...entry,
      count: scale(entry.count),
      roundedCount: scale(entry.roundedCount),
      powerAverage: scale(entry.powerAverage),
      powerMin: scale(entry.powerMin),
      powerMax: scale(entry.powerMax),
      somersloops: scale(entry.somersloops),
      shards: scale(entry.shards),
    })),
    totals: {
      buildings: scale(graph.totals.buildings),
      powerAverage: scale(graph.totals.powerAverage),
      powerMin: scale(graph.totals.powerMin),
      powerMax: scale(graph.totals.powerMax),
      recipes: graph.totals.recipes,
      somersloops: scale(graph.totals.somersloops),
      shards: scale(graph.totals.shards),
    },
    scale: graph.scale * factor,
  }
}

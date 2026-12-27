import { solveLinearProgram } from './simplex'
import type {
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

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const clean = (value: number) => Math.abs(value) < EPS ? 0 : value

function emptyGraph(targets: OutputTarget[] = [], warnings: string[] = []): ProductionGraph {
  return {
    nodes: [],
    edges: [],
    balances: {},
    targets,
    externalInputs: [],
    selectedRecipes: {},
    externalItems: [],
    totals: { buildings: 0, powerAverage: 0, powerMin: 0, powerMax: 0, recipes: 0 },
    warnings,
    mode: 'outputs',
    scale: 1,
  }
}

export class ProductionCalculator {
  private readonly itemsById: Map<string, ProductionItem>
  private readonly recipesById: Map<string, ProductionRecipe>
  private readonly buildingsById: Map<string, ProductionData['buildings'][number]>
  private readonly recipesByItem = new Map<string, ProductionRecipe[]>()
  private readonly defaultRecipes = new Map<string, ProductionRecipe | undefined>()
  private readonly rawResources: Set<string>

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

  recipesForItem(itemId: string): ProductionRecipe[] {
    return [...(this.recipesByItem.get(itemId) ?? [])].sort((a, b) =>
      Number(a.alternate) - Number(b.alternate) || a.nameFr.localeCompare(b.nameFr, 'fr'),
    )
  }

  defaultRecipe(itemId: string): ProductionRecipe | undefined {
    if (this.defaultRecipes.has(itemId)) return this.defaultRecipes.get(itemId)
    const candidates = this.recipesByItem.get(itemId) ?? []
    const recipe = [...candidates].sort((a, b) => this.compareRecipes(a, b, itemId))[0]
    this.defaultRecipes.set(itemId, recipe)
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
    const base = this.solveBase(options)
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
    const scaled = this.solveBase({ ...options, targets: scaledTargets, mode: 'outputs' })
    scaled.externalInputs = scaled.externalInputs.map((input) => {
      const supply = supplies.get(input.item) ?? input.required
      return { ...input, supply, balance: supply - input.required }
    })
    return { ...scaled, mode, scale, referenceTargets }
  }

  private solveBase(options: ProductionOptions): ProductionGraph {
    const warnings: string[] = []
    const targets = this.normalizeTargets(options.targets, warnings)
    if (targets.length === 0) return emptyGraph([], warnings)

    const targetMap = new Map(targets.map((target) => [target.item, target.rate]))
    const external = new Set(this.rawResources)
    for (const [item, isExternal] of Object.entries(options.externalOverrides ?? {})) {
      if (isExternal) external.add(item)
      else external.delete(item)
    }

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
      if (overridden && (!overrideRecipe || !overrideRecipe.outputs.some((io) => io.item === itemId))) {
        warnings.push(`Recette ${overridden} invalide pour ${this.itemName(itemId)} ; recette par défaut utilisée.`)
      }
      const recipe = overrideRecipe?.outputs.some((io) => io.item === itemId)
        ? overrideRecipe
        : this.defaultRecipe(itemId)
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
    const A = internalList.map((itemId) => activeRecipes.map((recipe) =>
      sum(recipe.inputs.filter((io) => io.item === itemId).map((io) => io.amount)) -
      sum(recipe.outputs.filter((io) => io.item === itemId).map((io) => io.amount)),
    ))
    const b = internalList.map((itemId) => -(targetMap.get(itemId) ?? 0))
    const c = activeRecipes.map((recipe) => {
      const building = this.buildingsById.get(recipe.building)
      const craftSpeed = building?.craftSpeed || 1
      return -(recipe.time / 60 / craftSpeed)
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
      for (const input of recipe.inputs) balances[input.item].consumed += rate * input.amount
      for (const output of recipe.outputs) balances[output.item].produced += rate * output.amount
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
      const buildingCount = cyclesPerMin * recipe.time / 60 / craftSpeed
      const powerAverage = recipe.variablePower
        ? (recipe.powerAverage ?? 0) * buildingCount
        : (building?.power ?? 0) * buildingCount
      const powerMin = recipe.variablePower ? (recipe.powerMin ?? 0) * buildingCount : powerAverage
      const powerMax = recipe.variablePower ? (recipe.powerMax ?? 0) * buildingCount : powerAverage
      const node: RecipeProductionNode = {
        id: `recipe:${recipe.id}`,
        kind: 'recipe',
        recipeId: recipe.id,
        primaryItem: recipeOwners.get(recipe.id) ?? recipe.outputs[0]?.item ?? '',
        cyclesPerMin,
        buildingCount,
        powerAverage,
        powerMin,
        powerMax,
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
        const amount = rate * output.amount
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

    graph.nodes = nodes
    graph.edges = edges
    graph.balances = balances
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
    totals: {
      buildings: scale(graph.totals.buildings),
      powerAverage: scale(graph.totals.powerAverage),
      powerMin: scale(graph.totals.powerMin),
      powerMax: scale(graph.totals.powerMax),
      recipes: graph.totals.recipes,
    },
    scale: graph.scale * factor,
  }
}

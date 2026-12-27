import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Database,
  Factory,
  FlaskConical,
  FolderOpen,
  Gauge,
  Link2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'
import ProductionGraph from '../components/production/ProductionGraph'
import { GameIcon } from '../components/ItemBadge'
import {
  allProductionItems,
  producibleItems,
  productionBuildingsById,
  productionCalculator,
  productionData,
  productionItemsById,
  productionRecipesById,
} from '../lib/production/data'
import { formatPower, formatRate, rateUnit } from '../lib/production/format'
import {
  COUPONS_PER_SHARD_PACK,
  MIN_CLOCK,
  SHARDS_PER_SLUG,
  SOMERSLOOP_WORLD_COUNT,
  clampClock,
  maxClock,
  powerMultiplier,
  shardsForClock,
} from '../lib/production/machines'
import {
  computeUpstreamNeeds,
  createProductionId,
  deleteProduction as deleteStoredProduction,
  loadProductions,
  loadSettings,
  persistSettings,
  savedOutputRate,
  upsertProduction,
} from '../lib/production/storage'
import type { InputLink, SavedProduction } from '../lib/production/storage'
import type {
  NodeMachineSettings,
  OptimizationCriterion,
  OutputTarget,
  ProductionMode,
  ProductionNode,
} from '../lib/production/types'

const DEFAULT_TARGETS: OutputTarget[] = [{ item: 'Desc_Plastic_C', rate: 20 }]
const PRESETS: { label: string; targets: OutputTarget[] }[] = [
  { label: 'Plastique 20/min', targets: [{ item: 'Desc_Plastic_C', rate: 20 }] },
  {
    label: 'Plastique + caoutchouc',
    targets: [
      { item: 'Desc_Plastic_C', rate: 20 },
      { item: 'Desc_Rubber_C', rate: 20 },
    ],
  },
  { label: 'Plaques de fer 60/min', targets: [{ item: 'Desc_IronPlate_C', rate: 60 }] },
]

export default function ProductionPage() {
  const [initialSettings] = useState(() => loadSettings())
  const [targets, setTargets] = useState<OutputTarget[]>(DEFAULT_TARGETS)
  const [newItem, setNewItem] = useState('Desc_Rubber_C')
  const [newRate, setNewRate] = useState('20')
  const [mode, setMode] = useState<ProductionMode>('outputs')
  const [recipeOverrides, setRecipeOverrides] = useState<Record<string, string>>({})
  const [externalOverrides, setExternalOverrides] = useState<Record<string, boolean>>({})
  const [inputSupplies, setInputSupplies] = useState<Record<string, number>>({})
  const [inputLinks, setInputLinks] = useState<Record<string, InputLink>>({})
  const [machineSettings, setMachineSettings] = useState<Record<string, NodeMachineSettings>>({})
  const [alternatesUnlocked, setAlternatesUnlocked] = useState(initialSettings.alternatesUnlocked ?? true)
  const [optimizeRecipes, setOptimizeRecipes] = useState(initialSettings.optimizeRecipes ?? false)
  const [optimizationCriterion, setOptimizationCriterion] = useState<OptimizationCriterion>(
    initialSettings.optimizationCriterion === 'power' ? 'power' : 'buildings',
  )
  const [shardsEnabled, setShardsEnabled] = useState(initialSettings.shardsEnabled ?? false)
  const [productions, setProductions] = useState<SavedProduction[]>(() => loadProductions())
  const [activeProductionId, setActiveProductionId] = useState<string>()
  const [productionName, setProductionName] = useState('')
  const [selectedItem, setSelectedItem] = useState('Desc_Plastic_C')
  const [selectedRecipeState, setSelectedRecipeState] = useState<string>()
  const [selectedNodeId, setSelectedNodeId] = useState<string>()

  const firstPersist = useRef(true)
  useEffect(() => {
    if (firstPersist.current) {
      firstPersist.current = false
      return
    }
    persistSettings({ alternatesUnlocked, optimizeRecipes, optimizationCriterion, shardsEnabled })
  }, [alternatesUnlocked, optimizeRecipes, optimizationCriterion, shardsEnabled])

  // Saved productions linked as input sources override the manual supplies.
  const effectiveSupplies = useMemo(() => {
    const supplies: Record<string, number> = { ...inputSupplies }
    for (const [item, link] of Object.entries(inputLinks)) {
      const production = productions.find((entry) => entry.id === link.productionId)
      if (production) {
        supplies[item] = savedOutputRate(production, item) * (Number.isFinite(link.factor) ? link.factor : 1)
      }
    }
    return supplies
  }, [inputSupplies, inputLinks, productions])

  const graph = useMemo(() => productionCalculator.calculate({
    targets,
    recipeOverrides,
    externalOverrides,
    mode,
    inputSupplies: effectiveSupplies,
    alternatesUnlocked,
    optimizeRecipes,
    optimizationCriterion,
    shardsEnabled,
    machineSettings,
  }), [targets, recipeOverrides, externalOverrides, mode, effectiveSupplies, alternatesUnlocked, optimizeRecipes, optimizationCriterion, shardsEnabled, machineSettings])

  const selectedItemId = productionItemsById.has(selectedItem)
    ? selectedItem
    : targets[0]?.item ?? producibleItems[0]?.id ?? ''
  const selectedRecipes = productionCalculator.recipesForItem(selectedItemId, true)
  const selectedRecipeId = selectedRecipeState ??
    recipeOverrides[selectedItemId] ??
    graph.selectedRecipes[selectedItemId] ??
    productionCalculator.defaultRecipe(selectedItemId, alternatesUnlocked)?.id ??
    ''
  const selectedRecipe = productionRecipesById.get(selectedRecipeId)
  const selectedBuilding = productionBuildingsById.get(selectedRecipe?.building ?? '')
  const selectedIsExternal = graph.externalItems.includes(selectedItemId)
  const hasVariablePower = graph.nodes.some((node) =>
    node.kind === 'recipe' && productionRecipesById.get(node.recipeId)?.variablePower,
  )

  const selectedSlots = selectedBuilding?.somersloopSlots ?? 0
  const storedMachine = machineSettings[selectedRecipeId]
  const effectiveSomersloops = Math.min(Math.max(0, Math.round(storedMachine?.somersloops ?? 0)), selectedSlots)
  const effectiveClock = clampClock(storedMachine?.clock ?? 100, shardsEnabled)
  const selectedBoost = 1 + effectiveSomersloops * (selectedBuilding?.somersloopBoost ?? 0)
  const selectedShards = shardsForClock(effectiveClock, shardsEnabled)

  const upstreamNeeds = useMemo(() => computeUpstreamNeeds(productions, inputLinks), [productions, inputLinks])

  const recipeChoiceItems = useMemo(() => {
    const external = new Set(graph.externalItems)
    return Object.keys(graph.balances)
      .filter((item) => !external.has(item))
      .filter((item) => productionCalculator.recipesForItem(item, true).length > 0)
      .sort((a, b) => (productionItemsById.get(a)?.nameFr ?? a).localeCompare(productionItemsById.get(b)?.nameFr ?? b, 'fr'))
  }, [graph])

  const shardCost = useMemo(() => {
    const shards = graph.totals.shards
    return {
      blue: shards / SHARDS_PER_SLUG.blue,
      yellow: shards / SHARDS_PER_SLUG.yellow,
      purple: Math.ceil(shards / SHARDS_PER_SLUG.purple),
      couponPacks: Math.ceil(shards / COUPONS_PER_SHARD_PACK),
    }
  }, [graph.totals.shards])

  const productionsForItem = (item: string) =>
    productions.filter((entry) => savedOutputRate(entry, item) > 1e-6)

  const selectNode = (node: ProductionNode) => {
    setSelectedNodeId(node.id)
    if (node.kind === 'item') {
      setSelectedItem(node.itemId)
      setSelectedRecipeState(undefined)
    } else {
      setSelectedItem(node.primaryItem)
      setSelectedRecipeState(node.recipeId)
    }
  }

  const addOutput = () => {
    const rate = Number(newRate)
    if (!newItem || !Number.isFinite(rate) || rate <= 0) return
    setTargets((current) => current.some((target) => target.item === newItem)
      ? current.map((target) => target.item === newItem ? { ...target, rate } : target)
      : [...current, { item: newItem, rate }])
    // A raw item explicitly requested as an output must be produced, unless
    // the user subsequently marks it as external again.
    setExternalOverrides((current) => ({ ...current, [newItem]: false }))
    setSelectedItem(newItem)
    setSelectedRecipeState(undefined)
    setSelectedNodeId(`item:${newItem}`)
  }

  const updateTarget = (item: string, rate: number) => {
    if (!Number.isFinite(rate) || rate <= 0) return
    setMode('outputs')
    setTargets((current) => current.map((target) => target.item === item ? { ...target, rate } : target))
  }

  const removeTarget = (item: string) => {
    const remaining = targets.filter((target) => target.item !== item)
    setTargets(remaining)
    if (selectedItem === item) {
      setSelectedItem(remaining[0]?.item ?? producibleItems[0]?.id ?? '')
      setSelectedRecipeState(undefined)
      setSelectedNodeId(undefined)
    }
  }

  const applyPreset = (presetTargets: OutputTarget[]) => {
    const copy = presetTargets.map((target) => ({ ...target }))
    setTargets(copy)
    setRecipeOverrides({})
    setExternalOverrides({})
    setInputSupplies({})
    setInputLinks({})
    setMachineSettings({})
    setMode('outputs')
    setSelectedItem(copy[0]?.item ?? '')
    setSelectedRecipeState(undefined)
    setSelectedNodeId(undefined)
  }

  const changeRecipe = (recipeId: string) => {
    const recipe = productionRecipesById.get(recipeId)
    if (recipe?.alternate && !alternatesUnlocked) return
    setSelectedRecipeState(recipeId)
    setRecipeOverrides((current) => ({ ...current, [selectedItemId]: recipeId }))
    setSelectedNodeId(`recipe:${recipeId}`)
  }

  const changeRecipeFor = (item: string, recipeId: string) => {
    const recipe = productionRecipesById.get(recipeId)
    if (recipe?.alternate && !alternatesUnlocked) return
    setRecipeOverrides((current) => ({ ...current, [item]: recipeId }))
    setSelectedItem(item)
    setSelectedRecipeState(recipeId)
    setSelectedNodeId(`recipe:${recipeId}`)
  }

  const clearRecipeOverride = (item: string) => {
    setRecipeOverrides((current) => {
      const next = { ...current }
      delete next[item]
      return next
    })
    if (selectedItem === item) setSelectedRecipeState(undefined)
  }

  const resetRecipe = () => {
    setSelectedRecipeState(undefined)
    setRecipeOverrides((current) => {
      const next = { ...current }
      delete next[selectedItemId]
      return next
    })
    setSelectedNodeId(`item:${selectedItemId}`)
  }

  const toggleExternal = () => {
    const next = !selectedIsExternal
    setExternalOverrides((current) => ({ ...current, [selectedItemId]: next }))
    setSelectedNodeId(`item:${selectedItemId}`)
  }

  const updateMachineSettings = (recipeId: string, patch: Partial<NodeMachineSettings>) => {
    if (!recipeId) return
    setMachineSettings((current) => {
      const existing = current[recipeId] ?? { somersloops: 0, clock: 100 }
      return { ...current, [recipeId]: { ...existing, ...patch } }
    })
  }

  const toggleShards = () => {
    const next = !shardsEnabled
    setShardsEnabled(next)
    if (!next) {
      // Without overclock shards the clock cannot exceed 100%.
      setMachineSettings((current) => Object.fromEntries(
        Object.entries(current).map(([id, settings]) => [id, { ...settings, clock: Math.min(settings.clock, 100) }]),
      ))
    }
  }

  const setInputLink = (item: string, productionId: string) => {
    setInputLinks((current) => {
      const next = { ...current }
      if (!productionId) delete next[item]
      else next[item] = { productionId, factor: current[item]?.factor ?? 1 }
      return next
    })
    setMode('inputs')
  }

  const setInputLinkFactor = (item: string, factor: number) => {
    if (!Number.isFinite(factor) || factor < 0) return
    setInputLinks((current) => current[item] ? { ...current, [item]: { ...current[item], factor } } : current)
    setMode('inputs')
  }

  const saveCurrentProduction = () => {
    const name = productionName.trim() || `Production ${productions.length + 1}`
    const existing = productions.find((entry) => entry.id === activeProductionId)
    const outputs: Record<string, number> = {}
    for (const [item, balance] of Object.entries(graph.balances)) {
      const net = balance.target + balance.surplus
      if (net > 1e-6) outputs[item] = net
    }
    const record: SavedProduction = {
      id: existing?.id ?? createProductionId(),
      name,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      options: {
        targets,
        recipeOverrides,
        externalOverrides,
        inputSupplies,
        inputLinks,
        mode,
        alternatesUnlocked,
        optimizeRecipes,
        optimizationCriterion,
        shardsEnabled,
        machineSettings,
      },
      outputs,
      externalInputs: graph.externalInputs.map((input) => ({ item: input.item, required: input.required })),
    }
    setProductions(upsertProduction(record))
    setActiveProductionId(record.id)
    setProductionName(record.name)
  }

  const loadProduction = (production: SavedProduction) => {
    const options = production.options
    setTargets(options.targets.map((target) => ({ ...target })))
    setRecipeOverrides({ ...options.recipeOverrides })
    setExternalOverrides({ ...options.externalOverrides })
    setInputSupplies({ ...options.inputSupplies })
    setInputLinks({ ...(options.inputLinks ?? {}) })
    setMode(options.mode ?? 'outputs')
    setAlternatesUnlocked(options.alternatesUnlocked ?? true)
    setOptimizeRecipes(options.optimizeRecipes ?? false)
    setOptimizationCriterion(options.optimizationCriterion === 'power' ? 'power' : 'buildings')
    setShardsEnabled(options.shardsEnabled ?? false)
    setMachineSettings({ ...(options.machineSettings ?? {}) })
    setActiveProductionId(production.id)
    setProductionName(production.name)
    setSelectedNodeId(undefined)
    setSelectedRecipeState(undefined)
  }

  const removeProduction = (id: string) => {
    setProductions(deleteStoredProduction(id))
    if (activeProductionId === id) {
      setActiveProductionId(undefined)
      setProductionName('')
    }
  }

  const newProduction = () => {
    setActiveProductionId(undefined)
    setProductionName('')
    applyPreset(DEFAULT_TARGETS)
  }

  return (
    <div className="space-y-5">
      <section className="glass-panel rounded-[24px] p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="eyebrow flex items-center gap-2 text-satisfied-orange"><Factory size={14} /> Production designer</div>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white">Construis ta chaîne de production</h2>
            <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500">
              Choisis une ou plusieurs sorties. Le solveur calcule les recettes, les bâtiments, les sous-produits et les ressources externes — avec Somersloops, cadence et éclats de charge par machine.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button key={preset.label} onClick={() => applyPreset(preset.targets)} className="chip hover:text-orange-300">{preset.label}</button>
            ))}
            <button onClick={() => applyPreset(DEFAULT_TARGETS)} className="ghost-button !rounded-xl !px-3 !py-2 !text-xs" title="Réinitialiser"><RotateCcw size={14} /></button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.055] pt-5 lg:flex-row lg:items-center">
          <div className="flex rounded-xl border border-white/[0.08] bg-black/20 p-1">
            <button
              data-testid="mode-outputs"
              aria-pressed={mode === 'outputs'}
              onClick={() => setMode('outputs')}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${mode === 'outputs' ? 'bg-satisfied-orange/15 text-orange-300' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <ArrowUpFromLine size={14} /> Sorties pilotent
            </button>
            <button
              data-testid="mode-inputs"
              aria-pressed={mode === 'inputs'}
              onClick={() => setMode('inputs')}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${mode === 'inputs' ? 'bg-sky-400/15 text-sky-300' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <ArrowDownToLine size={14} /> Entrées pilotent
            </button>
          </div>
          <div className="flex items-center gap-2 text-[0.65rem] text-slate-500 lg:ml-auto">
            <Database size={13} className="text-emerald-400" />
            {productionData.meta.counts.recipes} recettes officielles · {productionData.meta.counts.alternateRecipes} alternatives · Docs {productionData.meta.gameVersion}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-1">Réglages</span>
          <button
            data-testid="settings-alternates"
            aria-pressed={alternatesUnlocked}
            onClick={() => setAlternatesUnlocked((value) => !value)}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.65rem] font-semibold transition-colors ${alternatesUnlocked ? 'border-orange-300/40 bg-satisfied-orange/15 text-orange-300' : 'border-white/[0.08] bg-black/20 text-slate-500 hover:text-slate-300'}`}
            title="Déclare que tu as débloqué toutes les recettes alternatives MAM"
          >
            <Sparkles size={13} /> Alternatives {alternatesUnlocked ? 'débloquées' : 'verrouillées'}
          </button>
          <button
            data-testid="settings-optimize"
            aria-pressed={optimizeRecipes}
            onClick={() => setOptimizeRecipes((value) => !value)}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.65rem] font-semibold transition-colors ${optimizeRecipes ? 'border-orange-300/40 bg-satisfied-orange/15 text-orange-300' : 'border-white/[0.08] bg-black/20 text-slate-500 hover:text-slate-300'}`}
            title="Le solveur choisit automatiquement la meilleure recette par item"
          >
            <Gauge size={13} /> Optimisation auto
          </button>
          {optimizeRecipes && (
            <select
              data-testid="settings-criterion"
              value={optimizationCriterion}
              onChange={(event) => setOptimizationCriterion(event.target.value === 'power' ? 'power' : 'buildings')}
              className="premium-select !w-auto !py-1.5 text-xs"
            >
              <option value="buildings">Minimiser les bâtiments</option>
              <option value="power">Minimiser la puissance</option>
            </select>
          )}
          <button
            data-testid="settings-shards"
            aria-pressed={shardsEnabled}
            onClick={toggleShards}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.65rem] font-semibold transition-colors ${shardsEnabled ? 'border-amber-300/40 bg-amber-400/15 text-amber-300' : 'border-white/[0.08] bg-black/20 text-slate-500 hover:text-slate-300'}`}
            title="Autorise la cadence au-delà de 100 % (nécessite des éclats de charge)"
          >
            <Zap size={13} /> Éclats de charge : {shardsEnabled ? 'oui (≤ 250 %)' : 'non (≤ 100 %)'}
          </button>
        </div>

        <div className="mt-4 grid gap-3 rounded-2xl border border-white/[0.06] bg-black/10 p-3 md:grid-cols-[minmax(0,1fr)_150px_auto]">
          <label>
            <span className="eyebrow mb-1.5 block">Item à produire</span>
            <select data-testid="output-item-select" value={newItem} onChange={(event) => setNewItem(event.target.value)} className="premium-select w-full">
              {producibleItems.map((item) => <option key={item.id} value={item.id}>{item.nameFr} — {item.name}</option>)}
            </select>
          </label>
          <label>
            <span className="eyebrow mb-1.5 block">Quantité / min</span>
            <input
              data-testid="output-rate-input"
              type="number"
              min="0.1"
              step="1"
              value={newRate}
              onChange={(event) => setNewRate(event.target.value)}
              className="premium-input !pl-3"
            />
          </label>
          <button data-testid="add-output" onClick={addOutput} className="accent-button mt-0 self-end md:mb-0.5"><Plus size={16} /> Ajouter la sortie</button>
        </div>

        <div className="mt-4 space-y-2">
          {targets.map((target) => {
            const item = productionItemsById.get(target.item)
            const calculated = graph.targets.find((candidate) => candidate.item === target.item)
            const displayedRate = mode === 'inputs' ? calculated?.rate ?? 0 : target.rate
            return (
              <div key={target.item} className="flex flex-col gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.035] p-3 sm:flex-row sm:items-center" data-testid={`target-row-${target.item}`}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <GameIcon src={item?.icon} name={item?.nameFr ?? target.item} color={item?.color} size="sm" className="rounded-lg" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-200">{item?.nameFr ?? target.item}</div>
                    <div className="truncate text-[0.62rem] text-slate-500">{item?.name} · {rateUnit(item)}</div>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-500">
                  <span>Objectif</span>
                  <input
                    data-testid={`target-rate-${target.item}`}
                    type="number"
                    min="0.1"
                    step="1"
                    value={Number(displayedRate.toFixed(2))}
                    onChange={(event) => updateTarget(target.item, event.target.valueAsNumber)}
                    className="premium-input !w-28 !rounded-lg !py-2 !pl-3 font-mono"
                  />
                </label>
                <button onClick={() => removeTarget(target.item)} className="ghost-button !rounded-lg !p-2 hover:!text-rose-300" title={`Retirer ${item?.nameFr ?? target.item}`}><Trash2 size={14} /></button>
              </div>
            )
          })}
          {targets.length === 0 && <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-500">Aucune sortie. Ajoute un item ci-dessus.</p>}
        </div>
      </section>

      <section className="glass-panel rounded-[24px] p-5" data-testid="saved-productions-panel">
        <div className="eyebrow flex items-center gap-2 text-satisfied-orange"><Save size={14} /> Mes productions</div>
        <h3 className="font-display mt-1 text-base font-semibold text-white">Productions sauvegardées</h3>
        <p className="mt-1 max-w-3xl text-[0.65rem] leading-5 text-slate-500">
          Sauvegarde la configuration courante dans ce navigateur. Les sorties d'une production sauvegardée peuvent ensuite alimenter les entrées d'une autre production (panneau Entrées externes, selecteur Source).
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            data-testid="production-name-input"
            value={productionName}
            onChange={(event) => setProductionName(event.target.value)}
            placeholder="Nom de la production"
            className="premium-input flex-1 !py-2"
          />
          <button data-testid="save-production" onClick={saveCurrentProduction} className="accent-button !py-2">
            <Save size={15} /> {activeProductionId ? 'Mettre à jour' : 'Sauvegarder'}
          </button>
          <button data-testid="new-production" onClick={newProduction} className="ghost-button !rounded-xl !py-2 !text-xs">
            <Plus size={14} /> Nouvelle
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {productions.map((production) => (
            <div
              key={production.id}
              data-testid={`production-row-${production.id}`}
              className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center ${activeProductionId === production.id ? 'border-orange-300/40 bg-satisfied-orange/[0.06]' : 'border-white/[0.06] bg-white/[0.025]'}`}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-200">{production.name}</div>
                <div className="truncate text-[0.62rem] text-slate-500">
                  {production.options.targets.map((target) => `${productionItemsById.get(target.item)?.nameFr ?? target.item} ${formatRate(target.rate)}/min`).join(' · ') || 'sans sortie'}
                  {' · '}modifiée le {new Date(production.updatedAt).toLocaleDateString('fr-FR')}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button data-testid={`load-production-${production.id}`} onClick={() => loadProduction(production)} className="chip"><FolderOpen size={13} /> Charger</button>
                <button data-testid={`delete-production-${production.id}`} onClick={() => removeProduction(production.id)} className="ghost-button !rounded-lg !p-2 hover:!text-rose-300" title={`Supprimer ${production.name}`}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
          {productions.length === 0 && (
            <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-600">Aucune production sauvegardée pour l'instant.</p>
          )}
        </div>
      </section>

      {graph.error && <Alert tone="error" title="Production impossible"><p>{graph.error}</p></Alert>}
      {graph.warnings.length > 0 && (
        <Alert tone="warning" title="Points à vérifier">
          <ul className="list-inside list-disc space-y-1">{graph.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
        </Alert>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-5">
          <section className="glass-panel rounded-[22px] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="eyebrow">Resources</div>
                <h3 className="font-display mt-1 text-base font-semibold text-white">Entrées externes</h3>
              </div>
              <button
                onClick={() => { setInputSupplies({}); setInputLinks({}); setMode('outputs') }}
                className="text-slate-600 transition-colors hover:text-orange-300"
                title="Réinitialiser les disponibilités et les sources"
              ><RotateCcw size={14} /></button>
            </div>
            <p className="mt-2 text-[0.65rem] leading-5 text-slate-500">
              Modifie une disponibilité ou lie une production sauvegardée pour passer en mode Entrées. L'entrée au ratio le plus faible limite toute la chaîne.
            </p>
            <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {graph.externalInputs.map((input) => {
                const item = productionItemsById.get(input.item)
                const link = inputLinks[input.item]
                const linkOptions = productionsForItem(input.item)
                const supply = mode === 'inputs'
                  ? input.supply ?? effectiveSupplies[input.item] ?? input.required
                  : effectiveSupplies[input.item] ?? input.required
                return (
                  <div key={input.item} className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                    <div className="flex items-center gap-2">
                      <GameIcon src={item?.icon} name={item?.nameFr ?? input.item} color={item?.color} size="xs" className="rounded-md" />
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-300">{item?.nameFr ?? input.item}</span>
                      <span className="font-mono text-[0.6rem] text-slate-500">requis {formatRate(input.required)}</span>
                    </div>
                    <label className="mt-2 block">
                      <span className="mb-1 flex items-center gap-1 text-[0.6rem] text-slate-500"><Link2 size={11} /> Source</span>
                      <select
                        data-testid={`input-source-${input.item}`}
                        value={link?.productionId ?? ''}
                        onChange={(event) => setInputLink(input.item, event.target.value)}
                        className="premium-select w-full !py-1.5 text-xs"
                      >
                        <option value="">Saisie manuelle</option>
                        {linkOptions.map((production) => (
                          <option key={production.id} value={production.id}>
                            {production.name} — {formatRate(savedOutputRate(production, input.item))}/min
                          </option>
                        ))}
                      </select>
                    </label>
                    {link ? (
                      <label className="mt-2 flex items-center gap-2 text-[0.62rem] text-slate-500">
                        <span className="flex-1">Facteur ×</span>
                        <input
                          data-testid={`input-link-factor-${input.item}`}
                          type="number"
                          min="0"
                          step="0.5"
                          value={link.factor}
                          onChange={(event) => setInputLinkFactor(input.item, event.target.valueAsNumber)}
                          className="premium-input !w-20 !rounded-lg !py-1.5 !pl-2 font-mono text-xs"
                        />
                      </label>
                    ) : (
                      <label className="mt-2 flex items-center gap-2 text-[0.62rem] text-slate-500">
                        <span className="flex-1">Disponible {rateUnit(item)}</span>
                        <input
                          data-testid={`input-supply-${input.item}`}
                          type="number"
                          min="0"
                          step="1"
                          value={Number(supply.toFixed(2))}
                          onChange={(event) => {
                            const value = event.target.valueAsNumber
                            if (!Number.isFinite(value) || value < 0) return
                            setInputSupplies((current) => ({ ...current, [input.item]: value }))
                            setMode('inputs')
                          }}
                          className="premium-input !w-24 !rounded-lg !py-1.5 !pl-2 font-mono text-xs"
                        />
                      </label>
                    )}
                    <div className="mt-1 text-right font-mono text-[0.58rem] text-slate-500">fourni {formatRate(supply)} {rateUnit(item)}</div>
                    {mode === 'inputs' && Math.abs(input.balance) > 0.0001 && (
                      <div className={`mt-1.5 text-right font-mono text-[0.58rem] ${input.balance >= 0 ? 'text-emerald-400' : 'text-rose-300'}`}>
                        {input.balance >= 0 ? '+' : ''}{formatRate(input.balance)} {input.balance >= 0 ? 'disponible' : 'manquant'}
                      </div>
                    )}
                  </div>
                )
              })}
              {graph.externalInputs.length === 0 && <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-600">Aucune ressource externe.</p>}
            </div>
          </section>

          <section className="glass-panel rounded-[22px] p-4">
            <div className="eyebrow">Configuration</div>
            <h3 className="font-display mt-1 text-base font-semibold text-white">Recette de l'intermédiaire</h3>
            <label className="mt-4 block">
              <span className="mb-1.5 block text-[0.65rem] text-slate-500">Item</span>
              <select
                data-testid="recipe-item-select"
                value={selectedItemId}
                onChange={(event) => { setSelectedItem(event.target.value); setSelectedRecipeState(undefined); setSelectedNodeId(`item:${event.target.value}`) }}
                className="premium-select w-full"
              >
                {allProductionItems.map((item) => <option key={item.id} value={item.id}>{item.nameFr}</option>)}
              </select>
            </label>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-[0.65rem] text-slate-500">Recette utilisée</span>
              <select data-testid="recipe-select" value={selectedRecipeId} onChange={(event) => changeRecipe(event.target.value)} className="premium-select w-full" disabled={selectedRecipes.length === 0}>
                {selectedRecipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id} disabled={recipe.alternate && !alternatesUnlocked}>
                    {recipe.alternate ? '★ ' : ''}{recipe.nameFr}{recipe.alternate && !alternatesUnlocked ? ' 🔒' : ''}
                  </option>
                ))}
                {selectedRecipes.length === 0 && <option value="">Aucune recette</option>}
              </select>
            </label>
            {selectedRecipe && (
              <div className="mt-3 rounded-xl border border-white/[0.06] bg-black/15 p-3 text-[0.65rem] leading-5 text-slate-500">
                <div className="flex items-center gap-2 text-slate-300">
                  <GameIcon src={selectedBuilding?.icon} name={selectedBuilding?.nameFr ?? ''} size="xs" className="rounded-md" />
                  {selectedBuilding?.nameFr ?? selectedRecipe.building} · {selectedRecipe.time}s
                </div>
                <div className="mt-2"><span className="text-slate-400">Entrées :</span> {selectedRecipe.inputs.map((io) => `${io.amount}× ${productionItemsById.get(io.item)?.nameFr ?? io.item}`).join(' + ')}</div>
                <div><span className="text-slate-400">Produits :</span> {selectedRecipe.outputs.map((io) => `${io.amount}× ${productionItemsById.get(io.item)?.nameFr ?? io.item}`).join(' + ')}</div>
              </div>
            )}
            <button onClick={resetRecipe} className="ghost-button mt-3 w-full !rounded-xl !py-2 !text-xs"><RotateCcw size={13} /> Recette par défaut</button>
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
              <input data-testid="external-toggle" type="checkbox" checked={selectedIsExternal} onChange={toggleExternal} className="mt-0.5 accent-orange-400" />
              <span>
                <span className="block text-xs font-semibold text-slate-300">Source externe</span>
                <span className="mt-1 block text-[0.62rem] leading-4 text-slate-500">Ne produit pas cet item et supprime sa chaîne amont du graphe.</span>
              </span>
            </label>

            {selectedRecipe && (
              <div className="mt-3 space-y-3 rounded-xl border border-white/[0.06] bg-black/15 p-3" data-testid="machine-settings">
                <div className="eyebrow">Machine (cette recette)</div>
                <div>
                  <div className="flex items-center justify-between text-[0.65rem] text-slate-400">
                    <span>Somersloops</span>
                    <span className="font-mono" data-testid="somersloop-value">{effectiveSomersloops} / {selectedSlots}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <button
                      data-testid="somersloop-minus"
                      disabled={selectedSlots === 0 || effectiveSomersloops <= 0}
                      onClick={() => updateMachineSettings(selectedRecipeId, { somersloops: effectiveSomersloops - 1 })}
                      className="ghost-button !rounded-lg !p-1.5 disabled:opacity-30"
                      title="Retirer un Somersloop"
                    ><Minus size={13} /></button>
                    <input
                      data-testid="somersloop-range"
                      type="range"
                      min={0}
                      max={selectedSlots}
                      value={effectiveSomersloops}
                      disabled={selectedSlots === 0}
                      onChange={(event) => updateMachineSettings(selectedRecipeId, { somersloops: Number(event.target.value) })}
                      className="flex-1 accent-fuchsia-400"
                    />
                    <button
                      data-testid="somersloop-plus"
                      disabled={selectedSlots === 0 || effectiveSomersloops >= selectedSlots}
                      onClick={() => updateMachineSettings(selectedRecipeId, { somersloops: effectiveSomersloops + 1 })}
                      className="ghost-button !rounded-lg !p-1.5 disabled:opacity-30"
                      title="Ajouter un Somersloop"
                    ><Plus size={13} /></button>
                  </div>
                  {selectedSlots === 0 && <p className="mt-1 text-[0.6rem] text-slate-600">Ce bâtiment n'accepte pas de Somersloop.</p>}
                </div>
                <div>
                  <div className="flex items-center justify-between text-[0.65rem] text-slate-400">
                    <span>Cadence</span>
                    <span className="font-mono" data-testid="clock-value">{formatRate(effectiveClock)} %</span>
                  </div>
                  <input
                    data-testid="clock-range"
                    type="range"
                    min={MIN_CLOCK}
                    max={maxClock(shardsEnabled)}
                    value={effectiveClock}
                    onChange={(event) => updateMachineSettings(selectedRecipeId, { clock: Number(event.target.value) })}
                    className="mt-1 w-full accent-sky-400"
                  />
                  <div className="mt-1 flex justify-between text-[0.55rem] text-slate-600">
                    <span>{MIN_CLOCK} %</span>
                    <span>{maxClock(shardsEnabled)} %{shardsEnabled ? '' : ' (active les éclats pour aller plus haut)'}</span>
                  </div>
                  {selectedShards > 0 && (
                    <p className="mt-1 text-[0.6rem] text-amber-300">{selectedShards} éclat{selectedShards > 1 ? 's' : ''} de charge par bâtiment</p>
                  )}
                </div>
                <p className="text-[0.6rem] leading-4 text-slate-500">
                  Sortie ×{formatRate(selectedBoost)} (sans consommer plus d'ingrédients) · puissance ×{formatRate(powerMultiplier(effectiveClock, selectedBoost, selectedBuilding))} par bâtiment. Le réglage s'applique quand cette recette est active dans le graphe.
                </p>
              </div>
            )}
          </section>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <Stat icon={FlaskConical} label="Recettes actives" value={formatRate(graph.totals.recipes)} color="text-violet-300" />
            <Stat icon={Factory} label="Bâtiments équivalent 100 %" value={formatRate(graph.totals.buildings)} color="text-orange-300" testId="summary-buildings" />
            <Stat icon={Zap} label={hasVariablePower ? 'Puissance moyenne' : 'Puissance'} value={`${formatPower(graph.totals.powerAverage)} MW`} color="text-emerald-300" testId="summary-power" />
            <Stat icon={Boxes} label="Entrées externes" value={formatRate(graph.externalInputs.length)} color="text-sky-300" />
            <Stat
              icon={Sparkles}
              label={`Somersloops (max ${SOMERSLOOP_WORLD_COUNT} monde)`}
              value={formatRate(graph.totals.somersloops)}
              color={graph.totals.somersloops > SOMERSLOOP_WORLD_COUNT ? 'text-rose-300' : 'text-fuchsia-300'}
              testId="summary-somersloops"
            />
            <Stat icon={Zap} label="Éclats de charge requis" value={formatRate(graph.totals.shards)} color="text-amber-300" testId="summary-shards" />
          </div>

          {mode === 'inputs' && (
            <div className="flex flex-col gap-2 rounded-2xl border border-sky-400/20 bg-sky-400/[0.055] px-4 py-3 text-xs text-sky-200 sm:flex-row sm:items-center" data-testid="input-scale-banner">
              <ArrowDownToLine size={16} />
              <span>Production ajustée par les disponibilités : facteur <strong className="font-mono">×{formatRate(graph.scale)}</strong>.</span>
              <span className="text-sky-400/70 sm:ml-auto">Les objectifs affichés sont recalculés.</span>
            </div>
          )}

          <ProductionGraph graph={graph} selectedNodeId={selectedNodeId} onSelectNode={selectNode} />
          <p className="text-[0.65rem] leading-5 text-slate-600">
            Les nombres de bâtiments sont fractionnaires pour conserver des ratios exacts. Clique sur une carte pour changer sa recette, la déclarer externe ou régler ses Somersloops et sa cadence. Les sous-produits excédentaires apparaissent en bleu.
          </p>
        </section>
      </div>

      <section className="glass-panel rounded-[22px] p-4" data-testid="buildings-panel">
        <div className="eyebrow flex items-center gap-2"><Factory size={13} /> Usines à construire</div>
        <h3 className="font-display mt-1 text-base font-semibold text-white">Bâtiments requis</h3>
        <p className="mt-1 text-[0.65rem] leading-5 text-slate-500">
          Nombre exact (fractionnaire, pour des ratios parfaits) et arrondi à l'unité supérieure. Les Somersloops et éclats de charge sont comptés sur les bâtiments arrondis.
        </p>
        {graph.buildingSummaries.length > 0 ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[0.6rem] uppercase tracking-wider text-slate-500">
                  <th className="pb-2 pr-2">Bâtiment</th>
                  <th className="pb-2 pr-2">Recettes</th>
                  <th className="pb-2 pr-2 text-right">Exact</th>
                  <th className="pb-2 pr-2 text-right">À construire</th>
                  <th className="pb-2 pr-2 text-right">MW</th>
                  <th className="pb-2 pr-2 text-right">SOM</th>
                  <th className="pb-2 text-right">Éclats</th>
                </tr>
              </thead>
              <tbody>
                {graph.buildingSummaries.map((summary) => {
                  const building = productionBuildingsById.get(summary.buildingId)
                  return (
                    <tr key={summary.buildingId} data-testid={`building-row-${summary.buildingId}`} className="border-t border-white/[0.05]">
                      <td className="py-2 pr-2">
                        <div className="flex items-center gap-2">
                          <GameIcon src={building?.icon} name={building?.nameFr ?? ''} size="xs" className="rounded-md" />
                          <span className="font-semibold text-slate-200">{building?.nameFr ?? summary.buildingId}</span>
                        </div>
                      </td>
                      <td className="py-2 pr-2 text-slate-500">{summary.recipeIds.length}</td>
                      <td className="py-2 pr-2 text-right font-mono text-slate-300">{formatRate(summary.count)}</td>
                      <td className="py-2 pr-2 text-right font-mono font-bold text-orange-300">{formatRate(summary.roundedCount)}</td>
                      <td className="py-2 pr-2 text-right font-mono text-slate-300">{formatPower(summary.powerAverage)}</td>
                      <td className="py-2 pr-2 text-right font-mono text-fuchsia-300">{formatRate(summary.somersloops)}</td>
                      <td className="py-2 text-right font-mono text-amber-300">{formatRate(summary.shards)}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-white/[0.09] text-slate-300">
                  <td className="py-2 pr-2 font-semibold">Total</td>
                  <td className="py-2 pr-2">{graph.totals.recipes}</td>
                  <td className="py-2 pr-2 text-right font-mono">{formatRate(graph.totals.buildings)}</td>
                  <td className="py-2 pr-2 text-right font-mono font-bold text-orange-300">{formatRate(graph.buildingSummaries.reduce((total, entry) => total + entry.roundedCount, 0))}</td>
                  <td className="py-2 pr-2 text-right font-mono">{formatPower(graph.totals.powerAverage)}</td>
                  <td className="py-2 pr-2 text-right font-mono text-fuchsia-300">{formatRate(graph.totals.somersloops)}</td>
                  <td className="py-2 text-right font-mono text-amber-300">{formatRate(graph.totals.shards)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-600">Aucun bâtiment à construire.</p>
        )}
        {graph.totals.shards > 0 && (
          <div className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-3 text-[0.65rem] leading-5 text-amber-200" data-testid="shard-cost-panel">
            <div className="font-semibold">Coût des éclats de charge : {formatRate(graph.totals.shards)} éclats au total</div>
            <div>
              Équivalent au choix : {formatRate(shardCost.blue)} électrolimaces bleues (1 limace → 1 éclat), {formatRate(shardCost.yellow)} jaunes (1 → 2) ou {formatRate(shardCost.purple)} violettes (1 → 5) — recettes au Constructeur ou à l'Établi.
            </div>
            <div>Ou {formatRate(shardCost.couponPacks)} pack(s) de {COUPONS_PER_SHARD_PACK} coupons AWESOME ({COUPONS_PER_SHARD_PACK} coupons → {COUPONS_PER_SHARD_PACK} éclats, après recherche « Éclats de charge synthétiques »).</div>
          </div>
        )}
        {graph.totals.somersloops > SOMERSLOOP_WORLD_COUNT && (
          <div className="mt-3 rounded-xl border border-rose-400/25 bg-rose-400/[0.06] p-3 text-[0.65rem] leading-5 text-rose-200" data-testid="somersloop-warning">
            Attention : {formatRate(graph.totals.somersloops)} Somersloops requis alors que le monde n'en contient que {SOMERSLOOP_WORLD_COUNT}.
          </div>
        )}
      </section>

      <section className="glass-panel rounded-[22px] p-4" data-testid="recipe-choice-panel">
        <div className="eyebrow flex items-center gap-2"><FlaskConical size={13} /> Recettes</div>
        <h3 className="font-display mt-1 text-base font-semibold text-white">Choix des recettes par item</h3>
        <p className="mt-1 text-[0.65rem] leading-5 text-slate-500">
          ★ recette alternative MAM · 🔒 verrouillée (active « Alternatives débloquées »). Avec l'optimisation auto, le solveur choisit la recette ; une sélection manuelle reprend la main sur cet item.
        </p>
        {recipeChoiceItems.length > 0 ? (
          <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {recipeChoiceItems.map((item) => {
              const itemInfo = productionItemsById.get(item)
              const recipes = productionCalculator.recipesForItem(item, true)
              const effective = graph.selectedRecipes[item] ?? productionCalculator.defaultRecipe(item, alternatesUnlocked)?.id ?? ''
              const overridden = Boolean(recipeOverrides[item])
              return (
                <div key={item} className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5" data-testid={`recipe-choice-${item}`}>
                  <div className="flex items-center gap-2">
                    <GameIcon src={itemInfo?.icon} name={itemInfo?.nameFr ?? item} color={itemInfo?.color} size="xs" className="rounded-md" />
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-300">{itemInfo?.nameFr ?? item}</span>
                    {overridden && <span className="rounded-full bg-orange-400/15 px-1.5 py-0.5 text-[0.5rem] font-bold text-orange-300">manuel</span>}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <select
                      value={effective}
                      onChange={(event) => changeRecipeFor(item, event.target.value)}
                      className="premium-select w-full !py-1.5 text-xs"
                    >
                      {recipes.map((recipe) => (
                        <option key={recipe.id} value={recipe.id} disabled={recipe.alternate && !alternatesUnlocked}>
                          {recipe.alternate ? '★ ' : ''}{recipe.nameFr}{recipe.alternate && !alternatesUnlocked ? ' 🔒' : ''}
                        </option>
                      ))}
                    </select>
                    {optimizeRecipes && overridden && (
                      <button
                        data-testid={`recipe-choice-auto-${item}`}
                        onClick={() => clearRecipeOverride(item)}
                        title="Remettre cet item en optimisation auto"
                        className="ghost-button !rounded-lg !p-1.5"
                      ><RotateCcw size={12} /></button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-600">Aucune recette dans le graphe courant.</p>
        )}
      </section>

      {Object.keys(inputLinks).length > 0 && (
        <section className="glass-panel rounded-[22px] p-4" data-testid="upstream-panel">
          <div className="eyebrow flex items-center gap-2"><Link2 size={13} /> Chaîne amont</div>
          <h3 className="font-display mt-1 text-base font-semibold text-white">Besoins des productions liées</h3>
          <p className="mt-1 text-[0.65rem] leading-5 text-slate-500">
            Ressources externes nécessaires aux productions sauvegardées utilisées comme sources (récursif, avec leurs facteurs).
          </p>
          {upstreamNeeds.length > 0 ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {upstreamNeeds.map((need) => {
                const item = productionItemsById.get(need.item)
                return (
                  <div key={need.item} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5">
                    <GameIcon src={item?.icon} name={item?.nameFr ?? need.item} color={item?.color} size="xs" className="rounded-md" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-slate-300">{item?.nameFr ?? need.item}</div>
                      <div className="truncate text-[0.58rem] text-slate-500">{need.sources.join(' · ')}</div>
                    </div>
                    <span className="font-mono text-xs text-sky-300">{formatRate(need.rate)} {rateUnit(item)}</span>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="mt-3 rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-600">Les productions liées n'ont pas de besoin externe enregistré.</p>
          )}
        </section>
      )}
    </div>
  )
}

function Stat({ icon: Icon, label, value, color, testId }: {
  icon: typeof Factory
  label: string
  value: string
  color: string
  testId?: string
}) {
  return (
    <div className="glass-panel rounded-2xl p-4" data-testid={testId}>
      <Icon size={16} className={color} />
      <div className="font-display mt-2 truncate text-xl font-bold text-white">{value}</div>
      <div className="mt-1 text-[0.6rem] leading-4 text-slate-500">{label}</div>
    </div>
  )
}

function Alert({ tone, title, children }: { tone: 'error' | 'warning'; title: string; children: ReactNode }) {
  return (
    <div className={`flex gap-3 rounded-2xl border px-4 py-3 text-xs leading-5 ${tone === 'error' ? 'border-rose-400/25 bg-rose-400/[0.07] text-rose-200' : 'border-amber-400/20 bg-amber-400/[0.055] text-amber-200'}`} role="alert">
      <AlertTriangle size={17} className="mt-0.5 shrink-0" />
      <div><strong className="mb-1 block">{title}</strong>{children}</div>
    </div>
  )
}

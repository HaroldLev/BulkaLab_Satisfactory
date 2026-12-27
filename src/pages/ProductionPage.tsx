import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Database,
  Factory,
  FlaskConical,
  Plus,
  RotateCcw,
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
import type { OutputTarget, ProductionMode, ProductionNode } from '../lib/production/types'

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
  const [targets, setTargets] = useState<OutputTarget[]>(DEFAULT_TARGETS)
  const [newItem, setNewItem] = useState('Desc_Rubber_C')
  const [newRate, setNewRate] = useState('20')
  const [mode, setMode] = useState<ProductionMode>('outputs')
  const [recipeOverrides, setRecipeOverrides] = useState<Record<string, string>>({})
  const [externalOverrides, setExternalOverrides] = useState<Record<string, boolean>>({})
  const [inputSupplies, setInputSupplies] = useState<Record<string, number>>({})
  const [selectedItem, setSelectedItem] = useState('Desc_Plastic_C')
  const [selectedRecipeState, setSelectedRecipeState] = useState<string>()
  const [selectedNodeId, setSelectedNodeId] = useState<string>()

  const graph = useMemo(() => productionCalculator.calculate({
    targets,
    recipeOverrides,
    externalOverrides,
    mode,
    inputSupplies,
  }), [targets, recipeOverrides, externalOverrides, mode, inputSupplies])

  const selectedItemId = productionItemsById.has(selectedItem)
    ? selectedItem
    : targets[0]?.item ?? producibleItems[0]?.id ?? ''
  const selectedRecipes = productionCalculator.recipesForItem(selectedItemId)
  const selectedRecipeId = selectedRecipeState ??
    recipeOverrides[selectedItemId] ??
    productionCalculator.defaultRecipe(selectedItemId)?.id ??
    ''
  const selectedRecipe = productionRecipesById.get(selectedRecipeId)
  const selectedBuilding = productionBuildingsById.get(selectedRecipe?.building ?? '')
  const selectedIsExternal = graph.externalItems.includes(selectedItemId)
  const hasVariablePower = graph.nodes.some((node) =>
    node.kind === 'recipe' && productionRecipesById.get(node.recipeId)?.variablePower,
  )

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
    setMode('outputs')
    setSelectedItem(copy[0]?.item ?? '')
    setSelectedRecipeState(undefined)
    setSelectedNodeId(undefined)
  }

  const changeRecipe = (recipeId: string) => {
    setSelectedRecipeState(recipeId)
    setRecipeOverrides((current) => ({ ...current, [selectedItemId]: recipeId }))
    setSelectedNodeId(`recipe:${recipeId}`)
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

  return (
    <div className="space-y-5">
      <section className="glass-panel rounded-[24px] p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="eyebrow flex items-center gap-2 text-satisfied-orange"><Factory size={14} /> Production designer</div>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white">Construis ta chaîne de production</h2>
            <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500">
              Choisis une ou plusieurs sorties. Le solveur calcule les recettes, les bâtiments fractionnaires à 100 %, les sous-produits et les ressources externes.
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
                onClick={() => { setInputSupplies({}); setMode('outputs') }}
                className="text-slate-600 transition-colors hover:text-orange-300"
                title="Réinitialiser les disponibilités"
              ><RotateCcw size={14} /></button>
            </div>
            <p className="mt-2 text-[0.65rem] leading-5 text-slate-500">
              Modifie une disponibilité pour passer en mode Entrées. L’entrée au ratio le plus faible limite toute la chaîne.
            </p>
            <div className="mt-4 max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {graph.externalInputs.map((input) => {
                const item = productionItemsById.get(input.item)
                const supply = mode === 'inputs' ? input.supply ?? input.required : inputSupplies[input.item] ?? input.required
                return (
                  <div key={input.item} className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                    <div className="flex items-center gap-2">
                      <GameIcon src={item?.icon} name={item?.nameFr ?? input.item} color={item?.color} size="xs" className="rounded-md" />
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-300">{item?.nameFr ?? input.item}</span>
                      <span className="font-mono text-[0.6rem] text-slate-500">requis {formatRate(input.required)}</span>
                    </div>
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
            <h3 className="font-display mt-1 text-base font-semibold text-white">Recette de l’intermédiaire</h3>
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
                {selectedRecipes.map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.alternate ? '★ ' : ''}{recipe.nameFr}</option>)}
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
          </section>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={FlaskConical} label="Recettes actives" value={formatRate(graph.totals.recipes)} color="text-violet-300" />
            <Stat icon={Factory} label="Bâtiments équivalent 100 %" value={formatRate(graph.totals.buildings)} color="text-orange-300" testId="summary-buildings" />
            <Stat icon={Zap} label={hasVariablePower ? 'Puissance moyenne' : 'Puissance'} value={`${formatPower(graph.totals.powerAverage)} MW`} color="text-emerald-300" testId="summary-power" />
            <Stat icon={Boxes} label="Entrées externes" value={formatRate(graph.externalInputs.length)} color="text-sky-300" />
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
            Les nombres de bâtiments sont fractionnaires pour conserver des ratios exacts à 100 %. Clique sur une carte pour changer sa recette ou la déclarer externe. Les sous-produits excédentaires apparaissent en bleu.
          </p>
        </section>
      </div>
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

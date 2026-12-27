import { useMemo, useState } from 'react'
import { Clock3, FlaskConical, Search, Zap } from 'lucide-react'
import { recipes, buildings, getItem, getBuilding } from '../data'
import { GameIcon, ItemBadge, ItemIcon } from '../components/ItemBadge'
import { productionPerMin } from '../types'
import type { RecipeIO } from '../types'

const rateFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

export default function RecipesPage() {
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [altFilter, setAltFilter] = useState<'all' | 'standard' | 'alternate'>('all')
  const productionBuildings = useMemo(() => buildings.filter((building) => building.category === 'production'), [])

  const filtered = useMemo(() => recipes.filter((recipe) => {
    const matchBuilding = buildingFilter === 'all' || recipe.building === buildingFilter
    const matchAlt = altFilter === 'all' || (altFilter === 'alternate' && recipe.alternate) || (altFilter === 'standard' && !recipe.alternate)
    const q = search.toLowerCase()
    const matchSearch = !q || recipe.name.toLowerCase().includes(q) || recipe.nameFr.toLowerCase().includes(q) ||
      recipe.outputs.some((output) => getItem(output.item)?.nameFr.toLowerCase().includes(q)) ||
      recipe.inputs.some((input) => getItem(input.item)?.nameFr.toLowerCase().includes(q))
    return matchBuilding && matchAlt && matchSearch
  }), [search, buildingFilter, altFilter])

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-[22px] p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <label className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="premium-input" placeholder="Rechercher une recette, un ingrédient ou un produit…" />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select value={buildingFilter} onChange={(event) => setBuildingFilter(event.target.value)} className="premium-select">
              <option value="all">Tous les bâtiments</option>
              {productionBuildings.map((building) => <option key={building.id} value={building.id}>{building.nameFr}</option>)}
            </select>
            <select value={altFilter} onChange={(event) => setAltFilter(event.target.value as typeof altFilter)} className="premium-select">
              <option value="all">Toutes les recettes</option>
              <option value="standard">Standards</option>
              <option value="alternate">Alternatives MAM</option>
            </select>
            <span className="px-2 font-mono text-xs text-slate-500">{filtered.length} / {recipes.length}</span>
          </div>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((recipe) => {
            const building = getBuilding(recipe.building)
            const outputItem = getItem(recipe.outputs[0]?.item)
            const perMin = productionPerMin(recipe)
            return (
              <article key={recipe.id} className="glass-panel glass-panel-hover rounded-[22px] p-5">
                <div className="flex items-start gap-4">
                  {outputItem ? <ItemIcon item={outputItem} size="md" /> : <GameIcon name={recipe.nameFr} size="md" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[0.95rem] font-semibold text-white">{recipe.nameFr}</h3>
                      {recipe.alternate && <span className="rounded-full border border-violet-400/20 bg-violet-400/10 px-2 py-0.5 text-[0.6rem] font-bold text-violet-300">MAM</span>}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] text-slate-500">
                      <span className="flex items-center gap-1.5">
                        {building && <GameIcon src={building.icon} name={building.nameFr} size="xs" className="rounded-md" />}
                        {building?.nameFr ?? recipe.building}
                      </span>
                      <span className="flex items-center gap-1"><Clock3 size={11} /> {recipe.time}s</span>
                      <span>Tier {recipe.tier}</span>
                    </div>
                  </div>
                  <div className="shrink-0 rounded-xl border border-orange-400/15 bg-orange-400/[0.07] px-3 py-2 text-right">
                    <div className="flex items-center justify-end gap-1 font-mono text-sm font-semibold text-orange-300"><Zap size={12} />{rateFormatter.format(perMin)}/min</div>
                    <div className="mt-0.5 text-[0.55rem] uppercase tracking-wider text-slate-600">à 100%</div>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 border-t border-white/[0.055] pt-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
                  <IoList title="Entrées" items={recipe.inputs} />
                  <div className="hidden h-8 w-8 items-center justify-center rounded-full border border-orange-400/20 bg-orange-400/[0.07] text-satisfied-orange lg:flex">→</div>
                  <IoList title="Produits" items={recipe.outputs} align="right" />
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="glass-panel flex flex-col items-center rounded-[24px] px-6 py-16 text-center">
          <FlaskConical size={36} className="text-slate-700" />
          <h3 className="font-display mt-4 text-lg font-semibold text-slate-300">Aucune recette trouvée</h3>
          <p className="mt-2 text-sm text-slate-600">Modifiez votre recherche ou les filtres.</p>
        </div>
      )}
    </div>
  )
}

function IoList({ title, items, align = 'left' }: { title: string; items: RecipeIO[]; align?: 'left' | 'right' }) {
  return (
    <div className={align === 'right' ? 'lg:text-right' : ''}>
      <div className="eyebrow mb-2">{title}</div>
      <div className={`flex flex-wrap gap-2 ${align === 'right' ? 'lg:justify-end' : ''}`}>
        {items.length === 0 && <span className="text-xs italic text-slate-600">Rien</span>}
        {items.map((io, index) => {
          const item = getItem(io.item)
          return (
            <span key={`${io.item}-${index}`} className="inline-flex items-center gap-1.5">
              <span className="font-mono text-[0.65rem] text-slate-500">{io.amount}×</span>
              {item ? <ItemBadge item={item} /> : <span className="text-xs text-slate-500">{io.item}</span>}
            </span>
          )
        })}
      </div>
    </div>
  )
}

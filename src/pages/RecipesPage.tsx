import { useMemo, useState } from 'react'
import { recipes, buildings, getItem, getBuilding } from '../data'
import { ItemBadge } from '../components/ItemBadge'
import { productionPerMin } from '../types'

export default function RecipesPage() {
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [altFilter, setAltFilter] = useState<'all' | 'standard' | 'alternate'>('all')

  const productionBuildings = useMemo(
    () => buildings.filter((b) => b.category === 'production'),
    [],
  )

  const filtered = useMemo(() => {
    return recipes.filter((r) => {
      const matchBuilding = buildingFilter === 'all' || r.building === buildingFilter
      const matchAlt =
        altFilter === 'all' ||
        (altFilter === 'alternate' && r.alternate) ||
        (altFilter === 'standard' && !r.alternate)
      const q = search.toLowerCase()
      const matchSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.nameFr.toLowerCase().includes(q) ||
        r.outputs.some((o) => getItem(o.item)?.nameFr.toLowerCase().includes(q)) ||
        r.inputs.some((i) => getItem(i.item)?.nameFr.toLowerCase().includes(q))
      return matchBuilding && matchAlt && matchSearch
    })
  }, [search, buildingFilter, altFilter])

  return (
    <div className="space-y-4">
      <div className="flex gap-3 flex-wrap items-center">
        <input
          type="text"
          placeholder="Rechercher une recette ou un item..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-satisfied-panel border border-satisfied-border rounded-lg px-4 py-2 text-sm flex-1 min-w-48 focus:outline-none focus:border-satisfied-orange placeholder:text-satisfied-muted"
        />
        <select
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          className="bg-satisfied-panel border border-satisfied-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-satisfied-orange"
        >
          <option value="all">Tous les bâtiments</option>
          {productionBuildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.nameFr}
            </option>
          ))}
        </select>
        <select
          value={altFilter}
          onChange={(e) => setAltFilter(e.target.value as typeof altFilter)}
          className="bg-satisfied-panel border border-satisfied-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-satisfied-orange"
        >
          <option value="all">Toutes</option>
          <option value="standard">Standards</option>
          <option value="alternate">Alternatives (MAM)</option>
        </select>
        <span className="text-sm text-satisfied-muted font-mono">
          {filtered.length} / {recipes.length}
        </span>
      </div>

      <div className="grid gap-3">
        {filtered.map((recipe) => {
          const building = getBuilding(recipe.building)
          const perMin = productionPerMin(recipe)
          return (
            <div
              key={recipe.id}
              className="bg-satisfied-panel rounded-xl border border-satisfied-border p-4 hover:border-satisfied-orange/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">{recipe.nameFr}</span>
                    {recipe.alternate && (
                      <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                        MAM
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-satisfied-muted mt-0.5">
                    {building?.nameFr ?? recipe.building} · {recipe.time}s · Tier {recipe.tier}
                  </div>
                </div>
                <div className="text-right text-xs text-satisfied-muted font-mono">
                  <div className="text-satisfied-orange font-semibold">
                    {perMin % 1 === 0 ? perMin : perMin.toFixed(1)}/min
                  </div>
                  <div>par bâtiment à 100%</div>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-3 flex-wrap text-sm">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {recipe.inputs.map((inp, i) => (
                    <span key={i} className="flex items-center gap-1.5">
                      {i > 0 && <span className="text-satisfied-muted">+</span>}
                      <span className="font-mono text-satisfied-muted">{inp.amount}×</span>
                      <ItemBadge item={getItem(inp.item) ?? {
                        id: inp.item, name: inp.item, nameFr: inp.item,
                        category: 'misc', tier: 0, stackSize: 100,
                      }} />
                    </span>
                  ))}
                  {recipe.inputs.length === 0 && (
                    <span className="text-satisfied-muted italic">Rien</span>
                  )}
                </div>
                <span className="text-satisfied-orange font-bold">→</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {recipe.outputs.map((out, i) => (
                    <span key={i} className="flex items-center gap-1.5">
                      {i > 0 && <span className="text-satisfied-muted">+</span>}
                      <span className="font-mono text-satisfied-muted">{out.amount}×</span>
                      <ItemBadge item={getItem(out.item) ?? {
                        id: out.item, name: out.item, nameFr: out.item,
                        category: 'misc', tier: 0, stackSize: 100,
                      }} />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="p-8 text-center text-satisfied-muted bg-satisfied-panel rounded-xl border border-satisfied-border">
          Aucune recette trouvée.
        </div>
      )}
    </div>
  )
}

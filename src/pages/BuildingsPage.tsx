import { useMemo, useState } from 'react'
import { buildings, recipesForBuilding, generatorFuels, getItem } from '../data'

const CATEGORY_LABELS: Record<string, string> = {
  production: 'Production',
  power: 'Énergie',
  mining: 'Extraction',
  logistics: 'Logistique',
  storage: 'Stockage',
  utility: 'Utilitaires',
}

export default function BuildingsPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [expanded, setExpanded] = useState<string | null>(null)

  const categories = useMemo(() => [...new Set(buildings.map((b) => b.category))], [])

  const filtered = useMemo(() => {
    return buildings.filter((b) => {
      const matchCat = category === 'all' || b.category === category
      const q = search.toLowerCase()
      const matchSearch =
        !q || b.name.toLowerCase().includes(q) || b.nameFr.toLowerCase().includes(q)
      return matchCat && matchSearch
    })
  }, [search, category])

  return (
    <div className="space-y-4">
      <div className="flex gap-3 flex-wrap items-center">
        <input
          type="text"
          placeholder="Rechercher un bâtiment..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-satisfied-panel border border-satisfied-border rounded-lg px-4 py-2 text-sm flex-1 min-w-48 focus:outline-none focus:border-satisfied-orange placeholder:text-satisfied-muted"
        />
        <span className="text-sm text-satisfied-muted font-mono">
          {filtered.length} / {buildings.length}
        </span>
      </div>

      <div className="flex gap-1 flex-wrap">
        <FilterChip active={category === 'all'} onClick={() => setCategory('all')}>
          Tous
        </FilterChip>
        {categories.map((c) => (
          <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>
            {CATEGORY_LABELS[c] ?? c}
          </FilterChip>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((b) => {
          const recipeCount = recipesForBuilding(b.id).length
          const fuels = generatorFuels.filter((f) => f.building === b.id)
          const isOpen = expanded === b.id
          return (
            <div
              key={b.id}
              className="bg-satisfied-panel rounded-xl border border-satisfied-border overflow-hidden"
            >
              <button
                onClick={() => setExpanded(isOpen ? null : b.id)}
                className="w-full p-4 text-left hover:bg-satisfied-dark/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{b.nameFr}</div>
                    <div className="text-xs text-satisfied-muted">{b.name}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-mono font-bold text-sm ${
                        b.power < 0 ? 'text-green-400' : b.power > 0 ? 'text-orange-400' : 'text-satisfied-muted'
                      }`}
                    >
                      {b.power < 0 ? `+${-b.power}` : b.power} MW
                    </span>
                    <div className="text-xs text-satisfied-muted">
                      {b.power < 0 ? 'production' : b.power > 0 ? 'consommation' : 'passif'}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-2 flex-wrap">
                  <span className="text-xs bg-satisfied-dark px-2 py-0.5 rounded text-satisfied-muted">
                    {CATEGORY_LABELS[b.category] ?? b.category}
                  </span>
                  <span className="text-xs bg-satisfied-dark px-2 py-0.5 rounded text-satisfied-muted">
                    Tier {b.tier}
                  </span>
                  {recipeCount > 0 && (
                    <span className="text-xs bg-satisfied-dark px-2 py-0.5 rounded text-satisfied-muted">
                      {recipeCount} recette{recipeCount > 1 ? 's' : ''}
                    </span>
                  )}
                  {b.hasFluidPorts && (
                    <span className="text-xs bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded">
                      💧 Fluides
                    </span>
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-0 border-t border-satisfied-border/50 text-sm space-y-2">
                  {b.description && (
                    <p className="text-satisfied-muted pt-3">{b.description}</p>
                  )}
                  <div className="flex gap-4 text-xs text-satisfied-muted flex-wrap">
                    {b.inputPorts !== undefined && <span>Entrées : {b.inputPorts}</span>}
                    {b.outputPorts !== undefined && <span>Sorties : {b.outputPorts}</span>}
                  </div>
                  {fuels.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs font-semibold uppercase text-satisfied-muted mb-1">
                        Combustibles acceptés
                      </div>
                      <table className="w-full text-xs">
                        <tbody>
                          {fuels.map((f, i) => (
                            <tr key={i} className="border-t border-satisfied-border/30">
                              <td className="py-1">{getItem(f.fuel)?.nameFr ?? f.fuel}</td>
                              <td className="py-1 text-right font-mono text-green-400">
                                {f.powerOutput} MW
                              </td>
                              <td className="py-1 text-right font-mono text-satisfied-muted">
                                {f.consumptionPerMin}/min
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="p-8 text-center text-satisfied-muted bg-satisfied-panel rounded-xl border border-satisfied-border">
          Aucun bâtiment trouvé.
        </div>
      )}
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
        active
          ? 'bg-satisfied-orange text-satisfied-darker'
          : 'bg-satisfied-panel text-satisfied-muted hover:text-satisfied-text border border-satisfied-border'
      }`}
    >
      {children}
    </button>
  )
}

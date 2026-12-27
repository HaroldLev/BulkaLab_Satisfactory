import { useMemo, useState } from 'react'
import { ChevronDown, Factory, Search, Zap } from 'lucide-react'
import { buildings, recipesForBuilding, generatorFuels, getItem } from '../data'
import { GameIcon, ItemIcon } from '../components/ItemBadge'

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
  const categories = useMemo(() => [...new Set(buildings.map((building) => building.category))], [])

  const filtered = useMemo(() => buildings.filter((building) => {
    const matchCat = category === 'all' || building.category === category
    const q = search.toLowerCase()
    return matchCat && (!q || building.name.toLowerCase().includes(q) || building.nameFr.toLowerCase().includes(q))
  }), [search, category])

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-[22px] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="premium-input" placeholder="Rechercher un bâtiment…" />
          </label>
          <span className="font-mono text-xs text-slate-500">{filtered.length} / {buildings.length}</span>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setCategory('all')} className={`chip ${category === 'all' ? 'chip-active' : ''}`}>Tous</button>
          {categories.map((item) => (
            <button key={item} onClick={() => setCategory(item)} className={`chip ${category === item ? 'chip-active' : ''}`}>{CATEGORY_LABELS[item] ?? item}</button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((building) => {
            const recipeCount = recipesForBuilding(building.id).length
            const fuels = generatorFuels.filter((fuel) => fuel.building === building.id)
            const isOpen = expanded === building.id
            const powerColor = building.power < 0 ? 'text-emerald-300 border-emerald-400/20 bg-emerald-400/[0.07]' : building.power > 0 ? 'text-orange-300 border-orange-400/20 bg-orange-400/[0.07]' : 'text-slate-400 border-white/10 bg-white/[0.03]'
            return (
              <article key={building.id} className={`glass-panel overflow-hidden rounded-[22px] transition-colors ${isOpen ? 'border-satisfied-orange/25' : ''}`}>
                <button onClick={() => setExpanded(isOpen ? null : building.id)} className="w-full p-5 text-left">
                  <div className="flex items-start gap-4">
                    <GameIcon src={building.icon} name={building.nameFr} size="lg" color={building.power < 0 ? '#5ee0a0' : '#ff9f43'} className="transition-transform duration-300 hover:scale-105" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display truncate text-[0.95rem] font-semibold text-white">{building.nameFr}</h3>
                          <div className="mt-0.5 truncate text-[0.68rem] text-slate-500">{building.name}</div>
                        </div>
                        <ChevronDown size={16} className={`mt-1 shrink-0 text-slate-600 transition-transform ${isOpen ? 'rotate-180 text-satisfied-orange' : ''}`} />
                      </div>
                      <div className={`mt-3 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${powerColor}`}>
                        <Zap size={12} /> {building.power < 0 ? `+${-building.power}` : building.power} MW
                        <span className="font-sans text-[0.55rem] font-medium uppercase tracking-wider opacity-60">{building.power < 0 ? 'production' : building.power > 0 ? 'conso.' : 'passif'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="chip">{CATEGORY_LABELS[building.category] ?? building.category}</span>
                    <span className="chip">Tier {building.tier}</span>
                    {recipeCount > 0 && <span className="chip">{recipeCount} recette{recipeCount > 1 ? 's' : ''}</span>}
                    {building.hasFluidPorts && <span className="chip border-cyan-400/15 text-cyan-300">● Fluides</span>}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-white/[0.055] bg-black/10 px-5 py-4 text-sm">
                    {building.description && <p className="text-xs leading-6 text-slate-400">{building.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-4 font-mono text-[0.65rem] text-slate-500">
                      {building.inputPorts !== undefined && <span>ENTRÉES <span className="text-slate-300">{building.inputPorts}</span></span>}
                      {building.outputPorts !== undefined && <span>SORTIES <span className="text-slate-300">{building.outputPorts}</span></span>}
                    </div>
                    {fuels.length > 0 && (
                      <div className="mt-4">
                        <div className="eyebrow mb-2">Combustibles acceptés</div>
                        <div className="space-y-1.5">
                          {fuels.map((fuel, index) => {
                            const item = getItem(fuel.fuel)
                            return (
                              <div key={index} className="flex items-center gap-2 rounded-xl border border-white/[0.05] bg-white/[0.025] px-3 py-2 text-xs">
                                {item && <ItemIcon item={item} size="xs" className="rounded-md" />}
                                <span className="min-w-0 flex-1 truncate text-slate-300">{item?.nameFr ?? fuel.fuel}</span>
                                <span className="font-mono text-emerald-300">{fuel.powerOutput} MW</span>
                                <span className="font-mono text-slate-500">{fuel.consumptionPerMin}/min</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <div className="glass-panel flex flex-col items-center rounded-[24px] px-6 py-16 text-center">
          <Factory size={36} className="text-slate-700" />
          <h3 className="font-display mt-4 text-lg font-semibold text-slate-300">Aucun bâtiment trouvé</h3>
          <p className="mt-2 text-sm text-slate-600">Essayez une autre recherche.</p>
        </div>
      )}
    </div>
  )
}

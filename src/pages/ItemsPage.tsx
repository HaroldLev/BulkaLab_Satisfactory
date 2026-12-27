import { useMemo, useState } from 'react'
import { PackageOpen, Search, Zap } from 'lucide-react'
import { items } from '../data'
import { CategoryBadge, ItemIcon } from '../components/ItemBadge'

const CATEGORY_FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: 'raw', label: 'Brutes' },
  { id: 'ingot', label: 'Lingots' },
  { id: 'component', label: 'Composants' },
  { id: 'fluid', label: 'Fluides' },
  { id: 'fuel', label: 'Combustibles' },
  { id: 'nuclear', label: 'Nucléaire' },
  { id: 'equipment', label: 'Équipements' },
  { id: 'misc', label: 'Divers' },
]

export default function ItemsPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')

  const filtered = useMemo(() => items.filter((item) => {
    const matchCat = category === 'all' || item.category === category
    const q = search.toLowerCase()
    const matchSearch = !q || item.name.toLowerCase().includes(q) || item.nameFr.toLowerCase().includes(q) || item.id.includes(q)
    return matchCat && matchSearch
  }), [search, category])

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-[22px] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="premium-input" placeholder="Rechercher par nom français, anglais ou identifiant…" />
          </label>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="font-mono text-xs text-slate-500">{filtered.length} / {items.length}</span>
            <span className="chip"><PackageOpen size={13} /> {items.filter((item) => item.icon).length} icônes</span>
          </div>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {CATEGORY_FILTERS.map((filter) => (
            <button key={filter.id} onClick={() => setCategory(filter.id)} className={`chip ${category === filter.id ? 'chip-active' : ''}`}>
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((item) => (
            <article key={item.id} className="glass-panel glass-panel-hover group relative overflow-hidden rounded-[22px] p-5">
              <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-0 blur-2xl transition-opacity group-hover:opacity-100" style={{ backgroundColor: `${item.color ?? '#ff9f43'}22` }} />
              <div className="relative flex items-start gap-4">
                <ItemIcon item={item} size="lg" className="transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display truncate text-[0.95rem] font-semibold text-white" title={item.nameFr}>{item.nameFr}</h3>
                    <span className="shrink-0 rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[0.6rem] text-slate-600">T{item.tier}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[0.68rem] text-slate-500">{item.name}</div>
                  <div className="mt-3"><CategoryBadge category={item.category} />{item.isFluid && <span className="ml-2 text-cyan-300" title="Fluide transportable en pipeline">●</span>}</div>
                </div>
              </div>
              {item.description && <p className="relative mt-4 line-clamp-2 min-h-8 text-xs leading-5 text-slate-500">{item.description}</p>}
              <div className="relative mt-4 flex items-center justify-between border-t border-white/[0.055] pt-3 font-mono text-[0.65rem] text-slate-500">
                <span>STACK <span className="text-slate-300">{item.stackSize}</span></span>
                <span className="flex items-center gap-1"><Zap size={11} className="text-satisfied-orange" /> {item.energyValue ? `${item.energyValue} MJ` : '—'}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="glass-panel flex flex-col items-center rounded-[24px] px-6 py-16 text-center">
          <PackageOpen size={36} className="text-slate-700" />
          <h3 className="font-display mt-4 text-lg font-semibold text-slate-300">Aucun item trouvé</h3>
          <p className="mt-2 text-sm text-slate-600">Essayez un autre nom ou une autre catégorie.</p>
        </div>
      )}
    </div>
  )
}

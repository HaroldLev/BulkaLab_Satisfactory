import { useMemo, useState } from 'react'
import { items } from '../data'
import { CategoryBadge } from '../components/ItemBadge'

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

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchCat = category === 'all' || item.category === category
      const q = search.toLowerCase()
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.nameFr.toLowerCase().includes(q) ||
        item.id.includes(q)
      return matchCat && matchSearch
    })
  }, [search, category])

  return (
    <div className="space-y-4">
      <div className="flex gap-3 flex-wrap items-center">
        <input
          type="text"
          placeholder="Rechercher un item..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-satisfied-panel border border-satisfied-border rounded-lg px-4 py-2 text-sm flex-1 min-w-48 focus:outline-none focus:border-satisfied-orange placeholder:text-satisfied-muted"
        />
        <span className="text-sm text-satisfied-muted font-mono">
          {filtered.length} / {items.length}
        </span>
      </div>

      <div className="flex gap-1 flex-wrap">
        {CATEGORY_FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setCategory(f.id)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              category === f.id
                ? 'bg-satisfied-orange text-satisfied-darker'
                : 'bg-satisfied-panel text-satisfied-muted hover:text-satisfied-text border border-satisfied-border'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="bg-satisfied-panel rounded-xl border border-satisfied-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-satisfied-border text-left text-satisfied-muted text-xs uppercase">
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3 hidden md:table-cell">Nom (EN)</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3 text-right hidden sm:table-cell">Stack</th>
              <th className="px-4 py-3 text-right hidden lg:table-cell">Énergie</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr
                key={item.id}
                className="border-b border-satisfied-border/50 hover:bg-satisfied-dark/50 transition-colors"
              >
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color ?? '#888' }}
                    />
                    <div>
                      <div className="font-medium">{item.nameFr}</div>
                      {item.description && (
                        <div className="text-xs text-satisfied-muted hidden lg:block max-w-md truncate">
                          {item.description}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-satisfied-muted hidden md:table-cell">
                  {item.name}
                </td>
                <td className="px-4 py-2.5">
                  <CategoryBadge category={item.category} />
                  {item.isFluid && (
                    <span className="ml-1 text-xs text-cyan-400" title="Fluide">
                      💧
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-satisfied-muted hidden sm:table-cell">
                  {item.stackSize}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-satisfied-muted hidden lg:table-cell">
                  {item.energyValue ? `${item.energyValue} MJ` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="p-8 text-center text-satisfied-muted">Aucun item trouvé.</div>
        )}
      </div>
    </div>
  )
}

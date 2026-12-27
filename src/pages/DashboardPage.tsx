import { stats, items, recipes, buildings, resources } from '../data'
import { CategoryBadge } from '../components/ItemBadge'

interface Props {
  onNavigate: (tab: 'items' | 'recipes' | 'buildings') => void
}

export default function DashboardPage({ onNavigate }: Props) {
  const categories = [...new Set(items.map((i) => i.category))]
  const buildingCategories = [...new Set(buildings.map((b) => b.category))]

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="bg-gradient-to-br from-satisfied-panel to-satisfied-dark rounded-2xl p-8 border border-satisfied-border">
        <h2 className="text-3xl font-bold mb-2">
          Bienvenue dans <span className="text-satisfied-orange">BulkaLab</span>
        </h2>
        <p className="text-satisfied-muted max-w-2xl">
          La base de données complète de Satisfactory : items, recettes, bâtiments et ressources.
          Consultez les données du jeu, préparez vos chaînes de production.
        </p>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Items" value={stats.items} icon="📦" onClick={() => onNavigate('items')} />
        <StatCard
          label="Recettes"
          value={stats.recipes}
          icon="⚗️"
          sub={`${stats.recipesAlternate} alternatives`}
          onClick={() => onNavigate('recipes')}
        />
        <StatCard
          label="Bâtiments"
          value={stats.buildings}
          icon="🏭"
          onClick={() => onNavigate('buildings')}
        />
        <StatCard label="Ressources" value={stats.resources} icon="⛏️" />
      </section>

      {/* Categories */}
      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-satisfied-panel rounded-xl p-6 border border-satisfied-border">
          <h3 className="text-lg font-semibold mb-4">📦 Items par catégorie</h3>
          <div className="space-y-2">
            {categories.map((cat) => (
              <div key={cat} className="flex items-center justify-between">
                <CategoryBadge category={cat} />
                <span className="text-satisfied-muted text-sm font-mono">
                  {items.filter((i) => i.category === cat).length}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-satisfied-panel rounded-xl p-6 border border-satisfied-border">
          <h3 className="text-lg font-semibold mb-4">🏭 Bâtiments par catégorie</h3>
          <div className="space-y-2">
            {buildingCategories.map((cat) => (
              <div key={cat} className="flex items-center justify-between">
                <span className="text-sm capitalize">{cat}</span>
                <span className="text-satisfied-muted text-sm font-mono">
                  {buildings.filter((b) => b.category === cat).length}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Resources */}
      <section className="bg-satisfied-panel rounded-xl p-6 border border-satisfied-border">
        <h3 className="text-lg font-semibold mb-4">⛏️ Gisements de ressources</h3>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {resources.map((r) => (
            <div
              key={r.id}
              className="bg-satisfied-dark rounded-lg p-3 border border-satisfied-border"
            >
              <div className="font-medium text-sm">{r.nameFr}</div>
              <div className="text-xs text-satisfied-muted mt-1">
                Pureté : x{r.purity.impure} / x{r.purity.normal} / x{r.purity.pure}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top recipes preview */}
      <section className="bg-satisfied-panel rounded-xl p-6 border border-satisfied-border">
        <h3 className="text-lg font-semibold mb-4">⚗️ Recettes ({recipes.length})</h3>
        <p className="text-satisfied-muted text-sm">
          Explorez l'onglet Recettes pour voir toutes les recettes avec leurs ingrédients, temps de
          craft et bâtiments associés.
        </p>
      </section>
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  sub,
  onClick,
}: {
  label: string
  value: number
  icon: string
  sub?: string
  onClick?: () => void
}) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className="bg-satisfied-panel rounded-xl p-5 border border-satisfied-border text-left transition-colors hover:border-satisfied-orange disabled:cursor-default"
    >
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-3xl font-bold font-mono text-satisfied-orange">{value}</div>
      <div className="text-sm text-satisfied-muted">{label}</div>
      {sub && <div className="text-xs text-satisfied-muted mt-1">{sub}</div>}
    </button>
  )
}

import type { Item } from '../types'

const CATEGORY_LABELS: Record<string, string> = {
  raw: 'Ressource brute',
  ingot: 'Lingot',
  component: 'Composant',
  fluid: 'Fluide',
  fuel: 'Combustible',
  nuclear: 'Nucléaire',
  equipment: 'Équipement',
  ammo: 'Munition',
  misc: 'Divers',
}

const CATEGORY_COLORS: Record<string, string> = {
  raw: 'bg-stone-500/20 text-stone-300',
  ingot: 'bg-slate-500/20 text-slate-300',
  component: 'bg-blue-500/20 text-blue-300',
  fluid: 'bg-cyan-500/20 text-cyan-300',
  fuel: 'bg-orange-500/20 text-orange-300',
  nuclear: 'bg-green-500/20 text-green-300',
  equipment: 'bg-purple-500/20 text-purple-300',
  ammo: 'bg-red-500/20 text-red-300',
  misc: 'bg-gray-500/20 text-gray-300',
}

export function ItemBadge({ item }: { item: Item }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium"
      style={{ backgroundColor: `${item.color ?? '#888'}22`, color: item.color ?? '#ccc' }}
      title={item.name}
    >
      <span
        className="w-2 h-2 rounded-full inline-block"
        style={{ backgroundColor: item.color ?? '#888' }}
      />
      {item.nameFr}
    </span>
  )
}

export function CategoryBadge({ category }: { category: string }) {
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${CATEGORY_COLORS[category] ?? CATEGORY_COLORS.misc}`}
    >
      {CATEGORY_LABELS[category] ?? category}
    </span>
  )
}

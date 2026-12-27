import { useState } from 'react'
import type { Item } from '../types'
import { assetUrl } from '../lib/assets'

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
  raw: 'border-stone-400/20 bg-stone-400/10 text-stone-300',
  ingot: 'border-slate-400/20 bg-slate-400/10 text-slate-300',
  component: 'border-sky-400/20 bg-sky-400/10 text-sky-300',
  fluid: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-300',
  fuel: 'border-orange-400/20 bg-orange-400/10 text-orange-300',
  nuclear: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
  equipment: 'border-violet-400/20 bg-violet-400/10 text-violet-300',
  ammo: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
  misc: 'border-slate-400/20 bg-slate-400/10 text-slate-300',
}

const SIZE_PX = { xs: 20, sm: 28, md: 44, lg: 68, xl: 96 } as const

export function GameIcon({
  src,
  name,
  color = '#ff9f43',
  size = 'md',
  className = '',
}: {
  src?: string
  name: string
  color?: string
  size?: keyof typeof SIZE_PX
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const resolvedSrc = assetUrl(src)
  const pixels = SIZE_PX[size]
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 ${className}`}
      style={{
        width: pixels,
        height: pixels,
        background: `linear-gradient(145deg, ${color}2b, rgba(7, 10, 15, 0.92) 72%)`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.06), 0 8px 24px ${color}12`,
      }}
    >
      {resolvedSrc && !failed ? (
        <img
          src={resolvedSrc}
          alt={name}
          loading="lazy"
          draggable={false}
          onError={() => setFailed(true)}
          className="h-full w-full object-contain p-1 drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]"
        />
      ) : (
        <span className="font-display font-bold" style={{ color, fontSize: Math.max(10, pixels * 0.28) }}>
          {initials || '?'}
        </span>
      )}
    </span>
  )
}

export function ItemIcon({
  item,
  size = 'md',
  className = '',
}: {
  item: Item
  size?: keyof typeof SIZE_PX
  className?: string
}) {
  return <GameIcon src={item.icon} name={item.nameFr} color={item.color} size={size} className={className} />
}

export function ItemBadge({ item }: { item: Item }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.035] py-1 pl-1 pr-2.5 text-xs font-medium text-slate-200"
      title={item.name}
    >
      <ItemIcon item={item} size="xs" className="rounded-lg" />
      {item.nameFr}
    </span>
  )
}

export function CategoryBadge({ category }: { category: string }) {
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold ${CATEGORY_COLORS[category] ?? CATEGORY_COLORS.misc}`}
    >
      {CATEGORY_LABELS[category] ?? category}
    </span>
  )
}

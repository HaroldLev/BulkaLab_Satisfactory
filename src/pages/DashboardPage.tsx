import {
  ArrowRight,
  Boxes,
  Database,
  Factory,
  FlaskConical,
  Map as MapIcon,
  Package,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react'
import { stats, items, buildings } from '../data'
import mapDataJson from '../data/map-data.json'
import type { MapData } from '../types'
import type { Tab } from '../App'
import { ItemIcon } from '../components/ItemBadge'
import { assetUrl } from '../lib/assets'

const mapData = mapDataJson as MapData
const FEATURED_IDS = ['iron-ore', 'iron-ingot', 'iron-plate', 'copper-ingot', 'cable', 'steel-ingot']

export default function DashboardPage({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const featured = FEATURED_IDS.map((id) => items.find((item) => item.id === id)).filter(Boolean)
  const matchedItems = items.filter((item) => item.icon).length
  const matchedBuildings = buildings.filter((building) => building.icon).length

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1.12fr_0.88fr]">
        <div className="glass-panel relative overflow-hidden rounded-[28px] p-7 sm:p-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-satisfied-orange/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-sky-500/[0.06] blur-3xl" />
          <div className="relative">
            <div className="eyebrow flex items-center gap-2 text-satisfied-orange">
              <Sparkles size={14} /> FICSIT Operations Center
            </div>
            <h2 className="font-display mt-5 max-w-xl text-4xl font-bold leading-[1.05] tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">
              L’usine parfaite
              <br />
              <span className="accent-text">commence ici.</span>
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-slate-400 sm:text-base">
              Données officielles, recettes, bâtiments et carte interactive réunis dans une interface pensée pour les ingénieurs de MASSAGE-2 (AB).
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={() => onNavigate('map')} className="accent-button">
                <MapIcon size={17} /> Explorer la carte <ArrowRight size={16} />
              </button>
              <button onClick={() => onNavigate('items')} className="ghost-button">
                <Package size={16} /> Parcourir les items
              </button>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/[0.06] pt-5 text-xs text-slate-500">
              <span className="flex items-center gap-2"><Database size={14} className="text-satisfied-orange" /> 750+ assets du jeu</span>
              <span className="flex items-center gap-2"><MapIcon size={14} className="text-sky-400" /> {mapData.meta.counts.resources} nœuds indexés</span>
              <span className="flex items-center gap-2"><Zap size={14} className="text-emerald-400" /> Version 1.2.5.3</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => onNavigate('map')}
          className="glass-panel glass-panel-hover group relative min-h-[340px] overflow-hidden rounded-[28px] text-left"
        >
          <img src={assetUrl('/assets/map/preview.webp')} alt="Carte de Satisfactory" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070a0f] via-[#070a0f]/25 to-[#070a0f]/10" />
          <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-soft" /> Interactive map
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
            <div>
              <div className="eyebrow text-orange-300">Planet</div>
              <div className="font-display mt-1 text-2xl font-bold text-white">MASSAGE-2 (AB)</div>
              <div className="mt-1 text-xs text-slate-300">{mapData.meta.counts.resources} ressources · {mapData.meta.counts.crashSites} disques durs</div>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors group-hover:bg-satisfied-orange group-hover:text-black">
              <ArrowRight size={20} />
            </span>
          </div>
        </button>
      </section>

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={Package} label="Items" value={stats.items} sub={`${matchedItems} avec icône`} color="orange" onClick={() => onNavigate('items')} />
        <StatCard icon={FlaskConical} label="Recettes" value={stats.recipes} sub={`${stats.recipesAlternate} alternatives MAM`} color="violet" onClick={() => onNavigate('recipes')} />
        <StatCard icon={Factory} label="Bâtiments" value={stats.buildings} sub={`${matchedBuildings} avec icône`} color="sky" onClick={() => onNavigate('buildings')} />
        <StatCard icon={MapIcon} label="Nœuds de ressources" value={mapData.meta.counts.resources} sub="Positions et pureté" color="emerald" onClick={() => onNavigate('map')} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="glass-panel rounded-[24px] p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Inventory</div>
              <h3 className="font-display mt-1 text-lg font-semibold text-white">Items à la une</h3>
            </div>
            <button onClick={() => onNavigate('items')} className="flex items-center gap-1 text-xs font-semibold text-satisfied-orange hover:text-orange-300">
              Tout voir <ArrowRight size={14} />
            </button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {featured.map((item) => item && (
              <button key={item.id} onClick={() => onNavigate('items')} className="group rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3 text-center transition-all hover:-translate-y-1 hover:border-satisfied-orange/25 hover:bg-satisfied-orange/[0.05]">
                <ItemIcon item={item} size="lg" className="mx-auto transition-transform group-hover:scale-105" />
                <div className="mt-3 truncate text-xs font-semibold text-slate-200">{item.nameFr}</div>
                <div className="mt-1 truncate text-[0.6rem] text-slate-600">{item.name}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-[24px] p-6">
          <div className="eyebrow">Quick access</div>
          <h3 className="font-display mt-1 text-lg font-semibold text-white">Accès rapide</h3>
          <div className="mt-5 space-y-2">
            <QuickLink icon={FlaskConical} title="Recettes" subtitle="Chaînes de production" onClick={() => onNavigate('recipes')} />
            <QuickLink icon={Factory} title="Bâtiments" subtitle="Énergie et production" onClick={() => onNavigate('buildings')} />
            <QuickLink icon={Workflow} title="Calculateur" subtitle="Créer une chaîne de production" onClick={() => onNavigate('production')} />
            <QuickLink icon={MapIcon} title="Carte" subtitle="Ressources et points d’intérêt" onClick={() => onNavigate('map')} />
          </div>
        </div>
      </section>

      <section className="glass-panel rounded-[24px] p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="eyebrow flex items-center gap-2"><Boxes size={13} /> Asset pipeline</div>
            <h3 className="font-display mt-1 text-lg font-semibold text-white">Couverture des données</h3>
          </div>
          <span className="text-xs text-slate-500">Extraction locale · Satisfactory 1.2.5.3</span>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <Progress label="Icônes d’items" value={matchedItems} total={items.length} />
          <Progress label="Icônes de bâtiments" value={matchedBuildings} total={buildings.length} />
          <Progress label="Nœuds cartographiés" value={mapData.meta.counts.resources} total={608} />
        </div>
      </section>
    </div>
  )
}

const COLOR_CLASSES = {
  orange: 'border-orange-400/20 bg-orange-400/10 text-orange-300',
  violet: 'border-violet-400/20 bg-violet-400/10 text-violet-300',
  sky: 'border-sky-400/20 bg-sky-400/10 text-sky-300',
  emerald: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
}

function StatCard({ icon: Icon, label, value, sub, color, onClick }: {
  icon: typeof Package
  label: string
  value: number
  sub: string
  color: keyof typeof COLOR_CLASSES
  onClick: () => void
}) {
  return (
    <button onClick={onClick} className="glass-panel glass-panel-hover rounded-[22px] p-5 text-left">
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${COLOR_CLASSES[color]}`}><Icon size={19} /></span>
        <ArrowRight size={15} className="text-slate-600" />
      </div>
      <div className="font-display mt-4 text-3xl font-bold tracking-tight text-white">{value.toLocaleString('fr-FR')}</div>
      <div className="mt-1 text-xs font-semibold text-slate-300">{label}</div>
      <div className="mt-1 text-[0.65rem] text-slate-600">{sub}</div>
    </button>
  )
}

function QuickLink({ icon: Icon, title, subtitle, onClick }: { icon: typeof Package; title: string; subtitle: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex w-full items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3 text-left transition-colors hover:border-satisfied-orange/25 hover:bg-satisfied-orange/[0.05]">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-slate-400 transition-colors group-hover:text-satisfied-orange"><Icon size={17} /></span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-slate-200">{title}</span>
        <span className="mt-0.5 block truncate text-[0.65rem] text-slate-600">{subtitle}</span>
      </span>
      <ArrowRight size={14} className="ml-auto text-slate-700 transition-transform group-hover:translate-x-1 group-hover:text-satisfied-orange" />
    </button>
  )
}

function Progress({ label, value, total }: { label: string; value: number; total: number }) {
  const percent = Math.round((value / total) * 100)
  return (
    <div>
      <div className="flex items-center justify-between text-xs"><span className="text-slate-400">{label}</span><span className="font-mono text-slate-300">{value}/{total}</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full rounded-full bg-gradient-to-r from-satisfied-orange to-orange-300" style={{ width: `${percent}%` }} />
      </div>
      <div className="mt-1.5 text-right text-[0.6rem] text-slate-600">{percent}%</div>
    </div>
  )
}

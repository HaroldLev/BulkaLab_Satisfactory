import { useEffect, useRef, useState } from 'react'
import {
  Boxes,
  Code2,
  Database,
  ExternalLink,
  Factory,
  FlaskConical,
  LayoutDashboard,
  Map as MapIcon,
  Package,
  Workflow,
} from 'lucide-react'
import { stats } from './data'
import { productionData } from './lib/production/data'
import ItemsPage from './pages/ItemsPage'
import RecipesPage from './pages/RecipesPage'
import BuildingsPage from './pages/BuildingsPage'
import DashboardPage from './pages/DashboardPage'
import MapPage from './pages/MapPage'
import ProductionPage from './pages/ProductionPage'

export type Tab = 'dashboard' | 'items' | 'recipes' | 'buildings' | 'production' | 'map'

const TABS = [
  { id: 'dashboard' as const, label: 'Vue d’ensemble', shortLabel: 'Accueil', icon: LayoutDashboard },
  { id: 'items' as const, label: 'Items', shortLabel: 'Items', icon: Package },
  { id: 'recipes' as const, label: 'Recettes', shortLabel: 'Recettes', icon: FlaskConical },
  { id: 'buildings' as const, label: 'Bâtiments', shortLabel: 'Bâtiments', icon: Factory },
  { id: 'production' as const, label: 'Calculateur de production', shortLabel: 'Production', icon: Workflow },
  { id: 'map' as const, label: 'Carte interactive', shortLabel: 'Carte', icon: MapIcon },
]

const PAGE_META: Record<Tab, { title: string; subtitle: string }> = {
  dashboard: { title: 'Vue d’ensemble', subtitle: 'Votre centre de commande FICSIT' },
  items: { title: 'Base des items', subtitle: 'Ressources, composants, fluides et équipements' },
  recipes: { title: 'Recettes de production', subtitle: 'Ingrédients, cadence et bâtiments associés' },
  buildings: { title: 'Bâtiments', subtitle: 'Production, énergie, extraction et logistique' },
  production: { title: 'Calculateur de production', subtitle: 'Concevez vos chaînes et ajustez les entrées comme les sorties' },
  map: { title: 'Carte interactive', subtitle: 'Explorez MASSAGE-2 (AB) et ses ressources' },
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-orange-300/30 bg-gradient-to-br from-[#ffc47d] via-[#ff9f43] to-[#f97316] text-[#1a1208] shadow-[0_12px_32px_rgba(249,115,22,0.25)]">
        <Boxes size={23} strokeWidth={2.2} />
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#090d14] bg-emerald-400" />
      </span>
      {!compact && (
        <div>
          <div className="font-display text-[1.05rem] font-bold tracking-[0.08em] text-white">BULKALAB</div>
          <div className="mt-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-slate-500">Satisfactory suite</div>
        </div>
      )}
    </div>
  )
}

const VALID_TABS = new Set<Tab>(['dashboard', 'items', 'recipes', 'buildings', 'production', 'map'])

function tabFromHash(): Tab {
  const hash = window.location.hash.replace(/^#/, '') as Tab
  return VALID_TABS.has(hash) ? hash : 'dashboard'
}

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const mobileNavRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onLocationChange = () => setTab(tabFromHash())
    window.addEventListener('popstate', onLocationChange)
    window.addEventListener('hashchange', onLocationChange)
    return () => {
      window.removeEventListener('popstate', onLocationChange)
      window.removeEventListener('hashchange', onLocationChange)
    }
  }, [])

  useEffect(() => {
    const nav = mobileNavRef.current
    const active = nav?.querySelector<HTMLElement>('[data-active="true"]')
    if (!nav || !active) return
    const left = active.offsetLeft - nav.clientWidth / 2 + active.clientWidth / 2
    nav.scrollTo({ left, behavior: 'smooth' })
  }, [tab])

  const navigate = (next: Tab) => {
    setTab(next)
    if (next === 'dashboard') {
      if (window.location.hash) window.history.pushState(null, '', `${window.location.pathname}${window.location.search}`)
    } else if (window.location.hash !== `#${next}`) {
      window.history.pushState(null, '', `#${next}`)
    }
  }

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-white/[0.06] bg-[#090d14]/90 px-5 py-6 backdrop-blur-2xl lg:flex">
        <button onClick={() => navigate('dashboard')} className="text-left" aria-label="BulkaLab — accueil">
          <Brand />
        </button>

        <div className="eyebrow mb-3 mt-9 px-2">Workspace</div>
        <nav className="space-y-1.5">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`nav-link ${active ? 'nav-link-active' : ''}`}
              >
                <Icon size={18} strokeWidth={active ? 2.3 : 1.8} />
                <span>{item.label}</span>
                {item.id === 'production' && (
                  <span className="ml-auto rounded-full bg-orange-400/10 px-2 py-0.5 text-[0.6rem] font-bold text-orange-300">NEW</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="mt-auto space-y-3 pt-8">
          <div className="glass-panel rounded-2xl p-4">
            <div className="flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-slate-500">
              <Database size={13} className="text-satisfied-orange" /> Game data
            </div>
            <div className="mt-2 font-mono text-sm font-semibold text-slate-200">Satisfactory 1.2.5.3</div>
            <div className="mt-1.5 text-[0.68rem] leading-relaxed text-slate-500">
              750+ icônes extraites
              <br />608 nœuds cartographiés
            </div>
            <div className="mt-3 flex items-center gap-2 text-[0.65rem] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-soft" /> Assets locaux disponibles
            </div>
          </div>
          <a
            href="https://github.com/HaroldLev/BulkaLab_Satisfactory"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-white/[0.04] hover:text-slate-200"
          >
            <Code2 size={15} /> Code source <ExternalLink size={12} className="ml-auto" />
          </a>
        </div>
      </aside>

      <div className="lg:pl-[264px]">
        {/* Mobile header */}
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#090d14]/92 backdrop-blur-2xl lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Brand />
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[0.6rem] text-slate-400">v1.2.5.3</span>
          </div>
          <nav ref={mobileNavRef} className="flex gap-1 overflow-x-auto px-3 pb-3">
            {TABS.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  data-active={active}
                  onClick={() => navigate(item.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    active ? 'bg-satisfied-orange/15 text-orange-300' : 'text-slate-500'
                  }`}
                >
                  <Icon size={15} /> {item.shortLabel}
                </button>
              )
            })}
          </nav>
        </header>

        {/* Desktop page header */}
        <header className="hidden items-center justify-between border-b border-white/[0.055] px-8 py-5 lg:flex">
          <div>
            <h1 className="font-display text-xl font-semibold tracking-tight text-white">{PAGE_META[tab].title}</h1>
            <p className="mt-1 text-xs text-slate-500">{PAGE_META[tab].subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="chip">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {tab === 'production'
                ? `${productionData.meta.counts.items} items · ${productionData.meta.counts.recipes} recettes`
                : `${stats.items} items · ${stats.recipes} recettes`}
            </span>
            <span className="chip font-mono">BUILD 1.2.5.3</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div key={tab} className="page-enter">
            {tab === 'dashboard' && <DashboardPage onNavigate={navigate} />}
            {tab === 'items' && <ItemsPage />}
            {tab === 'recipes' && <RecipesPage />}
            {tab === 'buildings' && <BuildingsPage />}
            {tab === 'production' && <ProductionPage />}
            {tab === 'map' && <MapPage />}
          </div>

          <footer className="mt-10 flex flex-col gap-2 border-t border-white/[0.055] pt-5 text-[0.68rem] leading-relaxed text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <span>Projet communautaire non officiel — Satisfactory est une marque de Coffee Stain Studios AB.</span>
            <span>Icônes et carte extraits localement du jeu · v1.2.5.3</span>
          </footer>
        </main>
      </div>
    </div>
  )
}

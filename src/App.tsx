import { useState } from 'react'
import { stats } from './data'
import ItemsPage from './pages/ItemsPage'
import RecipesPage from './pages/RecipesPage'
import BuildingsPage from './pages/BuildingsPage'
import DashboardPage from './pages/DashboardPage'

type Tab = 'dashboard' | 'items' | 'recipes' | 'buildings'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: '📊' },
  { id: 'items', label: 'Items', icon: '📦' },
  { id: 'recipes', label: 'Recettes', icon: '⚗️' },
  { id: 'buildings', label: 'Bâtiments', icon: '🏭' },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard')

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-satisfied-dark border-b border-satisfied-border sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🏗️</span>
            <div>
              <h1 className="text-xl font-bold text-satisfied-orange leading-tight">
                BulkaLab Satisfactory
              </h1>
              <p className="text-xs text-satisfied-muted">
                Base de données du jeu — {stats.items} items · {stats.recipes} recettes · {stats.buildings} bâtiments
              </p>
            </div>
          </div>

          <nav className="flex gap-1 ml-auto flex-wrap">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tab === t.id
                    ? 'bg-satisfied-orange text-satisfied-darker'
                    : 'text-satisfied-muted hover:text-satisfied-text hover:bg-satisfied-panel'
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {tab === 'dashboard' && <DashboardPage onNavigate={setTab} />}
        {tab === 'items' && <ItemsPage />}
        {tab === 'recipes' && <RecipesPage />}
        {tab === 'buildings' && <BuildingsPage />}
      </main>

      {/* Footer */}
      <footer className="border-t border-satisfied-border py-4 text-center text-xs text-satisfied-muted">
        Projet communautaire non officiel — Satisfactory est une marque de Coffee Stain Studios AB ·
        Données version 1.0+ ·{' '}
        <a
          href="https://github.com/HaroldLev/BulkaLab_Satisfactory"
          target="_blank"
          rel="noreferrer"
          className="text-satisfied-orange hover:underline"
        >
          GitHub
        </a>
      </footer>
    </div>
  )
}

# Stack Technique — BulkaLab Satisfactory

> **Dernière mise à jour** : 2026-02-14

## 🎨 Frontend

### Framework
- **React 18+** avec **TypeScript**
- **Vite** comme bundler (développement rapide)
- Alternative : **Next.js** si SSR/SSG nécessaire

### Styling
- **Tailwind CSS** pour le styling utilitaire
- **CSS Modules** pour les composants spécifiques
- Thème sombre par défaut (cohérent avec l'univers Satisfactory)

### State Management
- **React Context** pour l'état global simple
- **Zustand** si besoin de plus de complexité

### Routing
- **React Router** (si Vite) ou **Next.js Router** (si Next.js)

## 📊 Données

### Stockage local
- **JSON** pour les données du jeu (items, recettes, bâtiments)
- Fichiers dans `src/data/` ou `public/data/`

### Structure des données
```typescript
interface Item {
  id: string;
  name: string;
  tier: number;
  stackSize: number;
  category: 'raw' | 'ingot' | 'component' | 'fluid' | 'fuel';
  icon?: string;
}

interface Recipe {
  id: string;
  name: string;
  building: string;
  inputs: { item: string; amount: number }[];
  outputs: { item: string; amount: number }[];
  time: number; // en secondes
  alternate: boolean;
}

interface Building {
  id: string;
  name: string;
  power: number; // MW
  tier: number;
  category: 'production' | 'power' | 'logistics';
}
```

## 🧮 Calculateurs

### Librairies utiles
- **Decimal.js** pour les calculs de précision (ratios)
- **D3.js** ou **React Flow** pour la visualisation des flux

### Algorithmes
- Résolution de systèmes d'équations linéaires pour les chaînes de production
- Optimisation par programmation linéaire (si nécessaire)

## 🚀 Déploiement

### Plateforme
- **Vercel** (recommandé pour Next.js)
- **Netlify** (alternative)
- **GitHub Pages** (pour version statique)

### CI/CD
- **GitHub Actions** pour les tests et le déploiement automatique

## 🧪 Tests

- **Vitest** pour les tests unitaires
- **React Testing Library** pour les tests de composants
- **Playwright** pour les tests E2E

## 📦 Gestion de paquets

- **pnpm** (recommandé) ou **npm**

## 🔧 Outils de développement

- **ESLint** + **Prettier** pour la qualité du code
- **Husky** pour les pre-commit hooks
- **TypeScript** en mode strict

## 📁 Structure src/ prévue

```
src/
├── components/          # Composants React réutilisables
│   ├── calculator/      # Composants du calculateur
│   ├── data-display/    # Affichage des données (items, recettes)
│   └── layout/          # Layout, header, footer
├── pages/               # Pages de l'application
├── hooks/               # Custom hooks React
├── lib/                 # Logique métier (calculs, etc.)
├── data/                # Données JSON du jeu
├── types/               # Types TypeScript
├── styles/              # Styles globaux
└── App.tsx
```

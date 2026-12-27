/** Resolve public assets against Vite's base URL (local / or GitHub Pages subpath). */
export function assetUrl(path: string | undefined): string | undefined {
  if (!path) return path
  if (/^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) return path

  const base = import.meta.env.BASE_URL || '/'
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  return `${normalizedBase}${path.replace(/^\/+/, '')}`
}

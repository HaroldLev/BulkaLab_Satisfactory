import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Check,
  CircleDot,
  HardDrive,
  Layers3,
  Map as MapIcon,
  Maximize2,
  Minus,
  Mountain,
  Orbit,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import mapDataJson from '../data/map-data.json'
import type { MapData, MapMarker } from '../types'
import { GameIcon } from '../components/ItemBadge'
import { assetUrl } from '../lib/assets'

const mapData = mapDataJson as unknown as MapData
const MAP_SIZE = mapData.meta.mapSize
const TILE_SIZE = mapData.meta.tileSize
const TILES = [
  { id: '0-0', x: 0, y: 0 },
  { id: '1-0', x: TILE_SIZE, y: 0 },
  { id: '0-1', x: 0, y: TILE_SIZE },
  { id: '1-1', x: TILE_SIZE, y: TILE_SIZE },
]

const PURITY = {
  impure: { label: 'Impure', color: '#f87171', multiplier: '×0,5' },
  normal: { label: 'Normale', color: '#fbbf24', multiplier: '×1' },
  pure: { label: 'Pure', color: '#34d399', multiplier: '×2' },
} as const

type LayerId = 'resources' | 'crashSites' | 'somersloops' | 'slugs'
type PurityId = keyof typeof PURITY
type View = { x: number; y: number; scale: number }

const LAYERS: { id: LayerId; label: string; icon: typeof Mountain; color: string; count: number }[] = [
  { id: 'resources', label: 'Ressources', icon: Mountain, color: '#ff9f43', count: mapData.meta.counts.resources },
  { id: 'crashSites', label: 'Disques durs', icon: HardDrive, color: '#c084fc', count: mapData.meta.counts.crashSites },
  { id: 'somersloops', label: 'Somersloops', icon: Orbit, color: '#22d3ee', count: mapData.meta.counts.somersloops },
  { id: 'slugs', label: 'Slugs de puissance', icon: CircleDot, color: '#60a5fa', count: mapData.meta.counts.slugs },
]

const TYPE_LABELS = {
  resource: 'Nœud de ressource',
  crash: 'Point de crash',
  somersloop: 'Somersloop',
  slug: 'Slug de puissance',
}

// Projection officielle du rendu de carte du jeu (monde en cm -> pixels 8192).
const WORLD_SCALE = 22.887
const OFF_X = 18282.5
const OFF_Y = 20480
const DESCALE = 20
const CROP_LO = 4096 / DESCALE
const TO_HIGHRES = MAP_SIZE / (36864 / DESCALE - CROP_LO)

function mapToWorldMeters(mapX: number, mapY: number): [number, number] {
  const x = ((mapX / TO_HIGHRES + CROP_LO) * DESCALE - OFF_X) * WORLD_SCALE / 100
  const y = (((MAP_SIZE - mapY) / TO_HIGHRES + CROP_LO) * DESCALE - OFF_Y) * WORLD_SCALE / 100
  return [x, y]
}

function markerColor(marker: MapMarker): string {
  if (marker.type === 'resource' && marker.purity) return PURITY[marker.purity].color
  if (marker.type === 'crash') return '#c084fc'
  if (marker.type === 'somersloop') return '#22d3ee'
  return marker.color ?? '#60a5fa'
}

export default function MapPage() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<View>({ x: 0, y: 0, scale: 0.1 })
  const minScaleRef = useRef(0.03)
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null)
  const [view, setView] = useState<View>(viewRef.current)
  const [layers, setLayers] = useState<Record<LayerId, boolean>>({ resources: true, crashSites: false, somersloops: false, slugs: false })
  const [purities, setPurities] = useState<Record<PurityId, boolean>>({ impure: true, normal: true, pure: true })
  const [resourceFilter, setResourceFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<MapMarker | null>(null)
  const [cursor, setCursor] = useState<[number, number] | null>(null)

  const updateView = useCallback((next: View) => {
    viewRef.current = next
    setView(next)
  }, [])

  const fitView = useCallback(() => {
    const element = viewportRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    if (rect.width < 10 || rect.height < 10) return
    const points = mapData.perimeter.length > 0 ? mapData.perimeter : [[0, 0], [MAP_SIZE, MAP_SIZE]]
    const xs = points.map((point) => point[0])
    const ys = points.map((point) => point[1])
    const minX = Math.min(...xs)
    const maxX = Math.max(...xs)
    const minY = Math.min(...ys)
    const maxY = Math.max(...ys)
    const padding = rect.width < 640 ? 24 : 56
    const scale = Math.max(0.02, Math.min(
      (rect.width - padding * 2) / Math.max(1, maxX - minX),
      (rect.height - padding * 2) / Math.max(1, maxY - minY),
      1,
    ))
    minScaleRef.current = scale * 0.65
    updateView({
      scale,
      x: rect.width / 2 - ((minX + maxX) / 2) * scale,
      y: rect.height / 2 - ((minY + maxY) / 2) * scale,
    })
  }, [updateView])

  useEffect(() => {
    const element = viewportRef.current
    if (!element) return
    const observer = new ResizeObserver(() => fitView())
    observer.observe(element)
    fitView()
    return () => observer.disconnect()
  }, [fitView])

  useEffect(() => {
    const element = viewportRef.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const current = viewRef.current
      const nextScale = Math.min(4, Math.max(minScaleRef.current, current.scale * Math.exp(-event.deltaY * 0.0012)))
      const localX = event.clientX - rect.left
      const localY = event.clientY - rect.top
      const mapX = (localX - current.x) / current.scale
      const mapY = (localY - current.y) / current.scale
      updateView({ scale: nextScale, x: localX - mapX * nextScale, y: localY - mapY * nextScale })
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [updateView])

  const resourceTypes = useMemo(() => {
    const types = new Map<string, { className: string; nameFr: string; count: number }>()
    for (const marker of mapData.resources) {
      const key = marker.className ?? marker.name
      const current = types.get(key)
      types.set(key, { className: key, nameFr: marker.nameFr, count: (current?.count ?? 0) + 1 })
    }
    return [...types.values()].sort((a, b) => a.nameFr.localeCompare(b.nameFr, 'fr'))
  }, [])

  const visibleMarkers = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matches = (marker: MapMarker) => !q || marker.name.toLowerCase().includes(q) || marker.nameFr.toLowerCase().includes(q)
    const markers: MapMarker[] = []
    if (layers.resources) {
      markers.push(...mapData.resources.filter((marker) =>
        (!marker.purity || purities[marker.purity]) &&
        (resourceFilter === 'all' || (marker.className ?? marker.name) === resourceFilter) &&
        matches(marker),
      ))
    }
    if (layers.crashSites) markers.push(...mapData.crashSites.filter(matches))
    if (layers.somersloops) markers.push(...mapData.somersloops.filter(matches))
    if (layers.slugs) markers.push(...mapData.slugs.filter(matches))
    return markers
  }, [layers, purities, resourceFilter, query])

  const zoomBy = (factor: number) => {
    const element = viewportRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const current = viewRef.current
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const nextScale = Math.min(4, Math.max(minScaleRef.current, current.scale * factor))
    const mapX = (centerX - current.x) / current.scale
    const mapY = (centerY - current.y) / current.scale
    updateView({ scale: nextScale, x: centerX - mapX * nextScale, y: centerY - mapY * nextScale })
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('[data-marker]')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const current = viewRef.current
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: current.x, originY: current.y }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (drag) {
      updateView({ ...viewRef.current, x: drag.originX + event.clientX - drag.startX, y: drag.originY + event.clientY - drag.startY })
      setCursor(null)
      return
    }
    const element = viewportRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const current = viewRef.current
    const mapX = (event.clientX - rect.left - current.x) / current.scale
    const mapY = (event.clientY - rect.top - current.y) / current.scale
    setCursor(mapToWorldMeters(mapX, mapY))
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await viewportRef.current?.requestFullscreen()
    } catch {
      // Le plein écran peut être refusé par le navigateur ; la carte reste utilisable.
    }
  }

  // Les marqueurs grandissent avec le zoom jusqu'à leur taille lisible, puis restent constants.
  const markerTotalScale = Math.min(1, Math.max(0.12, view.scale * 1.5))

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="glass-panel space-y-5 rounded-[24px] p-5">
          <div>
            <div className="eyebrow flex items-center gap-2"><Layers3 size={13} className="text-satisfied-orange" /> Map layers</div>
            <h2 className="font-display mt-1 text-lg font-semibold text-white">Couches & filtres</h2>
          </div>

          <label className="relative block">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="premium-input !py-2.5 !pl-10 text-xs" placeholder="Filtrer les marqueurs…" />
          </label>

          <div className="space-y-2">
            {LAYERS.map((layer) => {
              const Icon = layer.icon
              const enabled = layers[layer.id]
              return (
                <button
                  key={layer.id}
                  onClick={() => setLayers((current) => ({ ...current, [layer.id]: !current[layer.id] }))}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${enabled ? 'border-white/[0.12] bg-white/[0.055]' : 'border-white/[0.055] bg-white/[0.02] opacity-55 hover:opacity-80'}`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-md border ${enabled ? 'border-satisfied-orange bg-satisfied-orange text-black' : 'border-white/15 text-transparent'}`}><Check size={12} strokeWidth={3} /></span>
                  <Icon size={16} style={{ color: layer.color }} />
                  <span className="text-xs font-semibold text-slate-300">{layer.label}</span>
                  <span className="ml-auto font-mono text-[0.65rem] text-slate-600">{layer.count}</span>
                </button>
              )
            })}
          </div>

          <div>
            <div className="eyebrow mb-2">Type de ressource</div>
            <select value={resourceFilter} onChange={(event) => setResourceFilter(event.target.value)} className="premium-select w-full">
              <option value="all">Toutes les ressources</option>
              {resourceTypes.map((type) => <option key={type.className} value={type.className}>{type.nameFr} ({type.count})</option>)}
            </select>
          </div>

          <div>
            <div className="eyebrow mb-2">Pureté</div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PURITY) as PurityId[]).map((purity) => (
                <button
                  key={purity}
                  onClick={() => setPurities((current) => ({ ...current, [purity]: !current[purity] }))}
                  className={`chip ${purities[purity] ? 'chip-active' : 'opacity-45'}`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PURITY[purity].color }} />
                  {PURITY[purity].label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.055] bg-black/15 p-3 text-[0.68rem] leading-5 text-slate-500">
            Molette pour zoomer, glisser pour déplacer. Cliquez sur un marqueur pour afficher ses coordonnées monde.
          </div>
        </aside>

        <section className="glass-panel min-w-0 overflow-hidden rounded-[24px]">
          <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.055] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300"><MapIcon size={16} className="text-satisfied-orange" /> MASSAGE-2 (AB)</div>
            <span data-testid="marker-count" className="chip">{visibleMarkers.length} marqueurs</span>
            <div className="ml-auto flex items-center gap-1.5">
              <button onClick={() => zoomBy(1.35)} className="ghost-button !rounded-lg !p-2" title="Zoom avant"><Plus size={16} /></button>
              <button onClick={() => zoomBy(1 / 1.35)} className="ghost-button !rounded-lg !p-2" title="Zoom arrière"><Minus size={16} /></button>
              <button onClick={fitView} className="ghost-button !rounded-lg !p-2" title="Recentrer"><RotateCcw size={15} /></button>
              <button onClick={() => void toggleFullscreen()} className="ghost-button !rounded-lg !p-2" title="Plein écran"><Maximize2 size={15} /></button>
            </div>
          </div>

          <div
            ref={viewportRef}
            className="map-viewport h-[620px] w-full lg:h-[720px]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => setCursor(null)}
          >
            <div
              className="absolute left-0 top-0"
              style={{ width: MAP_SIZE, height: MAP_SIZE, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, transformOrigin: '0 0' }}
            >
              {TILES.map((tile) => (
                <img
                  key={tile.id}
                  src={assetUrl(`/assets/map/tile-${tile.id}.webp`)}
                  alt=""
                  draggable={false}
                  className="map-tile"
                  style={{ left: tile.x, top: tile.y, width: TILE_SIZE, height: TILE_SIZE }}
                />
              ))}

              {mapData.perimeter.length > 0 && (
                <svg className="pointer-events-none absolute left-0 top-0" width={MAP_SIZE} height={MAP_SIZE} viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}>
                  <polygon
                    points={mapData.perimeter.map((point) => point.join(',')).join(' ')}
                    fill="rgba(255,159,67,0.025)"
                    stroke="rgba(255,196,125,0.55)"
                    strokeWidth={2}
                    strokeDasharray="8 6"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}

              {visibleMarkers.map((marker) => {
                const color = markerColor(marker)
                const isSelected = selected?.id === marker.id
                const markerScale = (isSelected ? 1 : markerTotalScale) / view.scale
                return (
                  <button
                    key={`${marker.type}-${marker.id}`}
                    data-marker
                    className="map-marker"
                    style={{ left: marker.x, top: marker.y }}
                    title={`${marker.nameFr} — ${marker.world[0]} / ${marker.world[1]} m`}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => { event.stopPropagation(); setSelected(marker) }}
                  >
                    <span style={{ transform: `translate(-50%, -50%) scale(${markerScale})` }}>
                      {marker.type === 'resource' || marker.type === 'crash' ? (
                        <span
                          className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 bg-[#0b1118]/95 shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
                          style={{ borderColor: color, outline: isSelected ? '2px solid rgba(255,255,255,.9)' : undefined, outlineOffset: 3 }}
                        >
                          {marker.icon ? <img src={assetUrl(marker.icon)} alt="" draggable={false} className="h-6 w-6 object-contain" /> : <Mountain size={15} style={{ color }} />}
                          {marker.purity && <span className="absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-[#0b1118]" style={{ backgroundColor: color }} />}
                        </span>
                      ) : marker.type === 'somersloop' ? (
                        <span className="flex h-7 w-7 rotate-45 items-center justify-center rounded-md border-2 bg-[#0b1118]/90" style={{ borderColor: color, outline: isSelected ? '2px solid white' : undefined }}>
                          <Orbit size={13} className="-rotate-45" style={{ color }} />
                        </span>
                      ) : (
                        <span className="block h-3.5 w-3.5 rounded-full border-2 border-[#0b1118]" style={{ backgroundColor: color, boxShadow: `0 0 9px ${color}`, outline: isSelected ? '2px solid white' : undefined }} />
                      )}
                    </span>
                  </button>
                )
              })}
            </div>

            {visibleMarkers.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="glass-panel rounded-2xl px-5 py-4 text-sm text-slate-400">Aucun marqueur ne correspond aux filtres.</div>
              </div>
            )}

            {selected && (
              <div data-testid="marker-detail" className="glass-panel absolute bottom-4 left-4 right-4 z-30 rounded-[20px] bg-[#0b1018]/95 p-4 sm:bottom-auto sm:left-auto sm:right-4 sm:top-4 sm:w-80">
                <button onClick={() => setSelected(null)} className="absolute right-3 top-3 rounded-lg p-1 text-slate-500 hover:bg-white/[0.06] hover:text-white" title="Fermer"><X size={15} /></button>
                <div className="flex items-center gap-3 pr-6">
                  <GameIcon src={selected.icon} name={selected.nameFr} color={markerColor(selected)} size="md" />
                  <div className="min-w-0">
                    <div className="eyebrow" style={{ color: markerColor(selected) }}>{TYPE_LABELS[selected.type]}</div>
                    <h3 className="font-display mt-1 truncate text-base font-semibold text-white">{selected.nameFr}</h3>
                    <div className="truncate text-[0.65rem] text-slate-500">{selected.name}</div>
                  </div>
                </div>
                {selected.purity && (
                  <div className="mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold" style={{ borderColor: `${markerColor(selected)}44`, color: markerColor(selected), backgroundColor: `${markerColor(selected)}12` }}>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: markerColor(selected) }} />
                    Pureté {PURITY[selected.purity].label} · {PURITY[selected.purity].multiplier}
                  </div>
                )}
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3 text-center">
                  {(['X', 'Y', 'Z'] as const).map((axis, index) => (
                    <div key={axis} className="rounded-xl bg-white/[0.035] px-2 py-2">
                      <div className="text-[0.6rem] font-bold text-slate-600">{axis}</div>
                      <div className="mt-1 font-mono text-[0.68rem] text-slate-300">{selected.world[index].toLocaleString('fr-FR', { maximumFractionDigits: 1 })} m</div>
                    </div>
                  ))}
                </div>
                {selected.core && <div className="mt-3 truncate rounded-lg bg-white/[0.03] px-2 py-1.5 font-mono text-[0.6rem] text-slate-500" title={selected.core}>Noyau : {selected.core.split('.').pop()}</div>}
              </div>
            )}

            <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/10 bg-black/45 px-2.5 py-1.5 font-mono text-[0.62rem] text-slate-300 backdrop-blur-md">
              {cursor ? `X ${cursor[0].toFixed(0)} m · Y ${cursor[1].toFixed(0)} m` : 'Survolez la carte pour les coordonnées'}
            </div>
            <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-white/10 bg-black/45 px-2.5 py-1.5 font-mono text-[0.62rem] text-slate-400 backdrop-blur-md">
              ZOOM {(view.scale * 100).toFixed(0)}%
            </div>
          </div>

          <div className="flex flex-col gap-1 border-t border-white/[0.055] px-4 py-3 text-[0.62rem] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <span>Carte et icônes : Coffee Stain Studios — extraction locale v{mapData.meta.gameVersion}</span>
            <span>Projection native 8192 × 8192</span>
          </div>
        </section>
      </div>
    </div>
  )
}

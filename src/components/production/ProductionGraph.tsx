import { useMemo, useState } from 'react'
import { Minus, Plus, RotateCcw, Workflow } from 'lucide-react'
import { GameIcon } from '../ItemBadge'
import { productionBuildingsById, productionItemsById, productionRecipesById } from '../../lib/production/data'
import { formatPower, formatRate, rateUnit, truncateLabel } from '../../lib/production/format'
import { assetUrl } from '../../lib/assets'
import type { ProductionEdge, ProductionGraph as ProductionGraphData, ProductionNode } from '../../lib/production/types'

const COLUMN_WIDTH = 320
const ROW_HEIGHT = 112
const MARGIN = 36
const RECIPE_WIDTH = 248
const RECIPE_HEIGHT = 100
const ITEM_WIDTH = 190
const ITEM_HEIGHT = 66

interface PositionedNode {
  node: ProductionNode
  x: number
  y: number
  width: number
  height: number
}

interface ProductionGraphProps {
  graph: ProductionGraphData
  selectedNodeId?: string
  onSelectNode: (node: ProductionNode) => void
}

export default function ProductionGraph({ graph, selectedNodeId, onSelectNode }: ProductionGraphProps) {
  const [zoom, setZoom] = useState(0.85)
  const layout = useMemo(() => layoutGraph(graph), [graph])

  if (graph.nodes.length === 0) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[20px] border border-dashed border-white/10 bg-black/10 px-6 text-center">
        <Workflow size={38} className="text-slate-700" />
        <h3 className="font-display mt-4 text-lg font-semibold text-slate-300">Aucune production à afficher</h3>
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Ajoute une sortie souhaitée pour générer automatiquement les étapes et les ressources nécessaires.</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-[20px] border border-white/[0.07] bg-[#0b1520]">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.06] bg-[#0d1622] px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.62rem] text-slate-500">
          <Legend color="bg-slate-500" label="Entrée" />
          <Legend color="bg-slate-700" label="Standard" />
          <Legend color="bg-orange-500" label="Alternative" />
          <Legend color="bg-emerald-500" label="Sortie" />
          <Legend color="bg-sky-500" label="Sous-produit" />
        </div>
        <span className="text-[0.6rem] text-slate-600 sm:hidden">Glisse horizontalement pour explorer →</span>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="mr-1 font-mono text-[0.65rem] text-slate-500">{Math.round(zoom * 100)} %</span>
          <button onClick={() => setZoom((value) => Math.max(0.45, value - 0.1))} className="ghost-button !rounded-lg !p-2" title="Zoom arrière"><Minus size={14} /></button>
          <button onClick={() => setZoom((value) => Math.min(1.5, value + 0.1))} className="ghost-button !rounded-lg !p-2" title="Zoom avant"><Plus size={14} /></button>
          <button onClick={() => setZoom(0.85)} className="ghost-button !rounded-lg !p-2" title="Réinitialiser le zoom"><RotateCcw size={14} /></button>
        </div>
      </div>

      <div className="production-graph-scroll max-h-[720px] min-h-[320px] overflow-auto sm:min-h-[440px]" data-testid="production-graph">
        <div className="relative" style={{ width: layout.width * zoom, height: layout.height * zoom }}>
          <div
            className="production-graph-canvas absolute left-0 top-0"
            style={{ width: layout.width, height: layout.height, transform: `scale(${zoom})`, transformOrigin: 'top left' }}
          >
            <svg width={layout.width} height={layout.height} className="absolute inset-0 overflow-visible">
              <defs>
                <marker id="production-arrow-input" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
                </marker>
                <marker id="production-arrow-output" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#d98a32" />
                </marker>
              </defs>
              {graph.edges.map((edge) => (
                <EdgePath
                  key={edge.id}
                  edge={edge}
                  source={layout.positions.get(edge.source)}
                  target={layout.positions.get(edge.target)}
                  highlighted={edge.source === selectedNodeId || edge.target === selectedNodeId}
                />
              ))}
            </svg>

            {[...layout.positions.values()].map((position) => (
              <NodeCard
                key={position.node.id}
                position={position}
                selected={position.node.id === selectedNodeId}
                onSelect={() => onSelectNode(position.node)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function layoutGraph(graph: ProductionGraphData) {
  const reverse = new Map<string, string[]>()
  for (const edge of graph.edges) {
    const list = reverse.get(edge.target) ?? []
    list.push(edge.source)
    reverse.set(edge.target, list)
  }

  const depths = new Map<string, number>()
  const queue: string[] = []
  for (const node of graph.nodes) {
    if (node.kind === 'item' && (node.role === 'output' || node.role === 'byproduct')) {
      depths.set(node.id, 0)
      queue.push(node.id)
    }
  }
  if (queue.length === 0) {
    const first = graph.nodes[0]
    if (first) {
      depths.set(first.id, 0)
      queue.push(first.id)
    }
  }

  while (queue.length > 0) {
    const current = queue.shift() as string
    const depth = depths.get(current) ?? 0
    for (const predecessor of reverse.get(current) ?? []) {
      if (depths.has(predecessor)) continue
      depths.set(predecessor, depth + 1)
      queue.push(predecessor)
    }
  }

  let maxDepth = Math.max(0, ...depths.values())
  for (const node of graph.nodes) {
    if (depths.has(node.id)) continue
    const depth = node.kind === 'item' && node.role === 'input' ? maxDepth + 1 : 0
    depths.set(node.id, depth)
    maxDepth = Math.max(maxDepth, depth)
  }

  const columns = new Map<number, ProductionNode[]>()
  for (const node of graph.nodes) {
    const column = maxDepth - (depths.get(node.id) ?? 0)
    const list = columns.get(column) ?? []
    list.push(node)
    columns.set(column, list)
  }

  const positions = new Map<string, PositionedNode>()
  let maxRows = 1
  const columnCount = Math.max(1, ...columns.keys()) + 1
  for (const [column, nodes] of columns) {
    nodes.sort((a, b) => Number(a.kind === 'item') - Number(b.kind === 'item') || a.id.localeCompare(b.id))
    maxRows = Math.max(maxRows, nodes.length)
    nodes.forEach((node, index) => {
      const width = node.kind === 'recipe' ? RECIPE_WIDTH : ITEM_WIDTH
      const height = node.kind === 'recipe' ? RECIPE_HEIGHT : ITEM_HEIGHT
      positions.set(node.id, {
        node,
        width,
        height,
        x: MARGIN + column * COLUMN_WIDTH + (COLUMN_WIDTH - width) / 2,
        y: MARGIN + index * ROW_HEIGHT + (node.kind === 'recipe' ? 0 : 8),
      })
    })
  }

  return {
    positions,
    width: MARGIN * 2 + columnCount * COLUMN_WIDTH,
    height: MARGIN * 2 + maxRows * ROW_HEIGHT,
  }
}

function EdgePath({ edge, source, target, highlighted }: {
  edge: ProductionEdge
  source?: PositionedNode
  target?: PositionedNode
  highlighted: boolean
}) {
  if (!source || !target) return null
  const forward = target.x >= source.x
  const startX = forward ? source.x + source.width : source.x
  const startY = source.y + source.height / 2
  const endX = forward ? target.x : target.x + target.width
  const endY = target.y + target.height / 2
  const direction = forward ? 1 : -1
  const curve = Math.max(54, Math.abs(endX - startX) * 0.42) * direction
  const path = `M ${startX} ${startY} C ${startX + curve} ${startY}, ${endX - curve} ${endY}, ${endX} ${endY}`
  const middleX = (startX + endX) / 2
  const middleY = (startY + endY) / 2 - 12
  const item = productionItemsById.get(edge.item)
  const color = highlighted ? '#ffc47d' : edge.kind === 'input' ? '#64748b' : '#d98a32'

  return (
    <g data-edge-id={edge.id}>
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={highlighted ? 2.6 : 1.45}
        strokeOpacity={highlighted ? 0.95 : 0.62}
        markerEnd={`url(#production-arrow-${edge.kind})`}
      />
      <g transform={`translate(${middleX}, ${middleY})`} pointerEvents="none">
        <rect x={-39} y={-11} width={78} height={20} rx={9} fill="#0a111b" stroke={color} strokeOpacity={0.35} />
        {item?.icon && <image href={assetUrl(item.icon)} x={-34} y={-8} width={15} height={15} preserveAspectRatio="xMidYMid meet" />}
        <text x={item?.icon ? 7 : 0} y={4} textAnchor="middle" fontSize={9} fontFamily="JetBrains Mono, monospace" fill="#d7deea">
          {formatRate(edge.rate)}
        </text>
      </g>
    </g>
  )
}

function NodeCard({ position, selected, onSelect }: {
  position: PositionedNode
  selected: boolean
  onSelect: () => void
}) {
  const { node } = position
  if (node.kind === 'recipe') {
    const recipe = productionRecipesById.get(node.recipeId)
    const building = productionBuildingsById.get(recipe?.building ?? '')
    if (!recipe) return null
    return (
      <button
        onClick={onSelect}
        data-testid={`production-node-${node.id}`}
        className={`absolute rounded-[13px] border p-2.5 text-left shadow-[0_14px_35px_rgba(0,0,0,0.32)] transition-all hover:-translate-y-0.5 hover:brightness-110 ${
          recipe.alternate
            ? 'border-orange-300/50 bg-gradient-to-br from-[#f58222] to-[#d95e0b] text-white'
            : 'border-white/[0.11] bg-gradient-to-br from-[#182230] to-[#0e1622] text-slate-100'
        } ${selected ? 'ring-2 ring-orange-200 ring-offset-2 ring-offset-[#0b1520]' : ''}`}
        style={{ left: position.x, top: position.y, width: position.width, height: position.height }}
        title={`${recipe.nameFr} — ${formatRate(node.buildingCount)} × ${building?.nameFr ?? recipe.building}${node.somersloops > 0 ? ` · ${node.somersloops} Somersloop(s) (sortie ×${formatRate(node.outputBoost)})` : ''}${node.clock !== 100 ? ` · cadence ${formatRate(node.clock)} %` : ''}${node.shardsPerBuilding > 0 ? ` · ${node.shardsPerBuilding} éclat(s) de charge/bâtiment` : ''}`}
      >
        <div className="flex items-center gap-2">
          <GameIcon src={building?.icon} name={building?.nameFr ?? recipe.building} size="sm" className="rounded-lg" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[0.7rem] font-bold leading-4">{truncateLabel(recipe.nameFr, 27)}</div>
            <div className={`truncate text-[0.61rem] ${recipe.alternate ? 'text-orange-100' : 'text-slate-400'}`}>
              {formatRate(node.buildingCount)}× {truncateLabel(building?.nameFr ?? recipe.building, 22)}
            </div>
          </div>
          {recipe.alternate && <span className="rounded-full bg-black/20 px-1.5 py-0.5 text-[0.5rem] font-bold">MAM</span>}
        </div>
        <div className={`mt-1.5 flex items-center justify-between font-mono text-[0.55rem] ${recipe.alternate ? 'text-orange-100' : 'text-slate-500'}`}>
          <span>{formatRate(node.cyclesPerMin)} cycles/min</span>
          <span>{formatPower(node.powerAverage)} MW{recipe.variablePower ? ' moy.' : ''}</span>
        </div>
        {(node.somersloops > 0 || node.clock !== 100) && (
          <div className="mt-1 flex flex-wrap gap-1">
            {node.somersloops > 0 && (
              <span className="rounded-full bg-fuchsia-500/25 px-1.5 py-0.5 text-[0.5rem] font-bold text-fuchsia-100" title={`Sortie ×${formatRate(node.outputBoost)} sans consommer plus d'ingrédients`}>
                SOM ×{node.somersloops}
              </span>
            )}
            {node.clock !== 100 && (
              <span className="rounded-full bg-sky-500/25 px-1.5 py-0.5 text-[0.5rem] font-bold text-sky-100">
                {formatRate(node.clock)} %
              </span>
            )}
            {node.shardsPerBuilding > 0 && (
              <span className="rounded-full bg-amber-500/25 px-1.5 py-0.5 text-[0.5rem] font-bold text-amber-100" title="Éclats de charge requis par bâtiment">
                ⚡{node.shardsPerBuilding}
              </span>
            )}
          </div>
        )}
      </button>
    )
  }

  const item = productionItemsById.get(node.itemId)
  const roleStyle = {
    input: 'border-slate-300/25 bg-gradient-to-br from-slate-600 to-slate-700 text-white',
    output: 'border-emerald-300/35 bg-gradient-to-br from-emerald-500 to-emerald-700 text-white',
    byproduct: 'border-sky-300/25 bg-gradient-to-br from-sky-800 to-sky-950 text-sky-100',
    intermediate: 'border-white/[0.1] bg-gradient-to-br from-[#182230] to-[#0e1622] text-slate-200',
  }[node.role]
  const roleLabel = { input: 'ENTRÉE', output: 'SORTIE', byproduct: 'SOUS-PRODUIT', intermediate: 'FLUX' }[node.role]

  return (
    <button
      onClick={onSelect}
      data-testid={`production-node-${node.id}`}
      className={`absolute rounded-[13px] border p-2 text-left shadow-[0_14px_35px_rgba(0,0,0,0.3)] transition-all hover:-translate-y-0.5 hover:brightness-110 ${roleStyle} ${selected ? 'ring-2 ring-orange-200 ring-offset-2 ring-offset-[#0b1520]' : ''}`}
      style={{ left: position.x, top: position.y, width: position.width, height: position.height }}
      title={`${item?.nameFr ?? node.itemId} — ${formatRate(node.rate)} ${rateUnit(item)}`}
    >
      <div className="flex items-center gap-2">
        <GameIcon src={item?.icon} name={item?.nameFr ?? node.itemId} color={item?.color} size="sm" className="rounded-lg" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[0.68rem] font-bold">{truncateLabel(item?.nameFr ?? node.itemId, 21)}</div>
          <div className="mt-0.5 truncate font-mono text-[0.6rem] opacity-80">{formatRate(node.rate)} {rateUnit(item)}</div>
        </div>
      </div>
      <div className="mt-1 text-[0.48rem] font-bold tracking-[0.14em] opacity-60">{roleLabel}</div>
    </button>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return <span className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-sm ${color}`} />{label}</span>
}

import type { ProductionItem } from './types'

const numberFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const powerFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

export function formatRate(value: number): string {
  return numberFormatter.format(Math.abs(value) < 0.000001 ? 0 : value)
}

export function formatPower(value: number): string {
  return powerFormatter.format(Math.abs(value) < 0.000001 ? 0 : value)
}

export function rateUnit(item?: ProductionItem): string {
  return item?.isFluid ? 'm³/min' : '/min'
}

export function truncateLabel(value: string, max = 24): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value
}

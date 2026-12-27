import type { NodeMachineSettings, ProductionBuilding } from './types'

/**
 * Game rules for Somersloops and overclock shards, from the official
 * Satisfactory Docs 1.2.5.3 (CommunityResources/Docs) and the community
 * wiki. Item ids are Unreal class names used by production-data.json.
 */

export const SOMERSLOOP_ITEM_ID = 'Desc_WAT1_C'
export const POWER_SHARD_ITEM_ID = 'Desc_CrystalShard_C'
export const POWER_SLUG_ITEM_IDS = {
  blue: 'Desc_Crystal_C',
  yellow: 'Desc_Crystal_mk2_C',
  purple: 'Desc_Crystal_mk3_C',
} as const

/** Somersloops present in the world since patch 1.0 (finite per save). */
export const SOMERSLOOP_WORLD_COUNT = 106

/** Docs: Desc_CrystalShard_C.mExtraPotential = 0.5, i.e. +50% max clock per shard. */
export const SHARD_CLOCK_BONUS = 50
/** Community-confirmed cap: 3 overclock shards per building -> 250% max clock. */
export const MAX_OVERCLOCK_SHARDS = 3
export const MIN_CLOCK = 1
export const DEFAULT_CLOCK = 100
export const MAX_CLOCK = DEFAULT_CLOCK + SHARD_CLOCK_BONUS * MAX_OVERCLOCK_SHARDS

/** AWESOME shop: 10 coupons buy 10 power shards (Docs ResourceSink_SyntheticPowerShard_C). */
export const COUPONS_PER_SHARD_PACK = 10
/** Docs recipes (Constructor/Workbench): 1 blue slug -> 1 shard, yellow -> 2, purple -> 5. */
export const SHARDS_PER_SLUG = { blue: 1, yellow: 2, purple: 5 } as const

export const DEFAULT_MACHINE_SETTINGS: NodeMachineSettings = { somersloops: 0, clock: DEFAULT_CLOCK }

export function maxClock(shardsEnabled: boolean): number {
  return shardsEnabled ? MAX_CLOCK : DEFAULT_CLOCK
}

export function clampClock(clock: number, shardsEnabled: boolean): number {
  if (!Number.isFinite(clock)) return DEFAULT_CLOCK
  return Math.min(maxClock(shardsEnabled), Math.max(MIN_CLOCK, clock))
}

/** Overclock shards (éclats de charge) required per building for a clock speed. */
export function shardsForClock(clock: number, shardsEnabled: boolean): number {
  const effective = clampClock(clock, shardsEnabled)
  if (effective <= DEFAULT_CLOCK) return 0
  return Math.min(MAX_OVERCLOCK_SHARDS, Math.ceil((effective - DEFAULT_CLOCK) / SHARD_CLOCK_BONUS))
}

export function clampSomersloops(count: number, slots: number): number {
  if (!Number.isFinite(count) || slots <= 0) return 0
  return Math.min(slots, Math.max(0, Math.round(count)))
}

/** Output multiplier of a building: 1 + somersloops x per-slot boost (max x2 when full). */
export function outputBoost(somersloops: number, boostPerSlot: number): number {
  return 1 + somersloops * boostPerSlot
}

export function clockFactor(clock: number): number {
  return clock / 100
}

/**
 * Power multiplier of one building relative to 100% clock without Somersloops:
 * (clock/100)^powerExponent x boost^boostPowerExponent.
 * Docs 1.2.5.3: powerExponent = 1.321929 (log2(2.5)) for production buildings,
 * boostPowerExponent = 2.0.
 */
export function powerMultiplier(clock: number, boost: number, building?: ProductionBuilding): number {
  const powerExponent = building?.powerExponent ?? 1.321929
  const boostPowerExponent = building?.boostPowerExponent ?? 2
  return Math.pow(clockFactor(clock), powerExponent) * Math.pow(boost, boostPowerExponent)
}

/** Whole machines to construct for a fractional building count. */
export function physicalCount(count: number): number {
  return Math.max(0, Math.ceil(count - 1e-6))
}

export interface ResolvedMachineSettings {
  somersloops: number
  clock: number
  boost: number
  shardsPerBuilding: number
}

/** Clamps raw user settings against the building slots and the shard toggle. */
export function resolveMachineSettings(
  settings: NodeMachineSettings | undefined,
  building: ProductionBuilding | undefined,
  shardsEnabled: boolean,
): ResolvedMachineSettings {
  const slots = building?.somersloopSlots ?? 0
  const somersloops = clampSomersloops(settings?.somersloops ?? 0, slots)
  const clock = clampClock(settings?.clock ?? DEFAULT_CLOCK, shardsEnabled)
  const boost = outputBoost(somersloops, building?.somersloopBoost ?? 0)
  return { somersloops, clock, boost, shardsPerBuilding: shardsForClock(clock, shardsEnabled) }
}

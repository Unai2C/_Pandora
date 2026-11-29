import { agentName } from './agentNames'

// Companions: wild agents the player hacks with the bracelet (no consumables). Every wild agent can be hacked, one copy of
// each per player; the active companion follows the player and adds a small passive, the others can work at a village post.
// Runes are rewards (never crafted); each companion carries up to three. PROVISIONAL numbers, to be tuned in playtests.
export type CompanionPassive = 'combat' | 'resilience' | 'gathering'
export interface CompanionDefinition { id: string; name: string; passive: CompanionPassive; description: string; work: 'wood' | 'stone' }
// Any wild agent can be hacked (never Pandora, the guide); a player keeps at most MAX_COMPANIONS and releases one to take another.
export const MAX_COMPANIONS = 3
const PASSIVE_TEXT: Record<CompanionPassive, string> = { combat: '+10% damage', resilience: '-10% damage taken', gathering: '20% chance of +3 resources per gather' }
const SPECIES: [string, CompanionPassive, 'wood' | 'stone'][] = [
  ['Aegis_Core', 'resilience', 'stone'], ['Aegis_Drone', 'combat', 'wood'], ['Aethercore_Sentinel', 'resilience', 'wood'], ['Aqua_Sigil_Wisp', 'resilience', 'wood'],
  ['Arcane_Data_Core', 'gathering', 'stone'], ['Aureate_Sentinel', 'combat', 'stone'], ['Celestial_Orbweaver', 'gathering', 'wood'], ['Celestial_Prism_Orb', 'combat', 'stone'],
  ['Celestial_Resonance_B', 'resilience', 'wood'], ['Ember_Golem_Orb', 'combat', 'stone'], ['Mosslit_Sentinel', 'resilience', 'wood'], ['Orbital_Cipher', 'gathering', 'stone'],
  ['Pulse_Sentinel', 'combat', 'wood'], ['Rose_Quartz_Arcana', 'gathering', 'stone'], ['Smiling_Skybot', 'gathering', 'wood'], ['Triad_Sentinel', 'combat', 'stone'],
  ['Void_Sentinel', 'resilience', 'wood']
]
export const COMPANIONS: Record<string, CompanionDefinition> = Object.fromEntries(SPECIES.map(([id, passive, work]) => [id, { id, name: agentName(id), passive, description: PASSIVE_TEXT[passive], work }]))
export const COMPANION_IDS = Object.keys(COMPANIONS)
export const COMPANION_BONUS = { combat: 0.1, resilience: 0.1, gatherChance: 0.2, gatherExtra: 3 } as const

export interface RuneDefinition { id: string; name: string; passive: CompanionPassive; description: string; earn: string; spot?: { x: number; z: number; color: [number, number, number] } }
// Three runes are rewards for personal milestones; the other seven wait hidden at fixed spots of the map (each explorer finds
// their own copy). A rune's effect applies while the agent carrying it accompanies the explorer.
export const RUNES: Record<string, RuneDefinition> = {
  might: { id: 'might', name: 'Rune of Might', passive: 'combat', description: '+5% damage', earn: 'Hack your first agent' },
  ward: { id: 'ward', name: 'Rune of Ward', passive: 'resilience', description: '-5% damage taken', earn: 'Defeat 10 enemies' },
  harvest: { id: 'harvest', name: 'Rune of Harvest', passive: 'gathering', description: '+10% chance of +3 resources', earn: 'Deliver 50 resources to Novaterra' },
  swiftness: { id: 'swiftness', name: 'Rune of Swiftness', passive: 'combat', description: 'attacks recharge 10% faster', earn: 'Hidden in the south-west woods', spot: { x: 36, z: 108, color: [0.56, 0.91, 1] } },
  vitality: { id: 'vitality', name: 'Rune of Vitality', passive: 'resilience', description: '+20 maximum health', earn: 'Hidden south of the village', spot: { x: 63, z: 126, color: [0.88, 0.22, 0.29] } },
  renewal: { id: 'renewal', name: 'Rune of Renewal', passive: 'resilience', description: 'slow healing out of combat', earn: 'Hidden in the south-east ruins', spot: { x: 123, z: 113, color: [0.12, 0.72, 0.66] } },
  insight: { id: 'insight', name: 'Rune of Insight', passive: 'gathering', description: '+10% experience', earn: 'Hidden in the north-east ruins', spot: { x: 122, z: 50, color: [0.36, 0.42, 0.94] } },
  fortune: { id: 'fortune', name: 'Rune of Fortune', passive: 'gathering', description: '15% chance of an extra part', earn: 'Hidden north, near the caves', spot: { x: 102, z: 40, color: [1, 0.79, 0.2] } },
  reach: { id: 'reach', name: 'Rune of Reach', passive: 'gathering', description: 'wider pickup, drops last 30 s longer', earn: 'Hidden on the western path', spot: { x: 34, z: 68, color: [0.79, 0.89, 0.29] } },
  bracelet: { id: 'bracelet', name: 'Rune of the Bracelet', passive: 'combat', description: 'hacking 25% faster', earn: 'Hidden at the far south-east', spot: { x: 140, z: 100, color: [0.94, 0.26, 0.6] } }
}
export const RUNE_IDS = Object.keys(RUNES)
export const MAX_RUNES_PER_COMPANION = 3
export const RUNE_BONUS = { combat: 0.05, resilience: 0.05, gatherChance: 0.1, cooldown: 0.1, health: 20, regenPerSecond: 1, experience: 0.1, extraPartChance: 0.15, pickupMetres: 2, lifetimeMs: 30000, hack: 0.25 } as const
export const RUNE_CLAIM_RANGE = 4
export function hasRune(companions: Companions | undefined, rune: string) { return !!companions?.active && !!companions.equipped?.[companions.active]?.includes(rune) }
// Personal milestones that can be completed alone; the progress comes from the profile.
export function runeEarned(rune: string, progress: { companionsOwned: number; defeated: number; delivered: number }) {
  return rune === 'might' ? progress.companionsOwned >= 1 : rune === 'ward' ? progress.defeated >= 10 : rune === 'harvest' ? progress.delivered >= 50 : false
}

// Work posts: an inactive companion produces its resource only while its owner is connected, into a capped personal store that
// has to be collected at the village. Nothing accrues retroactively; posts grow with the village level.
export const WORK = { secondsPerUnit: 10, cap: 30 } as const
export const workPosts = (villageLevel: number) => Math.min(3, 1 + Math.floor(Math.max(1, villageLevel) / 4))

// Bracelet hacking: hold range for a few seconds without taking damage. Failing alerts the agent; every attempt starts a cooldown.
export const HACK = { range: 8, interruptRange: 10, durationMs: 4000, cooldownMs: 30000, levelMargin: 2 } as const

export interface Companions { owned: string[]; active: string; working: string[]; stored: Record<string, number>; runes: string[]; equipped: Record<string, string[]> }
export const emptyCompanions = (): Companions => ({ owned: [], active: '', working: [], stored: {}, runes: [], equipped: {} })
export function normalizeCompanions(value: unknown): Companions {
  const result = emptyCompanions()
  if (!value || typeof value !== 'object') return result
  const input = value as { owned?: unknown; active?: unknown; working?: unknown; stored?: unknown; runes?: unknown; equipped?: unknown }
  if (Array.isArray(input.owned)) for (const id of input.owned) if (result.owned.length < MAX_COMPANIONS && typeof id === 'string' && COMPANIONS[id] && !result.owned.includes(id)) result.owned.push(id)
  result.active = typeof input.active === 'string' && result.owned.includes(input.active) ? input.active : ''
  if (Array.isArray(input.working)) for (const id of input.working) if (typeof id === 'string' && result.owned.includes(id) && id !== result.active && !result.working.includes(id)) result.working.push(id)
  if (input.stored && typeof input.stored === 'object') for (const id of result.owned) {
    const amount = (input.stored as Record<string, unknown>)[id]
    if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) result.stored[id] = Math.min(WORK.cap, Math.floor(amount))
  }
  if (Array.isArray(input.runes)) for (const id of input.runes) if (typeof id === 'string' && RUNES[id] && !result.runes.includes(id)) result.runes.push(id)
  if (input.equipped && typeof input.equipped === 'object') {
    const used = new Set<string>()
    for (const id of result.owned) {
      const list = (input.equipped as Record<string, unknown>)[id]
      if (!Array.isArray(list)) continue
      const equipped = list.filter((rune): rune is string => typeof rune === 'string' && result.runes.includes(rune) && !used.has(rune)).slice(0, MAX_RUNES_PER_COMPANION)
      for (const rune of equipped) used.add(rune)
      if (equipped.length) result.equipped[id] = [...new Set(equipped)]
    }
  }
  return result
}
// Passives: the active companion's own plus the runes equipped on it.
function activeRunes(companions: Companions | undefined) { return companions?.active ? companions.equipped?.[companions.active] ?? [] : [] }
export function activePassive(companions: Companions | undefined): CompanionPassive | undefined { return companions?.active ? COMPANIONS[companions.active]?.passive : undefined }
export const combatMultiplier = (companions: Companions | undefined) => 1 + (activePassive(companions) === 'combat' ? COMPANION_BONUS.combat : 0) + (activeRunes(companions).includes('might') ? RUNE_BONUS.combat : 0)
export const damageTakenMultiplier = (companions: Companions | undefined) => 1 - (activePassive(companions) === 'resilience' ? COMPANION_BONUS.resilience : 0) - (activeRunes(companions).includes('ward') ? RUNE_BONUS.resilience : 0)
export function gatherExtra(companions: Companions | undefined, roll: number) {
  const chance = (activePassive(companions) === 'gathering' ? COMPANION_BONUS.gatherChance : 0) + (activeRunes(companions).includes('harvest') ? RUNE_BONUS.gatherChance : 0)
  return roll < chance ? COMPANION_BONUS.gatherExtra : 0
}
// Why a hack cannot start (undefined = it can).
export function hackBlocker(input: { species: string; owned: string[]; agentAlive: boolean; agentLevel: number; playerLevel: number; distance: number; now: number; readyAt: number }) {
  if (!COMPANIONS[input.species]) return 'The bracelet cannot hack this agent.'
  if (input.owned.includes(input.species)) return 'You already have this companion.'
  if (input.owned.length >= MAX_COMPANIONS) return `You already have ${MAX_COMPANIONS} agents. Release one in SMARTWATCH > AGENTS to capture another.`
  if (!input.agentAlive) return 'This agent is offline.'
  if (input.now < input.readyAt) return 'The bracelet is recharging.'
  if (input.distance > HACK.range) return 'Move closer to hack this agent.'
  if (input.agentLevel > input.playerLevel + HACK.levelMargin) return 'This agent is too strong to hack. Reach a higher level first.'
  return undefined
}

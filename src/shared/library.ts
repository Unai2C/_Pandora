import { ZENO } from './horde'
import { agentName } from './agentNames'

// The common Library: seven entries (the three capturable species and the Zeno roles plus the boss). The camera records a
// discovery by interacting with a valid subject; no image is generated, stored or uploaded. An entry is completed once for the
// whole village (with the discoverer's name) and every player earns their own achievement the first time they photograph it,
// even if the entry was already complete. Photos never block recipes or captures.
export interface LibraryEntry { id: string; name: string; kind: 'agent' | 'zeno'; ready: boolean }
export const LIBRARY: LibraryEntry[] = [
  ...['Ember_Golem_Orb', 'Void_Sentinel', 'Rose_Quartz_Arcana'].map(id => ({ id, name: agentName(id), kind: 'agent' as const, ready: true })),
  ...Object.values(ZENO).map(def => ({ id: `zeno-${def.role}`, name: def.name, kind: 'zeno' as const, ready: true }))
]
export const LIBRARY_IDS = LIBRARY.map(entry => entry.id)
export const PHOTO_RANGE = 20          // metres
export const PHOTO_COOLDOWN_MS = 1200
export interface LibraryRecord { by: string; at: number }
export type LibraryState = Record<string, LibraryRecord>
export function normalizeLibrary(value: unknown): LibraryState {
  const result: LibraryState = {}
  if (!value || typeof value !== 'object') return result
  for (const [id, record] of Object.entries(value as Record<string, unknown>)) {
    const entry = LIBRARY.find(candidate => candidate.id === id && candidate.ready), data = record as { by?: unknown; at?: unknown } | null
    if (entry && data && typeof data.by === 'string') result[id] = { by: data.by.slice(0, 40), at: typeof data.at === 'number' && Number.isFinite(data.at) ? data.at : 0 }
  }
  return result
}
export function normalizeAchievements(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && LIBRARY.some(entry => entry.id === id && entry.ready)))] : []
}
// Which Library entry a world enemy belongs to (Zeno roles are told apart by name on the client).
export function libraryEntryFor(enemy: { id: string; name: string }): LibraryEntry | undefined {
  if (enemy.id.startsWith('zeno-')) { const def = Object.values(ZENO).find(candidate => candidate.name === enemy.name); return def ? LIBRARY.find(entry => entry.id === `zeno-${def.role}`) : undefined }
  return LIBRARY.find(entry => entry.id === enemy.id && entry.kind === 'agent')
}

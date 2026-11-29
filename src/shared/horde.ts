// Zeno hordes: appearances of humanoid enemies in the open world (no turns, rooms or wave transitions).
// All numbers marked PROVISIONAL are playtest values from the V1 scope, to be tuned with measurements.
export const HORDE = {
  intervalMs: 180000,       // normal gap between appearances (scope: three minutes); the warning is the last part of it
  warningMs: 20000,
  afterDefeatMs: 240000,    // protection after a defeat (scope: four minutes)
  maxZeno: 10,
  maxLevelsLost: 2,
  treeIntegrity: 200,       // PROVISIONAL: tuned so one active defender can hold a small group
  treeDamageFactor: 0.4,    // a Zeno hit on the tree deals this fraction of its damage to the village
  zenoRemoveMs: 3000        // how long a defeated Zeno stays before it is removed from the shared state
} as const
export type ZenoRole = 'soldier' | 'shooter' | 'brute' | 'warlord'
export interface ZenoDefinition { role: ZenoRole; name: string; health: number; damage: number; range: number; speed: number; cadence: number; scale: number; bodyTop: number; model: string; combatStyle: 'ranged' | 'melee' }
// Models rigged by scripts/rig-zeno.py (1.7 / 1.7 / 2.0 m) and scaled up in the scene: about 2.2 / 2.2 / 3.0 m. Speeds in m/s: a horde
// walks ~30 m to the tree, so 1.2-1.6 m/s leaves defenders 20-25 s to meet it. PROVISIONAL stats.
export const ZENO: Record<ZenoRole, ZenoDefinition> = {
  soldier: { role: 'soldier', name: 'Zeno Soldier', health: 80, damage: 8, range: 3.0, speed: 1.6, cadence: 2.2, scale: 1.3, bodyTop: 2.2, model: 'assets/scene/modelos/zeno/Zeno_Soldier_anim.glb', combatStyle: 'melee' },
  shooter: { role: 'shooter', name: 'Zeno Shooter', health: 60, damage: 7, range: 9, speed: 1.3, cadence: 2.6, scale: 1.3, bodyTop: 2.2, model: 'assets/scene/modelos/zeno/Zeno_Shooter_anim.glb', combatStyle: 'ranged' },
  brute: { role: 'brute', name: 'Zeno Brute', health: 160, damage: 14, range: 3.6, speed: 1.2, cadence: 3.0, scale: 1.5, bodyTop: 3.0, model: 'assets/scene/modelos/zeno/Zeno_Brute_anim.glb', combatStyle: 'melee' },
  // Boss (see WARLORD): a 2.4 m piloted mech scaled to about 4.3 m, with a hammer main attack and two telegraphed area attacks.
  warlord: { role: 'warlord', name: 'Zeno Warlord', health: 420, damage: 16, range: 4.2, speed: 1.0, cadence: 3.2, scale: 1.8, bodyTop: 4.4, model: 'assets/scene/modelos/zeno/Zeno_Warlord_anim.glb', combatStyle: 'melee' }
}
// The Warlord joins every sixth horde when at least two explorers finished the tutorial, replacing part of the group. With a
// single explorer the group is a normal one and the count starts again. Its area attacks are announced on the ground and can
// be walked out of, so one explorer can beat it. PROVISIONAL numbers.
export const WARLORD = {
  everyHordes: 6,
  minPlayers: 2,
  reach: 4.2,               // how close an explorer must stand to hit its large body
  cells: 3,
  firstSpecialMs: 6000,
  specialEveryMs: 9000,
  slam: { telegraphMs: 1600, radius: 7, damageFactor: 1.5, clip: 'Slam' },
  blast: { telegraphMs: 1800, radius: 3.5, damageFactor: 1.25, range: 18, clip: 'Cast' }
} as const
export type WarlordAttack = 'slam' | 'blast'
export function isWarlordHorde(counted: number, eligiblePlayers: number) { return counted >= WARLORD.everyHordes && eligiblePlayers >= WARLORD.minPlayers }
// The Warlord takes the place of a brute and a soldier, so the group never grows.
export function withWarlord(roles: ZenoRole[]): ZenoRole[] {
  const result = [...roles]
  for (const replaced of ['brute', 'soldier'] as ZenoRole[]) { const index = result.lastIndexOf(replaced); if (index >= 0) result.splice(index, 1) }
  return [...result, 'warlord']
}
// Scope: size is fixed when the horde appears, from the players who finished the tutorial.
export function hordeSize(eligiblePlayers: number) {
  if (eligiblePlayers <= 0) return 0
  if (eligiblePlayers === 1) return 3
  if (eligiblePlayers === 2) return 5
  if (eligiblePlayers <= 4) return 8
  return HORDE.maxZeno
}
// Every size keeps the three roles in play; with the maximum size this yields 5 soldiers, 3 shooters and 2 brutes.
const PATTERN: ZenoRole[] = ['soldier', 'shooter', 'brute', 'soldier', 'soldier', 'shooter', 'soldier', 'shooter', 'soldier', 'brute']
export function hordeComposition(size: number): ZenoRole[] { return PATTERN.slice(0, Math.max(0, Math.min(HORDE.maxZeno, size))) }
// Stats grow with the village level but are capped, so high levels never multiply health or numbers without limit.
export function zenoStats(role: ZenoRole, villageLevel: number) {
  const gained = Math.max(0, Math.min(10, Math.floor(villageLevel)) - 1), base = ZENO[role]
  return { health: Math.round(base.health * (1 + 0.1 * gained)), damage: Math.round(base.damage * (1 + 0.08 * gained)) }
}
// Zeno Cells: brutes always drop one, soldiers and shooters 40 % of the time; the final defence reward gives CELLS_FOR_DEFENCE.
export const ZENO_CELL_CHANCE: Record<ZenoRole, number> = { soldier: 0.4, shooter: 0.4, brute: 1, warlord: 1 }
export const CELLS_FOR_DEFENCE = 2
export const zenoCellCount = (role: ZenoRole, roll: number) => (roll < ZENO_CELL_CHANCE[role] ? (role === 'warlord' ? WARLORD.cells : 1) : 0)
export const HORDE_CENTER = { x: 80, z: 82.5 }
export const HORDE_TREE = { x: 80, y: 2.7, z: 79.8, radius: 5.5 }
// Where a Zeno stands to hit the tree, and where it appears: a ring of candidate points that the caller filters by ground.
export function ringPoint(index: number, count: number, radius: number, phase = 0) {
  const angle = phase + (index / Math.max(1, count)) * Math.PI * 2
  return { x: HORDE_CENTER.x + Math.cos(angle) * radius, z: HORDE_CENTER.z + Math.sin(angle) * radius }
}
export function hordeStatus(state: { phase: string; nextAt: number; remaining: number; integrity: number; levelsLost: number }, now: number) {
  return { phase: state.phase, secondsToArrival: state.phase !== 'active' ? Math.max(0, Math.ceil((state.nextAt - now) / 1000)) : 0, remaining: state.remaining, integrity: Math.max(0, Math.round(state.integrity)), maxIntegrity: HORDE.treeIntegrity, levelsLost: state.levelsLost }
}

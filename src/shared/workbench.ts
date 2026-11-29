// First playable V1 slice. Kept separate from the provisional expansion catalog.
export const PART_RARITIES = ['common', 'rare', 'epic', 'legendary'] as const
export type PartRarity = typeof PART_RARITIES[number]
export const PART_NAMES = {
  gear: 'Gear',
  circuit: 'Circuit',
  alloy_plate: 'Alloy Plate',
  crystal: 'Energy Crystal',
  core: 'Core'
} as const
export type PartType = keyof typeof PART_NAMES
const PART_TYPES = Object.keys(PART_NAMES) as PartType[]
const LEGACY_PART_TYPES: Record<PartRarity, PartType> = {
  common: 'gear', rare: 'alloy_plate', epic: 'crystal', legendary: 'core'
}
export interface WorkbenchInventory {
  parts: Record<PartType, number>
  zenoCells: number   // dropped by Zeno; ingredient of technology items (the detector), never of the basic tools
  improvedSword: boolean
  improvedAxe: boolean
  improvedPickaxe: boolean
  detector: boolean   // Tech Detector owned (crafted with Zeno Cells)
  camera: boolean     // Camera owned (crafted at the workbench)
  // The player keeps the basic tool and picks one version per family.
  swordVersion: 'basic' | 'improved'
  axeVersion: 'basic' | 'improved'
  pickaxeVersion: 'basic' | 'improved'
}
export const SWORD_RECIPE = { id: 'improved_sword', name: 'Improved Sword', parts: 3, wood: 10, stone: 10, damage: 28 } as const
// Improved gathering tools: each hit counts double towards a node (a node's total yield is unchanged, it is just faster).
// Costs are PROVISIONAL and use only resources obtainable in V1.
export type ToolFamily = 'sword' | 'axe' | 'pickaxe'
export const TOOL_RECIPES: Record<ToolFamily, { id: string; name: string; parts: number; wood: number; stone: number; effect: string }> = {
  sword: { id: 'improved_sword', name: 'Improved Sword', parts: 3, wood: 10, stone: 10, effect: `${SWORD_RECIPE.damage} base damage (basic: 20)` },
  axe: { id: 'improved_axe', name: 'Improved Axe', parts: 3, wood: 12, stone: 6, effect: 'Fells trees in half the hits' },
  pickaxe: { id: 'improved_pickaxe', name: 'Improved Pickaxe', parts: 3, wood: 6, stone: 12, effect: 'Breaks rocks in half the hits' }
}
export const IMPROVED_GATHER_WEIGHT = 2
// Recipes appear progressively: the sword after the first defeated agent, the axe and pickaxe as the player gathers.
const DISCOVERY = { sword: { defeated: 1, collected: 0 }, axe: { defeated: 0, collected: 25 }, pickaxe: { defeated: 0, collected: 50 } }
export function toolRecipeDiscovered(family: ToolFamily, progress: { defeated: number; collected: number }) {
  return progress.defeated >= DISCOVERY[family].defeated && progress.collected >= DISCOVERY[family].collected && (DISCOVERY[family].defeated > 0 || DISCOVERY[family].collected > 0)
}
const OWNED = { sword: 'improvedSword', axe: 'improvedAxe', pickaxe: 'improvedPickaxe' } as const
const VERSION = { sword: 'swordVersion', axe: 'axeVersion', pickaxe: 'pickaxeVersion' } as const
export function ownsImproved(inventory: WorkbenchInventory, family: ToolFamily) { return inventory[OWNED[family]] }
export function toolVersion(inventory: WorkbenchInventory, family: ToolFamily) { return inventory[VERSION[family]] }
export function setToolVersion(inventory: WorkbenchInventory, family: ToolFamily, version: 'basic' | 'improved') {
  if (version === 'improved' && !inventory[OWNED[family]]) return false
  inventory[VERSION[family]] = version
  return true
}
// How much progress one hit adds to a resource node with the version of the tool the player has selected.
export function gatherWeight(inventory: WorkbenchInventory, kind: 'wood' | 'stone' | 'fruit') {
  const family = kind === 'wood' ? 'axe' : kind === 'stone' ? 'pickaxe' : undefined
  return family && inventory[OWNED[family]] && inventory[VERSION[family]] === 'improved' ? IMPROVED_GATHER_WEIGHT : 1
}
// Physical workbench beside the first delivery altar, on flat lower ground (assets/scene/modelos/banco/Workbench.glb).
export const WORKBENCH_POINT = { x: 90.75, y: 1.44, z: 90.7 } as const
export const WORKBENCH_RANGE = 6
export function nearWorkbench(position: { x: number; y: number; z: number } | undefined | null, range = WORKBENCH_RANGE) {
  return !!position && Math.hypot(position.x - WORKBENCH_POINT.x, position.z - WORKBENCH_POINT.z) <= range && Math.abs(position.y - WORKBENCH_POINT.y) <= 5
}
// Parts dropped by a defeated agent: personal to the player who earned them, collected by walking up or tapping them.
export const PART_PICKUP_RANGE = 3
export const PART_CLAIM_RANGE = 5          // server-side tolerance for position lag
export const PART_LIFETIME_MS = 60000      // an unclaimed drop is lost after this
export const PART_DOUBLE_CHANCE = 0.35     // chance that a defeated agent drops two parts instead of one
export const partDropCount = (roll: number) => (roll < PART_DOUBLE_CHANCE ? 2 : 1)
export const PART_MODELS: Record<PartType, string> = {
  gear: 'assets/scene/modelos/piezas/Gear.glb', circuit: 'assets/scene/modelos/piezas/Circuit.glb', alloy_plate: 'assets/scene/modelos/piezas/Alloy_Plate.glb',
  crystal: 'assets/scene/modelos/piezas/Energy_Crystal.glb', core: 'assets/scene/modelos/piezas/Core.glb'
}
export const ZENO_CELL_MODEL = 'assets/scene/modelos/piezas/Zeno_Cell.glb'
export function emptyWorkbenchInventory(): WorkbenchInventory {
  return { parts: { gear: 0, circuit: 0, alloy_plate: 0, crystal: 0, core: 0 }, zenoCells: 0, improvedSword: false, improvedAxe: false, improvedPickaxe: false, detector: false, camera: false, swordVersion: 'basic', axeVersion: 'basic', pickaxeVersion: 'basic' }
}
export function normalizeWorkbenchInventory(value: unknown): WorkbenchInventory {
  const result = emptyWorkbenchInventory()
  if (!value || typeof value !== 'object') return result
  const input = value as Partial<Omit<WorkbenchInventory, 'parts'>> & { parts?: Partial<Record<PartType | PartRarity, unknown>> }
  for (const type of PART_TYPES) {
    const qty = input.parts?.[type]
    result.parts[type] = typeof qty === 'number' && Number.isSafeInteger(qty) && qty >= 0 ? qty : 0
  }
  for (const rarity of PART_RARITIES) {
    const type = LEGACY_PART_TYPES[rarity]
    const qty = input.parts?.[rarity]
    if (input.parts?.[type] === undefined && typeof qty === 'number' && Number.isSafeInteger(qty) && qty >= 0) {
      result.parts[type] = qty
    }
  }
  const cells = (input as { zenoCells?: unknown }).zenoCells
  result.zenoCells = typeof cells === 'number' && Number.isSafeInteger(cells) && cells >= 0 ? cells : 0
  result.improvedSword = input.improvedSword === true
  result.detector = (input as { detector?: unknown }).detector === true
  result.camera = (input as { camera?: unknown }).camera === true
  result.swordVersion = result.improvedSword && input.swordVersion === 'improved' ? 'improved' : 'basic'
  const extra = input as { improvedAxe?: unknown; improvedPickaxe?: unknown; axeVersion?: unknown; pickaxeVersion?: unknown }
  result.improvedAxe = extra.improvedAxe === true
  result.improvedPickaxe = extra.improvedPickaxe === true
  result.axeVersion = result.improvedAxe && extra.axeVersion === 'improved' ? 'improved' : 'basic'
  result.pickaxeVersion = result.improvedPickaxe && extra.pickaxeVersion === 'improved' ? 'improved' : 'basic'
  return result
}
export function partRarity(level: number): PartRarity {
  return level >= 75 ? 'legendary' : level >= 35 ? 'epic' : level >= 10 ? 'rare' : 'common'
}
export function agentPart(level: number, defeats: number): PartType {
  const rarity = partRarity(level)
  if (rarity === 'common') return defeats % 2 === 0 ? 'circuit' : 'gear'
  return LEGACY_PART_TYPES[rarity]
}
export function totalParts(inventory: WorkbenchInventory) {
  return PART_TYPES.reduce((total, type) => total + inventory.parts[type], 0)
}
export function craftTool(inventory: WorkbenchInventory, family: ToolFamily, resources: { wood: number; stone: number }): string | null {
  const recipe = TOOL_RECIPES[family]
  if (ownsImproved(inventory, family)) return `You already own an ${recipe.name}.`
  if (totalParts(inventory) < recipe.parts || resources.wood < recipe.wood || resources.stone < recipe.stone) return 'Not enough materials.'
  // Consume lower rarities first; reserve the entire transaction before any asynchronous save.
  let remaining: number = recipe.parts
  for (const type of PART_TYPES) {
    const used = Math.min(remaining, inventory.parts[type])
    inventory.parts[type] -= used
    remaining -= used
  }
  resources.wood -= recipe.wood
  resources.stone -= recipe.stone
  inventory[OWNED[family]] = true
  return null
}
export function craftSword(inventory: WorkbenchInventory, resources: { wood: number; stone: number }): string | null { return craftTool(inventory, 'sword', resources) }
// Tech Detector: a technology item, so it is the one recipe that consumes Zeno Cells. PROVISIONAL cost.
export const DETECTOR_RECIPE = { id: 'tech_detector', name: 'Tech Detector', cells: 2, parts: 2 } as const
export const DETECTOR_RANGE = 60            // metres
export const DETECTOR_COOLDOWN_MS = 8000
export const DETECTOR_MARKER_SECONDS = 6
// Camera: an equippable item crafted early, from agent parts and resources. PROVISIONAL cost.
export const CAMERA_RECIPE = { id: 'camera', name: 'Camera', parts: 2, wood: 5, stone: 5 } as const
export function cameraDiscovered(progress: { defeated: number }) { return progress.defeated >= 1 }
export function craftCamera(inventory: WorkbenchInventory, resources: { wood: number; stone: number }): string | null {
  if (inventory.camera) return 'You already own a Camera.'
  if (totalParts(inventory) < CAMERA_RECIPE.parts || resources.wood < CAMERA_RECIPE.wood || resources.stone < CAMERA_RECIPE.stone) return 'Not enough materials.'
  let remaining: number = CAMERA_RECIPE.parts
  for (const type of PART_TYPES) {
    const used = Math.min(remaining, inventory.parts[type])
    inventory.parts[type] -= used
    remaining -= used
  }
  resources.wood -= CAMERA_RECIPE.wood
  resources.stone -= CAMERA_RECIPE.stone
  inventory.camera = true
  return null
}
// The recipe appears once the player holds a Zeno Cell (or already owns the detector).
export function detectorDiscovered(inventory: WorkbenchInventory) { return inventory.detector || inventory.zenoCells > 0 }
export function craftDetector(inventory: WorkbenchInventory): string | null {
  if (inventory.detector) return 'You already own a Tech Detector.'
  if (inventory.zenoCells < DETECTOR_RECIPE.cells || totalParts(inventory) < DETECTOR_RECIPE.parts) return 'Not enough materials.'
  let remaining: number = DETECTOR_RECIPE.parts
  for (const type of PART_TYPES) {
    const used = Math.min(remaining, inventory.parts[type])
    inventory.parts[type] -= used
    remaining -= used
  }
  inventory.zenoCells -= DETECTOR_RECIPE.cells
  inventory.detector = true
  return null
}
// The closest living wild agent within range; Zeno, companions and the guide are never passed in by the caller.
export function nearestWildAgent(from: { x: number; z: number }, agents: { id: string; name: string; x: number; y: number; z: number }[], range = DETECTOR_RANGE) {
  let best: { id: string; name: string; x: number; y: number; z: number; distance: number } | undefined
  for (const agent of agents) {
    const distance = Math.hypot(agent.x - from.x, agent.z - from.z)
    if (distance <= range && (!best || distance < best.distance)) best = { ...agent, distance }
  }
  return best
}
export function swordDamage(inventory: WorkbenchInventory, basicDamage: number) {
  return inventory.improvedSword && inventory.swordVersion === 'improved' ? SWORD_RECIPE.damage : basicDamage
}

import { agentPersonality, MAX_VILLAGE_LEVEL } from '../shared/visualRules'
import { playerUpgrades } from '../shared/playerUpgrades'
import { enemyTierFor } from '../shared/enemyTiers'
import { agentStats, agentXpReward, assignAgentLevelsByDistance } from '../shared/agentLevels'
import { TEST_TOOLS } from '../shared/testTools'
import { TOOL_RECEIVE_POINT, GUIDE_POINT, ARRIVAL_POINT, DELIVERY_POINTS, TUTORIAL_DONE, canGatherKind, nextTutorialStage, toolUnlocked } from '../shared/tutorial'
import { PORTAL } from '../shared/props'
import { WORLD_RESOURCES } from '../shared/worldLayout'
import { nextAgentRoute } from '../shared/agents'
import { TOOL_RULES, isTool } from '../shared/tools'
import { CAMERA_RECIPE, WorkbenchInventory, emptyWorkbenchInventory, WORKBENCH_POINT, normalizeWorkbenchInventory, craftSword, agentPart, PART_NAMES, swordDamage, nearWorkbench, TOOL_RECIPES, craftTool, setToolVersion, toolRecipeDiscovered, gatherWeight, ToolFamily, PartType, PART_CLAIM_RANGE, PART_LIFETIME_MS, partDropCount, craftDetector, craftCamera, cameraDiscovered, nearestWildAgent, DETECTOR_COOLDOWN_MS, DETECTOR_RANGE } from '../shared/workbench'
import { SENTINELS, agentAttackHits, inVillageSafeZone, playerAttackRange } from '../shared/testEnemy'
import { CELLS_FOR_DEFENCE, zenoCellCount, HORDE, HORDE_CENTER, HORDE_TREE, ZENO, ZenoRole, WARLORD, WarlordAttack, isWarlordHorde, withWarlord, hordeComposition, hordeSize, hordeStatus, ringPoint, zenoStats } from '../shared/horde'
import { groundHeight, groundKind } from '../shared/terrainGrid'
import { agentName } from '../shared/agentNames'
import { rotatedRequest } from '../shared/villageRequests'
import { PRACTICE, PRACTICE_POINT, PRACTICE_SPECIES, TRAINING, TRAINING_COMPLETE, trainingInstruction } from '../shared/training'
import { ALLY, RETURN_AFTER_MS, Visit, defenceBonusXp, nextGoal, returnSummary } from '../shared/social'
import { LIBRARY, LibraryState, PHOTO_COOLDOWN_MS, PHOTO_RANGE, libraryEntryFor, normalizeAchievements, normalizeLibrary } from '../shared/library'
import { MAX_COMPANIONS, COMPANIONS, Companions, HACK, MAX_RUNES_PER_COMPANION, RUNE_BONUS, RUNE_CLAIM_RANGE, hasRune, RUNES, RUNE_IDS, WORK, combatMultiplier, runeEarned, workPosts, damageTakenMultiplier, emptyCompanions, gatherExtra, hackBlocker, normalizeCompanions } from '../shared/companions'
import { updatePatrol, PatrolState } from './sentinelAI'
import { Storage } from '@dcl/sdk/server'
import { AvatarBase, PlayerIdentityData, Transform, engine } from '@dcl/sdk/ecs'
import { room } from '../shared/pandoraMessages'
import type { ResourceKind } from '../gameState'
import { SKILLS, levelForXp, migrateSkillLoadout } from '../shared/progression'

import { nearHealingTree, recoverVitals } from '../shared/recovery'

const PROFILE_KEY = 'pandora_profile_v1'
const VILLAGE_KEY = 'pandora_village_v1'
const RESOURCE_TYPES = ['wood', 'stone', 'fruit'] as const

interface Profile {
  workbench: WorkbenchInventory
  companions: Companions
  achievements: string[]
  training: number
  visit?: Visit
  introSeen: boolean; guideMet: boolean; tutorialStage: number; coins: number; delivered: number; xp: number; wood: number; stone: number; fruit: number; defeated: number; chests: number; collected: number
  skillPoints: number; learned: Record<string, number>; equippedSkills: string[]; health: number; aura: number; cycleBadges: number; contributedCycle: number; visitedPoints: Record<string, { x: number; y: number; z: number }>
}
interface EnemyState extends PatrolState { zeno?: ZenoRole; level: number; combatStyle: 'ranged' | 'melee'; attackRange: number; appearUntil: number; id: string; name: string; tier: 'normal' | 'elite' | 'guardian'; maxHealth: number; health: number; physicalResistance: number; magicResistance: number; damage: number; cadence: number; practice?: boolean; telegraphSeconds: number; respawnSeconds: number; respawnAt: number; participants: Record<string, number>; lastUsefulAt: number; nextAttackAt: number; telegraph: { target: string; endsAt: number; x: number | null; z: number | null; kind?: WarlordAttack; radius?: number } | null; nextSpecialAt?: number; lastSpecial?: WarlordAttack }
interface Village {
  level: number; wood: number; stone: number; fruit: number; coins: number; defeats: number; revision: number; cycle: number; contributors: string[]; library: LibraryState
}

const profiles = new Map<string, Profile>()
const lastGatherAt = new Map<string, number>()
const nodeCooldowns = new Map<string, number>()
const nodeHits = new Map<string, number>()
const chestCooldowns = new Map<string, number>()
const openedChests = new Map<string, string>()
const skillCooldowns = new Map<string, number>()
const lastAttackAt = new Map<string, number>()
const combatUntil = new Map<string, number>()
const shieldUntil = new Map<string, { until: number; reduction: number }>()
const linkFields = new Map<string, { until: number; rank: number }>()
const enemyTargetCursors = new Map<string, number>()
const lastDamagedAt = new Map<string, number>()
const hacks = new Map<string, { enemyId: string; startedAt: number; endsAt: number }>()
const hackReadyAt = new Map<string, number>()
const lastNearTree = new Map<string, boolean>()
const lastPlayerUpdateAt = new Map<string, number>()
const travelPoints = new Map<string, Map<string, { x: number; y: number; z: number }>>()
const boostUntil = new Map<string, number>()
const ascensionUntil = new Map<string, { until: number; lift: number }>()
const enemies = new Map<string, EnemyState>(SENTINELS.map(({id,route,name,combatStyle,attackRange}) => [id, {
  id, level: 1, route, combatStyle, attackRange, position: { ...route[0] }, waypoint: 1, mode: 'patrol', target: '', patrolSpeed:agentPersonality(id).patrolSpeed,pauseSeed:agentPersonality(id).seed,pauseRemaining:agentPersonality(id).pause,
  name, tier: 'normal', maxHealth: enemyTierFor(id).health, health: enemyTierFor(id).health,
  physicalResistance: 0, magicResistance: 0, damage: enemyTierFor(id).damage, cadence: agentPersonality(id).cadence, telegraphSeconds: 0.4,
  respawnSeconds: 30, respawnAt: 0, appearUntil: 0, participants: {}, lastUsefulAt: 0, nextAttackAt: 0, telegraph: null
}]))
let treeTransitionAt = 0
let lastEnemyBroadcast = 0
let nextAgentLevelCheck = 0
const emptyProfile = (): Profile => ({ workbench: emptyWorkbenchInventory(), companions: emptyCompanions(), achievements: [], training: 0, introSeen: false, guideMet: false, tutorialStage: 0, coins: 0, delivered: 0, xp: 0, wood: 0, stone: 0, fruit: 0, defeated: 0, chests: 0, collected: 0, skillPoints: 1, learned: {}, equippedSkills: ['', '', ''], health: 100, aura: 100, cycleBadges: 0, contributedCycle: 0, visitedPoints: {} })
const emptyVillage = (): Village => ({ level: 1, wood: 0, stone: 0, fruit: 0, coins: 0, defeats: 0, revision: 0, cycle: 1, contributors: [], library: {} })
let village = emptyVillage()
let villageReady: Promise<void> | null = null

function addressKey(address: string): string {
  if (typeof address !== 'string' || address.length === 0) return ''
  return address.toLowerCase()
}
function validAddress(address: unknown): address is string { return typeof address === 'string' && addressKey(address) !== '' }
function safeCount(value: unknown) { return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0 }
const profileLoads = new Map<string, Promise<Profile>>()
function loadProfile(address: string): Promise<Profile> {
  const key = addressKey(address)
  const cached = profiles.get(key)
  if (cached) return Promise.resolve(cached)
  const loading = profileLoads.get(key)
  if (loading) return loading
  const pending = readProfile(address).finally(() => profileLoads.delete(key))
  profileLoads.set(key, pending)
  return pending
}
async function readProfile(address: string): Promise<Profile> {
  const key = addressKey(address)
  if (!key) return emptyProfile()
  const cached = profiles.get(key)
  if (cached) return cached
  try {
    const saved = await Storage.player.get<Partial<Profile>>(key, PROFILE_KEY)
    const profile = { ...emptyProfile(), ...(saved ?? {}) }
    for (const field of ['coins', 'xp', 'wood', 'stone', 'fruit', 'defeated', 'chests', 'collected'] as const) profile[field] = safeCount(profile[field])
    profile.tutorialStage = Math.min(TUTORIAL_DONE, safeCount(saved?.tutorialStage))
    profile.introSeen = typeof saved?.introSeen==='boolean' ? saved.introSeen : profile.tutorialStage>0
    profile.guideMet = saved?.guideMet === true || profile.tutorialStage >= 2
    profile.xp = typeof saved?.xp === 'number' && Number.isFinite(saved.xp) ? Math.max(0, saved.xp) : 0
    profile.coins = typeof saved?.coins === 'number' && Number.isFinite(saved.coins) ? Math.max(0, saved.coins) : 0
    for (const field of ['iron', 'plants', 'ore', 'supplyUnits']) delete (profile as unknown as Record<string, unknown>)[field]
    profile.learned = profile.learned ?? {}
    profile.learned = Object.fromEntries(SKILLS.map(skill => [skill.id, Math.min(3, safeCount(profile.learned[skill.id]))]))
    profile.equippedSkills = migrateSkillLoadout({ ...saved, learned: profile.learned })
    for (const field of ['activeSkills', 'passiveSkills', 'runes', 'equippedRunes', 'healthItems', 'auraItems']) delete (profile as unknown as Record<string, unknown>)[field]
    profile.skillPoints = typeof saved?.skillPoints === 'number' ? safeCount(saved.skillPoints) : levelForXp(profile.xp).level
    profile.cycleBadges = safeCount(profile.cycleBadges)
    profile.contributedCycle = safeCount(profile.contributedCycle)
    profile.visitedPoints = profile.visitedPoints ?? {}
    profile.workbench = normalizeWorkbenchInventory(profile.workbench)
    profile.companions = normalizeCompanions(profile.companions)
    profile.delivered = safeCount(profile.delivered)
    profile.achievements = normalizeAchievements(profile.achievements)
    profile.training = profile.tutorialStage === TUTORIAL_DONE ? Math.min(TRAINING.defend, safeCount(saved?.training)) : 0
    profiles.set(key, profile)
    return profile
  } catch (error) {
    console.error(`[Pandora] profile load failed for ${key}: ${error}`)
    const profile = emptyProfile()
    profiles.set(key, profile)
    return profile
  }
}

// Serialize immutable snapshots: an older slow write must not overwrite a newer craft.
const profileWrites = new Map<string, Promise<boolean>>()
async function saveProfile(address: string, profile: Profile): Promise<boolean> {
  const key = addressKey(address)
  if (!key) return false
  const snapshot = JSON.parse(JSON.stringify(profile)) as Profile
  const previous = profileWrites.get(key) ?? Promise.resolve(true)
  const pending = previous.then(async () => {
    try { await Storage.player.set(key, PROFILE_KEY, snapshot); return true }
    catch (error) { console.error('[Pandora] profile save failed:', error); return false }
  })
  profileWrites.set(key, pending)
  const result = await pending
  if (profileWrites.get(key) === pending) profileWrites.delete(key)
  return result
}

async function ensureVillage() {
  if (!villageReady) {
    villageReady = (async () => {
      try {
        const saved = await Storage.get<Partial<Village>>(VILLAGE_KEY)
        village = { ...emptyVillage(), ...(saved ?? {}) }
        for (const field of ['level', 'wood', 'stone', 'fruit', 'defeats', 'revision', 'cycle'] as const) village[field] = safeCount(village[field])
        for (const field of ['iron', 'plants', 'ore', 'supplyUnits']) delete (village as unknown as Record<string, unknown>)[field]
        village.coins = typeof village.coins === 'number' && Number.isFinite(village.coins) ? Math.max(0, village.coins) : 0
        village.level = Math.max(1, Math.min(MAX_VILLAGE_LEVEL, village.level))
        village.contributors = village.contributors ?? []
        village.library = normalizeLibrary(village.library)
      } catch (error) { console.error(`[Pandora] village load failed: ${error}`) }
    })()
  }
  await villageReady
}

async function saveVillage() {
  try { await Storage.set(VILLAGE_KEY, village) }
  catch (error) { console.error(`[Pandora] village save failed: ${error}`) }
}

function sendVillage() {
  const t = targetsForLevel(village.level)
  void room.send('villageSnapshot', { treeTransitionAt: String(treeTransitionAt), level: village.level, wood: village.wood, stone: village.stone, fruit: village.fruit, coins: village.coins, defeats: village.defeats, revision: village.revision, cycle: village.cycle, targetWood: t.wood, targetStone: t.stone, targetFruit: t.fruit, targetCoins: t.coins, targetDefeats: t.defeats })
}

function sendLibrary(address?: string) { void room.send('libraryState', { json: JSON.stringify(village.library) }, address ? { to: [address] } : undefined) }
// Resource state: shared by the village, except for explorers still in the tutorial, who see (and use) their own copy so nobody
// can deplete the target they need. Private keys are "<address>|<kind>:<node>".
const inTutorial = (address: string) => (profiles.get(addressKey(address))?.tutorialStage ?? TUTORIAL_DONE) < TUTORIAL_DONE
const resourceKey = (address: string, kind: string, nodeId: string) => (inTutorial(address) ? `${addressKey(address)}|` : '') + `${kind}:${nodeId}`
function resourceView(owner: string) {
  const now = Date.now()
  const nodes: { id: string; availableAt: number; hits: number }[] = []
  for (const key of new Set([...nodeCooldowns.keys(), ...nodeHits.keys()])) {
    const availableAt = nodeCooldowns.get(key) ?? 0
    if (availableAt && availableAt <= now) { nodeCooldowns.delete(key); nodeHits.delete(key); continue }
    const split = key.indexOf('|'), keyOwner = split < 0 ? '' : key.slice(0, split)
    if (keyOwner !== owner) continue
    const rest = key.slice(split + 1)
    nodes.push({ id: rest.slice(rest.indexOf(':') + 1), availableAt, hits: nodeHits.get(key) ?? 0 })
  }
  return JSON.stringify(nodes)
}
function sendResourceNodes(address?: string) {
  if (address) { void room.send('resourceSnapshot', { nodesJson: resourceView(inTutorial(address) ? addressKey(address) : '') }, { to: [address] }); return }
  const online = [...engine.getEntitiesWith(PlayerIdentityData)].map(([, identity]) => identity.address).filter(validAddress)
  if (!online.some(inTutorial)) { void room.send('resourceSnapshot', { nodesJson: resourceView('') }); return }
  for (const recipient of online) sendResourceNodes(recipient)
}
function sendEnemies() {
  const shared = [...enemies.values()].filter(enemy=>village.level>=enemyTierFor(enemy.id).unlockLevel)
  const present = [...engine.getEntitiesWith(PlayerIdentityData)].map(([, identity]) => identity.address).filter(validAddress)
  if (!present.some(address => isTraining(addressKey(address)))) { void room.send('enemySnapshot', { enemiesJson: JSON.stringify(shared) }); return }
  for (const address of present) void room.send('enemySnapshot', { enemiesJson: JSON.stringify(enemiesSeenBy(addressKey(address), shared)) }, { to: [address] })
}
// ---- Training: private practice targets. They live outside the shared enemy list, so nobody else can see or touch them.
const practice = new Map<string, EnemyState>()
const isTraining = (key: string) => (profiles.get(key)?.training ?? 0) > 0
function enemiesSeenBy(key: string, shared: EnemyState[]) {
  if (!isTraining(key)) return shared
  const own = practice.get(key)
  // The shared Zeno are hidden during training; the private agent takes the place of the shared one of its species.
  const seen = shared.filter(enemy => !enemy.zeno && enemy.id !== own?.id)
  return own ? [...seen, own] : seen
}
// The enemy an explorer means by this id: their own practice target first.
function enemyFor(key: string, id: string) {
  const own = practice.get(key)
  if (own?.id === id) return own
  const enemy = enemies.get(id)
  return enemy?.zeno && isTraining(key) ? undefined : enemy
}
const practiceSpecies = (profile: Profile) => PRACTICE_SPECIES.find(id => !profile.companions.owned.includes(id))
const partsOwned = (profile: Profile) => Object.values(profile.workbench.parts).reduce((sum, count) => sum + count, 0)
// Steps already satisfied are passed over, and a step that needs materials receives them from Pandora.
function settleTraining(profile: Profile) {
  const companions = profile.companions
  let gift = ''
  for (;;) {
    const step = profile.training
    // Parts kept from the first agent of the tutorial already cover the first step.
    if (step === TRAINING.salvage && partsOwned(profile) >= CAMERA_RECIPE.parts) { profile.training = TRAINING.craft; continue }
    if (step === TRAINING.craft && !profile.workbench.camera) {
      const wood = Math.max(0, CAMERA_RECIPE.wood - profile.wood), stone = Math.max(0, CAMERA_RECIPE.stone - profile.stone)
      profile.wood += wood; profile.stone += stone
      if (wood || stone) gift = ` Pandora hands you ${[wood ? `${wood} wood` : '', stone ? `${stone} stone` : ''].filter(Boolean).join(' and ')}.`
      return gift
    }
    if (step === TRAINING.craft) profile.training = TRAINING.photograph
    else if (step === TRAINING.hack && (companions.owned.length >= MAX_COMPANIONS || !practiceSpecies(profile))) profile.training = TRAINING.companion
    else if (step === TRAINING.companion && companions.active && companions.equipped[companions.active]?.length) profile.training = TRAINING.defend
    else return gift
  }
}
async function advanceTraining(address: string, profile: Profile, from: number) {
  if (profile.training !== from || !from) return
  const key = addressKey(address)
  profile.training = from >= TRAINING.defend ? TRAINING.done : from + 1
  const gift = settleTraining(profile)
  if (profile.training === TRAINING.done || profile.training === TRAINING.companion || profile.training === TRAINING.craft) practice.delete(key)
  if (profile.training === TRAINING.defend) practice.delete(key)
  const done = profile.training === TRAINING.done
  if (done) grantXp(profile, PRACTICE.reward)
  await saveProfile(address, profile)
  sendPlayer(address, profile)
  sendEnemies()
  feedback(address, done ? `${TRAINING_COMPLETE} +${PRACTICE.reward} XP.` : `Step complete! Next: ${trainingInstruction(profile.training).action}${gift}`)
}
function startTraining(profile: Profile) { profile.training = TRAINING.salvage; settleTraining(profile) }
function practiceAgent(profile: Profile, now: number): EnemyState | undefined {
  const species = practiceSpecies(profile)
  if (!species) return undefined
  const position = { x: PRACTICE_POINT.x, y: groundHeight(PRACTICE_POINT.x, PRACTICE_POINT.z) + PRACTICE_POINT.hover, z: PRACTICE_POINT.z }
  return {
    id: species, practice: true, level: 1, route: [position], combatStyle: 'melee', attackRange: 0, position: { ...position }, waypoint: 0, mode: 'patrol', target: '',
    name: agentName(species), tier: 'normal', maxHealth: PRACTICE.agentHealth, health: PRACTICE.agentHealth, physicalResistance: 0, magicResistance: 0, damage: 0,
    cadence: 3, telegraphSeconds: 0.5, respawnSeconds: PRACTICE.respawnMs / 1000, respawnAt: 0, appearUntil: now + 900, participants: {}, lastUsefulAt: 0, nextAttackAt: 0, telegraph: null
  }
}
function practiceZeno(key: string, from: { x: number; z: number }, now: number): EnemyState {
  let at = { x: from.x + PRACTICE.zenoDistance, z: from.z }
  for (let step = 0; step < 12; step++) {
    const angle = step * Math.PI / 6, point = { x: from.x + Math.cos(angle) * PRACTICE.zenoDistance, z: from.z + Math.sin(angle) * PRACTICE.zenoDistance }
    if (point.x >= 12 && point.x <= 148 && point.z >= 12 && point.z <= 148 && groundKind(point.x, point.z) === 0) { at = point; break }
  }
  const position = { x: at.x, y: groundHeight(at.x, at.z), z: at.z }, def = ZENO.soldier
  return {
    id: `zeno-practice-${key}`, zeno: 'soldier', practice: true, level: 1, route: [position], combatStyle: def.combatStyle, attackRange: def.range, position: { ...position }, waypoint: 0, mode: 'chase', target: key,
    name: def.name, tier: 'normal', maxHealth: PRACTICE.zenoHealth, health: PRACTICE.zenoHealth, physicalResistance: 0, magicResistance: 0, damage: PRACTICE.zenoDamage,
    cadence: def.cadence, telegraphSeconds: 0.5, respawnSeconds: PRACTICE.respawnMs / 1000, respawnAt: 0, appearUntil: now + PORTAL.openMs + PORTAL.emergeMs, participants: {}, lastUsefulAt: 0, nextAttackAt: now + PORTAL.openMs + 2000, telegraph: null
  }
}
let practiceSentAt = 0
function updateTraining(now: number, dt: number) {
  const present = new Set<string>()
  let changed = false, moving = false
  for (const [, identity] of engine.getEntitiesWith(PlayerIdentityData)) {
    const key = addressKey(identity.address), profile = key ? profiles.get(key) : undefined
    if (!key || !profile) continue
    present.add(key)
    const step = profile.training, wantsZeno = step === TRAINING.defend
    const wantsAgent = step === TRAINING.salvage || step === TRAINING.photograph || step === TRAINING.hack
    let own = practice.get(key)
    if (own && (!(wantsAgent || wantsZeno) || !!own.zeno !== wantsZeno || (own.health <= 0 && own.respawnAt <= now))) { practice.delete(key); own = undefined; changed = true }
    const position = playerPosition(identity.address)
    if (!own && (wantsAgent || wantsZeno) && position && !menuPlayers.has(key)) {
      own = wantsZeno ? practiceZeno(key, position, now) : practiceAgent(profile, now)
      if (own) { practice.set(key, own); changed = true }
    }
    if (!own?.zeno || own.health <= 0 || now < own.appearUntil || !position || downedPlayers.has(key)) continue
    // The training Zeno walks to its explorer and strikes with the same warning as the others; it never touches the tree.
    const distance = Math.hypot(position.x - own.position.x, position.z - own.position.z)
    if (distance > 45) { practice.delete(key); changed = true; continue }
    if (!own.telegraph) {
      own.mode = distance <= own.attackRange ? 'attack' : 'chase'
      if (own.mode === 'chase') moveZeno(own, position, dt)
      else if (now >= own.nextAttackAt) own.telegraph = { target: key, endsAt: now + own.telegraphSeconds * 1000, x: position.x, z: position.z }
    } else if (now >= own.telegraph.endsAt) {
      if (distance <= own.attackRange + 0.6) void applyEnemyDamage(identity.address, own)
      own.telegraph = null; own.nextAttackAt = now + own.cadence * 1000
    }
    moving = true
  }
  for (const key of [...practice.keys()]) if (!present.has(key)) practice.delete(key)
  if (changed || (moving && now - practiceSentAt >= 200)) { practiceSentAt = now; sendEnemies() }
}
// A practice target was beaten: it gives its practice reward only, never village progress or shared rewards.
async function practiceDefeated(address: string, enemy: EnemyState, now: number) {
  const profile = await loadProfile(address)
  enemy.health = 0; enemy.telegraph = null; enemy.respawnAt = now + PRACTICE.respawnMs
  sendEnemies()
  if (enemy.zeno) {
    dropItem(address, 'cell', undefined, enemy.position, now)
    await advanceTraining(address, profile, TRAINING.defend)
  } else if (profile.training === TRAINING.salvage) {
    dropItem(address, 'shard', undefined, enemy.position, now)
    for (let k = 0; k < PRACTICE.parts; k++) dropItem(address, 'part', agentPart(1, k), enemy.position, now)
    feedback(address, 'Your practice agent dropped its parts. Pick them up before they vanish!')
  } else feedback(address, `Your practice agent will be back in a moment. ${trainingInstruction(profile.training)?.action ?? ''}`)
}

const menuPlayers = new Set<string>()
const tutorialBriefings = new Map<string, { stage:number; until:number }>()
// What each explorer holds, relayed to the others so they see it in that avatar's hand.
const heldTools = new Map<string, string>()
const otherAddresses = (address: string) => [...engine.getEntitiesWith(PlayerIdentityData)].map(([, identity]) => identity.address).filter(other => validAddress(other) && addressKey(other) !== addressKey(address))
const healingPlayers = new Map<string, boolean>()
function sendPlayer(address: string, profile: Profile) {
  const progress = levelForXp(profile.xp)
  const stats = attributes(profile)
  const maxHealth = maxHealthFor(profile)
  const maxAura = 100 + 2 * (stats.intelligence - 1)
  profile.health = Math.min(profile.health, maxHealth)
  profile.aura = Math.min(profile.aura, maxAura)
  const data = { ...profile, healingActive: !downedPlayers.has(addressKey(address)) && profile.health < maxHealth && healingPlayers.get(addressKey(address)) === true, carried: { wood: profile.wood, stone: profile.stone, fruit: profile.fruit }, ...progress, ...stats, maxHealth, maxAura, nearTree: nearHealingTree(playerPosition(address),village.level), travelPoints: [...Object.keys(profile.visitedPoints ?? {})] }
  void room.send('playerSnapshot', { coins: profile.coins, xp: Math.floor(profile.xp), level: progress.level, wood: profile.wood, stone: profile.stone, fruit: profile.fruit, defeated: profile.defeated, chests: profile.chests, collected: profile.collected, nextCoinAt: (Math.floor(profile.collected / 100) + 1) * 100, profileJson: JSON.stringify(data) }, { to: [address] })
}

// The name other explorers know a player by: their avatar name, or a shortened wallet address.
function playerName(address: string) {
  const entity = findEntity(address), name = entity === undefined ? '' : AvatarBase.getOrNull(entity)?.name?.trim() ?? ''
  return name || `${address.slice(0, 6)}…${address.slice(-4)}`
}
// A line for everyone's community feed: what the rest of the village is doing.
function communityEvent(text: string) { void room.send('communityEvent', { text }) }

function findEntity(address: string) {
  const key = addressKey(address)
  if (!key) return undefined
  for (const [entity, identity] of engine.getEntitiesWith(PlayerIdentityData)) if (addressKey(identity.address) === key) return entity
  return undefined
}

function equippedRank(profile: Profile, skillId: string) {
  return 0
}

function attributes(profile: Profile) {
  const growth = 0
  return { strength: 1 + growth, resilience: 1 + growth, intelligence: 1 + growth }
}

function maxHealthFor(profile: Profile) { return playerUpgrades(levelForXp(profile.xp).level).maxHealth + (hasRune(profile.companions, 'vitality') ? RUNE_BONUS.health : 0) }
function grantXp(profile: Profile, base: number) {
  const amount = base * (1 + (hasRune(profile.companions, 'insight') ? RUNE_BONUS.experience : 0))
  const before = levelForXp(profile.xp).level
  profile.xp += amount
  const after = levelForXp(profile.xp).level
  // Health cap and attack damage derive automatically from the experience level; no skill points.
  return after - before
}

function markCycleContribution(address: string, profile: Profile) {
  if (profile.contributedCycle === village.cycle) return
  profile.contributedCycle = village.cycle
  const key = addressKey(address)
  if (!key) return
  if (!village.contributors.includes(key)) village.contributors.push(key)
}

function playerPosition(address: string) {
  const key = addressKey(address)
  if (!key) return null
  for (const [entity, identity] of engine.getEntitiesWith(PlayerIdentityData)) {
    if (addressKey(identity.address) !== key) continue
    const position = Transform.getOrNull(entity)?.position
    if (position) return position
  }
  return null
}

function enemyWorldPosition(id: string) { return enemies.get(id)?.position ?? SENTINELS[0].route[0] }

const VILLAGE_WAYPOINT = { x: 76, y: 3.94, z: 85 }
const WORLD_WAYPOINTS: Record<string, { x: number; y: number; z: number; island: 'forest' | 'caves' | 'ruins' }> = {
  'forest-village': { ...VILLAGE_WAYPOINT, island: 'forest' },
  'caves-entrance': { x: 102, y: 3.94, z: 85, island: 'caves' },
  'ruins-gate': { x: 128, y: 3.94, z: 85, island: 'ruins' }
}

function isNearVillage(address: string, range = 8) {
  const position = playerPosition(address)
  if (!position) return false
  return DELIVERY_POINTS.some(delivery=>Math.hypot(position.x-delivery.x,position.z-delivery.z)<=range)
}

function isNearPoint(address: string, x: number, z: number, range: number) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false
  const position = playerPosition(address)
  return !!position && Math.hypot(position.x - x, position.z - z) <= range
}

const VILLAGE_REQUIREMENTS = [
  { wood: 40, stone: 20, fruit: 30, defeats: 0 },
  { wood: 70, stone: 35, fruit: 45, defeats: 0 },
  { wood: 100, stone: 55, fruit: 65, defeats: 0 },
  { wood: 140, stone: 80, fruit: 90, defeats: 0 },
  { wood: 180, stone: 110, fruit: 120, defeats: 0 },
  { wood: 230, stone: 145, fruit: 150, defeats: 0 },
  { wood: 290, stone: 185, fruit: 185, defeats: 0 },
  { wood: 360, stone: 230, fruit: 225, defeats: 0 },
  { wood: 440, stone: 285, fruit: 270, defeats: 0 },
  { wood: 530, stone: 345, fruit: 320, defeats: 0 },
  { wood: 630, stone: 410, fruit: 375, defeats: 0 },
  { wood: 740, stone: 485, fruit: 435, defeats: 0 },
  { wood: 860, stone: 565, fruit: 500, defeats: 0 }
]
const VILLAGE_SHARD_REQUIREMENTS = [3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24]
function targetsForLevel(level: number) { if (level >= MAX_VILLAGE_LEVEL) return {wood:0,stone:0,fruit:0,coins:0,defeats:0}; const index = Math.max(0, Math.min(12, level - 1)); const base = level > VILLAGE_REQUIREMENTS.length ? { ...rotatedRequest(level, VILLAGE_REQUIREMENTS.length, VILLAGE_REQUIREMENTS[12]), defeats: 0 } : VILLAGE_REQUIREMENTS[index]; return { ...base, coins: VILLAGE_SHARD_REQUIREMENTS[index] } }

async function progressVillage() {
  while (village.level < MAX_VILLAGE_LEVEL) {
    const target = targetsForLevel(village.level)
    if (village.wood < target.wood || village.stone < target.stone || village.fruit < target.fruit || village.defeats < target.defeats || village.coins < target.coins) break
    village.wood = 0; village.stone = 0; village.fruit = 0; village.coins = 0; village.defeats = 0
    village.revision++
    treeTransitionAt = Date.now()+1500
    village.level++
    void room.send('pandoraFeedback', { text: `Novaterra has reached level ${village.level}!` })
    communityEvent(`Novaterra reached level ${village.level}!`)
  }
}

// Tells a returning explorer what changed, then remembers this visit.
async function welcomeBack(address: string, profile: Profile) {
  if (profile.tutorialStage < TUTORIAL_DONE) return
  const now = Date.now(), current = { level: village.level, library: Object.keys(village.library).length }
  if (profile.visit && now - profile.visit.at >= RETURN_AFTER_MS) {
    const goal = nextGoal({ camera: profile.workbench.camera, companions: profile.companions.owned.length, runes: profile.companions.runes, album: profile.achievements }, village.level)
    void room.send('returnSummary', { text: returnSummary(profile.visit, current, targetsForLevel(village.level), goal) }, { to: [address] })
  }
  profile.visit = { ...current, at: now }
  await saveProfile(address, profile)
}

async function setupPlayer(address: string) {
  if (!validAddress(address)) return
  const profile = await loadProfile(address)
  if (profile.tutorialStage === 0) { const entity = findEntity(address); if (entity) Transform.getMutable(entity).position = { ...ARRIVAL_POINT } }
  travelPoints.set(addressKey(address)!, new Map(Object.entries(profile.visitedPoints ?? {})))
  sendPlayer(address, profile)
  sendVillage()
  sendLibrary(address)
  sendEnemies()
  sendHordeState()
  void room.send('workStation', { json: workStationSent }, { to: [address] })
}

async function handleMenuAction(_data: { action: string; value: string; slot: number }, address: string) {
  if (validAddress(address)) feedback(address, 'Skills are currently disabled.')
}

async function handleSkillUse(_data: { skillId: string; enemyId: string }, address: string) {
  if (validAddress(address)) feedback(address, 'Skills are currently disabled.')
}

async function handleAttack(data: { enemyId: string; tool: string }, address: string) {
  if (downedPlayers.has(addressKey(address))) return
  if (!isTool(data.tool)) return
  const attacker = await loadProfile(address)
  if ((tutorialBriefings.get(addressKey(address))?.until ?? 0) > Date.now()) return
  if (attacker.tutorialStage < 4 || !toolUnlocked(attacker.tutorialStage, data.tool)) { feedback(address, 'Complete the gathering objectives before fighting.'); return }
  const tool = TOOL_RULES[data.tool]
  if (!validAddress(address)) return
  const now = Date.now()
  const position = playerPosition(address)
  const targetable = [...enemies.values()].filter((candidate) => candidate.health > 0 && candidate.respawnAt <= now && village.level>=enemyTierFor(candidate.id).unlockLevel)
  const enemy = data.enemyId
    ? enemyFor(addressKey(address), data.enemyId)
    : position
      ? targetable.sort((a, b) => {
          const aPoint = enemyWorldPosition(a.id); const bPoint = enemyWorldPosition(b.id)
          return Math.hypot(position.x - aPoint.x, position.z - aPoint.z) - Math.hypot(position.x - bPoint.x, position.z - bPoint.z)
        })[0]
      : undefined
  if (enemy && !enemy.practice && village.level < enemyTierFor(enemy.id).unlockLevel) return
  if (!enemy) { feedback(address, data.enemyId ? 'That creature is not part of the current bestiary.' : 'No enemy is close enough to attack.'); return }
  if (enemy.health <= 0 || now < enemy.appearUntil) return
  if (enemy.respawnAt > now) { feedback(address, `${enemy.name} is recovering. Try again shortly.`); return }
  if (enemy.respawnAt && enemy.respawnAt <= now) { enemy.health = enemy.maxHealth; enemy.respawnAt = 0; enemy.participants = {}; sendEnemies() }
  const key = addressKey(address)
  if (now < (lastAttackAt.get(key) ?? 0)) { feedback(address, 'Catch your breath before the next attack.'); return }
  const targetPoint = enemy.position
  const reach = enemy.zeno === 'warlord' ? WARLORD.reach : playerAttackRange(enemy.id)
  if (!position || Math.hypot(position.x - targetPoint.x, position.z - targetPoint.z) > reach) { feedback(address, `${enemy.name} is out of attack range. Move closer.`); return }
  lastAttackAt.set(key, now + tool.cooldown * (hasRune(attacker.companions, 'swiftness') ? 1 - RUNE_BONUS.cooldown : 1))
  // Another explorer fighting the same target makes this strike an allied one.
  const allied = Object.entries(enemy.participants).some(([other, at]) => other !== key && now - at < ALLY.windowMs)
  combatUntil.set(key, now + 8000)
  enemy.participants[key] = now
  if (enemy.zeno) horde.hitters.add(key)
  enemy.lastUsefulAt = now
  if (!enemy.nextAttackAt) enemy.nextAttackAt = now + enemy.cadence * 1000
  const profile = await loadProfile(address)
  const baseDamage = data.tool === 'sword' ? swordDamage(profile.workbench, tool.damage) : tool.damage
  const physicalDamage = baseDamage + playerUpgrades(levelForXp(profile.xp).level).damageBonus
  let linkBonus = 0
  for (const [helper, field] of linkFields) {
    if (field.until <= now || helper === key) continue
    const helperPos = playerPosition(helper)
    const playerPos = playerPosition(address)
    if (!helperPos || !playerPos || Math.hypot(helperPos.x - playerPos.x, helperPos.y - playerPos.y, helperPos.z - playerPos.z) > [0, 4, 5, 6][field.rank]) continue
    linkBonus = Math.max(linkBonus, [0, 0.1, 0.15, 0.2][field.rank])
    enemy.participants[helper] = now
    enemy.lastUsefulAt = now
    combatUntil.set(helper, now + 8000)
  }
  const damage = Math.max(1, Math.floor(physicalDamage * (1 + linkBonus) * (1 - enemy.physicalResistance) * combatMultiplier(profile.companions) * (allied ? 1 + ALLY.damage : 1)))
  enemy.health = Math.max(0, enemy.health - damage)
  if (enemy.health <= 0 && enemy.practice) { await practiceDefeated(address, enemy, now); return }
  if (enemy.health > 0) {
    sendEnemies()
    feedback(address, `Punch landed on ${enemy.name} · shared health ${Math.ceil(enemy.health / enemy.maxHealth * 100)}%.${allied ? ' Allied strike: +' + Math.round(ALLY.damage * 100) + '% damage!' : ''}`)
    return
  }

  await rewardEnemyDefeat(enemy, now, address)
}

// Shards and parts reserved for their owner on the ground. Removing the entry before any await makes a claim, an expiry or a
// retry resolve exactly once. A drop nobody claims within PART_LIFETIME_MS, or whose owner leaves, is lost. Not persisted.
interface PendingDrop { id: string; owner: string; kind: 'part' | 'shard' | 'cell'; part?: PartType; x: number; y: number; z: number; expiresAt: number }
const pendingDrops = new Map<string, PendingDrop>()
let dropCounter = 0
async function grantDrop(id: string) {
  const pending = pendingDrops.get(id)
  if (!pending) return undefined
  pendingDrops.delete(id)
  const profile = await loadProfile(pending.owner)
  if (pending.kind === 'shard') profile.coins++
  else if (pending.kind === 'cell') profile.workbench.zenoCells++
  else profile.workbench.parts[pending.part!]++
  await saveProfile(pending.owner, profile)
  sendPlayer(pending.owner, profile)
  void room.send('partClaimed', { id }, { to: [pending.owner] })
  if (pending.kind === 'part' && profile.training === TRAINING.salvage && partsOwned(profile) >= CAMERA_RECIPE.parts) await advanceTraining(pending.owner, profile, TRAINING.salvage)
  return pending
}
function dropItem(owner: string, kind: 'part' | 'shard' | 'cell', part: PartType | undefined, at: { x: number; y: number; z: number }, now: number) {
  const n = dropCounter++, angle = n * 2.4, radius = 1.4 + (n % 4) * 0.45
  const ground = playerPosition(owner)?.y ?? at.y
  const lifetime = PART_LIFETIME_MS + (hasRune(profiles.get(addressKey(owner))?.companions, 'reach') ? RUNE_BONUS.lifetimeMs : 0)
  const pending: PendingDrop = { id: `drop-${now}-${n}`, owner, kind, part, x: at.x + Math.cos(angle) * radius, y: ground, z: at.z + Math.sin(angle) * radius, expiresAt: now + lifetime }
  pendingDrops.set(pending.id, pending)
  void room.send('partDropped', { id: pending.id, part: kind === 'part' ? part! : kind, x: pending.x, y: pending.y, z: pending.z, ox: at.x, oy: at.y + 1, oz: at.z }, { to: [owner] })
}
function sweepPendingDrops(now: number) {
  if (!pendingDrops.size) return
  const online = new Set([...engine.getEntitiesWith(PlayerIdentityData)].map(([, identity]) => addressKey(identity.address)))
  for (const pending of [...pendingDrops.values()]) {
    if (pending.expiresAt > now && online.has(addressKey(pending.owner))) continue
    pendingDrops.delete(pending.id)
    if (validAddress(pending.owner)) void room.send('partExpired', { id: pending.id }, { to: [pending.owner] })
  }
}

async function rewardEnemyDefeat(enemy: EnemyState, now: number, recipient: string) {
  if (enemy.respawnAt > now) return
  enemy.health = 0
  enemy.telegraph = null
  enemy.respawnAt = now + enemy.respawnSeconds * 1000
  sendEnemies()
  const contributors = Object.entries(enemy.participants)
  const rewardLevel = village.level
  const baseXp = agentXpReward(enemy.tier === 'normal' ? 10 : enemy.tier === 'elite' ? 25 : 60, enemy.level)
  village.defeats++
  village.revision++
  const names = contributors.map(([contributorAddress]) => playerName(contributorAddress))
  if (names.length) communityEvent(`${names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(' & ')} defeated ${enemy.name}`)
  for (const [contributorAddress] of contributors) {
    const contributor = await loadProfile(contributorAddress)
    contributor.defeated++
    awardRunes(contributorAddress, contributor)
    const firstKill = contributor.tutorialStage === 4
    contributor.tutorialStage = nextTutorialStage(contributor.tutorialStage, 'enemy')
    const levelUps = grantXp(contributor, baseXp + (contributors.length >= 2 ? baseXp * 0.25 : 0))
    // Agents: the memory shard and one or two parts fall to the ground for this player. Zeno drop only Zeno Cells.
    // Unclaimed drops are lost.
    const dropped: PartType[] = []
    if (!enemy.zeno) {
      // The tutorial agent always leaves enough parts to see what they are for.
      const count = firstKill ? CAMERA_RECIPE.parts : partDropCount(Math.random()) + (hasRune(contributor.companions, 'fortune') && Math.random() < RUNE_BONUS.extraPartChance ? 1 : 0)
      for (let k = 0; k < count; k++) dropped.push(agentPart(rewardLevel, contributor.defeated + k))
      dropItem(contributorAddress, 'shard', undefined, enemy.position, now)
      for (const part of dropped) dropItem(contributorAddress, 'part', part, enemy.position, now)
    }
    const cells = enemy.zeno ? zenoCellCount(enemy.zeno, Math.random()) : 0
    for (let k = 0; k < cells; k++) dropItem(contributorAddress, 'cell', undefined, enemy.position, now)
    markCycleContribution(contributorAddress, contributor)

    await saveProfile(contributorAddress, contributor)
    sendPlayer(contributorAddress, contributor)
    feedback(contributorAddress, `${enemy.name} defeated!${contributors.length >= 2 ? ' Collaboration bonus!' : ''} ${enemy.zeno ? (cells ? 'A Zeno Cell dropped.' : 'No Zeno Cell this time.') : `A memory shard and ${dropped.map(part => PART_NAMES[part]).join(' + ')} dropped.`}${cells || !enemy.zeno ? ' Pick it up before it vanishes!' : ''}${levelUps ? ' Level up! ' : ''}`)
  }
  enemy.health = 0
  enemy.telegraph = null
  enemy.respawnAt = now + enemy.respawnSeconds * 1000
  await progressVillage()
  await saveVillage()
  sendVillage()
  sendEnemies()
}

// Fallen players wait on the Game Over screen: enemies ignore them until they continue.
const downedPlayers = new Set<string>()

async function applyEnemyDamage(address: string, enemy: EnemyState) {
  if ((tutorialBriefings.get(addressKey(address))?.until ?? 0) > Date.now()) return
  if (downedPlayers.has(addressKey(address)) || menuPlayers.has(addressKey(address))) return
  const profile = await loadProfile(address)
  const now = Date.now()
  combatUntil.set(addressKey(address), now + 8000)
  const resilienceGain = Math.max(0, attributes(profile).resilience - 1)
  const mitigation = 1 - (1 - resilienceGain / (100 + resilienceGain)) * (1 - [0, 0.05, 0.1, 0.15][equippedRank(profile, 'damage-reduction')]) * (1 - ((shieldUntil.get(addressKey(address))?.until ?? 0) > now ? shieldUntil.get(addressKey(address))?.reduction ?? 0 : 0))
  const damage = Math.max(1, Math.round(enemy.damage * (1 - mitigation) * damageTakenMultiplier(profile.companions)))
  lastDamagedAt.set(addressKey(address), now)
  profile.health = Math.max(0, profile.health - damage)
  if (profile.health <= 0) {
    downedPlayers.add(addressKey(address))
    combatUntil.delete(addressKey(address))
    void room.send('playerDefeated', { enemyName: enemy.name }, { to: [address] })
    communityEvent(`${playerName(address)} fell to ${enemy.name}`)
    feedback(address, `${enemy.name} defeated you.`)
  } else feedback(address, `${enemy.name} hit you for ${damage} damage.`)
  await saveProfile(address, profile)
  sendPlayer(address, profile)
}

async function revivePlayer(address: string) {
  const profile = await loadProfile(address)
  if (!downedPlayers.delete(addressKey(address)) && profile.health > 0) return
  const entity = findEntity(address)
  if (entity) Transform.getMutable(entity).position = { x: 80, y: 2.8, z: 82.5 }
  profile.health = maxHealthFor(profile)
  await saveProfile(address, profile)
  sendPlayer(address, profile)
}

// Re-levels agents to the explorers online now. An agent that is fighting or wounded keeps its level until it is
// back on patrol at full health, or until it respawns.
function refreshAgentLevels() {
  const levels = [...engine.getEntitiesWith(PlayerIdentityData)].map(([, identity]) => profiles.get(addressKey(identity.address))).filter((profile): profile is Profile => !!profile).map(profile => levelForXp(profile.xp).level)
  const active = [...enemies.values()].filter(enemy => !enemy.zeno && village.level >= enemyTierFor(enemy.id).unlockLevel)
  const desired = assignAgentLevelsByDistance(active.map(enemy => enemy.route[0]), levels)
  let changed = false
  active.forEach((enemy, slot) => {
    const level = desired[slot]
    const idle = enemy.health <= 0 || (enemy.mode === 'patrol' && enemy.health >= enemy.maxHealth && !enemy.telegraph)
    if (level === enemy.level || !idle) return
    const stats = agentStats(enemyTierFor(enemy.id), level)
    enemy.level = level; enemy.maxHealth = stats.health; enemy.damage = stats.damage
    if (enemy.health > 0) enemy.health = stats.health
    changed = true
  })
  if (changed) sendEnemies()
}

// ---- Zeno hordes -------------------------------------------------------------------------------------------------
// A continuous-world appearance: warning in the last HORDE.warningMs of the interval, then Zeno walk to the tree and hit it
// or any defender in reach. Eliminating them all ends the horde; the tree losing all integrity costs the village a level
// (at most HORDE.maxLevelsLost per horde, never below 1). State is in memory: a server restart starts a fresh clock.
const horde = { phase: 'idle' as 'idle' | 'warning' | 'active', nextAt: 0, integrity: HORDE.treeIntegrity as number, levelsLost: 0, size: 0, counter: 0, lastBroadcast: 0, hitters: new Set<string>(), sinceBoss: 0, forceBoss: false, portal: undefined as PortalPoint | undefined, portalUntil: 0 }
const zenoRemoveAt = new Map<string, number>()
function livingZeno() { return [...enemies.values()].filter(enemy => enemy.zeno && enemy.health > 0) }
// Players who finished the tutorial and are present (not on the start menu): the ones a horde is sized for.
function eligibleHordePlayers() {
  const keys: string[] = []
  for (const [, identity] of engine.getEntitiesWith(PlayerIdentityData)) {
    const key = addressKey(identity.address)
    if (key && !menuPlayers.has(key) && (profiles.get(key)?.tutorialStage ?? 0) >= TUTORIAL_DONE && !isTraining(key)) keys.push(key)
  }
  return keys
}
// Horde messages go only to explorers who finished the tutorial.
function tellDefenders(text: string) { for (const key of eligibleHordePlayers()) { const address = [...engine.getEntitiesWith(PlayerIdentityData)].map(([, identity]) => identity.address).find(candidate => addressKey(candidate) === key); if (address) feedback(address, text) } }
function sendHordeState(now = Date.now()) {
  const status = hordeStatus({ phase: horde.phase, nextAt: horde.nextAt, remaining: livingZeno().length, integrity: horde.integrity, levelsLost: horde.levelsLost }, now)
  const open = !!horde.portal && (horde.phase === 'warning' || (horde.phase === 'active' && now < horde.portalUntil))
  void room.send('hordeState', { phase: status.phase, secondsToArrival: horde.nextAt ? status.secondsToArrival : 0, remaining: status.remaining, integrity: status.integrity, maxIntegrity: status.maxIntegrity, levelsLost: status.levelsLost, portalJson: open ? JSON.stringify(horde.portal) : '' })
}
interface PortalPoint { x: number; y: number; z: number; yaw: number }
// A spot for the portal about 30 m from the tree: level ground wide enough for the arch, with a clear march to the tree and
// away from the arrival point and the workbench.
function choosePortal(start = Math.random() * Math.PI * 2): PortalPoint {
  const walkable = (x: number, z: number) => x >= 12 && x <= 148 && z >= 12 && z <= 148 && groundKind(x, z) === 0
  let fallback: PortalPoint | undefined
  for (const radius of [30, 34, 26, 38, 22]) for (let step = 0; step < 36; step++) {
    const point = ringPoint(step, 36, radius, start), y = groundHeight(point.x, point.z)
    const dx = HORDE_TREE.x - point.x, dz = HORDE_TREE.z - point.z, length = Math.hypot(dx, dz), fx = dx / length, fz = dz / length
    if (!walkable(point.x, point.z)) continue
    const portal = { x: point.x, y, z: point.z, yaw: Math.atan2(fx, fz) * 180 / Math.PI }
    fallback ??= portal
    if (Math.hypot(point.x - ARRIVAL_POINT.x, point.z - ARRIVAL_POINT.z) < 10 || Math.hypot(point.x - WORKBENCH_POINT.x, point.z - WORKBENCH_POINT.z) < 10) continue
    if ([-3, 3].some(side => !walkable(point.x + fz * side, point.z - fx * side) || Math.abs(groundHeight(point.x + fz * side, point.z - fx * side) - y) > 1)) continue
    let clear = true
    for (let d = 1; d < length - HORDE_TREE.radius - 1 && clear; d++) clear = walkable(point.x + fx * d, point.z + fz * d)
    if (clear) return portal
  }
  const x = HORDE_CENTER.x + 30
  return fallback ?? { x, y: groundHeight(x, HORDE_CENTER.z), z: HORDE_CENTER.z, yaw: -90 }
}
// Where the Zeno number `index` steps out: just in front of the arch, three abreast.
function portalExit(portal: PortalPoint, index: number) {
  const yaw = portal.yaw * Math.PI / 180, fx = Math.sin(yaw), fz = Math.cos(yaw)
  for (const side of [((index % 3) - 1) * 1.3, 0]) {
    const x = portal.x + fx * PORTAL.front + fz * side, z = portal.z + fz * PORTAL.front - fx * side
    if (groundKind(x, z) === 0) return { x, y: groundHeight(x, z), z }
  }
  return { x: portal.x, y: portal.y, z: portal.z }
}
function spawnPoint(index: number, count: number, phase: number) {
  for (const radius of [30, 26, 34, 22, 38]) for (let step = 0; step < count * 3; step++) {
    const point = ringPoint(index + step * 0.37, count, radius, phase)
    if (point.x >= 12 && point.x <= 148 && point.z >= 12 && point.z <= 148 && groundKind(point.x, point.z) === 0) return { x: point.x, y: groundHeight(point.x, point.z), z: point.z }
  }
  return { x: HORDE_CENTER.x + 30, y: groundHeight(HORDE_CENTER.x + 30, HORDE_CENTER.z), z: HORDE_CENTER.z }
}
function removeAllZeno() { for (const [id, enemy] of [...enemies]) if (enemy.zeno) { enemies.delete(id); zenoRemoveAt.delete(id) } }
function spawnHorde(now: number, eligible: number) {
  // Every sixth horde brings the Warlord if two explorers are ready for it; otherwise the count starts over.
  horde.sinceBoss++
  const boss = horde.forceBoss || isWarlordHorde(horde.sinceBoss, eligible)
  if (horde.forceBoss || horde.sinceBoss >= WARLORD.everyHordes) horde.sinceBoss = 0
  horde.forceBoss = false
  const group = hordeComposition(hordeSize(eligible)), roles = boss ? withWarlord(group) : group
  const level = Math.max(1, Math.min(10, village.level))
  // A forced test horde has no warning, so its portal opens now.
  const portal = horde.portal ??= choosePortal()
  horde.portalUntil = now + PORTAL.openMs + (roles.length - 1) * PORTAL.staggerMs + PORTAL.emergeMs + PORTAL.lingerMs
  horde.phase = 'active'; horde.size = roles.length; horde.hitters.clear(); horde.levelsLost = 0; horde.integrity = HORDE.treeIntegrity
  roles.forEach((role, index) => {
    const def = ZENO[role], stats = zenoStats(role, village.level), at = portalExit(portal, index), id = `zeno-${horde.counter++}`
    const emerged = now + PORTAL.openMs + index * PORTAL.staggerMs + PORTAL.emergeMs
    enemies.set(id, {
      id, zeno: role, level, route: [at], combatStyle: def.combatStyle, attackRange: def.range, position: { ...at }, waypoint: 0, mode: 'chase', target: '',
      name: def.name, tier: role === 'warlord' ? 'guardian' : role === 'brute' ? 'elite' : 'normal', maxHealth: stats.health, health: stats.health, physicalResistance: 0, magicResistance: 0, damage: stats.damage,
      cadence: def.cadence, telegraphSeconds: 0.5, respawnSeconds: 0, respawnAt: 0, appearUntil: emerged, participants: {}, lastUsefulAt: 0, nextAttackAt: emerged + 300, telegraph: null, nextSpecialAt: emerged + WARLORD.firstSpecialMs
    })
  })
  communityEvent(`Zeno have landed! Defend the tree (${roles.length} enemies).`)
  tellDefenders(boss ? `THE ZENO WARLORD HAS LANDED with ${roles.length - 1} Zeno! Step out of the marked circles.` : `ZENO ATTACK! ${roles.length} enemies are marching on the tree. Intercept them!`)
  sendEnemies(); sendHordeState(now)
}
function endHorde(now: number, nextInMs: number) {
  horde.portal = undefined; horde.phase = 'idle'; horde.nextAt = now + nextInMs; horde.integrity = HORDE.treeIntegrity; horde.levelsLost = 0; horde.size = 0; horde.hitters.clear()
  sendEnemies(); sendHordeState(now)
}
function hordeDefeat(now: number) {
  removeAllZeno()
  void room.send('hordeResult', { victory: false })
  communityEvent('The Zeno overran the tree! They withdraw for now.')
  tellDefenders('The village was overrun. The Zeno withdraw; you keep everything you carry. Be ready for the next one.')
  endHorde(now, HORDE.afterDefeatMs)
}
function treeBroken(now: number) {
  horde.levelsLost++
  if (village.level <= 1) { hordeDefeat(now); return }
  village.level = Math.max(1, village.level - 1)
  // The order in progress is cleared and the village restarts from a valid, empty order at the level it fell to.
  village.wood = 0; village.stone = 0; village.fruit = 0; village.coins = 0; village.defeats = 0; village.revision++
  treeTransitionAt = 0
  communityEvent(`The tree broke! Novaterra fell to level ${village.level}.`)
  tellDefenders(`The tree broke! Novaterra fell to level ${village.level}.`)
  void saveVillage(); sendVillage()
  if (horde.levelsLost >= HORDE.maxLevelsLost || village.level <= 1) { hordeDefeat(now); return }
  horde.integrity = HORDE.treeIntegrity / 2
}
async function hordeVictory(now: number) {
  const winners = [...horde.hitters].filter(key => eligibleHordePlayers().includes(key))
  endHorde(now, HORDE.intervalMs)
  void room.send('hordeResult', { victory: true })
  communityEvent('The Zeno were defeated! Novaterra is safe.')
  for (const key of winners) {
    const address = [...engine.getEntitiesWith(PlayerIdentityData)].map(([, identity]) => identity.address).find(candidate => addressKey(candidate) === key)
    if (!address) continue
    const profile = await loadProfile(address)
    const together = defenceBonusXp(winners.length), levelUps = grantXp(profile, 40 + together)
    for (let k = 0; k < CELLS_FOR_DEFENCE; k++) dropItem(address, 'cell', undefined, { x: HORDE_TREE.x, y: HORDE_TREE.y, z: HORDE_TREE.z }, now)
    await saveProfile(address, profile); sendPlayer(address, profile)
    feedback(address, `Novaterra defended! Defense reward: ${40 + together} XP and ${CELLS_FOR_DEFENCE} Zeno Cells dropped.${together ? ` Defended together with ${winners.length - 1} other explorer${winners.length > 2 ? 's' : ''}: +${together} XP.` : ''}${levelUps ? ' Level up!' : ''}`)
  }
}
function moveZeno(enemy: EnemyState, goal: { x: number; z: number }, dt: number) {
  const def = ZENO[enemy.zeno!], dx = goal.x - enemy.position.x, dz = goal.z - enemy.position.z, d = Math.hypot(dx, dz)
  if (d < 0.05) return
  const step = Math.min(d, def.speed * Math.max(0, Math.min(dt, 0.1)))
  // Slide around rocks and water: try the direct heading, then wider angles.
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2]) {
    const cos = Math.cos(turn), sin = Math.sin(turn), mx = (dx / d) * cos - (dz / d) * sin, mz = (dx / d) * sin + (dz / d) * cos
    const x = enemy.position.x + mx * step, z = enemy.position.z + mz * step
    if (groundKind(x, z) === 0) { enemy.position = { x, y: groundHeight(x, z), z }; return }
  }
}
// The Warlord's two area attacks. Both mark the ground first and only hurt explorers still inside when the mark runs out.
function updateWarlordSpecial(enemy: EnemyState, now: number, defenders: { address: string; position: { x: number; y: number; z: number } }[]) {
  const telegraph = enemy.telegraph
  if (telegraph?.kind) {
    if (now < telegraph.endsAt) return true
    const attack = WARLORD[telegraph.kind]
    for (const defender of defenders) {
      const position = playerPosition(defender.address)
      if (position && Math.abs(position.y - enemy.position.y) < 5 && Math.hypot(position.x - (telegraph.x ?? 0), position.z - (telegraph.z ?? 0)) <= attack.radius)
        void applyEnemyDamage(defender.address, { ...enemy, damage: Math.round(enemy.damage * attack.damageFactor) })
    }
    enemy.telegraph = null; enemy.nextAttackAt = now + enemy.cadence * 1000; enemy.nextSpecialAt = now + WARLORD.specialEveryMs; enemy.mode = 'chase'
    return true
  }
  if (telegraph || now < (enemy.nextSpecialAt ?? 0)) return false
  const away = (p: { x: number; y: number; z: number }) => Math.hypot(p.x - enemy.position.x, p.z - enemy.position.z)
  const near = defenders.filter(p => Math.abs(p.position.y - enemy.position.y) < 5 && away(p.position) <= WARLORD.blast.range).sort((a, b) => away(a.position) - away(b.position))
  if (!near.length) return false
  // They alternate; the slam only makes sense with someone close.
  const kind: WarlordAttack = enemy.lastSpecial !== 'slam' && away(near[0].position) <= WARLORD.slam.radius ? 'slam' : 'blast'
  const aim = kind === 'slam' ? enemy.position : near[near.length - 1].position, attack = WARLORD[kind]
  enemy.lastSpecial = kind; enemy.mode = 'attack'
  enemy.telegraph = { target: kind === 'slam' ? '' : near[near.length - 1].address, endsAt: now + attack.telegraphMs, x: aim.x, z: aim.z, kind, radius: attack.radius }
  sendEnemies()
  return true
}
function updateZeno(enemy: EnemyState, now: number, dt: number, defenders: { address: string; position: { x: number; y: number; z: number } }[]) {
  const def = ZENO[enemy.zeno!]
  if (now < enemy.appearUntil) return
  if (enemy.zeno === 'warlord' && updateWarlordSpecial(enemy, now, defenders)) return
  const treeDistance = Math.hypot(enemy.position.x - HORDE_TREE.x, enemy.position.z - HORDE_TREE.z)
  const treeReach = HORDE_TREE.radius + (def.combatStyle === 'ranged' ? 6 : 1.2)
  // Defenders in reach come first: they intercept the Zeno; otherwise the tree is the objective.
  const inReach = defenders.filter(p => Math.abs(p.position.y - enemy.position.y) < 4 && Math.hypot(p.position.x - enemy.position.x, p.position.z - enemy.position.z) <= def.range)
    .sort((a, b) => Math.hypot(a.position.x - enemy.position.x, a.position.z - enemy.position.z) - Math.hypot(b.position.x - enemy.position.x, b.position.z - enemy.position.z))[0]
  if (!enemy.telegraph) {
    enemy.mode = inReach || treeDistance <= treeReach ? 'attack' : 'chase'
    if (enemy.mode === 'chase') moveZeno(enemy, HORDE_TREE, dt)
  }
  if (enemy.mode !== 'attack' && !enemy.telegraph) return
  if (!enemy.telegraph && now >= enemy.nextAttackAt) {
    enemy.telegraph = inReach
      ? { target: inReach.address, endsAt: now + enemy.telegraphSeconds * 1000, x: inReach.position.x, z: inReach.position.z }
      : { target: 'tree', endsAt: now + enemy.telegraphSeconds * 1000, x: HORDE_TREE.x, z: HORDE_TREE.z }
  } else if (enemy.telegraph && now >= enemy.telegraph.endsAt) {
    if (enemy.telegraph.target === 'tree') horde.integrity = Math.max(0, horde.integrity - Math.max(1, Math.round(enemy.damage * HORDE.treeDamageFactor)))
    else {
      const position = playerPosition(enemy.telegraph.target)
      const aim = enemy.telegraph
      if (position && Math.abs(position.y - enemy.position.y) < 4 && Math.hypot(position.x - enemy.position.x, position.z - enemy.position.z) <= def.range + 0.6 && Math.hypot(position.x - (aim.x ?? 0), position.z - (aim.z ?? 0)) <= 1.6) void applyEnemyDamage(aim.target, enemy)
    }
    enemy.telegraph = null; enemy.nextAttackAt = now + enemy.cadence * 1000
    enemy.mode = 'chase'
  }
}
function updateHorde(now: number, dt: number, defenders: { address: string; position: { x: number; y: number; z: number } }[]) {
  const eligible = eligibleHordePlayers()
  for (const [id, enemy] of [...enemies]) {
    if (!enemy.zeno || enemy.health > 0) continue
    const removeAt = zenoRemoveAt.get(id) ?? now + HORDE.zenoRemoveMs
    zenoRemoveAt.set(id, removeAt)
    if (now >= removeAt) { enemies.delete(id); zenoRemoveAt.delete(id) }
  }
  if (horde.phase !== 'active') {
    if (!eligible.length) { if (horde.nextAt) { horde.nextAt = 0; horde.phase = 'idle'; horde.portal = undefined; sendHordeState(now) } return }
    // The clock only runs while someone eligible is present; a returning player starts a full interval.
    if (!horde.nextAt) { horde.nextAt = now + HORDE.intervalMs; sendHordeState(now) }
    const phase = now >= horde.nextAt - HORDE.warningMs ? 'warning' : 'idle'
    if (phase !== horde.phase) { horde.phase = phase; horde.portal = phase === 'warning' ? choosePortal() : undefined; if (phase === 'warning') tellDefenders(`Zeno signals detected! A portal is opening: they arrive in ${Math.ceil((horde.nextAt - now) / 1000)} seconds.`); sendHordeState(now) }
    if (now >= horde.nextAt) spawnHorde(now, eligible.length)
    return
  }
  // Nobody eligible left: the horde disappears, levels already lost stay lost, and there is no final reward.
  if (!eligible.length) { removeAllZeno(); horde.portal = undefined; horde.phase = 'idle'; horde.nextAt = 0; horde.integrity = HORDE.treeIntegrity; horde.levelsLost = 0; horde.hitters.clear(); sendEnemies(); sendHordeState(now); return }
  for (const enemy of livingZeno()) updateZeno(enemy, now, dt, defenders)
  if (horde.integrity <= 0) treeBroken(now)
  if (horde.phase === 'active' && !livingZeno().length) void hordeVictory(now)
  if (now - horde.lastBroadcast >= 500) { horde.lastBroadcast = now; sendHordeState(now) }
}

// ---- Runes: rewards for personal milestones, equipped automatically on the active companion when there is room.
function awardRunes(address: string, profile: Profile) {
  const progress = { companionsOwned: profile.companions.owned.length, defeated: profile.defeated, delivered: profile.delivered }
  for (const id of RUNE_IDS) {
    if (profile.companions.runes.includes(id) || !runeEarned(id, progress)) continue
    profile.companions.runes.push(id)
    const active = profile.companions.active
    if (active && (profile.companions.equipped[active] ?? []).length < MAX_RUNES_PER_COMPANION) profile.companions.equipped[active] = [...(profile.companions.equipped[active] ?? []), id]
    feedback(address, `Rune obtained: ${RUNES[id].name} (${RUNES[id].description})!${profile.companions.equipped[active]?.includes(id) ? ' Equipped on your companion.' : ' Equip it in SMARTWATCH > AGENTS.'}`)
  }
}
// ---- Work posts: only while the owner is connected, one unit per WORK.secondsPerUnit into a capped store, nothing retroactive.
const workClock = new Map<string, { last: number; progress: Record<string, number> }>()
function updateWork(now: number) {
  for (const [, identity] of engine.getEntitiesWith(PlayerIdentityData)) {
    const key = addressKey(identity.address), profile = key ? profiles.get(key) : undefined
    if (!key || !profile) continue
    const clock = workClock.get(key) ?? { last: now, progress: {} }
    workClock.set(key, clock)
    const elapsed = Math.min(2, Math.max(0, (now - clock.last) / 1000)); clock.last = now
    const working = profile.companions.working.slice(0, workPosts(village.level))
    let changed = false
    for (const species of working) {
      if ((profile.companions.stored[species] ?? 0) >= WORK.cap) { clock.progress[species] = 0; continue }
      clock.progress[species] = (clock.progress[species] ?? 0) + elapsed
      while (clock.progress[species] >= WORK.secondsPerUnit && (profile.companions.stored[species] ?? 0) < WORK.cap) {
        clock.progress[species] -= WORK.secondsPerUnit
        profile.companions.stored[species] = (profile.companions.stored[species] ?? 0) + 1
        changed = true
      }
    }
    if (changed) { void saveProfile(identity.address, profile); sendPlayer(identity.address, profile) }
  }
  sendWorkStation(now)
}
// The village work station shows every agent working for an explorer who is online; it is sent again only when it changes.
const WORK_STATION_PLACES = 6
let workStationSent = '[]', workStationAt = 0
function sendWorkStation(now: number) {
  if (now < workStationAt) return
  workStationAt = now + 1000
  const workers: { species: string; owner: string; amount: number }[] = []
  for (const [, identity] of engine.getEntitiesWith(PlayerIdentityData)) {
    const key = addressKey(identity.address), profile = key ? profiles.get(key) : undefined
    if (!key || !profile) continue
    for (const species of profile.companions.working.slice(0, workPosts(village.level))) workers.push({ species, owner: playerName(identity.address), amount: profile.companions.stored[species] ?? 0 })
  }
  const json = JSON.stringify(workers.slice(0, WORK_STATION_PLACES))
  if (json === workStationSent) return
  workStationSent = json
  void room.send('workStation', { json })
}

// ---- Bracelet hacking: the server times it, so nothing client-side can shorten it or duplicate a companion.
function hackResult(address: string, ok: boolean, species: string, reason: string) { void room.send('hackResult', { ok, species, reason }, { to: [address] }) }
function updateHacks(now: number) {
  for (const [key, hack] of [...hacks]) {
    const address = [...engine.getEntitiesWith(PlayerIdentityData)].map(([, identity]) => identity.address).find(candidate => addressKey(candidate) === key)
    const enemy = enemyFor(key, hack.enemyId), position = address ? playerPosition(address) : null
    const fail = (reason: string) => {
      hacks.delete(key)
      if (address) { hackResult(address, false, hack.enemyId, reason); feedback(address, reason) }
      // A failed hack alerts the agent, which turns on the hacker.
      if (enemy && enemy.health > 0) { enemy.mode = 'chase'; enemy.target = key }
    }
    if (!address) { hacks.delete(key); continue }
    if (!enemy || enemy.health <= 0) { fail('The agent went offline.'); continue }
    if (!position || Math.hypot(position.x - enemy.position.x, position.z - enemy.position.z) > HACK.interruptRange) { fail('Hack interrupted: you moved too far away.'); continue }
    if ((lastDamagedAt.get(key) ?? 0) > hack.startedAt) { fail('Hack interrupted: you were hit.'); continue }
    if (now < hack.endsAt) continue
    hacks.delete(key)
    void completeHack(address, enemy, now)
  }
}
async function completeHack(address: string, enemy: EnemyState, now: number) {
  const profile = await loadProfile(address)
  if (profile.companions.owned.includes(enemy.id) || enemy.health <= 0) return
  profile.companions.owned.push(enemy.id)
  if (enemy.practice) {
    // In training the new companion waits to be chosen and equipped by hand: that is the next step.
    awardRunes(address, profile)
    enemy.health = 0; enemy.respawnAt = now + PRACTICE.respawnMs
    hackResult(address, true, enemy.id, '')
    await advanceTraining(address, profile, TRAINING.hack)
    return
  }
  if (!profile.companions.active) profile.companions.active = enemy.id
  awardRunes(address, profile)
  // The hacked agent powers down like a defeated one, without rewards, and returns later.
  enemy.health = 0; enemy.telegraph = null; enemy.participants = {}; enemy.respawnAt = now + enemy.respawnSeconds * 1000
  sendEnemies()
  await saveProfile(address, profile)
  sendPlayer(address, profile)
  communityEvent(`${playerName(address)} hacked ${enemy.name}`)
  hackResult(address, true, enemy.id, '')
  feedback(address, `${enemy.name} is now your companion!${profile.companions.active === enemy.id ? ' It follows you.' : ' Choose it in SMARTWATCH > AGENTS.'}`)
}

function feedback(address: string, text: string) {
  if (!validAddress(address)) return
  void room.send('pandoraFeedback', { text }, { to: [address] })
}

export function setupPandoraServer() {
  void ensureVillage()
  engine.addSystem((dt) => {
    const now = Date.now()
    sweepPendingDrops(now)
    updateHacks(now)
    updateWork(now)
    for (const [entity, identity] of engine.getEntitiesWith(PlayerIdentityData)) {
      const key = addressKey(identity.address)
      if (!key) continue
      if (downedPlayers.has(key) || now - (lastPlayerUpdateAt.get(key) ?? 0) < 250) continue
      const elapsed = Math.min(0.5, (now - (lastPlayerUpdateAt.get(key) ?? now)) / 1000)
      lastPlayerUpdateAt.set(key, now)
      void loadProfile(identity.address).then(async (profile) => {
        const inCombat = now < (combatUntil.get(key) ?? 0)
        const stats = attributes(profile)
        const recovery = recoverVitals(profile.health, profile.aura, maxHealthFor(profile), 100 + 2 * (stats.intelligence - 1), elapsed, nearHealingTree(playerPosition(identity.address),village.level), inCombat, equippedRank(profile, 'aura-regeneration'), equippedRank(profile, 'healing-pulse'))
        const nearTree = nearHealingTree(playerPosition(identity.address),village.level)
        const activelyHealing = recovery.health > profile.health && recovery.health < maxHealthFor(profile)
        const healingChanged = healingPlayers.get(key) !== activelyHealing
        healingPlayers.set(key, activelyHealing)
        const movedHealingRange = lastNearTree.get(key) !== nearTree
        lastNearTree.set(key, nearTree)
        const changed = Math.floor(recovery.aura) !== Math.floor(profile.aura) || Math.floor(recovery.health) !== Math.floor(profile.health)
        profile.aura = recovery.aura; profile.health = recovery.health
        if (!inCombat && hasRune(profile.companions, 'renewal') && profile.health > 0) profile.health = Math.min(maxHealthFor(profile), profile.health + RUNE_BONUS.regenPerSecond * elapsed)
        if (changed) await saveProfile(identity.address, profile)
        if (changed || movedHealingRange || healingChanged) sendPlayer(identity.address, profile)
        void boostUntil.get(key); void ascensionUntil.get(key); void entity
      })
    }
    const players = [...engine.getEntitiesWith(PlayerIdentityData)].map(([,identity]) => ({ address: addressKey(identity.address), position: playerPosition(identity.address) })).filter((p): p is { address: string; position: { x: number; y: number; z: number } } => !!p.address && !!p.position && !downedPlayers.has(p.address) && !menuPlayers.has(p.address) && (tutorialBriefings.get(p.address)?.until ?? 0) <= now && (profiles.get(p.address)?.tutorialStage ?? 0) >= 4)
    if (now >= nextAgentLevelCheck) { nextAgentLevelCheck = now + 3000; refreshAgentLevels() }
    updateHorde(now, dt, players.filter(player => (profiles.get(player.address)?.tutorialStage ?? 0) >= TUTORIAL_DONE && !isTraining(player.address)))
    updateTraining(now, dt)
    for (const enemy of enemies.values()) {
      if (enemy.zeno) continue
      if(village.level<enemyTierFor(enemy.id).unlockLevel){enemy.telegraph=null;enemy.nextAttackAt=0;continue}
      if (enemy.health <= 0 && enemy.respawnAt && enemy.respawnAt <= now) {
        enemy.route = nextAgentRoute(enemy.position, Math.random, enemy.route[0])
        enemy.appearUntil = now + 900
        enemy.health = enemy.maxHealth; enemy.respawnAt = 0; enemy.participants = {}; enemy.telegraph = null; enemy.nextAttackAt = 0
        enemy.position = { ...enemy.route[0] }; enemy.mode = 'patrol'; enemy.target = ''; enemy.waypoint = 1
        refreshAgentLevels()
      }
      if (enemy.health <= 0 || now < enemy.appearUntil) continue
      const previousMode = enemy.mode
      const target = updatePatrol(enemy,players.filter(player => practice.get(player.address)?.id !== enemy.id),dt)
      if (enemy.mode === 'return' && previousMode !== 'return') { enemy.health = enemy.maxHealth; enemy.participants = {}; enemy.telegraph = null; enemy.nextAttackAt = 0 }
      if (!target || enemy.mode !== 'attack') { enemy.telegraph = null; enemy.nextAttackAt = 0; continue }
      combatUntil.set(target.address, now + 8000)
      if (!enemy.nextAttackAt) enemy.nextAttackAt = now + agentPersonality(enemy.id).attackDelay
      if (!enemy.telegraph && now >= enemy.nextAttackAt) {
        enemy.telegraph = { target: target.address, endsAt: now + enemy.telegraphSeconds * 1000, x: target.position.x, z: target.position.z }
      } else if (enemy.telegraph && now >= enemy.telegraph.endsAt) {
        const position = playerPosition(enemy.telegraph.target)
        if (agentAttackHits(position, enemy.position, enemy.telegraph, enemy.attackRange)) void applyEnemyDamage(enemy.telegraph.target,enemy)
        enemy.telegraph = null; enemy.nextAttackAt = now + enemy.cadence*1000
      }
    }
    if (now-lastEnemyBroadcast >= 100) { lastEnemyBroadcast = now; sendEnemies() }
  }, undefined, 'pandora-server-systems')
  room.onMessage('connectPandora', async (_data, context) => {
    if (!context || !validAddress(context.from)) return
    menuPlayers.add(addressKey(context.from))
    await ensureVillage()
    await setupPlayer(context.from)
    refreshAgentLevels()
    for (const [address, tool] of heldTools) if (address !== addressKey(context.from)) void room.send('playerTool', { address, tool }, { to: [context.from] })
    sendResourceNodes(context.from)
    await revivePlayer(context.from)
    await welcomeBack(context.from, await loadProfile(context.from))
  })
  room.onMessage('testHordeRequest', (data, context) => {
    if (!TEST_TOOLS || !data.requested || !context || !validAddress(context.from) || horde.phase === 'active') return
    horde.nextAt = Date.now()
    horde.forceBoss = data.boss
    feedback(context.from, data.boss ? 'Test: the Zeno Warlord is landing now.' : 'Test: a Zeno horde is landing now.')
  })
  // Testing control: the horde in progress ends through endHorde, the same path a victory takes, with the result banner
  // but no defence reward (nobody earned it). Zeno still behind the portal go with the rest; a horde only announced (the
  // warning) is called off and the normal interval starts again. With no horde at all nothing changes.
  room.onMessage('testEndHordeRequest', (data, context) => {
    if (!TEST_TOOLS || !data.requested || !context || !validAddress(context.from)) return
    if (horde.phase === 'idle') { feedback(context.from, 'Test: there is no Zeno horde to end.'); return }
    const active = horde.phase === 'active', now = Date.now()
    removeAllZeno(); endHorde(now, HORDE.intervalMs)
    if (active) { void room.send('hordeResult', { victory: true }); communityEvent('Test: the Zeno horde was ended.') }
    feedback(context.from, active ? 'Test: the Zeno horde has ended.' : 'Test: the incoming Zeno horde was called off.')
  })
  // Testing control: use normal progression, persistence and the same synchronised tree timestamp.
  room.onMessage('testVillageLevelUpRequest', async (data, context) => {
    if (!TEST_TOOLS || !data.requested || !context || !validAddress(context.from)) return
    await ensureVillage()
    if (village.level >= MAX_VILLAGE_LEVEL) { feedback(context.from, 'Novaterra has reached the maximum level: 100.'); return }
    if (treeTransitionAt > 0 && Date.now() < treeTransitionAt + 11000) {
      feedback(context.from, 'Wait for the current tree transition to finish.')
      return
    }
    const target = targetsForLevel(village.level)
    village.wood = target.wood; village.stone = target.stone; village.fruit = target.fruit
    village.coins = target.coins; village.defeats = target.defeats
    await progressVillage()
    await saveVillage()
    sendVillage(); sendEnemies()
  })
  room.onMessage('restartIntroRequest', async (_data, context) => {
    if (!TEST_TOOLS || !context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    await ensureVillage()
    const key = addressKey(context.from), profile = await loadProfile(context.from)
    tutorialBriefings.delete(key)
    menuPlayers.add(key)
    // The player starts over as on their first visit: level, XP, skills, carried resources, travel points and the
    // tutorial all go back to a new explorer's.
    Object.assign(profile, emptyProfile())
    practice.delete(key)
    for (const perPlayer of [lastGatherAt, lastAttackAt, combatUntil, healingPlayers, lastNearTree, travelPoints, boostUntil, ascensionUntil, shieldUntil, linkFields, lastPlayerUpdateAt]) perPlayer.delete(key)
    // Restart is a testing action: reset the shared village, not other players' inventories.
    village.level = 1
    village.wood = 0; village.stone = 0; village.fruit = 0; village.coins = 0; village.defeats = 0
    village.revision++
    treeTransitionAt = 0
    await Promise.all([saveProfile(context.from, profile), saveVillage()])
    sendPlayer(context.from, profile)
    sendVillage()
    sendEnemies()
  })
  room.onMessage('tutorialBriefingRequest', async (data,context) => {
    if (!context || !validAddress(context.from)) return
    const key=addressKey(context.from)
    const profile=await loadProfile(context.from)
    if(!data.active){if(tutorialBriefings.get(key)?.stage===data.stage)tutorialBriefings.delete(key);return}
    if(downedPlayers.has(key)||profile.tutorialStage!==data.stage||data.stage<1||data.stage>TUTORIAL_DONE)return
    if(data.stage>=2&&data.stage<=4&&tutorialBriefings.get(key)?.stage!==data.stage){
      const entity=findEntity(context.from)
      if(entity)Transform.getMutable(entity).position={...TOOL_RECEIVE_POINT}
    }
    tutorialBriefings.set(key,{stage:data.stage,until:Date.now()+15_000})
  })
  room.onMessage('guideArrivalRequest', async (_data, context) => {
    if (!context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    const profile = await loadProfile(context.from)
    if (profile.tutorialStage !== 1 || profile.guideMet || !isNearPoint(context.from, GUIDE_POINT.x, GUIDE_POINT.z, 6)) return
    profile.guideMet = true
    await saveProfile(context.from, profile); sendPlayer(context.from, profile)
  })
  room.onMessage('introCompleteRequest', async (_data, context) => {
    if (!context || !validAddress(context.from)) return
    const profile = await loadProfile(context.from)
    menuPlayers.delete(addressKey(context.from))
    profile.introSeen = true
    profile.tutorialStage = nextTutorialStage(profile.tutorialStage, 'intro')
    await saveProfile(context.from, profile); sendPlayer(context.from, profile)
  })
  // Skip Tutorial: an explorer past the intro finishes the guided objectives at once, with every tool unlocked.
  room.onMessage('skipTutorialRequest', async (_data, context) => {
    if (!TEST_TOOLS || !context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    const profile = await loadProfile(context.from)
    if (profile.tutorialStage < 1 || (profile.tutorialStage >= TUTORIAL_DONE && !profile.training)) return
    practice.delete(addressKey(context.from))
    tutorialBriefings.delete(addressKey(context.from))
    profile.introSeen = true; profile.guideMet = true; profile.tutorialStage = TUTORIAL_DONE; profile.training = TRAINING.done
    await saveProfile(context.from, profile); sendPlayer(context.from, profile)
    sendEnemies()
  })
  room.onMessage('toolEquipped', (data, context) => {
    if (!context || !validAddress(context.from) || !['', 'axe', 'pickaxe', 'sword', 'camera'].includes(data.tool)) return
    const address = addressKey(context.from)
    if ((heldTools.get(address) ?? '') === data.tool) return
    heldTools.set(address, data.tool)
    const to = otherAddresses(context.from)
    if (to.length) void room.send('playerTool', { address, tool: data.tool }, { to })
  })
  room.onMessage('continueRequest', async (_data, context) => {
    if (!context || !validAddress(context.from)) return
    await ensureVillage()
    await revivePlayer(context.from)
  })
  room.onMessage('waypointVisit', async (data, context) => {
    if (!context || !validAddress(context.from) || !data.id || data.id.length > 64) return
    const point = WORLD_WAYPOINTS[data.id]
    if (!point) return
    if (!isNearPoint(context.from, point.x, point.z, 8)) { feedback(context.from, 'Move within 8 metres of the travel waypoint.'); return }
    const points = travelPoints.get(addressKey(context.from)) ?? new Map()
    points.set(data.id, point)
    travelPoints.set(addressKey(context.from), points)
    const profile = await loadProfile(context.from)
    profile.visitedPoints[data.id] = point
    await saveProfile(context.from, profile)
    sendPlayer(context.from, profile)
    feedback(context.from, `Travel waypoint visited: ${data.id}. It is now available to Phase Jump.`)
  })
  room.onMessage('menuActionRequest', async (data, context) => {
    if (!context || !validAddress(context.from)) return
    await ensureVillage()
    await handleMenuAction(data, context.from)
  })
  room.onMessage('claimPartRequest', async (data, context) => {
    if (!context || !validAddress(context.from)) return
    const pending = pendingDrops.get(data.id)
    if (!pending || addressKey(pending.owner) !== addressKey(context.from)) return
    const position = playerPosition(context.from)
    if (!position || Math.hypot(position.x - pending.x, position.z - pending.z) > PART_CLAIM_RANGE + (hasRune(profiles.get(addressKey(context.from))?.companions, 'reach') ? RUNE_BONUS.pickupMetres : 0) || Math.abs(position.y - pending.y) > 6) return
    const granted = await grantDrop(data.id)
    if (granted) feedback(context.from, granted.kind === 'shard' ? '+1 memory shard.' : granted.kind === 'cell' ? '+1 Zeno Cell.' : `+1 ${PART_NAMES[granted.part!]}.`)
  })
  // Tech Detector: reveals the closest living wild agent for a few seconds. It excludes Zeno, companions and the guide.
  const scanReadyAt = new Map<string, number>()
  room.onMessage('scanRequest', async (_data, context) => {
    if (!context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    const profile = await loadProfile(context.from)
    if (!profile.workbench.detector || profile.tutorialStage < TUTORIAL_DONE) return
    const now = Date.now(), key = addressKey(context.from), position = playerPosition(context.from)
    if (!position) return
    if (now < (scanReadyAt.get(key) ?? 0)) { feedback(context.from, 'The detector is recharging.'); return }
    scanReadyAt.set(key, now + DETECTOR_COOLDOWN_MS)
    const wild = [...enemies.values()].filter(enemy => !enemy.zeno && enemy.health > 0 && now >= enemy.appearUntil && village.level >= enemyTierFor(enemy.id).unlockLevel)
      .map(enemy => ({ id: enemy.id, name: enemy.name, x: enemy.position.x, y: enemy.position.y, z: enemy.position.z }))
    const target = nearestWildAgent(position, wild, DETECTOR_RANGE)
    if (!target) { void room.send('scanResult', { found: false, id: '', name: '', x: 0, y: 0, z: 0, distance: 0 }, { to: [context.from] }); feedback(context.from, `No wild agents within ${DETECTOR_RANGE} metres.`); return }
    void room.send('scanResult', { found: true, id: target.id, name: target.name, x: target.x, y: target.y, z: target.z, distance: target.distance }, { to: [context.from] })
    feedback(context.from, `${target.name} detected ${Math.round(target.distance)} metres away.`)
  })
  // Camera: photographing a valid subject records the discovery. No image exists; the entry is common to the village, the
  // achievement is personal and is earned even when someone else completed the entry first.
  const lastPhotoAt = new Map<string, number>()
  room.onMessage('photoRequest', async (data, context) => {
    if (!context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    await ensureVillage()
    const profile = await loadProfile(context.from), key = addressKey(context.from), now = Date.now()
    if (profile.tutorialStage < TUTORIAL_DONE || now - (lastPhotoAt.get(key) ?? 0) < PHOTO_COOLDOWN_MS) return
    if (!profile.workbench.camera) { feedback(context.from, 'Craft a Camera at the workbench first.'); return }
    lastPhotoAt.set(key, now)
    const reject = (reason: string) => { void room.send('photoResult', { ok: false, entry: '', first: false, by: '', reason }, { to: [context.from] }); feedback(context.from, reason) }
    const enemy = enemyFor(key, data.enemyId), position = playerPosition(context.from), entry = enemy ? libraryEntryFor({ id: enemy.id, name: enemy.name }) : undefined
    if (!enemy || !entry || !entry.ready || enemy.health <= 0 || now < enemy.appearUntil || !position) { reject('Nothing to photograph there.'); return }
    if (Math.hypot(position.x - enemy.position.x, position.z - enemy.position.z) > PHOTO_RANGE) { reject('Too far for a good photo. Get closer.'); return }
    if (profile.achievements.includes(entry.id)) { reject(`${entry.name} is already in your album.`); await advanceTraining(context.from, profile, profile.training === TRAINING.photograph ? TRAINING.photograph : 0); return }
    profile.achievements.push(entry.id)
    const existing = village.library[entry.id], name = playerName(context.from)
    if (!existing) { village.library[entry.id] = { by: name, at: now }; communityEvent(`${name} added ${entry.name} to the Library`); await saveVillage(); sendLibrary() }
    await saveProfile(context.from, profile)
    sendPlayer(context.from, profile)
    void room.send('photoResult', { ok: true, entry: entry.id, first: !existing, by: existing?.by ?? name, reason: '' }, { to: [context.from] })
    feedback(context.from, existing ? `Achievement unlocked: ${entry.name} photographed. (Library entry by ${existing.by}.)` : `Library updated! You discovered ${entry.name}. Achievement unlocked.`)
    if (profile.training === TRAINING.photograph) await advanceTraining(context.from, profile, TRAINING.photograph)
  })
  // A rune hidden on the map: each explorer collects their own copy by reaching its spot.
  room.onMessage('runeClaimRequest', async (data, context) => {
    if (!context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    const profile = await loadProfile(context.from), rune = RUNES[data.rune], position = playerPosition(context.from)
    if (!rune?.spot || profile.tutorialStage < TUTORIAL_DONE || !position || profile.companions.runes.includes(rune.id)) return
    if (Math.hypot(position.x - rune.spot.x, position.z - rune.spot.z) > RUNE_CLAIM_RANGE) return
    profile.companions.runes.push(rune.id)
    const active = profile.companions.active, carried = profile.companions.equipped[active] ?? []
    const equip = !!active && carried.length < MAX_RUNES_PER_COMPANION
    if (equip) profile.companions.equipped[active] = [...carried, rune.id]
    await saveProfile(context.from, profile)
    sendPlayer(context.from, profile)
    feedback(context.from, `You found the ${rune.name} (${rune.description})!${equip ? ' Equipped on your agent.' : ' Equip it in SMARTWATCH > AGENTS.'}`)
  })
  room.onMessage('hackRequest', async (data, context) => {
    if (!context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    await ensureVillage()
    const profile = await loadProfile(context.from), key = addressKey(context.from), now = Date.now()
    if (profile.tutorialStage < TUTORIAL_DONE || hacks.has(key)) return
    const enemy = enemyFor(key, data.enemyId), position = playerPosition(context.from)
    if (enemy?.practice && !enemy.zeno && profile.training !== TRAINING.hack) { feedback(context.from, `Not yet. ${trainingInstruction(profile.training)?.action ?? ''}`); return }
    if (!enemy || !position || enemy.zeno) { feedback(context.from, 'The bracelet cannot hack this agent.'); return }
    const blocker = hackBlocker({ species: enemy.id, owned: profile.companions.owned, agentAlive: enemy.health > 0 && now >= enemy.appearUntil, agentLevel: enemy.level, playerLevel: levelForXp(profile.xp).level, distance: Math.hypot(position.x - enemy.position.x, position.z - enemy.position.z), now, readyAt: hackReadyAt.get(key) ?? 0 })
    if (blocker) { feedback(context.from, blocker); return }
    const quick = hasRune(profile.companions, 'bracelet') ? 1 - RUNE_BONUS.hack : 1, duration = Math.round(HACK.durationMs * quick)
    hackReadyAt.set(key, now + HACK.cooldownMs * quick)
    hacks.set(key, { enemyId: enemy.id, startedAt: now, endsAt: now + duration })
    void room.send('hackStarted', { enemyId: enemy.id, durationMs: duration }, { to: [context.from] })
    feedback(context.from, `Hacking ${enemy.name}... stay close and avoid damage.`)
  })
  room.onMessage('companionRequest', async (data, context) => {
    if (!context || !validAddress(context.from)) return
    const profile = await loadProfile(context.from), companions = profile.companions, species = data.species
    let message = ''
    if (data.action === 'activate' && companions.owned.includes(species) && COMPANIONS[species]) {
      companions.active = species; companions.working = companions.working.filter(id => id !== species)
      message = `${COMPANIONS[species].name} is now your active companion.`
    } else if (data.action === 'dismiss') { companions.active = ''; message = 'Companion dismissed.' }
    else if (data.action === 'release' && companions.owned.includes(species)) {
      // Releasing frees one of the three places; its runes return to the inventory and uncollected production is lost.
      companions.owned = companions.owned.filter(id => id !== species)
      companions.working = companions.working.filter(id => id !== species)
      if (companions.active === species) companions.active = ''
      delete companions.stored[species]; delete companions.equipped[species]
      message = `${COMPANIONS[species].name} was released and returns to the wild.`
    }
    else if (data.action === 'work' && companions.owned.includes(species) && species !== companions.active && !companions.working.includes(species)) {
      if (companions.working.length >= workPosts(village.level)) { feedback(context.from, 'No free work post. Posts grow with the village level.'); return }
      companions.working.push(species); message = `${COMPANIONS[species].name} is working: it makes ${COMPANIONS[species].work} while you are online.`
    } else if (data.action === 'rest' && companions.working.includes(species)) { companions.working = companions.working.filter(id => id !== species); message = `${COMPANIONS[species]?.name ?? 'Companion'} stopped working.` }
    else if (data.action === 'collect') {
      const position = playerPosition(context.from)
      if (!position || !inVillageSafeZone(position)) { feedback(context.from, 'Collect your companions\' production at the village.'); return }
      let wood = 0, stone = 0
      for (const id of companions.owned) { const amount = companions.stored[id] ?? 0; if (!amount) continue; if (COMPANIONS[id].work === 'wood') wood += amount; else stone += amount; delete companions.stored[id] }
      if (!wood && !stone) { feedback(context.from, 'Nothing to collect yet.'); return }
      profile.wood += wood; profile.stone += stone
      message = `Collected ${[wood ? `${wood} wood` : '', stone ? `${stone} stone` : ''].filter(Boolean).join(' and ')} from your companions.`
    } else if (data.action === 'rune_equip' && companions.owned.includes(species) && companions.runes.includes(data.value)) {
      for (const id of Object.keys(companions.equipped)) companions.equipped[id] = companions.equipped[id].filter(rune => rune !== data.value)
      const list = companions.equipped[species] ?? []
      if (list.length >= MAX_RUNES_PER_COMPANION) { feedback(context.from, 'This companion already carries three runes.'); return }
      companions.equipped[species] = [...list, data.value]; message = `${RUNES[data.value].name} equipped on ${COMPANIONS[species].name}.`
    } else if (data.action === 'rune_unequip' && companions.equipped[species]?.includes(data.value)) {
      companions.equipped[species] = companions.equipped[species].filter(rune => rune !== data.value); message = `${RUNES[data.value].name} unequipped.`
    } else return
    await saveProfile(context.from, profile)
    sendPlayer(context.from, profile)
    feedback(context.from, message)
    if (profile.training === TRAINING.companion && companions.active && companions.equipped[companions.active]?.length) await advanceTraining(context.from, profile, TRAINING.companion)
  })
  room.onMessage('workbenchRequest', async (data, context) => {
    if (!context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    const profile = await loadProfile(context.from)
    if (profile.tutorialStage < TUTORIAL_DONE) { feedback(context.from, 'Finish your tutorial to unlock the workbench.'); return }
    const toolAction = /^(craft|equip_improved|equip_basic)_(sword|axe|pickaxe)$/.exec(data.action)
    if (toolAction) {
      const family = toolAction[2] as ToolFamily
      if (toolAction[1] === 'craft') {
        if (!nearWorkbench(playerPosition(context.from))) { feedback(context.from, 'Go to the Novaterra workbench to craft.'); return }
        if (!toolRecipeDiscovered(family, profile)) { feedback(context.from, family === 'sword' ? 'Defeat an agent to discover this recipe.' : 'Keep gathering to discover this recipe.'); return }
        const error = craftTool(profile.workbench, family, profile)
        if (error) { feedback(context.from, error); return }
      } else if (!setToolVersion(profile.workbench, family, toolAction[1] === 'equip_improved' ? 'improved' : 'basic')) return
    } else if (data.action === 'craft_camera') {
      if (!nearWorkbench(playerPosition(context.from))) { feedback(context.from, 'Go to the Novaterra workbench to craft.'); return }
      if (!cameraDiscovered(profile)) { feedback(context.from, 'Defeat an agent to discover this recipe.'); return }
      const error = craftCamera(profile.workbench, profile)
      if (error) { feedback(context.from, error); return }
    } else if (data.action === 'craft_detector') {
      if (!nearWorkbench(playerPosition(context.from))) { feedback(context.from, 'Go to the Novaterra workbench to craft.'); return }
      const error = craftDetector(profile.workbench)
      if (error) { feedback(context.from, error); return }
    } else return
    const saved = await saveProfile(context.from, profile)
    sendPlayer(context.from, profile)
    if (data.action === 'craft_camera' && profile.training === TRAINING.craft) await advanceTraining(context.from, profile, TRAINING.craft)
    feedback(context.from, !saved ? 'Storage unavailable. Your change is active this session; reconnect persistence is not confirmed.' : toolAction?.[1] === 'craft' ? `${TOOL_RECIPES[toolAction[2] as ToolFamily].name} crafted! Equip it at the workbench.` : data.action === 'craft_camera' ? 'Camera crafted! Equip it in INVENTORY > ITEMS.' : data.action === 'craft_detector' ? 'Tech Detector crafted! Equip it in INVENTORY > ITEMS.' : 'Sword version equipped.')
  })
  room.onMessage('skillRequest', async (data, context) => {
    if (!context) return
    await ensureVillage()
    await handleSkillUse(data, context.from)
  })
  room.onMessage('attackRequest', async (data, context) => {
    if (!context || !validAddress(context.from)) return
    await ensureVillage()
    await handleAttack(data, context.from)
  })
  room.onMessage('gatherRequest', async (data, context) => {
    if (!context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    await ensureVillage()
    const address = context.from
    const profile = await loadProfile(address)
    const kind = data.kind as typeof RESOURCE_TYPES[number]
    if ((profile.tutorialStage === 1 && !profile.guideMet) || !canGatherKind(profile.tutorialStage, kind)) { feedback(address, 'Follow Pandora: complete the current tutorial objective first.'); return }
    if (!RESOURCE_TYPES.includes(kind)) return
    const position = playerPosition(context.from)
    const node = WORLD_RESOURCES.find(node => node.id === data.nodeId && node.kind === kind)
    if (!position || !node || Math.hypot(position.x - node.position.x, position.z - node.position.z) > 8 || Math.abs(position.y - node.position.y) > 5) { feedback(context.from, 'Move within 8 metres of that resource.'); return }
    const now = Date.now()
    if (now - (lastGatherAt.get(addressKey(address)) ?? 0) < 900) return
    const nodeKey = resourceKey(address, kind, data.nodeId)
    if (now < (nodeCooldowns.get(nodeKey) ?? 0)) { feedback(address, 'This resource is recovering. Try another nearby node.'); return }
    if ((nodeCooldowns.get(nodeKey) ?? 0) > 0) { nodeCooldowns.delete(nodeKey); nodeHits.delete(nodeKey) }
    lastGatherAt.set(addressKey(address), now)
    // An improved tool counts double (without overshooting the node), and its hit yields in proportion: same total, fewer hits.
    const previousHits = nodeHits.get(nodeKey) ?? 0, step = Math.max(1, Math.min(gatherWeight(profile.workbench, kind), node.hitsRequired - previousHits))
    const hits = previousHits + step
    nodeHits.set(nodeKey, hits)
    const depleted = hits >= node.hitsRequired
    if (depleted) nodeCooldowns.set(nodeKey, now + 30_000)
    // The shared node loses one hit; its author receives that hit's yield.
    // Reserve synchronously before saving, so simultaneous players cannot claim a final hit twice.
    sendResourceNodes()
    const amount = 5 * step + gatherExtra(profile.companions, Math.random())
    if (depleted) profile.tutorialStage = nextTutorialStage(profile.tutorialStage, kind)
    profile[kind] += amount
    profile.collected += amount
    grantXp(profile, amount)
    await saveProfile(address, profile)
    sendPlayer(address, profile)
    feedback(address, `Collected ${amount} ${kind}. ${depleted ? 'Resource depleted.' : `${hits}/${node.hitsRequired} hits.`} ${profile.tutorialStage >= 5 ? 'Deliver your resources at the village.' : ''}`.trim())

  })
  room.onMessage('deliverRequest', async (_data, context) => {
    if (!context || !validAddress(context.from) || downedPlayers.has(addressKey(context.from))) return
    await ensureVillage()
    if (village.level >= MAX_VILLAGE_LEVEL) { feedback(context.from, 'Novaterra has reached the maximum level: 100.'); return }
    if (!isNearVillage(context.from, 8)) { feedback(context.from, 'Return to the village delivery point to turn in your resources.'); return }
    const profile = await loadProfile(context.from)
    if (profile.tutorialStage < 5) { feedback(context.from, 'Follow Pandora: finish the tutorial objectives before delivering.'); return }
    const total = profile.wood + profile.stone + profile.fruit + profile.coins
    if (!total) { feedback(context.from, 'You are not carrying village resources.'); return }
    // The first delivery is the last tutorial step; Pandora announces the end on the client.
    const stageBefore = profile.tutorialStage
    profile.tutorialStage = nextTutorialStage(profile.tutorialStage, 'deliver')
    if (stageBefore < TUTORIAL_DONE && profile.tutorialStage === TUTORIAL_DONE) startTraining(profile)
    village.wood += profile.wood; village.stone += profile.stone; village.fruit += profile.fruit; village.coins += profile.coins;
    markCycleContribution(context.from, profile)
    village.revision++
    const delivered = { wood: profile.wood, stone: profile.stone, fruit: profile.fruit, coins: profile.coins }
    profile.delivered += profile.wood + profile.stone + profile.fruit
    profile.wood = 0; profile.stone = 0; profile.fruit = 0; profile.coins = 0;
    awardRunes(context.from, profile)
    await progressVillage()
    await Promise.all([saveProfile(context.from, profile), saveVillage()])
    sendPlayer(context.from, profile); sendVillage(); sendEnemies(); sendResourceNodes(context.from)
    communityEvent(`${playerName(context.from)} delivered ${Object.entries(delivered).filter(([, amount]) => amount > 0).map(([kind, amount]) => `${amount} ${kind === 'coins' ? 'shards' : kind}`).join(', ')}`)
    void room.send('pandoraFeedback', { text: `Delivered ${Object.entries(delivered).filter(([, amount]) => amount > 0).map(([kind, amount]) => `${amount} ${kind === 'coins' ? 'memory shards' : kind}`).join(' · ')}. The whole village benefits.` }, { to: [context.from] })
  })
}

import { wearsSmartwatch } from './shared/props'
import { isIntroActive } from './tutorial'
import { getTutorialCinematic } from './tutorialCinematics'
import ReactEcs, { UiEntity, Label } from '@dcl/sdk/react-ecs'
import { Color4 } from '@dcl/sdk/math'
import { engine, Transform } from '@dcl/sdk/ecs'
import { getPlayer, getMessage, getVillage, getLibrary, requestCompanion } from './gameState'
import { chooseGadget, selectedGadget, isGadgetActive } from './cameraState'
import { equipTool, getEquippedTool, holdGadget } from './equipment'
import { isMobile } from './platform'
import { skin } from './uiSkin'
import { UiAsset } from './uiAssets'
import { LIBRARY } from './shared/library'
import { COMPANIONS, MAX_COMPANIONS, RUNES, RUNE_IDS, WORK, normalizeCompanions, workPosts } from './shared/companions'
import { GUIDE } from './shared/guide'
import { room } from './shared/pandoraMessages'
import { TUTORIAL_DONE } from './shared/tutorial'
import { normalizeWorkbenchInventory, totalParts, nearWorkbench, detectorDiscovered, cameraDiscovered, toolRecipeDiscovered, ownsImproved, toolVersion, CAMERA_RECIPE, DETECTOR_RECIPE, TOOL_RECIPES, PART_NAMES, PartType, ToolFamily } from './shared/workbench'

// Two independent accesses: INVENTORY (HUD button, anywhere) and the crafting menu (opened at the physical workbench).
// The inventory has three tabs (ITEMS, AGENTS, LIBRARY), each a grid of elements that opens an individual window, plus the
// explorer's GUIDE. The windows stay inside the screen's safe area.
type Tab = ToolFamily | 'camera' | 'detector'
type InventoryTab = 'items' | 'agents' | 'library'
let inventoryOpen = false
let workbenchOpen = false
let inventoryTab: InventoryTab = 'items'
let detail = ''                 // '' shows the grid; otherwise the selected element, e.g. "equip:sword" or "agent:Void_Sentinel"
let guideOpen = false
let guidePage = 0
let releaseArmed = ''
let tab: Tab = 'sword'
let scale = 1
const PANEL_WIDTH = 400
const PANEL_HEIGHT = 480
const TAB_LABELS: Record<Tab, string> = { sword: 'SWORD', axe: 'AXE', pickaxe: 'PICKAXE', camera: 'CAMERA', detector: 'SCANNER' }
const PART_ICON: Record<PartType, UiAsset> = { gear: 'gear-128', circuit: 'circuit-128', alloy_plate: 'alloy-plate-128', crystal: 'energy-crystal-128', core: 'core-128' }
const LIBRARY_ICON: Record<string, UiAsset> = {
  Ember_Golem_Orb: 'library-ember-golem-128', Void_Sentinel: 'library-void-sentinel-128', Rose_Quartz_Arcana: 'library-rose-quartz-128',
  'zeno-soldier': 'library-zeno-soldier-128', 'zeno-shooter': 'library-zeno-shooter-128', 'zeno-brute': 'library-zeno-brute-128', 'zeno-warlord': 'library-zeno-warlord-128'
}
// Only the three original runes have their own icon so far; the map runes use the medal until their art arrives.
const RUNE_ICON: Record<string, UiAsset> = { might: 'rune-might-128', ward: 'rune-ward-128', harvest: 'rune-harvest-128' }
const runeIcon = (id: string): UiAsset => RUNE_ICON[id] ?? 'badge-achievement-128'
const TOOL_ICON: Record<ToolFamily, [UiAsset, UiAsset]> = { sword: ['sword-128', 'improved-sword-128'], axe: ['axe-128', 'improved-axe-128'], pickaxe: ['pickaxe-128', 'improved-pickaxe-128'] }
const TOOL_NAME: Record<ToolFamily, string> = { sword: 'Sword', axe: 'Axe', pickaxe: 'Pickaxe' }
const SUBTLE = Color4.create(0.8, 0.85, 0.9, 1)
const GOLD = Color4.create(1, 0.85, 0.55, 1)
export function openWorkbench() { workbenchOpen = true; inventoryOpen = false }
export function closeWorkbench() { workbenchOpen = false }
function openInventory() { inventoryOpen = true; workbenchOpen = false; detail = ''; guideOpen = false; releaseArmed = '' }

type Picture = { src: string } | UiAsset
const background = (picture: Picture, tint = Color4.White()) => typeof picture === 'string' ? skin(picture, tint) : { texture: { src: picture.src, filterMode: 'bi-linear' as const }, textureMode: 'stretch' as const, color: tint }
const agentPicture = (id: string): Picture => ({ src: `assets/images/agents/${id}.png` })
function image(picture: Picture, size: number, tint = Color4.White()) {
  return <UiEntity uiTransform={{ width: size * scale, height: size * scale, flexShrink: 0 }} uiBackground={background(picture, tint)} />
}
function button(label: string, action: () => void, enabled = true, width: number | `${number}%` = '100%', active = false) {
  const base: UiAsset = active ? 'button-primary-active' : enabled ? 'button-primary' : 'button-primary-disabled'
  return <UiEntity uiTransform={{ width, height: 40 * scale, margin: { top: 6 * scale }, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
    uiBackground={skin(base)} onMouseDown={() => { if (enabled) action() }}>
    <Label value={label} fontSize={14 * scale} color={enabled || active ? Color4.White() : Color4.Gray()} />
  </UiEntity>
}
function tabButton(label: string, selected: boolean, action: () => void, width: `${number}%`) {
  return <UiEntity uiTransform={{ width, height: 36 * scale, margin: { top: 4 * scale }, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
    uiBackground={skin(selected ? 'tab-active' : 'tab-inactive')} onMouseDown={action}>
    <Label value={label} fontSize={12 * scale} color={selected ? GOLD : Color4.White()} />
  </UiEntity>
}
const text = (value: string, size = 13, color = Color4.White(), height?: number) => <Label value={value} fontSize={size * scale} textWrap="wrap" textAlign="top-left" color={color} uiTransform={{ width: '100%', height: (height ?? (size + 10) * (value.length > 44 ? Math.ceil(value.length / 44) : 1)) * scale, flexShrink: 0 }} />
// One element of a grid: picture, short caption, optional counter badge; locked ones are dimmed.
function cell(key: string, picture: Picture, caption: string, onTap: () => void, options: { count?: number; locked?: boolean; selected?: boolean } = {}) {
  const { count, locked = false, selected = false } = options
  return <UiEntity key={key} uiTransform={{ width: 64 * scale, height: 76 * scale, margin: { right: 4 * scale, bottom: 4 * scale }, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
    uiBackground={skin(selected ? 'slot-selected' : locked ? 'slot-locked' : 'slot-empty')} onMouseDown={onTap}>
    {image(picture, 40, locked ? Color4.create(0.35, 0.38, 0.42, 0.85) : Color4.White())}
    <Label value={caption} fontSize={9 * scale} color={locked ? Color4.Gray() : Color4.White()} uiTransform={{ width: '100%', height: 14 * scale }} />
    {count !== undefined ? <Label value={String(count)} fontSize={11 * scale} color={GOLD} textAlign="top-right" uiTransform={{ positionType: 'absolute', position: { top: 3 * scale, right: 5 * scale }, width: 40 * scale, height: 14 * scale }} /> : null}
  </UiEntity>
}
const grid = (children: unknown) => <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', flexWrap: 'wrap', flexShrink: 0 }}>{children as never}</UiEntity>
const section = (label: string) => <Label value={label} fontSize={12 * scale} textAlign="middle-left" color={GOLD} uiTransform={{ width: '100%', height: 22 * scale, margin: { top: 4 * scale }, flexShrink: 0 }} />
// The content of a selected element's window: its picture and name, then the actions.
function detailView(picture: Picture, name: string, content: unknown) {
  return <UiEntity uiTransform={{ width: '100%', flexDirection: 'column', flexShrink: 0 }}>
    <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', alignItems: 'center', margin: { top: 4 * scale, bottom: 4 * scale } }}>
      {image(picture, 84)}
      <Label value={name} fontSize={18 * scale} textWrap="wrap" textAlign="middle-left" color={GOLD} uiTransform={{ flexGrow: 1, height: 70 * scale, margin: { left: 10 * scale } }} />
    </UiEntity>
    {content as never}
  </UiEntity>
}
function closeX(action: () => void) {
  return <UiEntity uiTransform={{ positionType: 'absolute', position: { top: 10 * scale, right: 10 * scale }, width: 36 * scale, height: 36 * scale, alignItems: 'center', justifyContent: 'center', zIndex: 5 }}
    uiBackground={skin('button-close')} onMouseDown={action}>
    <UiEntity uiTransform={{ width: 18 * scale, height: 18 * scale }} uiBackground={skin('icon-close-128')} />
  </UiEntity>
}
function panel(width: number, height: number, onClose: () => void, children: unknown, popup: unknown = null) {
  const compact = isMobile() || height < 480, w = PANEL_WIDTH * scale, h = PANEL_HEIGHT * scale
  return <UiEntity uiTransform={{ positionType: 'absolute', position: { top: (height - h) / 2, left: (width - w) / 2 }, width: w, height: h, padding: { top: 20 * scale, bottom: 20 * scale, left: 24 * scale, right: 24 * scale }, flexDirection: 'column', zIndex: 300 }} uiBackground={skin(compact ? 'panel-modal-compact' : 'panel-modal')}>
    {closeX(onClose)}
    {children as never}
    {popup ? popupWindow(popup) : null}
  </UiEntity>
}
// An additional window over the inventory (the grid stays behind, dimmed and not clickable), closed with its own X.
function popupWindow(content: unknown) {
  return <UiEntity uiTransform={{ positionType: 'absolute', position: { top: 0, left: 0 }, width: PANEL_WIDTH * scale, height: PANEL_HEIGHT * scale, alignItems: 'center', justifyContent: 'center', zIndex: 20 }} uiBackground={{ color: Color4.create(0, 0, 0, 0.62) }} onMouseDown={() => {}}>
    <UiEntity uiTransform={{ width: 330 * scale, height: 400 * scale, padding: { top: 24 * scale, bottom: 20 * scale, left: 22 * scale, right: 22 * scale }, flexDirection: 'column' }} uiBackground={skin('panel-modal-compact')} onMouseDown={() => {}}>
      {closeX(() => { detail = ''; releaseArmed = '' })}
      {content as never}
    </UiEntity>
  </UiEntity>
}
const title = (value: string) => <Label value={value} fontSize={19 * scale} textAlign="middle-left" color={GOLD} uiTransform={{ width: '55%', height: 30 * scale, flexShrink: 0 }} />

export function renderWorkbench(width: number, height: number, buttonPosition: { bottom: number; right: number }) {
  // Safe area: a margin on every side so Explorer's own controls never cover the window.
  const marginX = Math.max(12, width * 0.05), marginY = Math.max(12, height * 0.09)
  // The inventory is shown up to twice as large as the workbench, always inside the safe area.
  scale = Math.min(inventoryOpen ? 2 : 1, (width - 2 * marginX) / PANEL_WIDTH, (height - 2 * marginY) / PANEL_HEIGHT)
  const player = getPlayer()
  // The Smartwatch works from the moment Pandora hands it over; the workbench waits until the tutorial is over.
  const inTutorial = player.tutorialStage < TUTORIAL_DONE
  if (inTutorial) {
    workbenchOpen = false
    if (!wearsSmartwatch(player.tutorialStage, player.guideMet) || isIntroActive() || getTutorialCinematic().active) { inventoryOpen = false; return null }
  }
  const inventory = normalizeWorkbenchInventory(player.workbench)
  const position = Transform.getOrNull(engine.PlayerEntity)?.position
  const near = nearWorkbench(position)
  // Walking away from the bench closes its menu.
  if (workbenchOpen && !nearWorkbench(position, 9)) workbenchOpen = false
  const parts = totalParts(inventory)
  const send = (action: string) => { void room.send('workbenchRequest', { action }).catch(error => console.error('[Pandora] Workbench request failed:', error)) }
  const buttonSkin: UiAsset = inventoryOpen ? 'button-inventory-active' : 'button-inventory'
  const cluster = <UiEntity uiTransform={{ width: '100%', height: '100%', positionType: 'absolute' }}>
    <UiEntity uiTransform={{ positionType: 'absolute', position: buttonPosition, width: 176, height: 48, flexDirection: 'row', alignItems: 'center', padding: { left: 14, right: 8 } }} uiBackground={skin(buttonSkin)} onMouseDown={() => { if (inventoryOpen) inventoryOpen = false; else openInventory() }}>
      <UiEntity uiTransform={{ width: 30, height: 30, flexShrink: 0, margin: { right: 8 } }} uiBackground={skin('smartwatch-128')} />
      <Label value="SMARTWATCH" fontSize={14} textAlign="middle-left" color={Color4.White()} uiTransform={{ flexGrow: 1, height: '100%' }} />
    </UiEntity>
  </UiEntity>
  const wrap = (content: unknown) => <UiEntity uiTransform={{ width: '100%', height: '100%', positionType: 'absolute' }}>{cluster}{content as never}</UiEntity>

  // ---- Workbench -----------------------------------------------------------------------------------------------------
  const tabs: Tab[] = (['sword', 'axe', 'pickaxe'] as ToolFamily[]).filter(family => toolRecipeDiscovered(family, player)) as Tab[]
  if (cameraDiscovered(player) || inventory.camera) tabs.push('camera')
  if (detectorDiscovered(inventory)) tabs.push('detector')
  if (!tabs.includes(tab) && tabs.length) tab = tabs[0]
  const recipeHeader = (picture: Picture, name: string, effect: string) => <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', alignItems: 'center', margin: { top: 6 * scale } }}>{image(picture, 56)}<UiEntity uiTransform={{ flexDirection: 'column', flexGrow: 1, margin: { left: 8 * scale } }}>{text(name, 15, GOLD, 24)}{text(effect, 12, SUBTLE, 34)}</UiEntity></UiEntity>
  const toolBody = (family: ToolFamily) => {
    const recipe = TOOL_RECIPES[family], owned = ownsImproved(inventory, family)
    const ready = near && !owned && parts >= recipe.parts && player.carried.wood >= recipe.wood && player.carried.stone >= recipe.stone
    return <UiEntity uiTransform={{ width: '100%', flexDirection: 'column', flexShrink: 0 }}>
      {recipeHeader(TOOL_ICON[family][1], recipe.name, recipe.effect)}
      {text(`Cost: ${recipe.parts} parts + ${recipe.wood} wood + ${recipe.stone} stone`, 13)}
      {text(`You carry: ${parts} parts, ${player.carried.wood} wood, ${player.carried.stone} stone`, 12, SUBTLE)}
      {button(owned ? 'OWNED' : `CRAFT ${recipe.name.toUpperCase()}`, () => send(`craft_${family}`), ready)}
      {owned ? text('Choose the version in SMARTWATCH > ITEMS.', 12, SUBTLE) : null}
    </UiEntity>
  }
  const cameraBody = () => {
    const ready = near && !inventory.camera && parts >= CAMERA_RECIPE.parts && player.carried.wood >= CAMERA_RECIPE.wood && player.carried.stone >= CAMERA_RECIPE.stone
    return <UiEntity uiTransform={{ width: '100%', flexDirection: 'column', flexShrink: 0 }}>
      {recipeHeader('camera-128', 'Camera', 'Photograph agents and Zeno for the Library.')}
      {text(`Cost: ${CAMERA_RECIPE.parts} parts + ${CAMERA_RECIPE.wood} wood + ${CAMERA_RECIPE.stone} stone`, 13)}
      {text(`You carry: ${parts} parts, ${player.carried.wood} wood, ${player.carried.stone} stone`, 12, SUBTLE)}
      {button(inventory.camera ? 'OWNED' : 'CRAFT CAMERA', () => send('craft_camera'), ready)}
    </UiEntity>
  }
  const detectorBody = () => {
    const ready = near && inventory.zenoCells >= DETECTOR_RECIPE.cells && parts >= DETECTOR_RECIPE.parts && !inventory.detector
    return <UiEntity uiTransform={{ width: '100%', flexDirection: 'column', flexShrink: 0 }}>
      {recipeHeader('tech-detector-128', 'Tech Detector', 'Finds the closest wild agent.')}
      {text(`Cost: ${DETECTOR_RECIPE.cells} Zeno Cells + ${DETECTOR_RECIPE.parts} parts`, 13)}
      {text(`You carry: ${inventory.zenoCells} cells, ${parts} parts`, 12, SUBTLE)}
      {button(inventory.detector ? 'OWNED' : 'CRAFT TECH DETECTOR', () => send('craft_detector'), ready)}
    </UiEntity>
  }
  if (workbenchOpen) return wrap(panel(width, height, closeWorkbench, <UiEntity uiTransform={{ width: '100%', height: '100%', flexDirection: 'column' }}>
    {title('WORKBENCH')}
    {tabs.length ? <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between', flexShrink: 0 }}>
      {tabs.map(id => tabButton(TAB_LABELS[id], tab === id, () => { tab = id }, `${Math.floor(98 / tabs.length)}%` as `${number}%`))}
    </UiEntity> : text('Defeat an agent to discover your first recipe.', 14)}
    {tabs.length ? (tab === 'detector' ? detectorBody() : tab === 'camera' ? cameraBody() : toolBody(tab)) : null}
    <Label value={getMessage()} fontSize={11 * scale} textWrap="wrap" color={SUBTLE} uiTransform={{ width: '100%', height: 40 * scale, margin: { top: 6 * scale } }} />
  </UiEntity>))

  if (!inventoryOpen) return cluster

  // ---- Inventory ------------------------------------------------------------------------------------------------------
  const close = () => { inventoryOpen = false; guideOpen = false }
  const companions = normalizeCompanions(player.companions)
  const header = <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}>
    {title(guideOpen ? 'GUIDE' : 'SMARTWATCH')}
    <UiEntity uiTransform={{ width: 86 * scale, height: 30 * scale, margin: { left: 30 * scale }, alignItems: 'center', justifyContent: 'center' }} uiBackground={skin(guideOpen ? 'button-secondary-active' : 'button-secondary')} onMouseDown={() => { guideOpen = !guideOpen }}><Label value={guideOpen ? 'BACK' : 'GUIDE'} fontSize={12 * scale} color={Color4.White()} /></UiEntity>
  </UiEntity>
  if (guideOpen) {
    const page = GUIDE[Math.max(0, Math.min(GUIDE.length - 1, guidePage))]
    return wrap(panel(width, height, close, <UiEntity uiTransform={{ width: '100%', height: '100%', flexDirection: 'column' }}>
      {header}
      {section(`${guidePage + 1}/${GUIDE.length} · ${page.title.toUpperCase()}`)}
      <Label value={page.text} fontSize={14 * scale} textWrap="wrap" textAlign="top-left" color={Color4.White()} uiTransform={{ width: '100%', height: 250 * scale, flexShrink: 0 }} />
      <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between', flexShrink: 0 }}>
        {button('PREVIOUS', () => { guidePage = Math.max(0, guidePage - 1) }, guidePage > 0, '48%')}
        {button('NEXT', () => { guidePage = Math.min(GUIDE.length - 1, guidePage + 1) }, guidePage < GUIDE.length - 1, '48%')}
      </UiEntity>
    </UiEntity>))
  }
  const tabRow = <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between', flexShrink: 0 }}>
    {(['items', 'agents', 'library'] as InventoryTab[]).map(id => tabButton(id.toUpperCase(), inventoryTab === id, () => { inventoryTab = id; detail = ''; releaseArmed = '' }, '32%'))}
  </UiEntity>
  const [kind, id] = detail ? [detail.slice(0, detail.indexOf(':')), detail.slice(detail.indexOf(':') + 1)] : ['', '']
  let body: unknown = null
  let popup: unknown = null

  if (inventoryTab === 'items') {
    const materials: [string, Picture, string, number, string][] = [
      ...(Object.keys(PART_NAMES) as PartType[]).map(type => [type, PART_ICON[type] as Picture, PART_NAMES[type], inventory.parts[type], 'Dropped by defeated agents. Used to craft at the workbench.'] as [string, Picture, string, number, string]),
      ['cells', 'zeno-cell-128', 'Zeno Cell', inventory.zenoCells, 'Dropped by Zeno. Only technology items, like the Tech Detector, use them.'],
      ['wood', 'wood-128', 'Wood', player.carried.wood, 'Carried wood: deliver it to an altar or craft with it.'],
      ['stone', 'stone-128', 'Stone', player.carried.stone, 'Carried stone: deliver it to an altar or craft with it.'],
      ['fruit', 'fruit-128', 'Fruit', player.carried.fruit, 'Carried fruit: deliver it to an altar to feed Novaterra.']
    ]
    const gadgetOwned = { camera: inventory.camera, detector: inventory.detector }
    if (kind === 'item') {
      const item = materials.find(entry => entry[0] === id)
      popup = item ? detailView(item[1], item[2], <UiEntity uiTransform={{ width: '100%', flexDirection: 'column' }}>{text(`You have: ${item[3]}`, 15, GOLD)}{text(item[4], 13)}</UiEntity>) : null
    } else if (kind === 'equip' && (id === 'sword' || id === 'axe' || id === 'pickaxe')) {
      const family = id as ToolFamily, owned = ownsImproved(inventory, family), improved = toolVersion(inventory, family) === 'improved', recipe = TOOL_RECIPES[family]
      const equipped = getEquippedTool() === family && !isGadgetActive()
      popup = detailView(TOOL_ICON[family][improved ? 1 : 0], `${improved ? 'Improved ' : ''}${TOOL_NAME[family]}`, <UiEntity uiTransform={{ width: '100%', flexDirection: 'column' }}>
        {text(improved ? recipe.effect : family === 'sword' ? '20 base damage.' : family === 'axe' ? 'Chops trees.' : 'Mines rocks.', 13)}
        {button(equipped ? 'EQUIPPED' : 'EQUIP', () => equipTool(family), !equipped, '100%', equipped)}
        <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between' }}>
          {button('BASIC', () => send(`equip_basic_${family}`), improved, '48%', !improved)}
          {button(owned ? 'IMPROVED' : 'LOCKED', () => send(`equip_improved_${family}`), owned && !improved, '48%', improved)}
        </UiEntity>
        {owned ? null : text(`Craft it at the workbench: ${recipe.parts} parts, ${recipe.wood} wood, ${recipe.stone} stone.`, 12, SUBTLE)}
      </UiEntity>)
    } else if (kind === 'equip' && (id === 'camera' || id === 'detector')) {
      const gadget = id as 'camera' | 'detector', owned = gadgetOwned[gadget], chosen = selectedGadget() === gadget
      popup = detailView(gadget === 'camera' ? 'camera-128' : 'tech-detector-128', gadget === 'camera' ? 'Camera' : 'Tech Detector', <UiEntity uiTransform={{ width: '100%', flexDirection: 'column' }}>
        {text(gadget === 'camera' ? 'Hold it and tap an agent or a Zeno to photograph it for the Library.' : 'Hold it and press E or tap its slot to find the closest wild agent.', 13)}
        {owned ? button(chosen ? 'UNEQUIP' : 'EQUIP', () => { if (chosen) chooseGadget(''); else { chooseGadget(gadget); holdGadget() } }, true, '100%', chosen)
          : text(gadget === 'camera' ? `Not crafted yet. Workbench: ${CAMERA_RECIPE.parts} parts, ${CAMERA_RECIPE.wood} wood, ${CAMERA_RECIPE.stone} stone.` : `Not crafted yet. Workbench: ${DETECTOR_RECIPE.cells} Zeno Cells, ${DETECTOR_RECIPE.parts} parts.`, 12, SUBTLE)}
      </UiEntity>)
    }
    {
      body = <UiEntity uiTransform={{ width: '100%', flexDirection: 'column' }}>
        {section('EQUIPMENT')}
        {grid([
          ...(['sword', 'axe', 'pickaxe'] as ToolFamily[]).map(family => cell(`equip-${family}`, TOOL_ICON[family][toolVersion(inventory, family) === 'improved' ? 1 : 0], TOOL_NAME[family], () => { detail = `equip:${family}` }, { selected: getEquippedTool() === family && !isGadgetActive() })),
          cell('equip-camera', 'camera-128', 'Camera', () => { detail = 'equip:camera' }, { locked: !inventory.camera, selected: selectedGadget() === 'camera' }),
          cell('equip-detector', 'tech-detector-128', 'Detector', () => { detail = 'equip:detector' }, { locked: !inventory.detector, selected: selectedGadget() === 'detector' })
        ])}
        {section(`MATERIALS · ${parts} AGENT PARTS`)}
        {grid(materials.map(([key, picture, name, count]) => cell(`item-${key}`, picture, name.replace('Energy ', '').replace(' Plate', ''), () => { detail = `item:${key}` }, { count, locked: count === 0 })))}
      </UiEntity>
    }
  } else if (inventoryTab === 'agents') {
    const owned = companions.owned, totalStored = owned.reduce((sum, agent) => sum + (companions.stored[agent] ?? 0), 0)
    if (kind === 'agent' && owned.includes(id)) {
      const def = COMPANIONS[id], active = companions.active === id, working = companions.working.includes(id), stored = companions.stored[id] ?? 0, equipped = companions.equipped[id] ?? []
      popup = detailView(agentPicture(id), def.name, <UiEntity uiTransform={{ width: '100%', flexDirection: 'column' }}>
        {text(`${def.description} when it accompanies you. Works: ${def.work}.`, 12)}
        <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between' }}>
          {button(active ? 'WITH YOU' : 'ACCOMPANY ME', () => requestCompanion(active ? 'dismiss' : 'activate', id), true, '48%', active)}
          {button(working ? `WORKING ${stored}/${WORK.cap}` : 'WORK IN VILLAGE', () => requestCompanion(working ? 'rest' : 'work', id), !active, '48%', working)}
        </UiEntity>
        <UiEntity uiTransform={{ width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', margin: { top: 4 * scale }, flexShrink: 0 }}>
          {RUNE_IDS.map(rune => {
            const has = companions.runes.includes(rune), on = equipped.includes(rune)
            return <UiEntity key={rune} uiTransform={{ width: '19%', height: 48 * scale, margin: { bottom: 3 * scale }, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }} uiBackground={skin(on ? 'slot-selected' : has ? 'slot-empty' : 'slot-locked')} onMouseDown={() => { if (has) requestCompanion(on ? 'rune_unequip' : 'rune_equip', id, rune) }}>
              {image(has ? runeIcon(rune) : 'rune-locked-128', 24)}
              <Label value={has ? RUNES[rune].name.replace('Rune of ', '').replace('the ', '') : 'Locked'} fontSize={8 * scale} color={has ? Color4.White() : Color4.Gray()} uiTransform={{ width: '100%', height: 12 * scale }} />
            </UiEntity>
          })}
        </UiEntity>
        {button(releaseArmed === id ? 'TAP AGAIN TO RELEASE' : 'RELEASE AGENT', () => { if (releaseArmed === id) { requestCompanion('release', id); detail = ''; releaseArmed = '' } else releaseArmed = id })}
      </UiEntity>)
    }
    {
      body = <UiEntity uiTransform={{ width: '100%', flexDirection: 'column' }}>
        {section(`YOUR AGENTS ${owned.length}/${MAX_COMPANIONS}`)}
        {grid(Array.from({ length: MAX_COMPANIONS }, (_, slot) => {
          const agent = owned[slot]
          if (!agent) return cell(`empty-${slot}`, 'icon-lock-128', 'Empty', () => {}, { locked: true })
          return cell(`agent-${agent}`, agentPicture(agent), `${COMPANIONS[agent].name}${companions.active === agent ? ' +' : companions.working.includes(agent) ? ' (job)' : ''}`, () => { detail = `agent:${agent}` }, { selected: companions.active === agent })
        }))}
        {owned.length ? null : text('Stand near a wild agent and press HACK to recruit it.', 13)}
        {text(`Village posts ${companions.working.length}/${workPosts(getVillage().level)}. Agents work only while you are online.`, 12, SUBTLE)}
        {button(totalStored ? `COLLECT PRODUCTION (${totalStored}) AT THE VILLAGE` : 'NOTHING TO COLLECT', () => requestCompanion('collect'), totalStored > 0)}
      </UiEntity>
    }
  } else {
    const library = getLibrary(), album = player.achievements ?? []
    const entry = kind === 'lib' ? LIBRARY.find(candidate => candidate.id === id) : undefined
    popup = entry ? detailView(LIBRARY_ICON[entry.id], entry.ready ? entry.name : `${entry.name} (???)`, <UiEntity uiTransform={{ width: '100%', flexDirection: 'column' }}>
      {text(!entry.ready ? 'Nobody has met it yet.' : library[entry.id] ? `Discovered by ${library[entry.id].by}.` : 'Not discovered by the village yet.', 14)}
      {entry.ready ? text(album.includes(entry.id) ? 'You photographed it: achievement unlocked.' : 'Photograph it with the camera to earn your achievement.', 13, album.includes(entry.id) ? Color4.create(0.6, 1, 0.75, 1) : SUBTLE) : null}
    </UiEntity>) : null
    body = <UiEntity uiTransform={{ width: '100%', flexDirection: 'column' }}>
      {section(`DISCOVERED ${Object.keys(library).length}/${LIBRARY.length} · YOUR ALBUM ${album.length}/${LIBRARY.filter(candidate => candidate.ready).length}`)}
      {grid(LIBRARY.map(candidate => cell(`lib-${candidate.id}`, LIBRARY_ICON[candidate.id], candidate.ready ? candidate.name.replace('Zeno ', '') : '???', () => { detail = `lib:${candidate.id}` }, { locked: !library[candidate.id], selected: album.includes(candidate.id) })))}
    </UiEntity>
  }
  return wrap(panel(width, height, close, <UiEntity uiTransform={{ width: '100%', height: '100%', flexDirection: 'column' }}>
    {header}
    {tabRow}
    {body as never}
  </UiEntity>, popup))
}

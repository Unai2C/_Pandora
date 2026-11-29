import ReactEcs, { Label, UiEntity } from '@dcl/sdk/react-ecs'
import { Color4 } from '@dcl/sdk/math'
import type { PlayerProgress, ResourceKind } from './gameState'
import { DETECTOR_RECIPE, PART_NAMES, TOOL_RECIPES, toolVersion } from './shared/workbench'
import type { PartType, ToolFamily, WorkbenchInventory } from './shared/workbench'
import type { UiAsset } from './uiAssets'
import { skin } from './uiSkin'

const ACCENT = Color4.create(0.43, 0.92, 0.89, 1)
const TEXT = Color4.create(0.91, 0.96, 0.96, 1)
const MUTED = Color4.create(0.63, 0.75, 0.78, 1)
const EDGE = Color4.create(0.24, 0.45, 0.49, 1)
const RULE = Color4.create(0.18, 0.31, 0.35, 1)
const INVENTORY_TABS = ['Items', 'Companions', 'Library'] as const
export type InventoryTab = typeof INVENTORY_TABS[number]

const PART_ICONS: Record<PartType, UiAsset> = {
  gear: 'gear', circuit: 'circuit', alloy_plate: 'alloy-plate', crystal: 'energy-crystal', core: 'core'
}
const RESOURCES: Record<ResourceKind, [string, string]> = {
  wood: ['Wood', 'Deliver to Novaterra or use at the workbench.'],
  stone: ['Stone', 'Deliver to Novaterra or use at the workbench.'],
  fruit: ['Fruit', 'Deliver to Novaterra at a village altar.']
}
const TOOLS: Record<ToolFamily, [string, string]> = {
  sword: ['Sword', 'Attack enemies at close range.'],
  axe: ['Axe', 'Harvest wood from trees.'],
  pickaxe: ['Pickaxe', 'Mine stone from rocks.']
}

interface Item {
  icon: UiAsset
  name: string
  category: string
  description: string
  quantity?: number
  footer?: string
  locked?: boolean
}

let selectedIcon: UiAsset = 'zeno-cell'

function inventoryItems(player: PlayerProgress, inventory: WorkbenchInventory): Item[] {
  const resources = (Object.keys(RESOURCES) as ResourceKind[]).map(kind => ({
    icon: kind, name: RESOURCES[kind][0], category: 'RESOURCE',
    quantity: player.carried[kind], description: RESOURCES[kind][1]
  }))
  const tools = (Object.keys(TOOLS) as ToolFamily[]).map(family => {
    const improved = toolVersion(inventory, family) === 'improved'
    return {
      icon: family, name: improved ? TOOL_RECIPES[family].name : TOOLS[family][0],
      category: 'TOOL', description: improved ? TOOL_RECIPES[family].effect : TOOLS[family][1]
    }
  })
  return [
    ...(Object.keys(PART_NAMES) as PartType[]).map(type => ({
      icon: PART_ICONS[type], name: PART_NAMES[type], quantity: inventory.parts[type],
      category: 'AGENT PART', description: 'Use as a crafting component at the workbench.'
    })),
    {
      icon: 'zeno-cell', name: 'Zeno Cell', quantity: inventory.zenoCells, category: 'TECHNOLOGY',
      description: 'Use to craft technology at the workbench.', footer: 'Recipe · ' + DETECTOR_RECIPE.name
    },
    ...resources,
    {
      icon: 'memory-shard', name: 'Memory Shard', quantity: player.coins,
      category: 'RESOURCE', description: 'Deliver to Novaterra at a village altar.'
    },
    ...tools,
    {
      icon: 'tech-detector', name: DETECTOR_RECIPE.name, locked: !inventory.detector, category: 'TECHNOLOGY',
      description: inventory.detector ? 'Use Scan to locate the closest wild agent.' : 'Craft at the workbench.',
      footer: inventory.detector ? undefined : 'Not crafted'
    },
    {
      icon: 'camera', name: 'Camera', category: 'TOOL', description: 'Photograph agents and Zeno to fill your Library.'
    }
  ]
}

function itemImage(item: Item, size: number) {
  const tint = item.locked ? Color4.create(0.56, 0.65, 0.68, 0.78) : Color4.White()
  return <UiEntity uiTransform={{ width: size, height: size, flexShrink: 0 }} uiBackground={skin(item.icon, tint)} />
}

function itemDetail(item: Item, width: number, height: number, lateral: boolean) {
  const compact = !lateral || height < 360 || width < 250
  const padding = compact ? 9 : 22
  const imageSize = lateral
    ? Math.min(width - padding * 2, height - (compact ? 118 : 190), 292)
    : Math.min(height - padding * 2, width * 0.24, 110)
  return <UiEntity uiTransform={{
    width, height, flexShrink: 0, flexDirection: lateral ? 'column' : 'row',
    alignItems: lateral ? 'stretch' : 'center', justifyContent: 'center',
    padding, borderWidth: 1, borderRadius: compact ? 8 : 14, borderColor: EDGE
  }} uiBackground={{ color: Color4.create(0.066, 0.15, 0.19, 1) }}>
    {lateral ? <Label value={item.category} fontSize={compact ? 11 : 14} textAlign="middle-left" color={ACCENT}
      uiTransform={{ width: '100%', height: compact ? 16 : 24, flexShrink: 0 }} /> : null}
    <UiEntity uiTransform={{ alignSelf: 'center', margin: lateral ? { bottom: compact ? 2 : 10 } : { right: 8 } }}>
      {itemImage(item, Math.max(12, imageSize))}
    </UiEntity>
    <UiEntity uiTransform={{ flexDirection: 'column', flexGrow: lateral ? 0 : 1, minWidth: 0 }}>
      <UiEntity uiTransform={{ width: '100%', height: compact ? 28 : 42, flexDirection: 'row', alignItems: 'center' }}>
        <Label value={item.name} fontSize={compact ? 15 : Math.min(28, width / 12)} textAlign="middle-left" color={TEXT}
          uiTransform={{ flexGrow: 1, height: '100%', minWidth: 0 }} />
        {item.quantity !== undefined ? <Label value={'×' + item.quantity} fontSize={compact ? 12 : 17} color={ACCENT}
          uiTransform={{ width: compact ? 50 : 68, height: '100%', flexShrink: 0 }} /> : null}
      </UiEntity>
      {!compact ? <UiEntity uiTransform={{ width: '100%', height: 1, margin: { bottom: 12 } }}
        uiBackground={{ color: RULE }} /> : null}
      <Label value={item.description} fontSize={compact ? 12 : 16} textAlign="top-left" color={MUTED}
        uiTransform={{ width: '100%', height: compact ? 32 : 46 }} />
      {item.footer ? <Label value={item.footer} fontSize={compact ? 11 : 14} textAlign="middle-left" color={ACCENT}
        uiTransform={{ width: '100%', height: compact ? 16 : 22 }} /> : null}
    </UiEntity>
  </UiEntity>
}

function itemMatrix(width: number, height: number, player: PlayerProgress, inventory: WorkbenchInventory) {
  const items = inventoryItems(player, inventory)
  const selected = items.find(item => item.icon === selectedIcon) ?? items[0]
  const lateral = width >= 540 || (width >= 420 && width >= height * 1.5)
  const gap = lateral ? Math.min(26, Math.floor(width * 0.02)) : 8
  const detailWidth = lateral ? Math.floor(width * 0.29) : width
  const detailHeight = lateral ? height : Math.min(148, Math.max(96, Math.floor(height * 0.25)))
  const gridWidth = lateral ? width - gap - detailWidth : width
  const gridHeight = lateral ? height : height - gap - detailHeight
  const columns = lateral ? 5 : 4
  const cellWidth = Math.floor(gridWidth / columns)
  const cellHeight = Math.floor(gridHeight / Math.ceil(items.length / columns))
  const fontSize = Math.min(20, Math.max(10, Math.floor(cellWidth / 8)))
  const nameHeight = Math.ceil(fontSize * (cellWidth < 92 ? 2.15 : 1.3))
  const countHeight = Math.max(12, Math.floor(fontSize * 0.9))
  const imageSize = Math.max(12, Math.min(cellWidth - 6, cellHeight - nameHeight - countHeight - 6, 164))

  return <UiEntity uiTransform={{ width, height, flexDirection: lateral ? 'row' : 'column' }}>
    <UiEntity uiTransform={{
      width: gridWidth, height: gridHeight, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start',
      margin: lateral ? { right: gap } : { bottom: gap }, flexShrink: 0
    }}>
      {items.map(item => {
        const active = item.icon === selected.icon
        return <UiEntity key={item.icon} uiTransform={{
          width: cellWidth, height: cellHeight, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }} onMouseDown={() => { selectedIcon = item.icon }}>
          {active ? <UiEntity uiTransform={{
            positionType: 'absolute', position: { top: 3, left: Math.floor(cellWidth / 2) - 2 },
            width: 4, height: 4, borderRadius: 2
          }} uiBackground={{ color: ACCENT }} /> : null}
          {itemImage(item, imageSize)}
          <Label value={item.name} fontSize={fontSize} color={active ? ACCENT : TEXT}
            uiTransform={{ width: cellWidth - 4, height: nameHeight, flexShrink: 0 }} />
          <Label value={item.quantity !== undefined ? '×' + item.quantity : item.locked ? 'Not crafted' : ''}
            fontSize={Math.max(10, fontSize - 3)} color={MUTED} uiTransform={{ width: '100%', height: countHeight, flexShrink: 0 }} />
        </UiEntity>
      })}
    </UiEntity>
    {itemDetail(selected, detailWidth, detailHeight, lateral)}
  </UiEntity>
}

export function renderInventory(
  width: number, height: number, activeTab: InventoryTab, onTab: (tab: InventoryTab) => void,
  onClose: () => void, player: PlayerProgress, inventory: WorkbenchInventory, secondaryContent?: ReactEcs.JSX.ReactNode
) {
  const panelWidth = Math.min(width - 16, 1460)
  const panelHeight = Math.min(height - 16, 820)
  const wideHeader = panelWidth >= 480
  const padding = panelWidth >= 960 ? 32 : 12
  const headingHeight = wideHeader ? Math.max(44, Math.min(78, Math.floor(panelHeight * 0.17))) : 90
  const bodyWidth = panelWidth - 2 * padding - 2
  const bodyHeight = panelHeight - headingHeight - padding - 12

  return <UiEntity uiTransform={{
    positionType: 'absolute', position: { top: 0, left: 0 }, width, height,
    justifyContent: 'center', alignItems: 'center', pointerFilter: 'block', zIndex: 300
  }} uiBackground={{ color: Color4.create(0.015, 0.035, 0.065, 0.45) }}>
    <UiEntity uiTransform={{
      width: panelWidth, height: panelHeight, alignItems: 'center', flexDirection: 'column',
      borderWidth: 1, borderColor: EDGE, borderRadius: 12
    }} uiBackground={{ color: Color4.create(0.035, 0.078, 0.11, 0.98) }}>
      <UiEntity uiTransform={{
        width: bodyWidth, height: headingHeight, flexDirection: wideHeader ? 'row' : 'column',
        alignItems: wideHeader ? 'center' : 'flex-start', justifyContent: wideHeader ? 'flex-start' : 'center',
        borderWidth: { bottom: 1 }, borderColor: RULE, margin: { bottom: 10 }, flexShrink: 0
      }}>
        <Label value="Inventory" fontSize={panelWidth >= 960 ? 40 : 27} textAlign="middle-left" color={TEXT}
          uiTransform={{ width: wideHeader ? (panelWidth >= 960 ? 210 : 142) : '75%', height: wideHeader ? '100%' : 42, flexShrink: 0 }} />
        <UiEntity uiTransform={{ width: wideHeader ? Math.min(364, bodyWidth - 203) : bodyWidth, height: 44, flexDirection: 'row' }}>
          {INVENTORY_TABS.map(tab => <UiEntity key={tab} uiTransform={{
            width: '33.33%', height: 44, borderWidth: { bottom: activeTab === tab ? 2 : 0 }, borderColor: ACCENT
          }} onMouseDown={() => onTab(tab)}>
            <Label value={tab} fontSize={panelWidth >= 960 ? 17 : 14} color={activeTab === tab ? TEXT : MUTED}
              uiTransform={{ width: '100%', height: '100%' }} />
          </UiEntity>)}
        </UiEntity>
      </UiEntity>
      <UiEntity uiTransform={{
        positionType: 'absolute', position: { top: Math.max(2, Math.floor((Math.min(headingHeight, 52) - 44) / 2)), right: padding },
        width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 1
      }} onMouseDown={onClose}>
        <UiEntity uiTransform={{ width: 24, height: 24 }} uiBackground={skin('icon-close-128', MUTED)} />
      </UiEntity>
      {activeTab === 'Items' ? itemMatrix(bodyWidth, bodyHeight, player, inventory) :
        <UiEntity uiTransform={{ width: Math.min(440, bodyWidth), height: bodyHeight, flexDirection: 'column' }}>
          {secondaryContent}
        </UiEntity>}
    </UiEntity>
  </UiEntity>
}

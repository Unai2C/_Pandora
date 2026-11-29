import ReactEcs, { UiEntity, Label } from '@dcl/sdk/react-ecs'
import { Color4 } from '@dcl/sdk/math'
import { flashAlpha, isCameraOn, isGadgetActive, scanCooldownLeft, selectedGadget } from './cameraState'
import { getPlayer, useDetector } from './gameState'
import { holdGadget } from './equipment'
import { normalizeWorkbenchInventory } from './shared/workbench'
import { skin } from './uiSkin'

// Viewfinder while the camera is on (the v2 overlay stretched over the screen, with a caption) and the white flash of the shutter.
export function renderCameraOverlay(width: number, height: number, mobile: boolean) {
  const flash = flashAlpha(), on = isCameraOn()
  if (!on && flash <= 0) return null
  return <UiEntity uiTransform={{ positionType: 'absolute', position: { left: 0, top: 0 }, width: '100%', height: '100%' }}>
    {on ? <UiEntity uiTransform={{ width: '100%', height: '100%', positionType: 'absolute' }} uiBackground={skin('overlay-viewfinder')}>
      <Label value="CAMERA · tap an agent or a Zeno" fontSize={mobile ? 13 : 16} color={Color4.create(1, 1, 1, 0.9)} uiTransform={{ positionType: 'absolute', position: { left: (width - 360) / 2, top: mobile ? 16 : 46 }, width: 360, height: 28 }} />
    </UiEntity> : null}
    {flash > 0 ? <UiEntity uiTransform={{ positionType: 'absolute', position: { left: 0, top: 0 }, width: '100%', height: '100%' }} uiBackground={skin('overlay-flash', Color4.create(1, 1, 1, flash))} /> : null}
  </UiEntity>
}

// Fourth hotbar slot: the equipped gadget (camera or detector). Tapping it takes it in hand; tapping an active detector scans.
export function renderGadgetSlot(options: { left: number; bottom: number; size: number; height: number; mobile: boolean }) {
  const gadget = selectedGadget(), inventory = normalizeWorkbenchInventory(getPlayer().workbench)
  if (!gadget || getPlayer().tutorialStage < 6 || (gadget === 'camera' ? !inventory.camera : !inventory.detector)) return null
  const active = isGadgetActive(), wait = gadget === 'detector' ? scanCooldownLeft() : 0
  return <UiEntity uiTransform={{ positionType: 'absolute', position: { bottom: options.bottom, left: options.left }, width: options.size, height: options.height, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
    uiBackground={skin(active ? 'slot-selected' : 'slot-empty')} onMouseDown={() => { if (active && gadget === 'detector') useDetector(); else holdGadget() }}>
    <UiEntity uiTransform={{ width: options.size * 0.6, height: options.size * 0.6 }} uiBackground={skin(gadget === 'camera' ? 'camera-128' : 'tech-detector-128')} />
    <Label value={wait > 0 ? `${wait}s` : `${gadget === 'camera' ? 'CAMERA' : 'SCAN'}${active ? ' · E' : ' · 4'}`} fontSize={options.mobile ? 9 : 12} color={Color4.create(1, 0.94, 0.8, 1)} uiTransform={{ width: '100%', height: options.mobile ? 14 : 20 }} />
  </UiEntity>
}

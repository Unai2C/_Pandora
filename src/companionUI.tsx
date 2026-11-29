import ReactEcs, { UiEntity, Label } from '@dcl/sdk/react-ecs'
import { Color4 } from '@dcl/sdk/math'
import { getHack, getPlayer, requestHack } from './gameState'
import { nearestHackable } from './companions'
import { COMPANIONS, MAX_COMPANIONS } from './shared/companions'
import { skin } from './uiSkin'

// Bracelet HACK prompt: appears while a wild agent that can be a companion is in reach; shows the progress of the 4 s hold.
export function renderHack(screenWidth: number, screenHeight: number, mobile: boolean) {
  if (getPlayer().tutorialStage < 6) return null
  const hack = getHack(), width = mobile ? 240 : 300, left = (screenWidth - width) / 2, top = screenHeight * 0.64
  if (hack.active) {
    const name = COMPANIONS[hack.enemyId]?.name.toUpperCase() ?? 'AGENT'
    return <UiEntity uiTransform={{ positionType: 'absolute', position: { top, left }, width, height: mobile ? 74 : 86, padding: { left: 26, right: 26, top: 12, bottom: 12 }, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 200 }} uiBackground={skin('overlay-hack-progress')}>
      <Label value={`HACKING ${name} · ${Math.round(hack.progress * 100)}%`} fontSize={mobile ? 12 : 14} color={Color4.create(0.5, 1, 1, 1)} uiTransform={{ width: '100%', height: mobile ? 22 : 26 }} />
      <UiEntity uiTransform={{ width: '100%', height: 14, margin: { top: 2 }, padding: { left: 3, right: 3, top: 3, bottom: 3 } }} uiBackground={skin('progress-frame')}>
        <UiEntity uiTransform={{ width: `${Math.round(hack.progress * 100)}%`, height: '100%' }} uiBackground={skin('progress-fill-xp')} />
      </UiEntity>
    </UiEntity>
  }
  const target = nearestHackable()
  if (!target) return null
  const full = (getPlayer().companions?.owned.length ?? 0) >= MAX_COMPANIONS
  const ready = hack.cooldownLeft === 0 && !full
  return <UiEntity uiTransform={{ positionType: 'absolute', position: { top, left }, width, height: mobile ? 46 : 52, flexDirection: 'row', alignItems: 'center', padding: { left: 18, right: 12 }, zIndex: 200 }}
    uiBackground={skin(ready ? 'button-hack' : 'button-hack-cooldown')} onMouseDown={() => { if (ready) requestHack(target.id) }}>
    <UiEntity uiTransform={{ width: 28, height: 28, flexShrink: 0, margin: { right: 10 } }} uiBackground={skin('icon-hack-128', ready ? Color4.White() : Color4.create(0.7, 0.7, 0.7, 0.8))} />
    <Label value={ready ? `HACK ${target.name.toUpperCase()}` : full ? `3/3 AGENTS · RELEASE ONE` : `RECHARGING (${hack.cooldownLeft}s)`} fontSize={mobile ? 13 : 15} textAlign="middle-left" color={ready ? Color4.White() : Color4.Gray()} uiTransform={{ flexGrow: 1, height: '100%' }} />
  </UiEntity>
}

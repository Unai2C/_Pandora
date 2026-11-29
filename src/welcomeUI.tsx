import ReactEcs, { UiEntity, Label } from '@dcl/sdk/react-ecs'
import { Color4 } from '@dcl/sdk/math'
import { closeWelcomeBack, getPlayer, getWelcomeBack } from './gameState'
import { playInteractionSound } from './audio'
import { skin } from './uiSkin'

// Welcome back window: what changed in Novaterra and the next personal goal.
export function renderWelcomeBack(width: number, height: number) {
  const text = getWelcomeBack()
  if (!text || getPlayer().tutorialStage < 6) return null
  const w = Math.min(560, width - 40), h = Math.min(300, height - 40)
  return <UiEntity uiTransform={{ positionType: 'absolute', position: { left: (width - w) / 2, top: (height - h) / 2 }, width: w, height: h, padding: 24, flexDirection: 'column', alignItems: 'center', zIndex: 350 }} uiBackground={skin('panel-modal-compact')}>
    <Label value="WELCOME BACK" fontSize={24} color={Color4.create(1, 0.85, 0.55, 1)} uiTransform={{ width: '100%', height: 34 }} />
    <Label value={text} fontSize={16} textWrap="wrap" textAlign="middle-center" color={Color4.White()} uiTransform={{ width: '100%', flexGrow: 1 }} />
    <UiEntity uiTransform={{ width: 180, height: 46, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} uiBackground={skin('button-primary')} onMouseDown={() => { playInteractionSound(); closeWelcomeBack() }}><Label value="CONTINUE" fontSize={16} color={Color4.White()} /></UiEntity>
  </UiEntity>
}

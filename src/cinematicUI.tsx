import ReactEcs, { UiEntity, Label } from '@dcl/sdk/react-ecs'
import { Color4 } from '@dcl/sdk/math'
import { getCinematicOverlay, skipCinematic } from './cinematicDirector'
import { playInteractionSound } from './audio'

// While a keyframed cinematic plays the gameplay HUD is hidden: black bars slide in, the title and a line of caption fade
// in over the lower bar, and SKIP (or E) closes it. `extra` holds test controls that must stay reachable (Reset).
export function renderCinematicOverlay(width: number, height: number, extra?: ReactEcs.JSX.Element | null) {
  const film = getCinematicOverlay(), bar = Math.round(height * .12 * film.bars), captionWidth = Math.min(1000, Math.max(240, width - 360))
  const text = (alpha: number) => Color4.create(1, 1, 1, alpha)
  return <UiEntity uiTransform={{ width: '100%', height: '100%' }}>
    <UiEntity uiTransform={{ positionType: 'absolute', position: { top: 0, left: 0 }, width: '100%', height: bar }} uiBackground={{ color: Color4.Black() }} />
    <UiEntity uiTransform={{ positionType: 'absolute', position: { bottom: 0, left: 0 }, width: '100%', height: bar }} uiBackground={{ color: Color4.Black() }} />
    <UiEntity uiTransform={{ positionType: 'absolute', position: { bottom: 0, left: (width - captionWidth) / 2 }, width: captionWidth, height: Math.max(bar, 1), flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <Label value={film.title} fontSize={24} textAlign="middle-center" color={Color4.create(.6, 1, .9, film.captionAlpha)} uiTransform={{ width: '100%', height: 34 }} />
      <Label value={film.caption} fontSize={18} textAlign="middle-center" color={text(.85 * film.captionAlpha)} uiTransform={{ width: '100%', height: 28 }} />
    </UiEntity>
    {film.canSkip ? <UiEntity uiTransform={{ positionType: 'absolute', position: { bottom: Math.max(8, (bar - 40) / 2), right: 32 }, width: 150, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Color4.create(1, .85, .5, .6 * film.bars) }} uiBackground={{ color: Color4.create(0, 0, 0, .6 * film.bars) }} onMouseDown={() => { playInteractionSound(); skipCinematic() }}>
      <Label value="E · SKIP" fontSize={16} textAlign="middle-center" color={Color4.create(1, .85, .5, film.bars)} uiTransform={{ width: '100%', height: '100%' }} />
    </UiEntity> : null}
    {extra ?? null}
    {renderCinematicFade()}
  </UiEntity>
}
// The dip to black of a cut and of the closing, and the fade back onto the HUD once the explorer has their camera again.
export function renderCinematicFade() {
  const fade = getCinematicOverlay().fade
  return fade > 0 ? <UiEntity uiTransform={{ positionType: 'absolute', position: { top: 0, left: 0 }, width: '100%', height: '100%', zIndex: 1100 }} uiBackground={{ color: Color4.create(0, 0, 0, fade) }} /> : null
}

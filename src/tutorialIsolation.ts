import { AvatarModifierArea, AvatarModifierType, engine, Entity, Transform } from '@dcl/sdk/ecs'
import { Vector3 } from '@dcl/sdk/math'
import { getPlayer as getAvatar } from '@dcl/sdk/players'
import { getPlayer } from './gameState'
import { setOtherToolsHidden } from './avatarTools'
import { TUTORIAL_DONE } from './shared/tutorial'

// While an explorer is in the tutorial they play as if alone: other avatars (and the tools in their hands) are hidden on this
// client only. The server gives them their own resource state and keeps hordes away from them; the HUD hides the community feed.
let area: Entity | undefined

export function setupTutorialIsolation() {
  engine.addSystem(() => {
    const isolated = getPlayer().tutorialStage < TUTORIAL_DONE || getPlayer().training > 0
    setOtherToolsHidden(isolated)
    const me = getAvatar()?.userId?.toLowerCase()
    if (isolated && me && area === undefined) {
      area = engine.addEntity()
      Transform.create(area, { position: Vector3.create(80, 25, 80) })
      AvatarModifierArea.create(area, { area: Vector3.create(180, 100, 180), modifiers: [AvatarModifierType.AMT_HIDE_AVATARS], excludeIds: [me] })
    } else if (!isolated && area !== undefined) {
      engine.removeEntity(area)
      area = undefined
    }
  }, undefined, 'pandora-tutorial-isolation')
}

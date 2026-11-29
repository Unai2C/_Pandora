import { AvatarAnchorPointType, AvatarAttach, engine, Entity, GltfContainer, PlayerIdentityData, Transform, VisibilityComponent } from '@dcl/sdk/ecs'
import { Vector3 } from '@dcl/sdk/math'
import { getPlayer as getAvatar } from '@dcl/sdk/players'
import { getPlayer } from './gameState'
import { whenReady } from './boot'
import { SMARTWATCH_MODEL, wearsSmartwatch } from './shared/props'

// The Smartwatch on every explorer's left wrist. Our own appears when Pandora hands it over; the others always wear it,
// except while we play apart from them (their avatars are hidden then, so their watches are too).
const WRIST = Vector3.create(0, -0.012, 0)
interface Watch { hand: Entity; model: Entity; visible: boolean }
const others = new Map<string, Watch>()
let own: Watch | undefined
let handingOver = false
// While Pandora's hand-over is on screen the watch is still in the air, not yet on the wrist.
export function setSmartwatchHandover(value: boolean) { handingOver = value }

function create(avatarId?: string): Watch {
  const hand = engine.addEntity(), model = engine.addEntity()
  Transform.create(hand)
  AvatarAttach.create(hand, { ...(avatarId ? { avatarId } : {}), anchorPointId: AvatarAnchorPointType.AAPT_LEFT_HAND })
  Transform.create(model, { parent: hand, position: WRIST })
  GltfContainer.create(model, { src: SMARTWATCH_MODEL, visibleMeshesCollisionMask: 0, invisibleMeshesCollisionMask: 0 })
  VisibilityComponent.create(model, { visible: false })
  return { hand, model, visible: false }
}
function show(watch: Watch, visible: boolean) {
  if (watch.visible === visible) return
  watch.visible = visible
  VisibilityComponent.createOrReplace(watch.model, { visible })
}

export function setupSmartwatch() {
  let elapsed = 1
  whenReady(() => engine.addSystem(dt => {
    const player = getPlayer()
    own ??= create()
    show(own, !handingOver && wearsSmartwatch(player.tutorialStage, player.guideMet))
    elapsed += dt
    if (elapsed < 1) return
    elapsed = 0
    const me = getAvatar()?.userId?.toLowerCase()
    const present = new Set<string>()
    for (const [, identity] of engine.getEntitiesWith(PlayerIdentityData)) {
      const address = identity.address.toLowerCase()
      if (!me || address === me) continue
      present.add(address)
      let watch = others.get(address)
      if (!watch) { watch = create(identity.address); others.set(address, watch) }
      show(watch, player.tutorialStage >= 6 && !player.training)
    }
    for (const [address, watch] of [...others]) if (!present.has(address)) { engine.removeEntity(watch.model); engine.removeEntity(watch.hand); others.delete(address) }
  }, undefined, 'pandora-smartwatch'))
}

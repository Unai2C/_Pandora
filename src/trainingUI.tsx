import ReactEcs, { UiEntity, Label } from '@dcl/sdk/react-ecs'
import { Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { engine, Entity, Material, MeshRenderer, Transform } from '@dcl/sdk/ecs'
import { getEnemies, getPlayer } from './gameState'
import { playActionSound } from './audio'
import { PRACTICE_SPECIES, TRAINING, TRAINING_COMPLETE, TRAINING_STEPS } from './shared/training'
import { WORKBENCH_POINT } from './shared/workbench'
import { skin } from './uiSkin'

// Feedback for the training steps: a marker floats over the current target, and finishing a step shows a banner with a sound.
const BANNER_MS = 2800
let banner = '', bannerAt = 0

export function renderTrainingBanner(width: number, height: number) {
  if (!banner || Date.now() - bannerAt > BANNER_MS) return null
  const w = Math.min(460, width - 32)
  return <UiEntity uiTransform={{ positionType: 'absolute', position: { left: (width - w) / 2, top: height * 0.24 }, width: w, height: 70, alignItems: 'center', justifyContent: 'center', zIndex: 340 }} uiBackground={skin('panel-modal-compact')}>
    <Label value={banner} fontSize={22} textAlign="middle-center" color={Color4.create(0.55, 1, 0.75, 1)} uiTransform={{ width: '100%', height: '100%' }} />
  </UiEntity>
}

// Where the current step happens: the private practice target, or the workbench while the camera is being crafted.
function markerPoint() {
  const step = getPlayer().training
  if (step === TRAINING.craft) return { x: WORKBENCH_POINT.x, y: WORKBENCH_POINT.y + 2.5, z: WORKBENCH_POINT.z }
  if (step === TRAINING.salvage || step === TRAINING.photograph || step === TRAINING.hack) {
    const owned = getPlayer().companions?.owned ?? [], species = PRACTICE_SPECIES.find(id => !owned.includes(id))
    const target = getEnemies().find(enemy => enemy.id === species && enemy.health > 0)
    return target && { x: target.position.x, y: target.position.y + 2, z: target.position.z }
  }
  if (step === TRAINING.defend) {
    const target = getEnemies().find(enemy => enemy.id.startsWith('zeno-practice-') && enemy.health > 0)
    return target && { x: target.position.x, y: target.position.y + 3.1, z: target.position.z }
  }
  return undefined
}

export function setupTraining() {
  let marker: Entity | undefined, previous = -1, age = 0
  engine.addSystem(dt => {
    const player = getPlayer(), step = player.training
    // A step counts as completed only when it advances during this session, never on the first snapshot or a skip.
    if (previous > 0 && (step > previous || (step === TRAINING.done && previous === TRAINING.defend))) {
      banner = step === TRAINING.done ? TRAINING_COMPLETE : `STEP COMPLETE · ${previous}/${TRAINING_STEPS}`
      bannerAt = Date.now()
      playActionSound(step === TRAINING.done ? 'levelUp' : 'pickupShard')
    }
    previous = step
    const point = step ? markerPoint() : undefined
    if (!point) {
      if (marker !== undefined) { engine.removeEntity(marker); marker = undefined }
      return
    }
    if (marker === undefined) {
      marker = engine.addEntity()
      Transform.create(marker, {})
      MeshRenderer.setBox(marker)
      Material.setPbrMaterial(marker, { albedoColor: Color4.create(1, 0.82, 0.35, 1), emissiveColor: { r: 1, g: 0.75, b: 0.25 }, emissiveIntensity: 2, castShadows: false })
    }
    age += Math.max(0, dt)
    const transform = Transform.getMutable(marker)
    transform.position = Vector3.create(point.x, point.y + 0.18 * Math.sin(age * 3), point.z)
    transform.rotation = Quaternion.multiply(Quaternion.fromEulerDegrees(0, (age * 90) % 360, 0), Quaternion.fromEulerDegrees(45, 0, 45))
    transform.scale = Vector3.create(0.3, 0.3, 0.3)
  }, undefined, 'pandora-training')
}

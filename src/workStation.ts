import { Animator, Billboard, BillboardMode, engine, Entity, GltfContainer, TextShape, Transform } from '@dcl/sdk/ecs'
import { Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { getPlayer, getWorkers } from './gameState'
import { whenReady } from './boot'
import { COMPANIONS, WORK } from './shared/companions'
import { SENTINELS } from './shared/testEnemy'
import { WORKBENCH_POINT } from './shared/workbench'

// The village work station: every agent that an online explorer sent to work is shown around the workbench, hammering from
// time to time, with its owner and how much it has produced. The workbench model stands in until the station's own arrives.
export const WORK_SPOTS = [{ x: -1.8, z: 0.2 }, { x: 1.8, z: 0.2 }, { x: -1.2, z: -1.5 }, { x: 1.2, z: -1.5 }, { x: -1.2, z: 1.5 }, { x: 1.2, z: 1.5 }]
const HEIGHT = 0.7          // metres: workers are small, like companions
interface Worker { model: Entity; label: Entity; species: string; text: string; busy: number; next: number }
const workers: (Worker | undefined)[] = []

function remove(index: number) {
  const worker = workers[index]
  if (!worker) return
  engine.removeEntity(worker.model); engine.removeEntity(worker.label)
  workers[index] = undefined
}
function create(index: number, species: string): Worker | undefined {
  const config = SENTINELS.find(agent => agent.id === species)
  if (!config) return undefined
  const spot = WORK_SPOTS[index], model = engine.addEntity(), label = engine.addEntity()
  const scale = config.scale * (HEIGHT / config.bodyTop)
  Transform.create(model, {
    position: Vector3.create(WORKBENCH_POINT.x + spot.x, WORKBENCH_POINT.y + HEIGHT, WORKBENCH_POINT.z + spot.z), scale: Vector3.create(scale, scale, scale),
    rotation: Quaternion.fromEulerDegrees(0, Math.atan2(-spot.x, -spot.z) * 180 / Math.PI, 0)
  })
  whenReady(() => {
    if (workers[index]?.model !== model) return
    GltfContainer.create(model, { src: 'assets/scene/modelos/Agentes/' + species + '_anim.glb', visibleMeshesCollisionMask: 0, invisibleMeshesCollisionMask: 0 })
    Animator.create(model, { states: ['Idle', 'Attack'].map(clip => ({ clip, playing: clip === 'Idle', loop: clip === 'Idle', shouldReset: false, speed: 1, weight: 1 })) })
  })
  Transform.create(label, { position: Vector3.create(WORKBENCH_POINT.x + spot.x, WORKBENCH_POINT.y + HEIGHT * 2.1, WORKBENCH_POINT.z + spot.z) })
  TextShape.create(label, { text: '', fontSize: 1.2, textColor: Color4.create(1, 0.9, 0.65, 1), outlineColor: Color4.Black(), outlineWidth: 0.2 })
  Billboard.create(label, { billboardMode: BillboardMode.BM_Y })
  return { model, label, species, text: '', busy: 0, next: 1 + index * 0.7 }
}

export function setupWorkStation() {
  engine.addSystem(dt => {
    // An explorer in the tutorial plays apart: the other explorers' workers are not shown to them.
    const list = getPlayer().tutorialStage < 6 || getPlayer().training > 0 ? [] : getWorkers()
    for (let index = 0; index < WORK_SPOTS.length; index++) {
      const entry = list[index]
      if (!entry || !COMPANIONS[entry.species]) { remove(index); continue }
      if (workers[index] && workers[index]!.species !== entry.species) remove(index)
      const worker = workers[index] ?? (workers[index] = create(index, entry.species))
      if (!worker) continue
      const text = `${COMPANIONS[entry.species].name} · ${entry.owner}\n${COMPANIONS[entry.species].work} ${entry.amount}/${WORK.cap}${entry.amount >= WORK.cap ? ' · full' : ''}`
      if (text !== worker.text) { worker.text = text; TextShape.getMutable(worker.label).text = text }
      if (!Animator.has(worker.model)) continue
      // A strike every few seconds while there is still room in the store; a full worker rests.
      if (worker.busy > 0) { worker.busy -= dt; if (worker.busy <= 0) Animator.playSingleAnimation(worker.model, 'Idle', true) }
      else if (entry.amount < WORK.cap) {
        worker.next -= dt
        if (worker.next <= 0) { worker.next = 3.5; worker.busy = 1.1; Animator.playSingleAnimation(worker.model, 'Attack', true) }
      }
    }
  }, undefined, 'pandora-work-station')
}

import { engine, GltfContainer, GltfContainerLoadingState, LoadingState } from '@dcl/sdk/ecs'

// Two-phase loading. The Explorer waits for what the scene asks for at start, so only the essentials are requested first
// (terrain, central tree, altars, Pandora, workbench, the player's tools). Everything decorative or far away is queued with
// whenReady() and requested after the essentials have arrived (or after BOOT_TIMEOUT), one job per frame.
// Until startBootGate() is called everything is considered ready, so modules can be used on their own.
const BOOT_MIN = 2, BOOT_TIMEOUT = 25
let gated = false, ready = false, clock = 0
const queue: (() => void)[] = []

export function isReady() { return !gated || ready }
export function whenReady(job: () => void) { if (isReady()) job(); else queue.push(job) }

export function startBootGate() {
  gated = true
  engine.addSystem(dt => {
    if (ready) { queue.shift()?.(); return }
    clock += dt
    if (clock < BOOT_MIN) return
    const done: number[] = [LoadingState.FINISHED, LoadingState.FINISHED_WITH_ERROR, LoadingState.NOT_FOUND]
    let pending = 0
    for (const [entity] of engine.getEntitiesWith(GltfContainer)) {
      const state = GltfContainerLoadingState.getOrNull(entity)?.currentState
      if (state === undefined || !done.includes(state)) pending++
    }
    if (pending && clock < BOOT_TIMEOUT) return
    ready = true
    console.log(`[Load] essentials ready after ${clock.toFixed(1)} s (${pending} still pending); loading the rest`)
  }, undefined, 'pandora-boot-gate')
}

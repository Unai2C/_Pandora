import { engine, Entity, GltfContainer, GltfContainerLoadingState, LoadingState } from '@dcl/sdk/ecs'
import { TEST_TOOLS } from './shared/testTools'

// Development aid (only with TEST_TOOLS on): measures how long every GLB takes to load and prints a summary to the console every
// few seconds until everything has settled, grouped by folder, so the slowest assets are known instead of guessed.
// Look for lines starting with [Load] in the Preview console.
interface Record { src: string; t0: number; done?: number; state?: number }
const records = new Map<Entity, Record>()
let clock = 0, sinceScan = 0, sinceReport = 0, reports = 0, announced = false
const group = (src: string) => src.split('/').slice(3, src.includes('pandora-v1') ? 4 : 5).join('/') || src
const FINISHED_STATES = new Set<number>([LoadingState.FINISHED, LoadingState.FINISHED_WITH_ERROR, LoadingState.NOT_FOUND])

export function setupLoadProbe() {
  if (!TEST_TOOLS) return
  engine.addSystem(dt => {
    clock += dt; sinceScan += dt; sinceReport += dt
    if (sinceScan < 0.25) return
    sinceScan = 0
    for (const [entity, gltf] of engine.getEntitiesWith(GltfContainer)) {
      let record = records.get(entity)
      if (!record || record.src !== gltf.src) { record = { src: gltf.src, t0: clock }; records.set(entity, record) }
      const state = GltfContainerLoadingState.getOrNull(entity)?.currentState
      if (state !== undefined && FINISHED_STATES.has(state) && record.done === undefined) { record.done = clock; record.state = state }
    }
    const all = [...records.values()], pending = all.filter(record => record.done === undefined)
    if (!pending.length && all.length && !announced) { announced = true; console.log(`[Load] ALL ${all.length} models loaded ${clock.toFixed(1)} s after the scene started`) }
    if (pending.length) announced = false
    if (sinceReport < 5 || reports > 24) return
    sinceReport = 0; reports++
    const groups = new Map<string, { n: number; pending: number; time: number }>()
    for (const record of all) {
      const g = groups.get(group(record.src)) ?? { n: 0, pending: 0, time: 0 }
      g.n++; if (record.done === undefined) g.pending++; else g.time += record.done - record.t0
      groups.set(group(record.src), g)
    }
    const top = [...groups.entries()].sort((a, b) => b[1].time + b[1].pending - (a[1].time + a[1].pending)).slice(0, 8).map(([name, g]) => `${name}: ${g.n} (${g.pending} pending, ${g.time.toFixed(0)} s total)`).join(' | ')
    const slow = all.filter(record => record.done !== undefined).sort((a, b) => (b.done! - b.t0) - (a.done! - a.t0)).slice(0, 5).map(record => `${record.src.split('/').pop()} ${(record.done! - record.t0).toFixed(1)}s`).join(', ')
    console.log(`[Load] t=${clock.toFixed(0)}s models ${all.length - pending.length}/${all.length} loaded. By folder: ${top}. Slowest: ${slow}`)
  }, undefined, 'pandora-load-probe')
}

import { LIBRARY } from './library'
import { RUNES, RUNE_IDS } from './companions'

// Acting together: striking a target another explorer is fighting hits harder, and defending the tree with others pays more.
export const ALLY = { windowMs: 4000, damage: 0.15, defenceXpPerAlly: 20, defenceXpMaxAllies: 3 } as const
export const defenceBonusXp = (defenders: number) => ALLY.defenceXpPerAlly * Math.max(0, Math.min(ALLY.defenceXpMaxAllies, defenders - 1))

// Welcome back: what changed since the last visit and the next personal goal. Shown when the explorer returns after a while.
export const RETURN_AFTER_MS = 30 * 60 * 1000
export interface Visit { level: number; library: number; at: number }
export function nextGoal(player: { camera: boolean; companions: number; runes: string[]; album: string[] }, villageLevel: number) {
  if (!player.camera) return 'Craft the Camera at the workbench.'
  if (!player.companions) return 'Hack your first agent.'
  const unseen = LIBRARY.find(entry => entry.ready && !player.album.includes(entry.id))
  if (unseen) return `Photograph ${unseen.name} for your album.`
  const missing = RUNE_IDS.find(id => !player.runes.includes(id))
  if (missing) return `${RUNES[missing].name}: ${RUNES[missing].earn}.`
  return `Help Novaterra reach level ${villageLevel + 1}.`
}
export function returnSummary(visit: Visit, now: { level: number; library: number }, request: { wood: number; stone: number; fruit: number }, goal: string) {
  const change = now.level > visit.level ? `Novaterra grew from level ${visit.level} to ${now.level}.` : now.level < visit.level ? `Novaterra fell from level ${visit.level} to ${now.level} while the Zeno attacked.` : `Novaterra is still at level ${now.level}.`
  const found = now.library - visit.library
  const focus = (['wood', 'stone', 'fruit'] as const).reduce((best, kind) => (request[kind] > request[best] ? kind : best), 'wood' as 'wood' | 'stone' | 'fruit')
  return [change, found > 0 ? `The Library gained ${found} new ${found === 1 ? 'entry' : 'entries'}.` : '', `The village now needs ${focus} most.`, `Your next goal: ${goal}`].filter(Boolean).join(' ')
}

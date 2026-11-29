import { CAMERA_RECIPE } from './workbench'

// The second half of onboarding, after the first delivery: one new action at a time, played apart from the village. The step
// is stored in the profile (0 = nothing pending, so explorers who finished the tutorial earlier are not sent back).
export const TRAINING = { done: 0, salvage: 1, craft: 2, photograph: 3, hack: 4, companion: 5, defend: 6 } as const
export const TRAINING_STEPS = 6
// The practice agent is a private copy of one of these species (the first the explorer does not own): other explorers never
// see it, fight it or take it. Its photograph also counts for the Library.
export const PRACTICE_SPECIES = ['Ember_Golem_Orb', 'Void_Sentinel', 'Rose_Quartz_Arcana'] as const
export const PRACTICE_POINT = { x: 94, z: 96, hover: 1.2 } as const
export const PRACTICE = { agentHealth: 40, parts: CAMERA_RECIPE.parts, respawnMs: 4000, zenoHealth: 30, zenoDamage: 3, zenoDistance: 12, reward: 30 } as const

const STEPS: Record<number, { title: string; action: string }> = {
  1: { title: 'RECOVER PARTS', action: 'Defeat your practice agent with the sword and pick up the parts it drops.' },
  2: { title: 'CRAFT A CAMERA', action: 'Go to the workbench beside the east altar and craft the Camera.' },
  3: { title: 'PHOTOGRAPH AN AGENT', action: 'Equip the Camera in your SMARTWATCH, select slot 4 and photograph your practice agent.' },
  4: { title: 'HACK AN AGENT', action: 'Stand near your practice agent, press HACK and stay close until it finishes.' },
  5: { title: 'EQUIP YOUR COMPANION', action: 'In SMARTWATCH > AGENTS choose ACCOMPANY ME and equip your Rune of Might on it.' },
  6: { title: 'DEFEND THE VILLAGE', action: 'A training Zeno is coming for you. Defeat it with the sword.' }
}
export function trainingInstruction(step: number) { return STEPS[step] }
export const TRAINING_COMPLETE = 'Training complete! You are ready to defend Novaterra.'

// Shared requests past the authored table: the effort budget stays at its maximum and only the mix of resources rotates, so
// the village can keep levelling up (there is no level cap) without ever asking for more work.
export const ROTATIONS: [number, number, number][] = [[0.45, 0.29, 0.26], [0.29, 0.45, 0.26], [0.29, 0.26, 0.45], [0.37, 0.37, 0.26]]
export function rotatedRequest(level: number, authoredLevels: number, last: { wood: number; stone: number; fruit: number }) {
  const budget = last.wood + last.stone + last.fruit
  const [wood, stone, fruit] = ROTATIONS[Math.max(0, level - authoredLevels - 1) % ROTATIONS.length]
  const round = (share: number) => Math.round((budget * share) / 5) * 5
  return { wood: round(wood), stone: round(stone), fruit: round(fruit) }
}

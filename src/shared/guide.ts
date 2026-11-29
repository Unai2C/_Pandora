import { CAMERA_RECIPE, DETECTOR_RECIPE, DETECTOR_RANGE, PART_LIFETIME_MS, TOOL_RECIPES } from './workbench'
import { HACK, MAX_COMPANIONS, WORK } from './companions'
import { HORDE } from './horde'
import { PHOTO_RANGE } from './library'

// The explorer's guide, always available from the inventory. Numbers come from the rules so the text cannot drift from them.
export interface GuidePage { title: string; text: string }
const cost = (family: 'sword' | 'axe' | 'pickaxe') => `${TOOL_RECIPES[family].parts} parts, ${TOOL_RECIPES[family].wood} wood, ${TOOL_RECIPES[family].stone} stone`
export const GUIDE: GuidePage[] = [
  { title: 'Your Smartwatch', text: 'Pandora gave you the Smartwatch on your wrist. Open it with the SMARTWATCH button: ITEMS shows your resources, parts and equipment, AGENTS your companions, LIBRARY the village album, and GUIDE these pages.' },
  { title: 'Gather and deliver', text: 'Chop trees (2), mine rocks (3) and pick fruit. Take what you carry to one of the four altars around the tree: it goes to Novaterra and the village grows. You keep your tools and your experience.' },
  { title: 'Fight and collect', text: `Defeat agents with the sword (1). Their memory shard and parts fall to the ground, only for you. Walk over them or tap them within ${PART_LIFETIME_MS / 1000} seconds or they vanish.` },
  { title: 'Capture agents', text: `Stand within ${HACK.range} metres of a wild agent and press HACK. Stay close for ${HACK.durationMs / 1000} seconds without being hit. You can keep ${MAX_COMPANIONS} agents; release one to capture another.` },
  { title: 'Your agents', text: `In SMARTWATCH > AGENTS choose to let an agent accompany you (small passive bonus) or send it to work in the village, making wood or stone while you are online, up to ${WORK.cap} units. Collect it at the village. Runes are rewards you can equip on them.` },
  { title: 'Runes', text: 'Ten runes. Three are rewards (hack your first agent, defeat 10 enemies, deliver 50 resources); seven are hidden around the map and you pick them up by walking to them. An agent carries up to three, and they work while it accompanies you.' },
  { title: 'The workbench', text: `The workbench is beside the east altar. Craft the improved sword (${cost('sword')}), axe (${cost('axe')}) and pickaxe (${cost('pickaxe')}). Later you can build the Camera (${CAMERA_RECIPE.parts} parts, ${CAMERA_RECIPE.wood} wood, ${CAMERA_RECIPE.stone} stone) and the Tech Detector (${DETECTOR_RECIPE.cells} Zeno Cells, ${DETECTOR_RECIPE.parts} parts).` },
  { title: 'Equipment', text: 'SMARTWATCH > ITEMS > EQUIPMENT: choose the basic or improved version of each tool and equip the camera or the detector. The equipped gadget sits in the fourth slot (key 4).' },
  { title: 'Camera and Library', text: `Hold the camera and tap an agent or a Zeno within ${PHOTO_RANGE} metres (or press E). The first photo completes the village Library entry; each explorer also earns a personal achievement.` },
  { title: 'Tech Detector', text: `Hold the detector and press E or tap its slot: it marks the closest wild agent within ${DETECTOR_RANGE} metres for a few seconds.` },
  { title: 'Zeno hordes', text: `Every ${HORDE.intervalMs / 60000} minutes Zeno may land, with a ${HORDE.warningMs / 1000} second warning. Stop them before they break the tree: if it breaks the village loses a level. Zeno drop Zeno Cells; everyone who helps earns their own reward.` }
]

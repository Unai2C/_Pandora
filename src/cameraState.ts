// Equippable gadgets (camera and Tech Detector). The player picks one in INVENTORY; it sits in the fourth hotbar slot and is
// "in hand" while active. With the camera active a click or E photographs; with the detector active E (or tapping its slot)
// scans. Choosing a tool (1-3) puts the gadget away. No image is ever created or stored.
export type Gadget = '' | 'camera' | 'detector'
let gadget: Gadget = ''
let active = false
let flashAt = 0
let scanReadyAt = 0
const FLASH_SECONDS = 0.3
export function selectedGadget(): Gadget { return gadget }
export function isGadgetActive() { return active && gadget !== '' }
export function chooseGadget(next: Gadget) { gadget = next; active = next !== '' }
export function activateGadget() { if (gadget) active = true }
export function isCameraOn() { return active && gadget === 'camera' }
export function isDetectorOn() { return active && gadget === 'detector' }
export function setCameraOn(value: boolean) { if (value) chooseGadget('camera'); else active = false }
export function scanCooldownLeft() { return Math.max(0, Math.ceil((scanReadyAt - Date.now()) / 1000)) }
export function markScan(milliseconds: number) { scanReadyAt = Date.now() + milliseconds }
export function triggerFlash() { flashAt = Date.now() }
// 1 at the instant of the shutter, fading to 0.
export function flashAlpha() { return Math.max(0, 1 - (Date.now() - flashAt) / (FLASH_SECONDS * 1000)) }

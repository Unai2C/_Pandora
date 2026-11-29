// Props delivered as Meshy models and prepared by scripts/export-prop.py (which fixes their orientation).
export const CAMERA_MODEL = 'assets/scene/modelos/props/Camera.glb'
export const SMARTWATCH_MODEL = 'assets/scene/modelos/props/Smartwatch.glb'
export const PORTAL_MODEL = 'assets/scene/modelos/props/Zeno_Portal.glb'
// The Zeno portal (2 m model, about 6 m tall in the scene). It opens with the warning, the Zeno step out one after another
// and it closes shortly after the last one.
export const PORTAL = { scale: 3, openMs: 2000, staggerMs: 900, lingerMs: 3500, emergeMs: 1200, front: 1.6 } as const
// The explorer wears the Smartwatch from the moment Pandora hands it over, at the first meeting.
export function wearsSmartwatch(tutorialStage: number, guideMet: boolean) { return tutorialStage > 1 || (tutorialStage === 1 && guideMet) }

import { setupSceneBoundary } from './sceneBoundary'
import { setupTutorialCinematics } from './tutorialCinematics'
import { setupCinematicDirector } from './cinematicDirector'
import { setupHordeCinematic } from './hordeCinematic'
import { setupAnimatedEffects } from './animatedEffects'
import { setupTutorialIntro } from './tutorial'
import { setupAvatarTools } from './avatarTools'
import { setupToolHold } from './punchAnimation'
import { engine } from '@dcl/sdk/ecs'
import { isServer } from '~system/EngineApi'
import { setupPandoraServer } from './server/pandoraServer'
import { setupPandoraWorld } from './world'
import { setupPandoraUI } from './ui'
import { connectPandora } from './gameState'
import { setupPandoraAudio } from './audio'
import { setupImpactEffects } from './impactEffects'
import { setupPlayerDeath } from './playerDeath'
import { setupLoadProbe } from './loadProbe'
import { setupRunePickups } from './runePickups'
import { startBootGate } from './boot'
import { setupTutorialIsolation } from './tutorialIsolation'
import { setupPartDrops } from './partDrops'
import { setupWorkStation } from './workStation'
import { setupTraining } from './trainingUI'
import { setupZenoPortal } from './zenoPortal'
import { setupSmartwatch } from './smartwatch'
import { setupZenoEnemies } from './zenoEnemy'
import { setupDetectorMarker } from './detectorMarker'
import { setupCompanionFollower } from './companions'
import { setupVillageMilestoneInput } from './villageMilestone'
import { detectPlatform } from './platform'

export async function main() {
  // The SDK's synchronous helper defaults to false until the runtime answers.
  if ((await isServer({})).isServer) {
    setupPandoraServer()
    return
  }
  detectPlatform()
  connectPandora()
  setupPandoraAudio()
  startBootGate()
  setupPandoraWorld()
  setupAnimatedEffects()
  setupAvatarTools()
  setupToolHold()
  setupImpactEffects()
  setupPlayerDeath()
  setupLoadProbe()
  setupRunePickups()
  setupTutorialIsolation()
  setupPartDrops()
  setupWorkStation()
  setupTraining()
  setupZenoPortal()
  setupSmartwatch()
  setupZenoEnemies()
  setupDetectorMarker()
  setupCompanionFollower()
  setupVillageMilestoneInput()
  setupTutorialIntro()
  setupTutorialCinematics()
  setupCinematicDirector()
  setupHordeCinematic()
  setupPandoraUI()
  setupSceneBoundary()
  engine.addSystem(() => {})
}

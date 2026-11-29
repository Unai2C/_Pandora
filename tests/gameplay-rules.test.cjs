const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function harness(saved = {}, testTools = true) {
  const address = '0xtest'
  const sends = [], villageSaves = []
  const position = { x: 79.65, y: 2, z: 77.01 }
  const storage = new Map([[address + ':pandora_profile_v1', { tutorialStage: 5, ...saved }]])
  const identities=[[1,{address}]]
  const systems = []
  const handlers = new Map()
  let now = 10000
  const cache = new Map()
  const room = { send: async (type, data, options) => sends.push({ type, data, to: options?.to?.[0] }), onMessage(type, fn) { handlers.set(type, fn) } }
  function load(file) {
    file = path.resolve(file)
    if (cache.has(file)) return cache.get(file)
    const exports = {}
    cache.set(file, exports)
    const source = fs.readFileSync(file, 'utf8')
    const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
    const requireMock = name => {
      if (name === '@dcl/sdk/server') return { Storage: { player: { get: async (key, field) => storage.get(key + ':' + field), set: async (key, field, data) => storage.set(key + ':' + field, JSON.parse(JSON.stringify(data))) }, get: async () => undefined, set: async (_key,data) => villageSaves.push(JSON.parse(JSON.stringify(data))) } }
      if (name === '@dcl/sdk/ecs') return { AvatarBase: { getOrNull: entity => entity === 1 ? { name: 'Unai' } : null }, PlayerIdentityData: {}, Transform: { getOrNull: () => ({ position }), getMutable: () => ({ position }) }, engine: { getEntitiesWith: () => identities, addSystem: fn => systems.push(fn) } }
      if (name.endsWith('pandoraMessages')) return { room }
      if (name.endsWith('sentinelAI')) return { updatePatrol: () => null }
      // The testing controls are on in these tests; the published scene ships with them off (see the last test).
      if (name.endsWith('testTools')) return { TEST_TOOLS: testTools }
      return load(path.resolve(path.dirname(file), name + '.ts'))
    }
    const suffix = file.endsWith('pandoraServer.ts') ? '\nexports.rules = { updateHorde, horde, livingZeno, loadProfile, applyEnemyDamage, revivePlayer, rewardEnemyDefeat, handleMenuAction, handleSkillUse, handleAttack, getTestEnemies: () => enemies, attributes, equippedRank, progressVillage, targetsForLevel, getVillage: () => village, startTraining };' : ''
    vm.runInNewContext(code + suffix, { exports, require: requireMock, console, Date: class extends Date { static now() { return now } } }, { filename: file })
    return exports
  }
  return { address, sends, villageSaves, position, systems, load, handlers, savedProfile: () => storage.get(address + ":pandora_profile_v1"), addPlayer: address=>identities.push([identities.length+1,{address}]), removePlayer: address=>{const index=identities.findIndex(([,p])=>p.address===address);if(index>=0)identities.splice(index,1)}, tick: ms => { now += ms; systems.forEach(fn => fn(ms / 1000)) } }
}

test('legacy loadouts migrate to three unique learned skills; modern slots retain gaps', () => {
  const { load } = harness()
  const rules = load('src/shared/progression.ts')
  const result = rules.migrateSkillLoadout({ activeSkills: ['boost', '', 'boost', 'ascension'], passiveSkills: ['damage-reduction', 'aura-regeneration'], learned: { boost: 1, ascension: 1, 'damage-reduction': 1, 'aura-regeneration': 1 } })
  assert.deepEqual(Array.from(result), ['boost', 'ascension', 'damage-reduction'])
  assert.deepEqual(Array.from(rules.normalizeSkillLoadout(['', 'boost', 'boost', 'ascension'], { boost: 1, ascension: 1 })), ['', 'boost', ''])
})

test('tree dependencies are real and every node can be reached', () => {
  const rules = harness().load('src/shared/progression.ts')
  const learned = {}
  for (const branch of rules.SKILL_PATHS) {
    assert.equal(rules.canLearnSkill(branch.nodes[0], learned), true)
    assert.equal(rules.canLearnSkill(branch.nodes[1], learned), false)
    for (const id of branch.nodes) {
      assert.equal(rules.canLearnSkill(id, learned), true)
      learned[id] = 1
    }
  }
  assert.equal(Object.keys(learned).length, rules.SKILLS.length)
  assert.equal(rules.canLearnSkill('unknown', learned), false)
})

test('health recovers only near the tree; aura recovers everywhere and caps correctly', () => {
  const rules = harness().load('src/shared/recovery.ts')
  const outside = rules.recoverVitals(40, 10, 100, 100, 0.5, false, false, 0, 0)
  assert.equal(outside.health, 40)
  assert.equal(outside.aura, 12.5)
  assert.ok(Math.abs(rules.recoverVitals(40,10,100,100,.5,true,false,0,0).health-(100-60*Math.exp(-.65*.5)))<1e-9)
  assert.equal(rules.recoverVitals(40, 10, 100, 100, 0.5, false, true, 0, 0).aura, 11)
  assert.equal(rules.recoverVitals(99, 99, 100, 100, 0.5, true, false, 3, 3).health, 100)
  assert.equal(rules.nearHealingTree({ x: 79.65, y: 2, z: 77.01 }), true)
  assert.equal(rules.nearHealingTree({ x: 79.65, y: 30, z: 77.01 }), false)
  assert.equal(rules.nearHealingTree(null), false)
})

test('retired skill attributes remain disabled while level bonuses use a separate rule', () => {
  const rules = harness().load('src/server/pandoraServer.ts').rules
  const profile = { xp: 999999, learned: { 'damage-reduction': 3 }, equippedSkills: ['damage-reduction'] }
  assert.deepEqual(JSON.parse(JSON.stringify(rules.attributes(profile))), { strength: 1, resilience: 1, intelligence: 1 })
  assert.equal(rules.equippedRank(profile, 'damage-reduction'), 0)
})

test('delivery transfers all resources and fractional coins once, including coin-only delivery', async () => {
  for (const resources of [{ wood: 5, stone: 2, fruit: 3 }, { wood: 0, stone: 0, fruit: 0 }]) {
    const h = harness({ ...resources, coins: 12.5 })
    const server = h.load('src/server/pandoraServer.ts')
    server.setupPandoraServer()
    const profile = await server.rules.loadProfile(h.address)
    const deliver = () => h.handlers.get('deliverRequest')({}, { from: h.address })
    Object.assign(h.position, { x: 86, z: 88 })
    await deliver()
    assert.equal(profile.coins, 0)
    assert.equal(profile.wood + profile.stone + profile.fruit, 0)
    let snapshot = h.sends.filter(s => s.type === 'villageSnapshot').at(-1).data
    assert.equal(snapshot.coins, 12.5)
    assert.equal(snapshot.wood, resources.wood)
    await deliver()
    snapshot = h.sends.filter(s => s.type === 'villageSnapshot').at(-1).data
    assert.equal(snapshot.coins, 12.5)
  }
})

test('retired menu and manual skill requests cannot change saved progression or spend aura', async () => {
  const h = harness({ coins: 150, xp: 100, skillPoints: 20, learned: { boost: 1 }, equippedSkills: ['boost', '', ''], health: 40, aura: 90 })
  const server = h.load('src/server/pandoraServer.ts').rules
  const profile = await server.loadProfile(h.address)
  const before = JSON.stringify(profile)
  for (const action of ['learn', 'equip-skill', 'unequip-skill', 'reset-board', 'use-health', 'use-aura']) await server.handleMenuAction({ action, value: 'boost', slot: 0 }, h.address)
  await server.handleSkillUse({ skillId: 'boost', enemyId: '' }, h.address)
  assert.equal(JSON.stringify(profile), before)
})

test('server recovery tick respects the actual tree position', async () => {
  const h = harness({ health: 40, aura: 10 })
  const server = h.load('src/server/pandoraServer.ts')
  server.setupPandoraServer()
  const profile = await server.rules.loadProfile(h.address)
  const flush = () => new Promise(resolve => setImmediate(resolve))
  h.position.x = 110
  h.tick(250); await flush()
  h.tick(250); await flush()
  assert.equal(profile.health, 40)
  assert.ok(profile.aura > 10)
  h.position.x = 79.65
  h.tick(250); await flush()
  assert.ok(profile.health > 40)
})

 test('coins are required and spent along with other village materials', async () => {
  const rules = harness().load('src/server/pandoraServer.ts').rules
  const village = rules.getVillage()
  const target = rules.targetsForLevel(1)
  assert.equal(target.coins, 3)
  Object.assign(village, { wood: target.wood, stone: target.stone, fruit: target.fruit, coins: 2 })
  await rules.progressVillage()
  assert.equal(village.level, 1)
  village.coins = 8
  await rules.progressVillage()
  assert.equal(village.level, 2)
  assert.equal(village.coins, 0)
  assert.equal(rules.targetsForLevel(2).coins, 4)
 })

test('server applies tool damage and preserves the previous cooldown when switching tools', async () => {
 const h = harness(), rules = h.load('src/server/pandoraServer.ts').rules
 const enemy = rules.getTestEnemies().values().next().value
 Object.assign(h.position, enemy.position)
 enemy.health = 100; enemy.maxHealth = 100
 await rules.handleAttack({ enemyId: enemy.id, tool: 'pickaxe' }, h.address)
 assert.equal(enemy.health, 86)
 h.tick(1500)
 await rules.handleAttack({ enemyId: enemy.id, tool: 'sword' }, h.address)
 assert.equal(enemy.health, 86)
 h.tick(700)
 await rules.handleAttack({ enemyId: enemy.id, tool: 'sword' }, h.address)
 assert.equal(enemy.health, 66)
 h.tick(1300)
 await rules.handleAttack({ enemyId: enemy.id, tool: 'axe' }, h.address)
 assert.equal(enemy.health, 58)
 const profile=await rules.loadProfile(h.address)
 profile.workbench.improvedSword=true;profile.workbench.swordVersion='improved'
 h.tick(1500)
 await rules.handleAttack({enemyId:enemy.id,tool:'sword'},h.address)
 assert.equal(enemy.health,30)
 profile.workbench.swordVersion='basic';h.tick(1500)
 await rules.handleAttack({enemyId:enemy.id,tool:'sword'},h.address)
 assert.equal(enemy.health,10)
 h.tick(1500)
 await rules.handleAttack({ enemyId: enemy.id, tool: 'invalid' }, h.address)
 assert.equal(enemy.health, 10)
})

test('defeated agents wait thirty seconds, respawn elsewhere and cannot attack while appearing', () => {
 const h = harness(), server = h.load('src/server/pandoraServer.ts')
 server.setupPandoraServer()
 const enemies = server.rules.getTestEnemies()
 assert.equal(enemies.size,17)
 assert.equal([...enemies.values()].some(e => /inferno|Sentinel_Core/i.test(e.id)),false)
 const enemy = enemies.values().next().value, previous = {...enemy.position}
 enemy.health=0; enemy.respawnAt=40000
 h.tick(29999); assert.equal(enemy.health,0)
 h.tick(1); assert.equal(enemy.health,60)
 assert.ok(Math.hypot(enemy.position.x-previous.x,enemy.position.z-previous.z)>10)
 assert.equal(enemy.appearUntil,40900)
 assert.equal(enemy.telegraph,null)
})

test('ranged and melee agents have distinct engagement ranges and respect safe zone and dodging', () => {
 const rules = harness().load('src/shared/testEnemy.ts')
 assert.equal(rules.SENTINELS.filter(e => e.combatStyle === 'ranged').length,8)
 assert.equal(rules.SENTINELS.filter(e => e.combatStyle === 'melee').length,9)
 const origin = { x:60,y:2.9,z:62 }, player = { x:65,y:2,z:62 }
 assert.equal(rules.agentAttackHits(player,origin,player,6),true)
 assert.equal(rules.agentAttackHits(player,origin,player,2.2),false)
 assert.equal(rules.agentAttackHits({x:69,y:2,z:62},origin,player,6),false)
 assert.equal(rules.agentAttackHits({x:80,y:2,z:82}, {x:78,y:2.9,z:82}, {x:80,z:82},6),false)
 assert.equal(rules.agentAttackHits({x:65,y:20,z:62},origin,player,6),false)
})

test('V1 contributors each get one shard drop and one or two part drops, without duplicate defeat rewards', async () => {
 const h = harness({ coins: 0, defeated: 9 }), rules = h.load('src/server/pandoraServer.ts').rules
 const profile = await rules.loadProfile(h.address), ally = await rules.loadProfile('0xally')
 const enemy = rules.getTestEnemies().values().next().value
 enemy.participants = { [h.address]: 10000, '0xally': 10000 }
 await rules.rewardEnemyDefeat(enemy,10000,h.address)
 assert.equal(profile.coins,0); assert.equal(ally.coins,0)
 assert.equal(profile.workbench.parts.circuit+profile.workbench.parts.gear,0)
 assert.equal(profile.defeated,10)
 await rules.rewardEnemyDefeat(enemy,10000,h.address)
 assert.equal(profile.defeated,10)
 const drops=h.sends.filter(s=>s.type==='partDropped'), mine=drops.filter(d=>d.to?.includes(h.address)||d.options?.to?.includes(h.address))
 const shards=drops.filter(d=>d.data.part==='shard'), parts=drops.filter(d=>d.data.part!=='shard')
 assert.equal(shards.length,2); assert.ok(parts.length>=2&&parts.length<=4)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /memory shard and/.test(s.data.text)))
 const wb=h.load('src/shared/workbench.ts'); assert.equal(wb.partDropCount(0.1),2); assert.equal(wb.partDropCount(0.9),1)
 void mine
})

test('V1 drops are claimed once, only by their owner and in range; unclaimed drops are lost', async () => {
 const h = harness({ coins: 0, defeated: 9 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const profile = await server.rules.loadProfile(h.address), claim = h.handlers.get('claimPartRequest')
 const enemy = server.rules.getTestEnemies().values().next().value
 enemy.participants = { [h.address]: 10000 }
 await server.rules.rewardEnemyDefeat(enemy, 10000, h.address)
 const dropsOf = () => h.sends.filter(s => s.type === 'partDropped').map(s => s.data)
 const first = dropsOf(), shard = first.find(d => d.part === 'shard'), part = first.find(d => d.part !== 'shard')
 const total = () => profile.coins + Object.values(profile.workbench.parts).reduce((a, b) => a + b, 0)
 assert.ok(shard && part); assert.equal(total(), 0)
 Object.assign(h.position, { x: part.x + 40, y: part.y, z: part.z })
 await claim({ id: part.id }, { from: h.address }); assert.equal(total(), 0)
 Object.assign(h.position, { x: part.x, y: part.y, z: part.z })
 await claim({ id: part.id }, { from: '0xstranger' }); assert.equal(total(), 0)
 await Promise.all([claim({ id: part.id }, { from: h.address }), claim({ id: part.id }, { from: h.address })])
 assert.equal(total(), 1); assert.equal(h.sends.filter(s => s.type === 'partClaimed').length, 1)
 await claim({ id: part.id }, { from: h.address }); assert.equal(total(), 1)
 Object.assign(h.position, { x: shard.x, y: shard.y, z: shard.z })
 await claim({ id: shard.id }, { from: h.address }); assert.equal(profile.coins, 1)
 // The remaining drops (a possible second part) vanish after their lifetime and are never granted.
 const before = total()
 enemy.respawnAt = 0; profile.defeated = 10
 await server.rules.rewardEnemyDefeat(enemy, 10000, h.address)
 const second = dropsOf().length - first.length; assert.ok(second >= 2 && second <= 3)
 h.tick(61000); await new Promise(r => setTimeout(r, 20))
 assert.equal(total(), before)
 assert.ok(h.sends.filter(s => s.type === 'partExpired').length >= second)
 await claim({ id: dropsOf().at(-1).id }, { from: h.address }); assert.equal(total(), before)
})

test('village shard goals are bounded and combat remains the sole new shard source', () => {
 const rules = harness().load('src/server/pandoraServer.ts').rules
 assert.deepEqual(Array.from({length:13},(_,i)=>rules.targetsForLevel(i+1).coins),[3,4,5,6,8,10,12,14,16,18,20,22,24])
 const source = fs.readFileSync('src/server/pandoraServer.ts','utf8')
 assert.equal(/addMilestoneCoins|coins \+= 100|due \* 10/.test(source),false)
})

test('lethal damage waits for Continue before healing or returning to the village', async () => {
 const h=harness({health:1,coins:7,wood:5}), server=h.load('src/server/pandoraServer.ts'), rules=server.rules
 server.setupPandoraServer()
 const enemy=rules.getTestEnemies().values().next().value
 Object.assign(h.position,enemy.position)
 const profile=await rules.loadProfile(h.address), before=JSON.stringify(h.position)
 await rules.applyEnemyDamage(h.address,enemy)
 assert.equal(profile.health,0)
 assert.equal(JSON.stringify(h.position),before)
 assert.equal(h.sends.filter(s=>s.type==='playerDefeated').length,1)
 h.tick(1000); await new Promise(r=>setImmediate(r))
 assert.equal(profile.health,0)
 await rules.handleAttack({enemyId:enemy.id,tool:'sword'},h.address)
 assert.equal(enemy.health,enemy.maxHealth)
 await rules.revivePlayer(h.address)
 assert.equal(profile.health,100)
 assert.equal(profile.coins,7);assert.equal(profile.wood,5)
})

test('authored resource nodes enforce position, shared cooldowns, OFF snapshots and regeneration', async () => {
 const h=harness(), server=h.load('src/server/pandoraServer.ts')
 server.setupPandoraServer()
 const node=h.load('src/shared/worldLayout.ts').WORLD_RESOURCES.find(n=>n.kind==='wood'&&n.hitsRequired===1)
 Object.assign(h.position,node.position)
 const profile=await server.rules.loadProfile(h.address)
 const request={kind:node.kind,nodeId:node.id}
 await h.handlers.get('gatherRequest')(request,{from:h.address})
 assert.equal(profile.wood,5)
 let snapshot=h.sends.filter(s=>s.type==='resourceSnapshot').at(-1)
 assert.ok(JSON.parse(snapshot.data.nodesJson).some(n=>n.id===node.id && n.availableAt===40000))
 await h.handlers.get('gatherRequest')(request,{from:h.address})
 assert.equal(profile.wood,5)
 await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 snapshot=h.sends.filter(s=>s.type==='resourceSnapshot').at(-1)
 assert.ok(JSON.parse(snapshot.data.nodesJson).some(n=>n.id===node.id))
 h.tick(30001)
 await h.handlers.get('gatherRequest')(request,{from:h.address})
 assert.equal(profile.wood,10)
 await h.handlers.get('gatherRequest')({kind:'fruit',nodeId:node.id},{from:h.address})
 assert.equal(profile.fruit,0)
})

test('large resources reward each timed impact and stay ON until the shared reserve is empty',async()=>{
 const h=harness(), server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 const node=h.load('src/shared/worldLayout.ts').WORLD_RESOURCES.find(n=>n.kind==='fruit'&&n.hitsRequired===3)
 Object.assign(h.position,node.position)
 const profile=await server.rules.loadProfile(h.address)
 const hit=()=>h.handlers.get('gatherRequest')({kind:node.kind,nodeId:node.id},{from:h.address})
 const state=()=>JSON.parse(h.sends.filter(s=>s.type==='resourceSnapshot').at(-1).data.nodesJson).find(n=>n.id===node.id)
 await hit();assert.equal(profile.fruit,5);assert.equal(state().hits,1);assert.equal(state().availableAt,0)
 await hit();assert.equal(state().hits,1)
 h.tick(1000);await hit();assert.equal(profile.fruit,10);assert.equal(state().hits,2)
 h.tick(1000);await hit();assert.equal(profile.fruit,15);assert.equal(state().hits,3);assert.ok(state().availableAt>12000)
 h.tick(1000);await hit();assert.equal(profile.fruit,15)
 h.tick(30001);await hit();assert.equal(profile.fruit,20);assert.equal(state().hits,1);assert.equal(state().availableAt,0)
})

test('tutorial awards tools in order and resumes its saved stage',async()=>{
 const h=harness({tutorialStage:0}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 const profile=await server.rules.loadProfile(h.address),rules=h.load('src/shared/tutorial.ts')
 const nodes=h.load('src/shared/worldLayout.ts').WORLD_RESOURCES
 const gather=async kind=>{const node=nodes.find(n=>n.kind===kind&&n.hitsRequired===1);Object.assign(h.position,node.position);await h.handlers.get('gatherRequest')({kind,nodeId:node.id},{from:h.address})}
 await gather('wood');assert.equal(profile.wood,0);assert.equal(profile.tutorialStage,0)
 assert.equal(rules.toolUnlocked(profile.tutorialStage,'axe'),false)
 await h.handlers.get('introCompleteRequest')({ready:true},{from:h.address});assert.equal(profile.tutorialStage,1)
 await gather('stone');assert.equal(profile.stone,0)
 await gather('fruit');assert.equal(profile.fruit,0);assert.equal(profile.tutorialStage,1)
 await h.handlers.get('guideArrivalRequest')({ready:true},{from:h.address});assert.equal(profile.guideMet,false)
 Object.assign(h.position,{x:83,y:2,z:84});await h.handlers.get('guideArrivalRequest')({ready:true},{from:h.address});assert.equal(profile.guideMet,true)
 await gather('fruit');assert.equal(profile.tutorialStage,2);assert.equal(rules.toolUnlocked(2,'axe'),true);assert.equal(rules.toolUnlocked(2,'pickaxe'),false)
 h.tick(1000);await gather('wood');assert.equal(profile.tutorialStage,3);assert.equal(rules.toolUnlocked(3,'pickaxe'),true);assert.equal(rules.toolUnlocked(3,'sword'),false)
 h.tick(1000);await gather('stone');assert.equal(profile.tutorialStage,4);assert.equal(rules.toolUnlocked(4,'sword'),true)
 const enemy=server.rules.getTestEnemies().values().next().value;enemy.participants={[h.address]:13000}
 await server.rules.rewardEnemyDefeat(enemy,13000,h.address);assert.equal(profile.tutorialStage,5)
 const resumed=harness(JSON.parse(JSON.stringify(profile)));assert.equal((await resumed.load('src/server/pandoraServer.ts').rules.loadProfile(resumed.address)).tutorialStage,5)
})

test('all nine new server agents have health, combat settings, XP and exactly one shard each',async()=>{
 const h=harness(),rules=h.load('src/server/pandoraServer.ts').rules,profile=await rules.loadProfile(h.address)
 const enemies=[...rules.getTestEnemies().values()].slice(8);assert.equal(enemies.length,9)
 const beforeXp=profile.xp,beforeShards=profile.coins
 for(const enemy of enemies){
  assert.ok([60,100,160].includes(enemy.health));assert.equal(enemy.maxHealth,enemy.health);assert.equal(enemy.respawnSeconds,30)
  assert.equal(enemy.attackRange,enemy.combatStyle==='ranged'?6:2.2)
  enemy.participants={[h.address]:10000};await rules.rewardEnemyDefeat(enemy,10000,h.address)
  assert.equal(enemy.respawnAt,40000)
 }
 assert.equal(profile.xp-beforeXp,90);assert.equal(h.sends.filter(s=>s.type==='partDropped'&&s.data.part==='shard').length,9);assert.equal(profile.coins-beforeShards,0)
})

test('restarting the intro starts the player over as a new explorer and resets the village to level one',async()=>{
 const h=harness({tutorialStage:5,guideMet:true,introSeen:true,wood:12,stone:9,fruit:7,coins:4,xp:9000,skillPoints:6,learned:{},defeated:8,chests:3,collected:250,health:40,visitedPoints:{altar:{x:1,y:0,z:1}}}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 const profile=await server.rules.loadProfile(h.address),village=server.rules.getVillage()
 Object.assign(village,{level:7,wood:40,stone:30,fruit:20,coins:5,defeats:9,revision:23})
 const helper=await server.rules.loadProfile('0xhelper');helper.wood=19;helper.tutorialStage=5
 const reset=()=>h.handlers.get('restartIntroRequest')({ready:true},{from:h.address})
 await reset()
 assert.equal(profile.tutorialStage,0);assert.equal(profile.guideMet,false)
 for(const key of ['wood','stone','fruit','coins','xp','defeated','chests','collected'])assert.equal(profile[key],0)
 assert.equal(profile.introSeen,false);assert.equal(profile.skillPoints,1);assert.equal(profile.health,100);assert.deepEqual({...profile.visitedPoints},{})
 assert.equal(JSON.parse(h.sends.filter(s=>s.type==='playerSnapshot').at(-1).data.profileJson).level,1,'the hero is level one again')
 assert.equal(village.level,1);assert.equal(village.revision,24)
 for(const key of ['wood','stone','fruit','coins','defeats'])assert.equal(village[key],0)
 assert.equal(helper.wood,19);assert.equal(helper.tutorialStage,5)
 const snapshot=h.sends.filter(s=>s.type==='villageSnapshot').at(-1).data
 assert.equal(snapshot.level,1);assert.equal(snapshot.targetWood,server.rules.targetsForLevel(1).wood);assert.equal(snapshot.treeTransitionAt,'0');assert.equal(h.villageSaves.at(-1).level,1);assert.equal(h.villageSaves.at(-1).wood,0)
 const tiers=h.load('src/shared/enemyTiers.ts'),enemies=JSON.parse(h.sends.filter(s=>s.type==='enemySnapshot').at(-1).data.enemiesJson);assert.ok(enemies.every(e=>tiers.enemyTierFor(e.id).unlockLevel===1))
 village.wood=11;await reset();assert.equal(village.level,1);assert.equal(village.wood,0);assert.equal(h.villageSaves.at(-1).wood,0)
})

test('server reports healing explicitly and stops it on leaving the tree or reaching full health',async()=>{
 const h=harness({health:40,aura:100}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 await server.rules.loadProfile(h.address);const flush=()=>new Promise(r=>setImmediate(r))
 const latest=()=>JSON.parse(h.sends.filter(s=>s.type==='playerSnapshot').at(-1).data.profileJson)
 h.tick(250);await flush();h.tick(500);await flush();assert.equal(latest().healingActive,true)
 Object.assign(h.position,{x:10,y:2,z:10});h.tick(250);await flush();assert.equal(latest().healingActive,false)
 const profile=await server.rules.loadProfile(h.address);profile.health=99;Object.assign(h.position,{x:79.65,y:2,z:77.01})
 h.tick(500);await flush();assert.equal(latest().health,100);assert.equal(latest().healingActive,false)
})

test('tutorial briefing protects the player only for the current stage and releases protection afterwards',async()=>{
 const h=harness({tutorialStage:4}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 const profile=await server.rules.loadProfile(h.address),enemy=server.rules.getTestEnemies().values().next().value
 await h.handlers.get('tutorialBriefingRequest')({active:true,stage:4},{from:h.address})
 await server.rules.applyEnemyDamage(h.address,enemy);assert.equal(profile.health,100)
 await h.handlers.get('tutorialBriefingRequest')({active:false,stage:4},{from:h.address})
 await server.rules.applyEnemyDamage(h.address,enemy);assert.equal(profile.health,92)
 profile.health=100
 await h.handlers.get('tutorialBriefingRequest')({active:true,stage:2},{from:h.address})
 await server.rules.applyEnemyDamage(h.address,enemy);assert.equal(profile.health,92)
})

test('two players receive their own impacts from one shared large node without duplicating the final yield',async()=>{
 const h=harness();h.addPlayer('0xhelper');const server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 const node=h.load('src/shared/worldLayout.ts').WORLD_RESOURCES.find(n=>n.kind==='stone'&&n.hitsRequired===3);Object.assign(h.position,node.position)
 const a=await server.rules.loadProfile(h.address),b=await server.rules.loadProfile('0xhelper');b.tutorialStage=6;a.tutorialStage=6
 const hit=address=>h.handlers.get('gatherRequest')({kind:'stone',nodeId:node.id},{from:address})
 await Promise.all([hit(h.address),hit('0xhelper')]);assert.equal(a.stone,5);assert.equal(b.stone,5)
 h.tick(1000);await Promise.all([hit(h.address),hit('0xhelper')]);assert.equal(a.stone+b.stone,15)
 const state=JSON.parse(h.sends.filter(s=>s.type==='resourceSnapshot').at(-1).data.nodesJson).find(n=>n.id===node.id);assert.equal(state.hits,3);assert.ok(state.availableAt>0)
})
test('village level resets all community excess, preserves unsubmitted player resources and broadcasts a common transition time',async()=>{
 const h=harness({wood:17,coins:9}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer();const p=await server.rules.loadProfile(h.address),v=server.rules.getVillage()
 Object.assign(v,{wood:9999,stone:9999,fruit:9999,coins:9999,defeats:9999});await server.rules.progressVillage()
 assert.equal(v.level,2);for(const kind of ['wood','stone','fruit','coins','defeats'])assert.equal(v[kind],0);assert.equal(p.wood,17);assert.equal(p.coins,9)
 await h.handlers.get('connectPandora')({ready:true},{from:h.address});const snapshot=h.sends.filter(s=>s.type==='villageSnapshot').at(-1).data;assert.equal(snapshot.treeTransitionAt,'11500')
})
test('player levels add ten maximum health and two attack damage without restoring retired skills',async()=>{
 const h=harness({xp:100}),server=h.load('src/server/pandoraServer.ts'),u=h.load('src/shared/playerUpgrades.ts');server.setupPandoraServer()
 for(let level=1;level<=10;level++){assert.equal(u.playerUpgrades(level).maxHealth,100+10*(level-1));assert.equal(u.playerUpgrades(level).damageBonus,2*(level-1))}
 const profile=await server.rules.loadProfile(h.address),level=h.load('src/shared/progression.ts').levelForXp(profile.xp).level
 const enemy=server.rules.getTestEnemies().values().next().value;enemy.health=500;enemy.maxHealth=500;Object.assign(h.position,enemy.position)
 await server.rules.handleAttack({enemyId:enemy.id,tool:'sword'},h.address);assert.equal(enemy.health,500-(20+2*(level-1)))
 await h.handlers.get('connectPandora')({ready:true},{from:h.address});const data=JSON.parse(h.sends.filter(s=>s.type==='playerSnapshot').at(-1).data.profileJson);assert.equal(data.maxHealth,100+10*(level-1))
})
test('enemy size tiers unlock for everyone at village levels two and three and locked agents reject attacks',async()=>{
 const h=harness(),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer();await h.handlers.get('connectPandora')({ready:true},{from:h.address});const v=server.rules.getVillage(),tiers=h.load('src/shared/enemyTiers.ts')
 for(const level of [1,2,3]){v.level=level;await h.handlers.get('connectPandora')({ready:true},{from:h.address});const enemies=JSON.parse(h.sends.filter(s=>s.type==='enemySnapshot').at(-1).data.enemiesJson);assert.ok(enemies.length>0);assert.ok(enemies.every(e=>tiers.enemyTierFor(e.id).unlockLevel<=level));if(level===3)assert.equal(enemies.length,17)}
 v.level=1;const enemy=server.rules.getTestEnemies().get('Aethercore_Sentinel'),health=enemy.health;Object.assign(h.position,enemy.position);await server.rules.handleAttack({enemyId:enemy.id,tool:'sword'},h.address);assert.equal(enemy.health,health)
})

test('exponential healing takes the same time at every health cap and ends at exactly full health',()=>{
 const r=harness().load('src/shared/recovery.ts'),times=[];for(const maximum of [100,250,1000]){let health=maximum*.1,time=0;while(health<maximum&&time<30){health=r.recoverVitals(health,0,maximum,100,.1,true,false,0,0).health;time+=.1}assert.equal(health,maximum);times.push(time)}assert.equal(times[0],times[1]);assert.equal(times[1],times[2]);assert.ok(times[0]<8)
 const low=r.recoverVitals(10,0,100,100,.5,true,false,0,0).health-10,high=r.recoverVitals(80,0,100,100,.5,true,false,0,0).health-80;assert.ok(low>high)
})
test('all four platform altars accept resources into the same community stock',async()=>{
 const h=harness(),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer();await h.handlers.get('connectPandora')({ready:true},{from:h.address});const p=await server.rules.loadProfile(h.address),points=h.load('src/shared/tutorial.ts').DELIVERY_POINTS
 for(const point of points){Object.assign(h.position,point);p.wood=5;await h.handlers.get('deliverRequest')({},{from:h.address});assert.equal(p.wood,0)}assert.equal(server.rules.getVillage().wood,20)
 Object.assign(h.position,{x:10,y:2,z:10});p.wood=7;await h.handlers.get('deliverRequest')({},{from:h.address});assert.equal(p.wood,7);assert.equal(server.rules.getVillage().wood,20)
})

test('intro history persists, migrates old saves, and restarting explicitly enables the cinematic again',async()=>{
 for(const [saved,seen]of [[{tutorialStage:0},false],[{tutorialStage:3},true],[{tutorialStage:5,introSeen:true},true]]){const h=harness(saved),s=h.load('src/server/pandoraServer.ts');s.setupPandoraServer();const p=await s.rules.loadProfile(h.address);assert.equal(p.introSeen,seen);await h.handlers.get('introCompleteRequest')({ready:true},{from:h.address});assert.equal(p.introSeen,true);const expected=saved.tutorialStage===0?1:saved.tutorialStage;assert.equal(p.tutorialStage,expected);const resumed=harness(JSON.parse(JSON.stringify(p))).load('src/server/pandoraServer.ts');assert.equal((await resumed.rules.loadProfile(h.address)).introSeen,true);await h.handlers.get('restartIntroRequest')({ready:true},{from:h.address});assert.equal(p.introSeen,false);assert.equal(p.tutorialStage,0)}
})
test('enemies cannot damage a returning explorer in the entry menu or controls guide',async()=>{
 const h=harness({tutorialStage:5}),s=h.load('src/server/pandoraServer.ts');s.setupPandoraServer();await h.handlers.get('connectPandora')({ready:true},{from:h.address});const p=await s.rules.loadProfile(h.address),enemy=s.rules.getTestEnemies().values().next().value;Object.assign(h.position,enemy.position);await s.rules.applyEnemyDamage(h.address,enemy);assert.equal(p.health,100);await h.handlers.get('introCompleteRequest')({ready:true},{from:h.address});await s.rules.applyEnemyDamage(h.address,enemy);assert.equal(p.health,92);assert.equal(p.tutorialStage,5)
})


test('Arcane Data Core takes melee damage beyond the old centre limit, but distant hits remain rejected',async()=>{
 const h=harness(),rules=h.load('src/server/pandoraServer.ts').rules
 rules.getVillage().level=3
 const enemy=rules.getTestEnemies().get('Arcane_Data_Core')
 enemy.health=enemy.maxHealth=500
 Object.assign(h.position,{x:enemy.position.x+3.5,y:enemy.position.y-1,z:enemy.position.z})
 await rules.handleAttack({enemyId:enemy.id,tool:'sword'},h.address)
 assert.equal(enemy.health,480,'a large collider must not keep the sword outside its valid reach')
 h.tick(1000)
 h.position.x=enemy.position.x+5
 await rules.handleAttack({enemyId:enemy.id,tool:'sword'},h.address)
 assert.equal(enemy.health,480,'range validation still rejects distant attacks')
})


test('test button advances the shared village once, saves and broadcasts the normal transition without spending carried resources',async()=>{
 const h=harness({wood:12,stone:9,fruit:7,coins:4}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 const p=await server.rules.loadProfile(h.address),v=server.rules.getVillage(),run=()=>h.handlers.get('testVillageLevelUpRequest')({requested:true},{from:h.address})
 await run();assert.equal(v.level,2);assert.equal(h.villageSaves.at(-1).level,2)
 const snapshot=h.sends.filter(s=>s.type==='villageSnapshot').at(-1).data
 assert.equal(snapshot.level,2);assert.equal(snapshot.treeTransitionAt,'11500')
 for(const field of ['wood','stone','fruit','coins','defeats'])assert.equal(v[field],0)
 assert.equal(p.wood,12);assert.equal(p.stone,9);assert.equal(p.fruit,7);assert.equal(p.coins,4)
 await run();assert.equal(v.level,2,'repeated clicks cannot skip the current animation')
 h.tick(13000);await run();assert.equal(v.level,3)
})


test('village keeps levelling with no cap: the request budget stops growing and its mix rotates, never resetting',async()=>{
 const h=harness({wood:12,coins:4}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 const v=server.rules.getVillage(),p=await server.rules.loadProfile(h.address),cycle=v.cycle,target=server.rules.targetsForLevel
 v.level=13
 for(let level=13;level<130;level++){Object.assign(v,target(level));await server.rules.progressVillage();assert.equal(v.level,level+1)}
 assert.ok(v.level>100);assert.equal(v.cycle,cycle);assert.equal(p.cycleBadges,0)
 const total=t=>t.wood+t.stone+t.fruit,authored=total(target(13))
 for(const level of [14,15,16,17,60,500]){assert.ok(Math.abs(total(target(level))-authored)<=10,'budget stays at its maximum');assert.equal(target(level).coins,target(13).coins)}
 const mixes=new Set([14,15,16,17].map(level=>[target(level).wood,target(level).stone,target(level).fruit].join()));assert.equal(mixes.size,4)
 assert.equal(JSON.stringify(target(14)),JSON.stringify(target(18)))
 await h.handlers.get('testVillageLevelUpRequest')({requested:true},{from:h.address});assert.ok(v.level>=130)
})

test('the community feed hears about deliveries, falls and defeated agents, by player name',async()=>{
 const h=harness(),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer();await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 const p=await server.rules.loadProfile(h.address),feed=()=>h.sends.filter(s=>s.type==='communityEvent').map(s=>s.data.text)
 Object.assign(h.position,h.load('src/shared/tutorial.ts').DELIVERY_POINTS[0]);p.wood=5;p.fruit=3;await h.handlers.get('deliverRequest')({},{from:h.address})
 assert.ok(feed().includes('Unai delivered 5 wood, 3 fruit'),JSON.stringify(feed()))
 const other=[...server.rules.getTestEnemies().values()][1];other.participants={[h.address]:Date.now()};await server.rules.rewardEnemyDefeat(other,Date.now(),h.address)
 assert.ok(feed().includes('Unai defeated '+other.name))
})

test('a fall reaches the community feed with the player name',async()=>{
 const h=harness({health:1}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 const enemy=server.rules.getTestEnemies().values().next().value;Object.assign(h.position,enemy.position);await server.rules.loadProfile(h.address)
 await server.rules.applyEnemyDamage(h.address,enemy)
 assert.ok(h.sends.some(s=>s.type==='communityEvent'&&s.data.text==='Unai fell to '+enemy.name))
})


test('server adapts distance bands to online beginners and veterans, holds combat levels, and updates after a disconnect',async()=>{
 const h=harness(),s=h.load('src/server/pandoraServer.ts');s.setupPandoraServer()
 await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 const p=await s.rules.loadProfile(h.address),progress=h.load('src/shared/progression.ts'),rules=h.load('src/shared/agentLevels.ts')
 h.addPlayer('0xveteran');const veteran=await s.rules.loadProfile('0xveteran');let xp=0;while(progress.levelForXp(xp).level<30)xp+=100;veteran.xp=xp
 const village=s.rules.getVillage();village.level=3;h.tick(3001)
 const agents=[...s.rules.getTestEnemies().values()].sort((a,b)=>rules.agentVillageDistance(a.route[0])-rules.agentVillageDistance(b.route[0]))
 for(const enemy of agents)assert.equal(enemy.level,rules.assignAgentLevelsByDistance([enemy.route[0]],[1,30])[0])
 assert.equal(agents[0].level,1);assert.ok(agents.at(-1).level>=30)
 const fighter=agents.at(-1),oldLevel=fighter.level;fighter.mode='attack';fighter.health--;veteran.xp=0;h.tick(3001);assert.equal(fighter.level,oldLevel,'combat retains its level')
 fighter.mode='patrol';fighter.health=fighter.maxHealth;h.tick(3001);assert.ok(fighter.level<=3)
 // A cached beginner profile is no longer considered after its identity leaves the server.
 veteran.xp=xp;h.removePlayer(h.address);h.tick(3001);assert.equal(agents[0].level,30);assert.equal(p.xp,0)
})
test('skipping the tutorial finishes it on the server with every tool unlocked, only for explorers past the intro',async()=>{
 const h=harness({tutorialStage:2,guideMet:true,introSeen:true}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 const profile=await server.rules.loadProfile(h.address)
 await h.handlers.get('skipTutorialRequest')({ready:true},{from:h.address})
 assert.equal(profile.tutorialStage,6);assert.equal(profile.guideMet,true)
 const fresh=await server.rules.loadProfile('0xnew');fresh.tutorialStage=0
 await h.handlers.get('skipTutorialRequest')({ready:true},{from:'0xnew'});assert.equal(fresh.tutorialStage,0,'the intro is not skipped this way')
})
test('agents wind up slowly and late enough for the explorer to strike first',()=>{
 const exports={};require('node:vm').runInNewContext(require('typescript').transpileModule(fs.readFileSync('src/shared/visualRules.ts','utf8'),{compilerOptions:{module:1}}).outputText,{exports,Math})
 for(const id of ['Aegis_Core','A','Sentinel_07']){const p=exports.agentPersonality(id);assert.ok(p.attackDelay>=1800);assert.ok(p.cadence>=4.4)}
})
test('the first delivery at an altar is the last tutorial step; before it the tutorial player cannot deliver',async()=>{
 const h=harness({tutorialStage:4,guideMet:true,introSeen:true}),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer();await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 const p=await server.rules.loadProfile(h.address),point=h.load('src/shared/tutorial.ts').DELIVERY_POINTS[0];Object.assign(h.position,point)
 p.wood=3;await h.handlers.get('deliverRequest')({},{from:h.address});assert.equal(p.wood,3,'still on the agent step');assert.equal(p.tutorialStage,4)
 p.tutorialStage=5;await h.handlers.get('deliverRequest')({},{from:h.address});assert.equal(p.wood,0);assert.equal(p.tutorialStage,6,'tutorial complete')
 assert.equal(JSON.parse(h.sends.filter(s=>s.type==='playerSnapshot').at(-1).data.profileJson).tutorialStage,6)
})
test('the published scene ships without testing controls: the server ignores restart, skip and level-up requests',async()=>{
 assert.match(fs.readFileSync('src/shared/testTools.ts','utf8'),/export const TEST_TOOLS = false/)
 const h=harness({tutorialStage:2,guideMet:true,introSeen:true,wood:4},false),server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 await h.handlers.get('connectPandora')({ready:true},{from:h.address})
 const profile=await server.rules.loadProfile(h.address),village=server.rules.getVillage();village.level=3
 await h.handlers.get('restartIntroRequest')({ready:true},{from:h.address});await h.handlers.get('skipTutorialRequest')({ready:true},{from:h.address});await h.handlers.get('testVillageLevelUpRequest')({requested:true},{from:h.address})
 assert.equal(profile.tutorialStage,2);assert.equal(profile.wood,4);assert.equal(village.level,3)
})

test('V1 workbench validates location, materials and ownership and spends once under duplicate requests', async () => {
 const h=harness({tutorialStage:6,defeated:3,wood:20,stone:20,workbench:{parts:{common:2,rare:1,epic:0,legendary:0},improvedSword:false,swordVersion:'basic'}})
 const server=h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const profile=await server.rules.loadProfile(h.address), craft=h.handlers.get('workbenchRequest')
 await craft({action:'equip_improved_sword'},{from:h.address}); assert.equal(profile.workbench.swordVersion,'basic')
 h.position.x=0;h.position.z=0
 await craft({action:'craft_sword'},{from:h.address}); assert.equal(profile.wood,20);assert.equal(profile.workbench.improvedSword,false)
 Object.assign(h.position,{x:73.13,y:1.76,z:89.58});await craft({action:'craft_sword'},{from:h.address});assert.equal(profile.workbench.improvedSword,false);Object.assign(h.position,{x:90.75,y:1.44,z:90.7})
 await Promise.all([craft({action:'craft_sword'},{from:h.address}),craft({action:'craft_sword'},{from:h.address})])
 assert.equal(profile.wood,10);assert.equal(profile.stone,10);assert.equal(profile.workbench.parts.gear,0);assert.equal(profile.workbench.parts.alloy_plate,0)
 assert.equal(profile.workbench.improvedSword,true);assert.equal(profile.workbench.swordVersion,'basic')
 await craft({action:'equip_improved_sword'},{from:h.address});assert.equal(profile.workbench.swordVersion,'improved')
 const wb=h.load('src/shared/workbench.ts');assert.equal(wb.swordDamage(profile.workbench,20),28)
 await craft({action:'equip_basic_sword'},{from:h.address});assert.equal(wb.swordDamage(profile.workbench,20),20)
 const snap=h.sends.filter(s=>s.type==='playerSnapshot').at(-1)
 assert.equal(JSON.parse(snap.data.profileJson).workbench.improvedSword,true)
 const restored=harness(h.savedProfile()).load('src/server/pandoraServer.ts').rules
 const reloaded=await restored.loadProfile(h.address)
 assert.equal(reloaded.workbench.improvedSword,true);assert.equal(reloaded.wood,10);assert.equal(reloaded.workbench.parts.gear,0)
})

test('V1 inventory migrates safely, denies unaffordable recipes and preserves higher rarity parts', async () => {
 const h=harness(),rules=h.load('src/server/pandoraServer.ts').rules
 const [a,b]=await Promise.all([rules.loadProfile(h.address),rules.loadProfile(h.address)])
 assert.equal(a,b);assert.equal(a.workbench.improvedSword,false)
 const wb=h.load('src/shared/workbench.ts')
 const inventory=wb.normalizeWorkbenchInventory({parts:{common:-1,rare:NaN,epic:1.5},improvedSword:false,swordVersion:'improved'})
 assert.equal(wb.totalParts(inventory),0);assert.equal(inventory.swordVersion,'basic')
 const resources={wood:10,stone:10}
 assert.ok(wb.craftSword(inventory,resources));assert.equal(resources.wood,10)
 inventory.parts.gear=3;inventory.parts.core=2
 assert.equal(wb.craftSword(inventory,resources),null);assert.equal(inventory.parts.core,2)
 assert.equal(wb.partRarity(9),'common');assert.equal(wb.partRarity(10),'rare');assert.equal(wb.partRarity(35),'epic');assert.equal(wb.partRarity(75),'legendary')
})

test('V1 workbench remains locked during tutorial and rejects unknown actions', async () => {
 const h=harness({tutorialStage:5,defeated:3,wood:20,stone:20,workbench:{parts:{common:3},improvedSword:false}})
 const server=h.load('src/server/pandoraServer.ts');server.setupPandoraServer()
 const craft=h.handlers.get('workbenchRequest'),profile=await server.rules.loadProfile(h.address)
 Object.assign(h.position,{x:90.75,y:1.59,z:87.7});await craft({action:'craft_sword'},{from:h.address});assert.equal(profile.workbench.improvedSword,false);Object.assign(h.position,{x:90.75,y:1.44,z:90.7})
 await craft({action:'craft_sword'},{from:h.address});assert.equal(profile.workbench.improvedSword,false)
 profile.tutorialStage=6
 await craft({action:'grant_parts'},{from:h.address});assert.equal(profile.workbench.parts.gear,3)
 h.position.y=50;await craft({action:'craft_sword'},{from:h.address});assert.equal(profile.workbench.improvedSword,false)
})

test('horde sizes follow the scope, keep the three roles and cap stats', () => {
 const hordeRules = (()=>{const exports={};const h=harness().load('src/shared/horde.ts');return h})()
 assert.deepEqual(Array.from([0,1,2,3,4,5,9], hordeRules.hordeSize),[0,3,5,8,8,10,10])
 const count = size => Array.from(hordeRules.hordeComposition(size)).reduce((c, r) => ({ ...c, [r]: (c[r] || 0) + 1 }), {})
 assert.deepEqual(count(3), { soldier: 1, shooter: 1, brute: 1 }); assert.deepEqual(count(10), { soldier: 5, shooter: 3, brute: 2 })
 assert.equal(hordeRules.hordeComposition(99).length, 10)
 assert.deepEqual({ ...hordeRules.zenoStats('soldier', 1) }, { health: 80, damage: 8 }); assert.deepEqual({ ...hordeRules.zenoStats('soldier', 500) }, { ...hordeRules.zenoStats('soldier', 10) })
 assert.equal(hordeRules.HORDE.afterDefeatMs, 240000); assert.equal(hordeRules.HORDE.warningMs, 20000)
})

test('a horde waits for an eligible player, warns for 20 s, spawns by player count and ends in victory', async () => {
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), horde = rules.horde
 profile.tutorialStage = 5
 rules.updateHorde(10000, .1, []); assert.equal(horde.nextAt, 0)            // nobody finished the tutorial: the clock waits
 profile.tutorialStage = 6
 rules.updateHorde(10000, .1, []); assert.equal(horde.nextAt, 190000); assert.equal(horde.phase, 'idle')
 rules.updateHorde(169999, .1, []); assert.equal(horde.phase, 'idle')
 rules.updateHorde(170000, .1, []); assert.equal(horde.phase, 'warning')
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /Zeno signals/.test(s.data.text)))
 rules.updateHorde(190000, .1, []); assert.equal(horde.phase, 'active')
 const zeno = rules.livingZeno(); assert.equal(zeno.length, 3); assert.deepEqual(Array.from(zeno, z => z.zeno).sort(), ['brute', 'shooter', 'soldier'])
 assert.ok(h.sends.some(s => s.type === 'hordeState' && s.data.phase === 'active' && s.data.remaining === 3))
 // Late arrivals add no enemies and no second group appears while the first is alive.
 h.addPlayer('0xlate'); rules.updateHorde(250000, .1, []); assert.equal(rules.livingZeno().length, 3)
 // Defeating every Zeno ends the horde, restores the tree and restarts the normal interval.
 const enemies = rules.getTestEnemies()
 for (const z of rules.livingZeno()) { z.participants = { [h.address]: 1 }; horde.hitters.add(h.address.toLowerCase()); await rules.rewardEnemyDefeat(z, 251000, h.address) }
 horde.integrity = 50
 rules.updateHorde(252000, .1, []); await new Promise(r => setTimeout(r, 20))
 assert.equal(horde.phase, 'idle'); assert.equal(horde.nextAt, 252000 + 180000); assert.equal(horde.integrity, 200)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /Defense reward/.test(s.data.text)))
 // Defeated Zeno stay a moment for their animation, then leave the shared state.
 assert.ok([...enemies.values()].some(e => e.zeno)); rules.updateHorde(256000, .1, []); assert.ok(![...enemies.values()].some(e => e.zeno))
})

test('Zeno step out of one portal near the tree, one after another, and the portal closes behind them', async () => {
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, horde = rules.horde
 await rules.loadProfile(h.address)
 const state = () => h.sends.filter(s => s.type === 'hordeState').at(-1).data.portalJson
 rules.updateHorde(10000, .1, []); assert.equal(horde.portal, undefined)
 rules.updateHorde(170000, .1, [])
 const portal = JSON.parse(state())
 const away = Math.hypot(portal.x - 80, portal.z - 79.8); assert.ok(away > 15 && away < 45, 'portal distance ' + away)
 rules.updateHorde(190000, .1, []); assert.deepEqual(JSON.parse(state()), portal, 'the same portal announced by the warning')
 const zeno = rules.livingZeno()
 for (const z of zeno) assert.ok(Math.hypot(z.position.x - portal.x, z.position.z - portal.z) < 3.5, 'steps out of the arch')
 const times = Array.from(zeno, z => z.appearUntil); assert.deepEqual(times, [193200, 194100, 195000])
 // Unseen Zeno neither march nor can be hit before their turn.
 const last = zeno.at(-1), from = { ...last.position }
 rules.updateHorde(194500, .1, []); assert.deepEqual({ ...last.position }, from)
 rules.updateHorde(198000, .1, []); assert.ok(state()); rules.updateHorde(199000, .1, []); assert.equal(state(), '')
 assert.ok(Math.hypot(last.position.x - from.x, last.position.z - from.z) > 0)
})

test('the first agent of the tutorial leaves enough parts for the camera, and training then skips recovering them', async () => {
 const h = harness({ tutorialStage: 4 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address)
 const agent = [...rules.getTestEnemies().values()].find(e => e.id === 'Void_Sentinel'); agent.participants = { [h.address]: 1 }
 await rules.rewardEnemyDefeat(agent, 20000, h.address)
 assert.equal(profile.tutorialStage, 5)
 const drops = h.sends.filter(s => s.type === 'partDropped' && s.data.part !== 'shard')
 assert.equal(drops.length, 2)
 for (const { data } of drops) { Object.assign(h.position, { x: data.x, y: data.y, z: data.z }); await h.handlers.get('claimPartRequest')({ id: data.id }, { from: h.address }) }
 profile.training = 1; rules.startTraining(profile)
 assert.equal(profile.training, 2, 'straight to crafting the camera')
})

test('the tree losing integrity costs levels (max two, never below 1), a defeat starts the 4 minute protection and keeps inventories', async () => {
 const h = harness({ tutorialStage: 6, wood: 7, workbench: { parts: { gear: 4 } } }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), horde = rules.horde, village = rules.getVillage()
 village.level = 5; village.wood = 30; village.coins = 2
 rules.updateHorde(10000, .1, []); rules.updateHorde(190000, .1, []); assert.equal(horde.phase, 'active')
 const tree = { x: 80, z: 79.8 }
 const hitTree = (now) => { for (const z of rules.livingZeno()) { Object.assign(z.position, { x: tree.x + 2, z: tree.z }); z.appearUntil = 0; z.nextAttackAt = 0; z.telegraph = null }
  rules.updateHorde(now, .1, []); rules.updateHorde(now + 600, .1, []) }
 horde.integrity = 1; hitTree(191000)
 assert.equal(village.level, 4); assert.equal(village.wood, 0); assert.equal(village.coins, 0); assert.equal(horde.levelsLost, 1); assert.equal(horde.integrity, 100)
 assert.equal(horde.phase, 'active')
 horde.integrity = 1; hitTree(193000)
 assert.equal(village.level, 3); assert.equal(horde.phase, 'idle'); assert.equal(horde.nextAt, 193600 + 240000)
 assert.equal(rules.livingZeno().length, 0); assert.equal(horde.integrity, 200)
 assert.equal(profile.wood, 7); assert.equal(profile.workbench.parts.gear, 4)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /overrun/.test(s.data.text)))
 // Level 1 cannot fall further: a break is an immediate defeat.
 village.level = 1; rules.updateHorde(500000, .1, []); rules.updateHorde(peek(horde), .1, [])
 function peek(h) { return h.nextAt }
 assert.equal(horde.phase, 'active'); horde.integrity = 1; hitTree(peek(horde) + 1000)
 assert.equal(village.level, 1); assert.equal(horde.phase, 'idle')
})

test('a horde with no eligible player left vanishes without reward and without restoring levels', async () => {
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules; await rules.loadProfile(h.address)
 rules.updateHorde(10000, .1, []); rules.updateHorde(190000, .1, []); assert.equal(rules.horde.phase, 'active')
 h.removePlayer(h.address); rules.updateHorde(191000, .1, [])
 assert.equal(rules.livingZeno().length, 0); assert.equal(rules.horde.phase, 'idle'); assert.equal(rules.horde.nextAt, 0)
 assert.ok(!h.sends.some(s => s.type === 'pandoraFeedback' && /Defense reward/.test(s.data.text)))
})

test('the testing control lands a horde at once for an eligible player', async () => {
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules; await rules.loadProfile(h.address)
 rules.updateHorde(10000, .1, []); assert.equal(rules.horde.phase, 'idle')
 h.handlers.get('testHordeRequest')({ requested: true }, { from: h.address })
 rules.updateHorde(10001, .1, []); assert.equal(rules.horde.phase, 'active'); assert.equal(rules.livingZeno().length, 3)
})

test('the Warlord joins every sixth horde for two or more explorers, takes the place of two Zeno and never grows the group', async () => {
 const hr = harness().load('src/shared/horde.ts')
 for (const size of [3, 5, 8, 10]) { const group = Array.from(hr.withWarlord(hr.hordeComposition(size))); assert.equal(group.length, size - 1); assert.equal(group.filter(r => r === 'warlord').length, 1) }
 assert.equal(hr.zenoCellCount('warlord', 0.99), 3)
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules; await rules.loadProfile(h.address)
 h.addPlayer('0xsecond'); (await rules.loadProfile('0xsecond')).tutorialStage = 6
 let now = 10000
 const land = () => { rules.horde.nextAt = now; rules.updateHorde(now, .1, []); const roles = Array.from(rules.livingZeno(), z => z.zeno); for (const z of rules.livingZeno()) z.health = 0; now += 100000; rules.updateHorde(now, .1, []); now += 100000; return roles }
 for (let i = 1; i <= 5; i++) assert.ok(!land().includes('warlord'), 'horde ' + i)
 const sixth = land(); assert.ok(sixth.includes('warlord')); assert.equal(sixth.length, 4)
 for (let i = 1; i <= 5; i++) assert.ok(!land().includes('warlord'))
 // The sixth one with a single explorer is a normal group and the count starts again.
 h.removePlayer('0xsecond'); const alone = land(); assert.equal(alone.length, 3); assert.ok(!alone.includes('warlord')); assert.equal(rules.horde.sinceBoss, 0)
})

test('the Warlord announces its area attacks and only hurts explorers still inside the mark', async () => {
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address)
 rules.updateHorde(10000, .1, [])
 h.handlers.get('testHordeRequest')({ requested: true, boss: true }, { from: h.address })
 rules.updateHorde(10001, .1, [])
 const boss = rules.livingZeno().find(z => z.zeno === 'warlord'); assert.ok(boss); assert.equal(boss.tier, 'guardian')
 for (const z of rules.livingZeno()) if (z !== boss) z.health = 0
 const defender = () => [{ address: h.address, position: { ...h.position } }]
 const standAt = d => Object.assign(h.position, { x: boss.position.x + d, y: boss.position.y, z: boss.position.z })
 standAt(5); boss.appearUntil = 0; boss.nextSpecialAt = 20000
 rules.updateHorde(20000, .1, defender()); assert.equal(boss.telegraph.kind, 'slam'); assert.equal(boss.telegraph.radius, 7); assert.equal(boss.telegraph.endsAt, 21600)
 const full = profile.health
 standAt(9); rules.updateHorde(21600, .1, defender()); await new Promise(r => setTimeout(r, 20)); assert.equal(profile.health, full, 'walked out of the slam')
 assert.equal(boss.telegraph, null)
 // The next one is the blast, aimed at where the explorer stands; staying there hurts.
 boss.nextSpecialAt = 40000; rules.updateHorde(40000, .1, defender()); assert.equal(boss.telegraph.kind, 'blast'); assert.equal(boss.telegraph.x, h.position.x)
 rules.updateHorde(41800, .1, defender()); await new Promise(r => setTimeout(r, 20)); assert.ok(profile.health < full)
})

test('the village work station lists the agents working for explorers who are online, with their production', async () => {
 const h = harness({ tutorialStage: 6, companions: { owned: ['Void_Sentinel', 'Ember_Golem_Orb'], active: 'Ember_Golem_Orb' } }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules; await rules.loadProfile(h.address)
 const station = () => { const sent = h.sends.filter(s => s.type === 'workStation'); return sent.length ? JSON.parse(sent.at(-1).data.json) : [] }
 h.tick(1500); assert.deepEqual(station(), [])
 await h.handlers.get('companionRequest')({ action: 'work', species: 'Void_Sentinel', value: '' }, { from: h.address })
 for (let i = 0; i < 12; i++) h.tick(1500)
 assert.equal(station().length, 1); assert.equal(station()[0].species, 'Void_Sentinel'); assert.ok(station()[0].amount >= 1)
 h.removePlayer(h.address); h.tick(1500); assert.deepEqual(station(), [])
})

test('training: one new action at a time against private targets, from parts to defence, without touching the shared village', async () => {
 const h = harness({ tutorialStage: 6, training: 1, defeated: 1, wood: 0, stone: 0 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), village = rules.getVillage(), me = { from: h.address }
 const flush = () => new Promise(r => setTimeout(r, 20))
 const tick = async (ms = 1200) => { h.tick(ms); await flush() }
 h.addPlayer('0xveteran'); (await rules.loadProfile('0xveteran')).tutorialStage = 6
 const seen = to => JSON.parse(h.sends.filter(s => s.type === 'enemySnapshot').at(-1) && h.sends.filter(s => s.type === 'enemySnapshot' && s.to === to).at(-1)?.data.enemiesJson || '[]')
 await tick()
 const target = () => seen(h.address).find(e => e.practice)
 assert.equal(target().id, 'Ember_Golem_Orb'); assert.ok(!seen('0xveteran').some(e => e.practice), 'nobody else sees the practice agent')
 const shared = rules.getTestEnemies().get('Ember_Golem_Orb')
 const approach = enemy => Object.assign(h.position, { x: enemy.position.x + 1, y: enemy.position.y, z: enemy.position.z })
 const beat = async () => { for (let i = 0; i < 12 && target() && target().health > 0; i++) { approach(target()); await tick(1500); await rules.handleAttack({ enemyId: target().id, tool: 'sword' }, h.address); await flush() } }
 const healthBefore = shared?.health, defeats = village.defeats
 await beat()
 assert.equal(village.defeats, defeats); assert.equal(shared?.health, healthBefore, 'the shared agent is untouched')
 // 1 parts: the step ends when they are picked up.
 const drops = h.sends.filter(s => s.type === 'partDropped' && s.data.part !== 'shard'); assert.equal(drops.length, 2); assert.equal(profile.training, 1)
 for (const { data } of drops) { Object.assign(h.position, { x: data.x, y: data.y, z: data.z }); await h.handlers.get('claimPartRequest')({ id: data.id }, me); await flush() }
 // 2 craft: Pandora provides the missing wood and stone.
 assert.equal(profile.training, 2); assert.equal(profile.wood, 5); assert.equal(profile.stone, 5)
 Object.assign(h.position, { x: 90.75, y: 1.44, z: 89 }); await h.handlers.get('workbenchRequest')({ action: 'craft_camera' }, me); await flush()
 assert.equal(profile.workbench.camera, true); assert.equal(profile.training, 3)
 // 3 photograph.
 await tick(); await tick(5000); approach(target()); await h.handlers.get('photoRequest')({ enemyId: target().id }, me); await flush()
 assert.equal(profile.training, 4); assert.ok(profile.achievements.includes('Ember_Golem_Orb'))
 // 4 hack: the new companion is not chosen automatically.
 await tick(2000); approach(target()); await h.handlers.get('hackRequest')({ enemyId: target().id }, me); await flush()
 for (let i = 0; i < 6; i++) await tick(900)
 assert.deepEqual(Array.from(profile.companions.owned), ['Ember_Golem_Orb']); assert.equal(profile.companions.active, ''); assert.equal(profile.training, 5)
 // 5 accompany and equip the rune.
 await h.handlers.get('companionRequest')({ action: 'activate', species: 'Ember_Golem_Orb', value: '' }, me); assert.equal(profile.training, 5)
 await h.handlers.get('companionRequest')({ action: 'rune_equip', species: 'Ember_Golem_Orb', value: 'might' }, me); await flush()
 assert.equal(profile.training, 6)
 // 6 defend: a private Zeno, no village horde while training.
 assert.equal(rules.livingZeno().length, 0); await tick(); await tick(5000)
 assert.ok(target().id.startsWith('zeno-practice-')); assert.ok(!seen('0xveteran').some(e => e.practice))
 const level = village.level; await beat(); await flush()
 assert.equal(profile.training, 0); assert.equal(village.level, level)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /Training complete/.test(s.data.text)))
 await tick(); assert.ok(!h.sends.filter(s => s.type === 'enemySnapshot').at(-1).data.enemiesJson.includes('"practice":true'))
})

test('training starts with the first delivery; explorers who finished earlier are not sent back and it can be skipped', async () => {
 const old = harness({ tutorialStage: 6 }), oldServer = old.load('src/server/pandoraServer.ts'); oldServer.setupPandoraServer()
 assert.equal((await oldServer.rules.loadProfile(old.address)).training, 0)
 const h = harness({ tutorialStage: 6, training: 3 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const profile = await server.rules.loadProfile(h.address); assert.equal(profile.training, 3)
 await h.handlers.get('skipTutorialRequest')({ ready: true }, { from: h.address }); assert.equal(profile.training, 0)
})

test('Zeno Cells: brutes always drop one, claiming stores it, old profiles migrate and the defence reward gives two', async () => {
 const wb = harness().load('src/shared/workbench.ts'), hr = harness().load('src/shared/horde.ts')
 assert.equal(wb.normalizeWorkbenchInventory({ parts: {} }).zenoCells, 0); assert.equal(wb.normalizeWorkbenchInventory({ zenoCells: -3 }).zenoCells, 0); assert.equal(wb.normalizeWorkbenchInventory({ zenoCells: 4 }).zenoCells, 4)
 assert.equal(hr.zenoCellCount('brute', 0.99), 1); assert.equal(hr.zenoCellCount('soldier', 0.39), 1); assert.equal(hr.zenoCellCount('soldier', 0.4), 0); assert.equal(hr.CELLS_FOR_DEFENCE, 2)
 const h = harness({ tutorialStage: 6, defeated: 3 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address)
 rules.updateHorde(10000, .1, []); rules.updateHorde(190000, .1, [])
 const brute = rules.livingZeno().find(z => z.zeno === 'brute'); brute.participants = { [h.address]: 1 }; rules.horde.hitters.add(h.address.toLowerCase())
 await rules.rewardEnemyDefeat(brute, 191000, h.address)
 const cell = h.sends.find(s => s.type === 'partDropped' && s.data.part === 'cell').data
 assert.ok(h.sends.filter(s => s.type === 'partDropped').every(s => s.data.part === 'cell'), 'Zeno drop only Zeno Cells')
 assert.equal(hr.ZENO.brute.scale, 1.5); assert.equal(hr.ZENO.soldier.scale, 1.3); assert.ok(hr.ZENO.soldier.speed <= 1.6 && hr.ZENO.brute.speed <= 1.2)
 assert.equal(profile.workbench.zenoCells, 0)
 Object.assign(h.position, { x: cell.x, y: cell.y, z: cell.z })
 await h.handlers.get('claimPartRequest')({ id: cell.id }, { from: h.address }); assert.equal(profile.workbench.zenoCells, 1)
 for (const z of rules.livingZeno()) { z.participants = { [h.address]: 1 }; await rules.rewardEnemyDefeat(z, 192000, h.address) }
 const before = h.sends.filter(s => s.type === 'partDropped' && s.data.part === 'cell').length
 rules.updateHorde(193000, .1, []); await new Promise(r => setTimeout(r, 20))
 assert.equal(h.sends.filter(s => s.type === 'partDropped' && s.data.part === 'cell').length - before, 2)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /2 Zeno Cells/.test(s.data.text)))
})

test('Tech Detector: crafted once at the workbench with Zeno Cells, then scans the closest wild agent with a cooldown', async () => {
 const h = harness({ tutorialStage: 6, defeated: 3, workbench: { parts: { gear: 3 }, zenoCells: 2 } }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), craft = h.handlers.get('workbenchRequest'), scan = h.handlers.get('scanRequest')
 const wb = h.load('src/shared/workbench.ts')
 assert.equal(wb.detectorDiscovered(wb.normalizeWorkbenchInventory({ zenoCells: 1 })), true); assert.equal(wb.detectorDiscovered(wb.normalizeWorkbenchInventory({})), false)
 assert.equal(wb.normalizeWorkbenchInventory({ parts: {} }).detector, false)
 Object.assign(h.position, { x: 0, y: 0, z: 0 })
 await craft({ action: 'craft_detector' }, { from: h.address }); assert.equal(profile.workbench.detector, false)            // not at the bench
 Object.assign(h.position, { x: 90.75, y: 1.44, z: 90.7 })
 await Promise.all([craft({ action: 'craft_detector' }, { from: h.address }), craft({ action: 'craft_detector' }, { from: h.address })])
 assert.equal(profile.workbench.detector, true); assert.equal(profile.workbench.zenoCells, 0); assert.equal(wb.totalParts(profile.workbench), 1)
 // Scan: nearest living wild agent, then a recharge.
 const agents = [...rules.getTestEnemies().values()].filter(e => !e.zeno)
 await scan({ requested: true }, { from: h.address })
 const result = h.sends.filter(s => s.type === 'scanResult').at(-1).data
 assert.equal(result.found, true); assert.ok(result.distance > 0)
 const nearest = agents.filter(e => e.health > 0).sort((a, b) => Math.hypot(a.position.x - h.position.x, a.position.z - h.position.z) - Math.hypot(b.position.x - h.position.x, b.position.z - h.position.z))[0]
 assert.ok(result.distance <= Math.hypot(nearest.position.x - h.position.x, nearest.position.z - h.position.z) + 0.01 || result.distance <= 60)
 const count = h.sends.filter(s => s.type === 'scanResult').length
 await scan({ requested: true }, { from: h.address }); assert.equal(h.sends.filter(s => s.type === 'scanResult').length, count)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /recharging/.test(s.data.text)))
 // Far from every agent: it says so.
 const far = harness({ tutorialStage: 6, workbench: { detector: true } }), fs = far.load('src/server/pandoraServer.ts'); fs.setupPandoraServer(); await fs.rules.loadProfile(far.address)
 Object.assign(far.position, { x: 500, y: 0, z: 500 }); await far.handlers.get('scanRequest')({ requested: true }, { from: far.address })
 assert.equal(far.sends.filter(s => s.type === 'scanResult').at(-1).data.found, false)
 assert.ok(far.sends.some(s => s.type === 'pandoraFeedback' && /No wild agents/.test(s.data.text)))
})

test('Improved axe and pickaxe: progressive recipes, one version per family, double hits without changing the node yield', async () => {
 const h = harness({ tutorialStage: 6, defeated: 0, collected: 10, wood: 40, stone: 40, workbench: { parts: { gear: 9 } } }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), craft = h.handlers.get('workbenchRequest')
 const wb = h.load('src/shared/workbench.ts')
 Object.assign(h.position, { x: 90.75, y: 1.44, z: 90.7 })
 await craft({ action: 'craft_axe' }, { from: h.address }); assert.equal(profile.workbench.improvedAxe, false)   // not discovered yet (collected 10 < 25)
 await craft({ action: 'equip_improved_axe' }, { from: h.address }); assert.equal(profile.workbench.axeVersion, 'basic')
 profile.collected = 30
 await Promise.all([craft({ action: 'craft_axe' }, { from: h.address }), craft({ action: 'craft_axe' }, { from: h.address })])
 assert.equal(profile.workbench.improvedAxe, true); assert.equal(profile.wood, 28); assert.equal(profile.stone, 34); assert.equal(wb.totalParts(profile.workbench), 6)
 await craft({ action: 'craft_pickaxe' }, { from: h.address }); assert.equal(profile.workbench.improvedPickaxe, false)   // needs 50 collected
 profile.collected = 60; await craft({ action: 'craft_pickaxe' }, { from: h.address })
 assert.equal(profile.workbench.improvedPickaxe, true); assert.equal(profile.stone, 22); assert.equal(profile.wood, 22)
 assert.equal(wb.gatherWeight(profile.workbench, 'wood'), 1)                       // basic selected until equipped
 await craft({ action: 'equip_improved_axe' }, { from: h.address }); assert.equal(wb.gatherWeight(profile.workbench, 'wood'), 2); assert.equal(wb.gatherWeight(profile.workbench, 'stone'), 1)
 await craft({ action: 'equip_basic_axe' }, { from: h.address }); assert.equal(profile.workbench.axeVersion, 'basic')
 await craft({ action: 'equip_improved_axe' }, { from: h.address })
 // A 3-hit tree falls in 2 hits with the improved axe (2 + the remaining 1) and still yields 15 wood in total.
 const node = h.load('src/shared/worldLayout.ts').WORLD_RESOURCES.find(n => n.kind === 'wood' && n.hitsRequired === 3)
 Object.assign(h.position, { x: node.position.x, y: node.position.y, z: node.position.z })
 const gather = h.handlers.get('gatherRequest'), before = profile.wood
 await gather({ kind: 'wood', nodeId: node.id }, { from: h.address }); assert.equal(profile.wood - before, 10)
 h.tick(1000); await gather({ kind: 'wood', nodeId: node.id }, { from: h.address }); assert.equal(profile.wood - before, 15)
 h.tick(1000); await gather({ kind: 'wood', nodeId: node.id }, { from: h.address }); assert.equal(profile.wood - before, 15)   // depleted
 assert.equal(wb.normalizeWorkbenchInventory({ improvedAxe: false, axeVersion: 'improved' }).axeVersion, 'basic')
})

test('Companions: hack needs range, level and time without damage, grants one copy per species and applies the passive', async () => {
 const comp = harness().load('src/shared/companions.ts')
 assert.equal(comp.hackBlocker({ species: 'Aegis_Core', owned: [], agentAlive: true, agentLevel: 1, playerLevel: 1, distance: 1, now: 0, readyAt: 0 }), undefined)          // any wild agent can be hacked
 assert.equal(comp.hackBlocker({ species: 'Sentinel_Core', owned: [], agentAlive: true, agentLevel: 1, playerLevel: 1, distance: 1, now: 0, readyAt: 0 }), 'The bracelet cannot hack this agent.')   // Pandora stays free
 assert.equal(comp.COMPANION_IDS.length, 17)
 assert.match(comp.hackBlocker({ species: 'Aegis_Core', owned: ['Void_Sentinel', 'Ember_Golem_Orb', 'Rose_Quartz_Arcana'], agentAlive: true, agentLevel: 1, playerLevel: 1, distance: 1, now: 0, readyAt: 0 }), /Release one/)
 assert.equal(comp.normalizeCompanions({ owned: ['Void_Sentinel', 'Ember_Golem_Orb', 'Rose_Quartz_Arcana', 'Aegis_Core'] }).owned.length, 3)
 assert.match(comp.hackBlocker({ species: 'Void_Sentinel', owned: ['Void_Sentinel'], agentAlive: true, agentLevel: 1, playerLevel: 1, distance: 1, now: 0, readyAt: 0 }), /already/)
 assert.match(comp.hackBlocker({ species: 'Void_Sentinel', owned: [], agentAlive: true, agentLevel: 9, playerLevel: 5, distance: 1, now: 0, readyAt: 0 }), /too strong/)
 assert.equal(comp.hackBlocker({ species: 'Void_Sentinel', owned: [], agentAlive: true, agentLevel: 7, playerLevel: 5, distance: 8, now: 0, readyAt: 0 }), undefined)
 assert.deepEqual({ ...comp.normalizeCompanions({ owned: ['Void_Sentinel', 'Void_Sentinel', 'Nope'], active: 'Ember_Golem_Orb' }) }.owned.length, 1)
 assert.equal(comp.normalizeCompanions({ owned: ['Void_Sentinel'], active: 'Void_Sentinel' }).active, 'Void_Sentinel'); assert.equal(comp.normalizeCompanions(null).owned.length, 0)
 assert.equal(comp.combatMultiplier({ owned: ['Ember_Golem_Orb'], active: 'Ember_Golem_Orb' }), 1.1); assert.equal(comp.combatMultiplier({ owned: [], active: '' }), 1)
 assert.equal(comp.damageTakenMultiplier({ owned: ['Void_Sentinel'], active: 'Void_Sentinel' }), 0.9)
 assert.equal(comp.gatherExtra({ owned: ['Rose_Quartz_Arcana'], active: 'Rose_Quartz_Arcana' }, 0.1), 3); assert.equal(comp.gatherExtra({ owned: ['Rose_Quartz_Arcana'], active: 'Rose_Quartz_Arcana' }, 0.5), 0)

 const h = harness({ tutorialStage: 6, xp: 0 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), hack = h.handlers.get('hackRequest')
 const agent = [...rules.getTestEnemies().values()].find(e => e.id === 'Void_Sentinel'); agent.level = 1; agent.appearUntil = 0
 Object.assign(h.position, { x: agent.position.x + 30, y: agent.position.y, z: agent.position.z })
 await hack({ enemyId: 'Void_Sentinel' }, { from: h.address }); assert.equal(h.sends.filter(s => s.type === 'hackStarted').length, 0)   // too far
 Object.assign(h.position, { x: agent.position.x + 3, y: agent.position.y, z: agent.position.z })
 await hack({ enemyId: 'Void_Sentinel' }, { from: h.address }); assert.equal(h.sends.filter(s => s.type === 'hackStarted').length, 1)
 await hack({ enemyId: 'Void_Sentinel' }, { from: h.address }); assert.equal(h.sends.filter(s => s.type === 'hackStarted').length, 1)   // already hacking
 h.tick(2000); await new Promise(r => setTimeout(r, 20)); assert.equal(profile.companions.owned.length, 0)                 // not finished
 h.tick(2100); await new Promise(r => setTimeout(r, 30))
 assert.deepEqual(Array.from(profile.companions.owned), ['Void_Sentinel']); assert.equal(profile.companions.active, 'Void_Sentinel'); assert.equal(agent.health, 0)
 assert.ok(h.sends.some(s => s.type === 'hackResult' && s.data.ok === true))
 // Interrupted by damage: nothing is granted and the agent is alerted.
 const other = [...rules.getTestEnemies().values()].find(e => e.id === 'Ember_Golem_Orb'); other.level = 1; other.appearUntil = 0
 Object.assign(h.position, { x: other.position.x + 3, y: other.position.y, z: other.position.z }); h.tick(31000)
 await hack({ enemyId: 'Ember_Golem_Orb' }, { from: h.address }); assert.equal(h.sends.filter(s => s.type === 'hackStarted').length, 2)
 h.tick(100); await rules.applyEnemyDamage(h.address, other); h.tick(300); await new Promise(r => setTimeout(r, 20))
 assert.ok(h.sends.some(s => s.type === 'hackResult' && s.data.ok === false && /hit/.test(s.data.reason))); assert.equal(profile.companions.owned.length, 1); assert.equal(other.mode, 'chase')
 // The cooldown blocks an immediate retry; choosing a companion needs ownership.
 await hack({ enemyId: 'Ember_Golem_Orb' }, { from: h.address }); assert.equal(h.sends.filter(s => s.type === 'hackStarted').length, 2)
 const choose = h.handlers.get('companionRequest')
 await choose({ action: 'activate', species: 'Ember_Golem_Orb' }, { from: h.address }); assert.equal(profile.companions.active, 'Void_Sentinel')
 await choose({ action: 'dismiss', species: '' }, { from: h.address }); assert.equal(profile.companions.active, '')
 await choose({ action: 'activate', species: 'Void_Sentinel' }, { from: h.address }); assert.equal(profile.companions.active, 'Void_Sentinel')
 // Releasing frees a place, returns the runes and forgets uncollected production.
 profile.companions.stored.Void_Sentinel = 4
 await choose({ action: 'release', species: 'Ember_Golem_Orb' }, { from: h.address }); assert.equal(profile.companions.owned.length, 1)    // not owned: ignored
 await choose({ action: 'release', species: 'Void_Sentinel' }, { from: h.address })
 assert.equal(profile.companions.owned.length, 0); assert.equal(profile.companions.active, ''); assert.equal(profile.companions.stored.Void_Sentinel, undefined)
 assert.equal(profile.companions.equipped.Void_Sentinel, undefined); assert.ok(profile.companions.runes.includes('might'))
})

test('Companion work posts and runes: capped production only while online, collected at the village, runes earned from milestones', async () => {
 const comp = harness().load('src/shared/companions.ts')
 const n = comp.normalizeCompanions({ owned: ['Ember_Golem_Orb', 'Void_Sentinel'], active: 'Ember_Golem_Orb', working: ['Ember_Golem_Orb', 'Void_Sentinel', 'Void_Sentinel', 'Nope'], stored: { Void_Sentinel: 99, Rose_Quartz_Arcana: 5 }, runes: ['might', 'might', 'bogus', 'ward'],
  equipped: { Ember_Golem_Orb: ['might', 'ward', 'harvest', 'might'], Void_Sentinel: ['might', 'ward'] } })
 assert.deepEqual(Array.from(n.working), ['Void_Sentinel']); assert.equal(n.stored.Void_Sentinel, 30); assert.equal(n.stored.Rose_Quartz_Arcana, undefined)
 assert.deepEqual(Array.from(n.runes), ['might', 'ward']); assert.deepEqual(Array.from(n.equipped.Ember_Golem_Orb), ['might', 'ward']); assert.equal(n.equipped.Void_Sentinel, undefined)   // a rune is on one companion at a time
 assert.equal(comp.workPosts(1), 1); assert.equal(comp.workPosts(4), 2); assert.equal(comp.workPosts(8), 3); assert.equal(comp.workPosts(50), 3)
 assert.equal(comp.combatMultiplier({ owned: ['Ember_Golem_Orb'], active: 'Ember_Golem_Orb', working: [], stored: {}, runes: ['might'], equipped: { Ember_Golem_Orb: ['might'] } }), 1.1 + 0.05)

 const h = harness({ tutorialStage: 6, defeated: 9, xp: 0, companions: { owned: ['Ember_Golem_Orb', 'Void_Sentinel', 'Rose_Quartz_Arcana'], active: 'Ember_Golem_Orb' } })
 const server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), ask = h.handlers.get('companionRequest'), village = rules.getVillage()
 // Posts: level 1 has one; the active companion cannot work; a second request is refused until the village grows.
 await ask({ action: 'work', species: 'Ember_Golem_Orb', value: '' }, { from: h.address }); assert.equal(profile.companions.working.length, 0)
 await ask({ action: 'work', species: 'Void_Sentinel', value: '' }, { from: h.address }); assert.deepEqual(Array.from(profile.companions.working), ['Void_Sentinel'])
 await ask({ action: 'work', species: 'Rose_Quartz_Arcana', value: '' }, { from: h.address }); assert.deepEqual(Array.from(profile.companions.working), ['Void_Sentinel'])
 // Production: one unit per 10 s while connected, no catch-up for offline time, capped at 30.
 for (let i = 0; i < 6; i++) { h.tick(2000); await new Promise(r => setTimeout(r, 5)) }
 assert.equal(profile.companions.stored.Void_Sentinel, 1)
 h.removePlayer(h.address); for (let i = 0; i < 8; i++) h.tick(2000); h.addPlayer(h.address)
 assert.equal(profile.companions.stored.Void_Sentinel, 1)
 profile.companions.stored.Void_Sentinel = 30; for (let i = 0; i < 8; i++) h.tick(2000); assert.equal(profile.companions.stored.Void_Sentinel, 30)
 // Collection needs the village and moves the production to the carried resources.
 Object.assign(h.position, { x: 0, y: 0, z: 0 }); await ask({ action: 'collect', species: '', value: '' }, { from: h.address }); assert.equal(profile.wood, 0)
 Object.assign(h.position, { x: 80, y: 2.7, z: 82.5 }); await ask({ action: 'collect', species: '', value: '' }, { from: h.address })
 assert.equal(profile.wood, 30); assert.equal(profile.companions.stored.Void_Sentinel, undefined)
 await ask({ action: 'activate', species: 'Void_Sentinel', value: '' }, { from: h.address }); assert.equal(profile.companions.working.length, 0)   // activating takes it off its post
 // Runes: the 10th defeat earns Ward and equips it on the active companion; equipping moves it, three at most.
 const enemy = rules.getTestEnemies().values().next().value; enemy.participants = { [h.address]: 1 }; await rules.rewardEnemyDefeat(enemy, 10000, h.address)
 assert.deepEqual(Array.from(profile.companions.runes), ['might', 'ward']); assert.deepEqual(Array.from(profile.companions.equipped.Void_Sentinel), ['might', 'ward'])
 await ask({ action: 'rune_equip', species: 'Ember_Golem_Orb', value: 'ward' }, { from: h.address }); assert.deepEqual(Array.from(profile.companions.equipped.Ember_Golem_Orb), ['ward']); assert.deepEqual(Array.from(profile.companions.equipped.Void_Sentinel), ['might'])
 await ask({ action: 'rune_equip', species: 'Ember_Golem_Orb', value: 'harvest' }, { from: h.address }); assert.deepEqual(Array.from(profile.companions.equipped.Ember_Golem_Orb), ['ward'])   // not earned yet
 await ask({ action: 'rune_unequip', species: 'Ember_Golem_Orb', value: 'ward' }, { from: h.address }); assert.equal(profile.companions.equipped.Ember_Golem_Orb.length, 0)
 // Harvest: delivering 50 resources in total.
 Object.assign(h.position, h.load('src/shared/tutorial.ts').DELIVERY_POINTS[0]); profile.wood = 30; profile.stone = 20
 await h.handlers.get('deliverRequest')({}, { from: h.address }); assert.ok(profile.companions.runes.includes('harvest')); assert.equal(profile.delivered, 50)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /Rune obtained: Rune of Harvest/.test(s.data.text)))
})

test('Camera and Library: shared entries, personal achievements, range, cooldown and no blocking of captures', async () => {
 const lib = harness().load('src/shared/library.ts')
 assert.equal(lib.LIBRARY.length, 7); assert.equal(lib.LIBRARY.filter(e => e.ready).length, 7)
 assert.equal(lib.libraryEntryFor({ id: 'zeno-9', name: 'Zeno Warlord' }).id, 'zeno-warlord')
 assert.equal(lib.libraryEntryFor({ id: 'Void_Sentinel', name: 'Void Sentinel' }).id, 'Void_Sentinel'); assert.equal(lib.libraryEntryFor({ id: 'zeno-4', name: 'Zeno Brute' }).id, 'zeno-brute')
 assert.equal(lib.libraryEntryFor({ id: 'Aegis_Core', name: 'Aegis Core' }), undefined)                                  // not a V1 entry
 assert.deepEqual(Array.from(lib.normalizeAchievements(['Void_Sentinel', 'Void_Sentinel', 'zeno-boss', 'x'])), ['Void_Sentinel'])
 assert.equal(Object.keys(lib.normalizeLibrary({ Void_Sentinel: { by: 'A', at: 1 }, 'zeno-boss': { by: 'B', at: 1 }, bogus: { by: 'C' } })).length, 1)

 const h = harness({ tutorialStage: 6, workbench: { camera: true } }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), photo = h.handlers.get('photoRequest'), village = rules.getVillage()
 h.addPlayer('0xally'); const ally = await rules.loadProfile('0xally'); ally.tutorialStage = 6; ally.workbench.camera = true
 const agent = [...rules.getTestEnemies().values()].find(e => e.id === 'Void_Sentinel'); agent.appearUntil = 0
 const results = () => h.sends.filter(s => s.type === 'photoResult').map(s => s.data)
 Object.assign(h.position, { x: agent.position.x + 60, y: agent.position.y, z: agent.position.z })
 await photo({ enemyId: 'Void_Sentinel' }, { from: h.address }); assert.equal(results().at(-1).ok, false); assert.equal(profile.achievements.length, 0)   // too far
 h.tick(2000); Object.assign(h.position, { x: agent.position.x + 6, y: agent.position.y, z: agent.position.z })
 await photo({ enemyId: 'Aegis_Core' }, { from: h.address }); assert.equal(results().at(-1).ok, false)                    // not a V1 subject
 h.tick(2000); await photo({ enemyId: 'Void_Sentinel' }, { from: h.address })
 assert.equal(results().at(-1).ok, true); assert.equal(results().at(-1).first, true); assert.deepEqual(Array.from(profile.achievements), ['Void_Sentinel']); assert.ok(village.library.Void_Sentinel)
 assert.ok(h.sends.some(s => s.type === 'libraryState'))
 await photo({ enemyId: 'Void_Sentinel' }, { from: h.address }); const count = results().length                                 // inside the cooldown: ignored
 h.tick(2000); await photo({ enemyId: 'Void_Sentinel' }, { from: h.address }); assert.equal(results().length, count + 1); assert.equal(results().at(-1).ok, false); assert.equal(profile.achievements.length, 1)   // already in the album
 // A late player still earns the personal achievement, and the entry keeps its first discoverer.
 await photo({ enemyId: 'Void_Sentinel' }, { from: '0xally' }); assert.equal(results().at(-1).ok, true); assert.equal(results().at(-1).first, false); assert.deepEqual(Array.from(ally.achievements), ['Void_Sentinel'])
 assert.equal(village.library.Void_Sentinel.by, results().at(-1).by)
 // Photographing blocks neither the capture nor anything else: the agent is still hackable and alive.
 assert.ok(agent.health > 0); assert.equal(profile.companions.owned.length, 0)
 // A Zeno counts too, but not once defeated.
 rules.horde.nextAt = 1; rules.updateHorde(2, .1, [])
 const zeno = rules.livingZeno().find(z => z.zeno === 'soldier'); zeno.appearUntil = 0; Object.assign(h.position, { x: zeno.position.x + 3, y: zeno.position.y, z: zeno.position.z })
 h.tick(2000); await photo({ enemyId: zeno.id }, { from: h.address }); assert.ok(profile.achievements.includes('zeno-soldier'))
 const brute = rules.livingZeno().find(z => z.zeno === 'brute'); brute.appearUntil = 0; brute.health = 0; Object.assign(h.position, { x: brute.position.x + 3, y: brute.position.y, z: brute.position.z })
 h.tick(2000); await photo({ enemyId: brute.id }, { from: h.address }); assert.ok(!profile.achievements.includes('zeno-brute'))
 // Before the tutorial is done the camera does nothing.
 const early = harness({ tutorialStage: 3 }), es = early.load('src/server/pandoraServer.ts'); es.setupPandoraServer(); const ep = await es.rules.loadProfile(early.address)
 await early.handlers.get('photoRequest')({ enemyId: 'Void_Sentinel' }, { from: early.address }); assert.equal(ep.achievements.length, 0)
})

test('Camera is crafted once at the workbench and photos need it', async () => {
 const h = harness({ tutorialStage: 6, defeated: 2, wood: 12, stone: 12, workbench: { parts: { gear: 5 } } }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), craft = h.handlers.get('workbenchRequest')
 const agent = [...rules.getTestEnemies().values()].find(e => e.id === 'Void_Sentinel'); agent.appearUntil = 0
 Object.assign(h.position, { x: agent.position.x + 4, y: agent.position.y, z: agent.position.z })
 await h.handlers.get('photoRequest')({ enemyId: 'Void_Sentinel' }, { from: h.address }); assert.equal(profile.achievements.length, 0)
 await craft({ action: 'craft_camera' }, { from: h.address }); assert.equal(profile.workbench.camera, false)   // away from the bench
 Object.assign(h.position, { x: 90.75, y: 1.44, z: 90.7 })
 await Promise.all([craft({ action: 'craft_camera' }, { from: h.address }), craft({ action: 'craft_camera' }, { from: h.address })])
 assert.equal(profile.workbench.camera, true); assert.equal(profile.wood, 7); assert.equal(profile.stone, 7)
 const names = h.load('src/shared/agentNames.ts'); assert.equal(names.agentName('Void_Sentinel'), 'Umbrek'); assert.equal(names.agentName('Sentinel_Core'), 'Pandora'); assert.equal(agent.name, 'Umbrek')
 const guide = h.load('src/shared/guide.ts').GUIDE; assert.ok(guide.length >= 8 && guide.some(page => /workbench/i.test(page.title)))
})

test('an explorer in the tutorial plays apart: private resources and no hordes', async () => {
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, veteran = await rules.loadProfile(h.address)
 h.addPlayer('0xnewbie'); const rookie = await rules.loadProfile('0xnewbie'); rookie.tutorialStage = 2; rookie.guideMet = true
 const node = h.load('src/shared/worldLayout.ts').WORLD_RESOURCES.find(n => n.kind === 'fruit' && n.hitsRequired === 1)
 Object.assign(h.position, { x: node.position.x, y: node.position.y, z: node.position.z })
 const gather = h.handlers.get('gatherRequest')
 await gather({ kind: 'fruit', nodeId: node.id }, { from: h.address }); assert.equal(veteran.fruit, 5)
 h.tick(1000); await gather({ kind: 'fruit', nodeId: node.id }, { from: '0xnewbie' }); assert.equal(rookie.fruit, 5, 'the node the village depleted is still there for the newcomer')
 const sent = h.sends.filter(s => s.type === 'resourceSnapshot'); assert.ok(sent.length >= 2)
 // Hordes: the newcomer neither counts nor receives the warnings.
 h.sends.length = 0
 rules.horde.nextAt = 1; rules.updateHorde(2, .1, []); assert.equal(rules.livingZeno().length, 3)
 const told = h.sends.filter(s => s.type === 'pandoraFeedback' && /ZENO ATTACK/.test(s.data.text))
 assert.equal(told.length, 1)
})

test('ten runes: seven hidden on the map are collected once by each explorer at their spot and equip on the active agent', async () => {
 const comp = harness().load('src/shared/companions.ts')
 assert.equal(comp.RUNE_IDS.length, 10); assert.equal(Object.values(comp.RUNES).filter(r => r.spot).length, 7)
 assert.equal(comp.runeEarned('swiftness', { companionsOwned: 3, defeated: 999, delivered: 999 }), false)
 const h = harness({ tutorialStage: 6, companions: { owned: ['Void_Sentinel'], active: 'Void_Sentinel' } }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), claim = h.handlers.get('runeClaimRequest')
 const ground = h.load('src/shared/terrainGrid.ts')
 for (const rune of Object.values(comp.RUNES).filter(r => r.spot)) assert.equal(ground.groundKind(rune.spot.x, rune.spot.z), 0, rune.id + ' must be on open ground')
 const spot = comp.RUNES.vitality.spot
 Object.assign(h.position, { x: spot.x + 30, y: 2, z: spot.z }); await claim({ rune: 'vitality' }, { from: h.address }); assert.equal(profile.companions.runes.includes('vitality'), false)
 Object.assign(h.position, { x: spot.x + 1, y: 2, z: spot.z })
 await claim({ rune: 'might' }, { from: h.address }); assert.equal(profile.companions.runes.includes('might'), false)       // not a map rune
 await Promise.all([claim({ rune: 'vitality' }, { from: h.address }), claim({ rune: 'vitality' }, { from: h.address })])
 assert.equal(profile.companions.runes.filter(r => r === 'vitality').length, 1); assert.deepEqual(Array.from(profile.companions.equipped.Void_Sentinel), ['vitality'])
 const snap = h.sends.filter(s => s.type === 'playerSnapshot').at(-1)
 assert.equal(JSON.parse(snap.data.profileJson).maxHealth, 120, 'Vitality adds 20 health')
 assert.equal(comp.hasRune(profile.companions, 'vitality'), true); assert.equal(comp.hasRune({ ...profile.companions, active: '' }, 'vitality'), false)
})

test('acting together: allied strikes hit harder, a shared defence pays more, and returning explorers hear what changed', async () => {
 const social = harness().load('src/shared/social.ts')
 assert.equal(social.defenceBonusXp(1), 0); assert.equal(social.defenceBonusXp(3), 40); assert.equal(social.defenceBonusXp(9), 60)
 assert.match(social.nextGoal({ camera: false, companions: 0, runes: [], album: [] }, 3), /Camera/)
 assert.match(social.returnSummary({ level: 2, library: 0, at: 0 }, { level: 4, library: 2 }, { wood: 10, stone: 50, fruit: 5 }, 'x'), /grew from level 2 to 4.*2 new entries.*needs stone.*next goal: x/)
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, profile = await rules.loadProfile(h.address), attack = h.handlers.get('attackRequest')
 const enemy = rules.getTestEnemies().values().next().value; enemy.appearUntil = 0; enemy.health = enemy.maxHealth = 1000
 Object.assign(h.position, { x: enemy.position.x + 1, y: enemy.position.y, z: enemy.position.z })
 await attack({ enemyId: enemy.id, tool: 'sword' }, { from: h.address }); const alone = 1000 - enemy.health
 enemy.participants['0xally'] = 10000; h.tick(2000); enemy.health = 1000
 await attack({ enemyId: enemy.id, tool: 'sword' }, { from: h.address }); const together = 1000 - enemy.health
 assert.ok(together > alone, together + ' > ' + alone)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /Allied strike/.test(s.data.text)))
 // Welcome back only after a while, once.
 const back = harness({ tutorialStage: 6, visit: { level: 1, library: 0, at: -4000000 } }), bs = back.load('src/server/pandoraServer.ts'); bs.setupPandoraServer()
 await back.handlers.get('connectPandora')({ ready: true }, { from: back.address }); await new Promise(r => setTimeout(r, 20))
 assert.equal(back.sends.filter(s => s.type === 'returnSummary').length, 1)
 await back.handlers.get('connectPandora')({ ready: true }, { from: back.address }); await new Promise(r => setTimeout(r, 20))
 assert.equal(back.sends.filter(s => s.type === 'returnSummary').length, 1)
})

test('END ZENO HORDE ends the active horde once, with pending Zeno, without rewards; it does nothing with no horde', async () => {
 const h = harness({ tutorialStage: 6 }), server = h.load('src/server/pandoraServer.ts'); server.setupPandoraServer()
 const rules = server.rules, horde = rules.horde, profile = await rules.loadProfile(h.address), end = () => h.handlers.get('testEndHordeRequest')({ requested: true }, { from: h.address })
 const results = () => h.sends.filter(s => s.type === 'hordeResult').length
 // No horde: a message, and nothing about the clock or the result changes.
 rules.updateHorde(10000, .1, []); const nextAt = horde.nextAt
 end(); assert.equal(horde.phase, 'idle'); assert.equal(horde.nextAt, nextAt); assert.equal(results(), 0)
 assert.ok(h.sends.some(s => s.type === 'pandoraFeedback' && /no Zeno horde/.test(s.data.text)))
 // Only announced: the warning is called off and a full interval starts again.
 h.tick(160000); rules.updateHorde(170000, .1, []); assert.equal(horde.phase, 'warning')
 end(); assert.equal(horde.phase, 'idle'); assert.equal(horde.portal, undefined); assert.equal(horde.nextAt, 170000 + 180000); assert.equal(results(), 0)
 // Active, with Zeno still waiting behind the portal: all of them go, the normal end follows and no reward is given.
 h.handlers.get('testHordeRequest')({ requested: true }, { from: h.address }); rules.updateHorde(171000, .1, [])
 assert.equal(horde.phase, 'active'); const enemies = rules.getTestEnemies()
 assert.ok([...enemies.values()].some(e => e.zeno && e.appearUntil > 171000), 'some Zeno have not stepped out yet')
 horde.hitters.add(h.address.toLowerCase()); const xp = profile.xp
 end(); await new Promise(r => setTimeout(r, 20))
 assert.equal(horde.phase, 'idle'); assert.equal(rules.livingZeno().length, 0); assert.ok(![...enemies.values()].some(e => e.zeno))
 assert.equal(horde.integrity, 200); assert.equal(horde.hitters.size, 0); assert.ok(horde.nextAt > 171000)
 assert.equal(results(), 1); assert.equal(profile.xp, xp); assert.ok(!h.sends.some(s => s.type === 'pandoraFeedback' && /Defense reward/.test(s.data.text)))
 assert.ok(h.sends.some(s => s.type === 'hordeState' && s.data.phase === 'idle' && s.data.remaining === 0))
 // Ending again, or the next server tick, gives no second result.
 end(); rules.updateHorde(172000, .1, []); await new Promise(r => setTimeout(r, 20)); assert.equal(results(), 1); assert.equal(horde.phase, 'idle')
})

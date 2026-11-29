const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs')
const script=require.resolve('../scripts/build-catalog.cjs')

// Loads the validator while rewriting the text of one catalog file, to prove each rule really fails when it should.
function validateWith(patch){
 const real=fs.readFileSync
 fs.readFileSync=function(file,...rest){
  let text=real.call(fs,file,...rest);const name=String(file).split('\\').join('/')
  if(typeof text==='string'&&name.includes('design/catalog/'))text=patch(name,text)
  return text}
 try{delete require.cache[script];return require(script).validate()}
 finally{fs.readFileSync=real;delete require.cache[script]}
}

test('the V1 catalog is consistent: every id resolves, drops and recipes line up, and gear matches the game',()=>{
 const {errors,summary}=validateWith((_,text)=>text)
 assert.deepEqual(errors,[])
 assert.ok(summary.items>=50&&summary.recipes>=30&&summary.runes===11&&summary.weapons===4&&summary.tools===11)
})

test('the validator rejects a recipe that uses an unknown item',()=>{
 const {errors}=validateWith((name,text)=>name.endsWith('recipes.json')?text.replace('"item": "common_shell"','"item": "ghost_item"'):text)
 assert.ok(errors.some(e=>e.includes('unknown input ghost_item')))
})

test('the validator rejects base tool numbers that drift from src/shared/tools.ts',()=>{
 const {errors}=validateWith((name,text)=>name.endsWith('weapons.json')?text.replace('"damage": 20','"damage": 25'):text)
 assert.ok(errors.some(e=>e.includes('differs from src/shared/tools.ts')))
})

test('the validator rejects overlapping level ranges and runes without their trigger',()=>{
 const overlap=validateWith((name,text)=>name.endsWith('pieces.json')?text.replace('"maxLevel": 9','"maxLevel": 12'):text)
 assert.ok(overlap.errors.some(e=>e.includes('rarity tiers')&&e.includes('overlap')))
 const trigger=validateWith((name,text)=>name.endsWith('runes.json')?text.replace('"trigger": "owner_weapon_hit"','"trigger": ""'):text)
 assert.ok(trigger.errors.some(e=>e.includes('needs its trigger event')))
})

test('the validator rejects a material recipe that unlocks before the material exists',()=>{
 const {errors}=validateWith((name,text)=>name.endsWith('recipes.json')?text.replace('"id": "craft_resonance_spear"','"id": "craft_resonance_spear"').replace(/("output": \{\s*"item": "resonance_spear",\s*"qty": 1\s*\},\s*"seconds": 10,\s*"unlock": )10/,'$12'):text)
 assert.ok(errors.some(e=>e.includes('craft_resonance_spear')&&e.includes('blue_quartz')))
})

test('src/shared/catalog.ts is generated from the JSON and is up to date',()=>{
 const {validate,generate,OUT}=require(script),{errors,data}=validate()
 assert.deepEqual(errors,[])
 assert.equal(fs.readFileSync(OUT,'utf8'),generate(data),'run: node scripts/build-catalog.cjs --write')
})

test('piece rarity follows the village level for every enemy, and no recipe unlocks before its pieces exist',()=>{
 const agentRow=validateWith((name,text)=>name.endsWith('pieces.json')?text.replace('"levelBasis": "village"','"levelBasis": "agent"'):text)
 assert.ok(agentRow.errors.some(e=>e.includes('levelBasis must be village')))
 const early=validateWith((name,text)=>name.endsWith('recipes.json')?text.replace(/("item": "runic_sword",\s*"qty": 1\s*\},\s*"seconds": 20,\s*"unlock": )35/,'$110'):text)
 assert.ok(early.errors.some(e=>e.includes('craft_runic_sword')&&e.includes('first drops at level 35')))
})

test('piece drops follow the village level: common early, higher rarities later, aliens included',()=>{
 const ts=require('typescript'),vm=require('vm')
 const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/shared/catalog.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,Object,Number})
 const low=exports.pieceDropsFor('mosslit_sentinel',1),mid=exports.pieceDropsFor('mosslit_sentinel',20),high=exports.pieceDropsFor('mosslit_sentinel',40)
 assert.ok(low.length>0&&mid.length>0&&high.length>0)
 assert.ok(low.every(d=>d.item.startsWith('common_')),'a young village yields common pieces')
 assert.ok(mid.every(d=>d.item.startsWith('rare_')),'rare pieces from village level 10')
 assert.ok(high.every(d=>d.item.startsWith('epic_')),'epic pieces from village level 35')
 // (length checks: arrays built inside the vm context do not compare equal to arrays from this one)
 assert.equal(exports.pieceDropsFor('nobody',5).length,0)
 assert.ok(exports.pieceDropsFor('alien_queen',60).some(d=>d.item==='alien_core_fragment'))
})

// Validates the V1 catalog in design/catalog/*.json (items, recipes, piece drops, weapons, tools, runes) and generates
// src/shared/catalog.ts from it. The JSON files are the source of truth; the generated file is never edited by hand.
// Run from the project root: node scripts/build-catalog.cjs [--write]   (without --write it only validates)
const fs=require('fs'),path=require('path')
const DIR='design/catalog',OUT='src/shared/catalog.ts'
const read=f=>JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'))
const RARITIES=['common','rare','epic','legendary'],CATEGORIES=['piece','rune','weapon','tool','consumable','material']
const FAMILIES=['shell','circuit','coil','core']
const ALIENS=['alien_larva','alien_drone','alien_spitter','alien_armored','alien_shieldbearer','alien_sapper','alien_seeder','alien_brood_mother','alien_armored_colossus','alien_void_weaver','alien_queen']
const BASE_TOOLS=['sword','axe','pickaxe']

function validate(){
 const errors=[],warnings=[],err=m=>errors.push(m),warn=m=>warnings.push(m)
 const items=read('items.json'),recipes=read('recipes.json'),pieces=read('pieces.json'),weapons=read('weapons.json'),tools=read('tools.json'),runes=read('runes.json')
 const byId=new Map(),dup=(map,id,what)=>{if(map.has(id))err(what+' id repeated: '+id)}
 // Items.
 for(const item of items){dup(byId,item.id,'item');byId.set(item.id,item)
  if(!/^[a-z0-9_]+$/.test(item.id))err('item id is not snake_case: '+item.id)
  if(!CATEGORIES.includes(item.category))err(item.id+': unknown category '+item.category)
  if(!RARITIES.includes(item.rarity))err(item.id+': unknown rarity '+item.rarity)
  if(!Number.isInteger(item.stack)||item.stack<1)err(item.id+': stack must be a positive integer')
  if(!item.name||!item.description)err(item.id+': name and description are required')
  if(!Array.isArray(item.source)||!item.source.length)err(item.id+': source must be a non-empty array')}
 // Agents known to the game (Sentinel_Core is the friendly guide and drops nothing).
 const agentsFile=fs.readFileSync('src/shared/agents.ts','utf8')
 const agents=[...agentsFile.matchAll(/name: '([A-Za-z_]+)'/g)].map(m=>m[1]).filter(n=>n!=='Sentinel_Core')
 const agentKeys=new Set(agents.map(n=>n.toLowerCase()))
 if(agents.length!==17)warn('expected 17 capturable agents in src/shared/agents.ts, found '+agents.length)
 // Piece drops.
 const dropSources=new Map()
 for(const entry of pieces){
  const item=byId.get(entry.id)
  if(!item){err('pieces.json: unknown item '+entry.id);continue}
  if(item.category!=='piece')err('pieces.json: '+entry.id+' is not a piece')
  const set=new Set(),rows=new Map()
  for(const row of entry.sources){
   set.add(row.source)
   // Decided: piece rarity follows the village level for every enemy, agents and aliens alike.
   if(row.levelBasis!=='village')err(entry.id+'/'+row.source+': levelBasis must be village (piece rarity follows the village level)')
   if(agentKeys.has(row.source)){if(row.entityName.toLowerCase()!==row.source)err(entry.id+': entityName '+row.entityName+' does not match '+row.source)}
   else if(!ALIENS.includes(row.source))err(entry.id+': '+row.source+' is neither a game agent nor a known alien unit')
   if(!Number.isInteger(row.minLevel)||row.minLevel<1)err(entry.id+'/'+row.source+': minLevel must be an integer >= 1')
   if(row.maxLevel!==null&&(!Number.isInteger(row.maxLevel)||row.maxLevel<row.minLevel))err(entry.id+'/'+row.source+': bad maxLevel')
   if(!Number.isInteger(row.qty)||row.qty<1)err(entry.id+'/'+row.source+': qty must be a positive integer')
   if(!(row.chance>0&&row.chance<=1))err(entry.id+'/'+row.source+': chance must be in (0, 1]')
   const list=rows.get(row.source)||[];list.push(row);rows.set(row.source,list)}
  for(const [source,list] of rows){list.sort((a,b)=>a.minLevel-b.minLevel)
   for(let i=1;i<list.length;i++)if(list[i-1].maxLevel===null||list[i].minLevel<=list[i-1].maxLevel)err(entry.id+'/'+source+': level ranges overlap')}
  dropSources.set(entry.id,set)
  const declared=new Set(item.source),missing=[...set].filter(s=>!declared.has(s)),extra=[...declared].filter(s=>!set.has(s))
  if(missing.length)err(entry.id+': dropped by '+missing.join(', ')+' but not listed in items.json source')
  if(extra.length)err(entry.id+': items.json lists '+extra.join(', ')+' as a source but pieces.json has no drop row')}
 for(const item of items)if(item.category==='piece'&&!dropSources.has(item.id))err('piece without drop table: '+item.id)
 // Every agent drops something, and per family the rarity ranges follow each other from level 1 without gaps.
 for(const agent of agentKeys){let any=false
  for(const family of FAMILIES){const rows=[]
   for(const rarity of RARITIES)for(const entry of pieces.filter(p=>p.id===rarity+'_'+family))for(const row of entry.sources)if(row.source===agent)rows.push({...row,id:entry.id})
   if(!rows.length)continue;any=true;rows.sort((a,b)=>a.minLevel-b.minLevel)
   if(rows[0].minLevel!==1)warn(agent+' '+family+': drops start at level '+rows[0].minLevel+', not 1')
   // Each level drops only its own rarity: tiers must not overlap (error); a gap between them is only flagged.
   for(let i=1;i<rows.length;i++){const prev=rows[i-1],row=rows[i]
    if(prev.maxLevel===null||row.minLevel<=prev.maxLevel)err(agent+' '+family+': rarity tiers '+prev.id+' and '+row.id+' overlap')
    else if(row.minLevel!==prev.maxLevel+1)warn(agent+' '+family+': gap between '+prev.id+' and '+row.id)}
   if(rows.at(-1).maxLevel!==null)warn(agent+' '+family+': highest tier ends at level '+rows.at(-1).maxLevel+' (higher-level agents drop nothing)')}
  if(!any)err('agent '+agent+' drops no pieces')}
 // The village level at which each rarity first drops: a recipe may not unlock before the pieces it needs can exist.
 const tierStart={}
 for(const entry of pieces){const m=entry.id.match(/^(common|rare|epic|legendary)_/);if(!m)continue
  for(const row of entry.sources)tierStart[m[1]]=Math.min(tierStart[m[1]]??Infinity,row.minLevel)}
 // Recipes.
 const recipeIds=new Map(),crafted=new Set()
 for(const recipe of recipes){dup(recipeIds,recipe.id,'recipe');recipeIds.set(recipe.id,recipe)
  if(recipe.station!=='workbench')err(recipe.id+': unknown station '+recipe.station)
  if(!(recipe.seconds>0))err(recipe.id+': seconds must be > 0')
  if(recipe.unlock!==null&&(!Number.isInteger(recipe.unlock)||recipe.unlock<1))err(recipe.id+': unlock must be a level or null')
  const out=byId.get(recipe.output.item);if(!out)err(recipe.id+': unknown output '+recipe.output.item)
  else{crafted.add(out.id);if(!out.source.includes('craft')&&!recipe.id.startsWith('salvage_'))err(recipe.id+': output '+out.id+' does not list craft as a source')}
  if(!Number.isInteger(recipe.output.qty)||recipe.output.qty<1)err(recipe.id+': bad output qty')
  if(!recipe.inputs.length)err(recipe.id+': no inputs')
  for(const input of recipe.inputs){const item=byId.get(input.item)
   if(!item){err(recipe.id+': unknown input '+input.item);continue}
   if(!Number.isInteger(input.qty)||input.qty<1)err(recipe.id+': bad input qty for '+input.item)
   if(input.item===recipe.output.item)err(recipe.id+': consumes its own output')
   const tier=input.item.match(/^(common|rare|epic|legendary)_(shell|circuit|coil|core)$/)
   if(tier&&!recipe.id.startsWith('salvage_')&&(recipe.unlock??1)<tierStart[tier[1]])err(recipe.id+': unlocks at village level '+(recipe.unlock??1)+' but needs '+input.item+', which first drops at level '+tierStart[tier[1]])
   if(item.resourceUnlockLevel&&(recipe.unlock===null||recipe.unlock<item.resourceUnlockLevel))err(recipe.id+': unlocks at level '+recipe.unlock+' but needs '+item.id+' (appears at level '+item.resourceUnlockLevel+')')}
  if(recipe.id.startsWith('salvage_')){const input=byId.get(recipe.inputs[0]?.item),output=byId.get(recipe.output.item)
   if(input&&output){const split=id=>{const m=id.match(/^(common|rare|epic|legendary)_(.+)$/);return m&&{tier:RARITIES.indexOf(m[1]),family:m[2]}},a=split(input.id),b=split(output.id)
    if(!a||!b||a.family!==b.family||b.tier!==a.tier-1)err(recipe.id+': salvage must give the next lower rarity of the same family')
    if(recipe.output.qty!==2||recipe.inputs.length!==1||recipe.inputs[0].qty!==1)err(recipe.id+': salvage must turn 1 piece into 2 of the next lower rarity')
    if(recipe.unlock!==null)err(recipe.id+': salvage should always be available')}}}
 for(const item of items)if(item.source.includes('craft')&&!crafted.has(item.id))err(item.id+': listed as craftable but no recipe makes it')
 // Weapons, tools and runes against items and the game.
 const gameTools={};for(const m of fs.readFileSync('src/shared/tools.ts','utf8').matchAll(/(\w+): \{ damage: (\d+), cooldown: (\d+) \}/g))gameTools[m[1]]={damage:+m[2],cooldown:+m[3]/1000}
 const gear=(list,category,file)=>{const seen=new Map()
  for(const w of list){dup(seen,w.id,file);seen.set(w.id,w)
   const item=byId.get(w.id);if(!item)err(file+': unknown item '+w.id);else if(item.category!==category)err(file+': '+w.id+' is category '+item.category)
   if(!(w.damage>=0&&w.cooldown>0&&w.range>0&&w.unlockLevel>=1))err(file+': '+w.id+' has an invalid damage, cooldown, range or unlockLevel')
   if(w.modelConstraints.maxTriangles>=500||w.modelConstraints.newTextures!==false)err(file+': '+w.id+' breaks the model constraints')
   if(!['reuse','new'].includes(w.animation.status))err(file+': '+w.id+' has an unknown animation status')
   if(w.newKind===(BASE_TOOLS.includes(w.kind)))err(file+': '+w.id+' newKind does not match its kind '+w.kind)
   const game=gameTools[w.id];if(game&&BASE_TOOLS.includes(w.id)&&(game.damage!==w.damage||game.cooldown!==w.cooldown))err(file+': '+w.id+' differs from src/shared/tools.ts (damage '+game.damage+', cooldown '+game.cooldown+')')}
  for(const item of items)if(item.category===category&&!seen.has(item.id))err(file+': missing the '+category+' '+item.id)}
 gear(weapons,'weapon','weapons.json');gear(tools,'tool','tools.json')
 const runeIds=new Set()
 for(const r of runes){dup(runeIds,r.id,'rune');runeIds.add(r.id)
  const item=byId.get(r.id);if(!item)err('runes.json: unknown item '+r.id);else if(item.category!=='rune')err('runes.json: '+r.id+' is category '+item.category)
  else if(item.rarity!==r.rarity)err('runes.json: '+r.id+' rarity differs from items.json')
  if(r.equippedBy!=='agent'||r.maxRunesPerCompanion!==3)err('runes.json: '+r.id+' must be agent-only with a maximum of 3 per companion')
  const a=r.ability;if(!['active','passive','trigger'].includes(a.type))err(r.id+': unknown ability type')
  if(a.type==='trigger'&&!a.trigger)err(r.id+': a trigger rune needs its trigger event')
  if(a.type==='active'&&!(a.cooldown>0))err(r.id+': an active rune needs a cooldown')
  if(a.auraCost>0&&a.auraSource!=='owner')err(r.id+': aura cost without an aura source')}
 for(const item of items)if(item.category==='rune'&&!runeIds.has(item.id))err('runes.json: missing the rune '+item.id)
 // Information only: things nothing uses yet.
 const used=new Set(recipes.flatMap(r=>r.inputs.map(i=>i.item)))
 const unused=items.filter(i=>(i.category==='piece'||i.category==='material')&&!used.has(i.id)).map(i=>i.id)
 const summary={items:items.length,recipes:recipes.length,pieceRows:pieces.reduce((n,p)=>n+p.sources.length,0),weapons:weapons.length,tools:tools.length,runes:runes.length,unusedByRecipes:unused}
 return {errors,warnings,summary,data:{items,recipes,pieces,weapons,tools,runes}}
}

function generate(data){
 const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]))
 const record=(list,fn)=>Object.fromEntries(list.map(x=>[x.id,fn(x)]))
 const items=record(data.items,i=>pick(i,['id','name','description','category','stack','rarity','source','resourceUnlockLevel']))
 const recipes=data.recipes.map(r=>pick(r,['id','station','inputs','output','seconds','unlock']))
 const drops=record(data.pieces,p=>p.sources.map(s=>pick(s,['source','levelBasis','minLevel','maxLevel','qty','chance'])))
 const gear=list=>record(list,w=>({id:w.id,kind:w.kind,newKind:w.newKind,damage:w.damage,cooldown:w.cooldown,range:w.range,unlockLevel:w.unlockLevel,animation:{status:w.animation.status,name:w.animation.name}}))
 const runes=record(data.runes,r=>({id:r.id,name:r.name,rarity:r.rarity,ability:r.ability}))
 return `// Generated by scripts/build-catalog.cjs from design/catalog/*.json. Do not edit by hand: change the JSON and run it again.
// Values marked provisional in the JSON are starting points for balancing, not tested numbers.
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'
export type ItemCategory = 'piece' | 'rune' | 'weapon' | 'tool' | 'consumable' | 'material'
export interface CatalogItem { id: string; name: string; description: string; category: ItemCategory; stack: number; rarity: Rarity; source: string[]; resourceUnlockLevel?: number }
export interface RecipeLine { item: string; qty: number }
export interface Recipe { id: string; station: 'workbench'; inputs: RecipeLine[]; output: RecipeLine; seconds: number; unlock: number | null }
export interface PieceDrop { source: string; levelBasis: 'agent' | 'village'; minLevel: number; maxLevel: number | null; qty: number; chance: number }
export interface GearStats { id: string; kind: string; newKind: boolean; damage: number; cooldown: number; range: number; unlockLevel: number; animation: { status: 'reuse' | 'new'; name: string } }
export interface RuneAbility { type: 'active' | 'passive' | 'trigger'; effect: Record<string, string | number>; cooldown: number; auraCost: number; auraSource: 'owner' | null; trigger?: string }
export interface Rune { id: string; name: string; rarity: Rarity; ability: RuneAbility }

export const ITEMS: Record<string, CatalogItem> = ${JSON.stringify(items)}
export const RECIPES: Recipe[] = ${JSON.stringify(recipes)}
export const PIECE_DROPS: Record<string, PieceDrop[]> = ${JSON.stringify(drops)}
export const WEAPONS: Record<string, GearStats> = ${JSON.stringify(gear(data.weapons))}
export const TOOLS: Record<string, GearStats> = ${JSON.stringify(gear(data.tools))}
export const RUNES: Record<string, Rune> = ${JSON.stringify(runes)}

// The pieces an enemy drops: rarity follows the village level (an alien's, the level when its horde began).
export function pieceDropsFor(source: string, villageLevel: number) {
  const drops: { item: string; qty: number; chance: number }[] = []
  for (const item of Object.keys(PIECE_DROPS)) for (const row of PIECE_DROPS[item]) {
    if (row.source === source && row.levelBasis === 'village' && villageLevel >= row.minLevel && (row.maxLevel === null || villageLevel <= row.maxLevel)) drops.push({ item, qty: row.qty, chance: row.chance })
  }
  return drops
}
`}

module.exports={validate,generate,OUT}
if(require.main===module){
 const {errors,warnings,summary,data}=validate()
 console.log(JSON.stringify(summary))
 for(const w of warnings)console.log('warning:',w)
 for(const e of errors)console.log('ERROR:',e)
 console.log(errors.length+' errors, '+warnings.length+' warnings')
 if(errors.length)process.exit(1)
 if(process.argv.includes('--write')){fs.writeFileSync(OUT,generate(data));console.log('wrote '+OUT)}
}

const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const dir='assets/images/ui-rpg/v2',manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'))
const runtime=Object.entries(manifest.assets).filter(([,a])=>a.group==='runtime')
test('every UI v2 runtime texture exists, stays within its weight limit and is registered in src/uiAssets.ts',()=>{
 assert.ok(runtime.length>=150)
 const table=fs.readFileSync('src/uiAssets.ts','utf8')
 let total=0
 for(const [file,asset] of runtime){
  const full=path.join(dir,file);assert.ok(fs.existsSync(full),'missing '+file)
  const size=fs.statSync(full).size;total+=size
  assert.ok(size<=(file.endsWith('.jpg')?400:250)*1024,file+' is too heavy: '+size)
  assert.ok(table.includes(`'${file.replace(/\.(png|jpg)$/,'')}'`),file+' is not in src/uiAssets.ts (run node scripts/build-ui-assets.cjs)')
  if(asset.nine_slice)for(const side of['top','bottom','left','right'])assert.ok(asset.nine_slice[side]>=0&&asset.nine_slice[side]<=0.5,file+' slice '+side)
 }
 assert.ok(total<8*1024*1024,'runtime textures should stay under 8 MB: '+total)
})
test('UI code only references textures that exist',()=>{
 const used=new Set(),pattern=/'((?:button|icon|panel|tab|slot|banner|overlay|progress|portrait|library|rune|row|badge|frame|marker|chip|divider|start)-[a-z0-9-]+|[a-z]+(?:-[a-z]+)*-128)'/g
 for(const f of['src/workbenchUI.tsx','src/companionUI.tsx','src/cameraUI.tsx','src/ui.tsx']){const text=fs.readFileSync(f,'utf8');for(const m of text.matchAll(pattern))used.add(m[1])}
 for(const name of used)assert.ok(fs.existsSync(path.join(dir,name+'.png'))||fs.existsSync(path.join(dir,name+'.jpg'))||fs.existsSync(path.join('assets/images/ui-rpg',name+'.png')),'UI references a missing texture: '+name)
 assert.ok(used.size>30,'expected many textures in use, found '+used.size)
})

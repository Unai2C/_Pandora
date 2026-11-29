const fs = require('fs');
const path = require('path');
const root = process.argv[2];
if (!root) throw Error('Usage: node build.cjs <layers-directory>');
const order = [['cuerpo','Cuerpo'],['armadura','Armadura'],['arma','Arma'],['pecho-luz','Emblema'],['head','Cabeza'],['visores-ojos','Visor'],['casco','Casco'],['cresta','Cresta'],['robotito','Robot']];
const groups = order.map(([id,label])=>({id,label,files:fs.readdirSync(path.join(root,id)).filter(n=>/\.png$/i.test(n)).sort().map(name=>{
 const b=fs.readFileSync(path.join(root,id,name));
 return {name,width:b.readUInt32BE(16),height:b.readUInt32BE(20),src:'data:image/png;base64,'+b.toString('base64')};
})}));
const sizes=new Set(groups.flatMap(g=>g.files.map(f=>`${f.width}x${f.height}`)));
if(sizes.size!==1) throw Error('Layer dimensions differ: '+[...sizes]);
let html=fs.readFileSync(path.join(__dirname,'template.html'),'utf8').replace('/*LAYERS*/',JSON.stringify(groups));
fs.writeFileSync(path.join(__dirname,'zeno-generator.html'),html);
console.log(`${groups.reduce((n,g)=>n+g.files.length,0)} layers; ${[...sizes]}; standalone HTML written`);

// Removes mesh primitives whose triangles all repeat a vertex index: they never draw anything, but the Explorer still
// tries to bake a collider from them on clickable models and logs "[Physics.PhysX] cleaning the mesh failed".
// Usage: node scripts/strip-degenerate.cjs <folder or .glb> [...]
const fs = require('fs'), path = require('path')

function strip(file) {
  const data = fs.readFileSync(file)
  const jsonLength = data.readUInt32LE(12)
  const gltf = JSON.parse(data.subarray(20, 20 + jsonLength))
  const rest = data.subarray(20 + jsonLength)
  const bin = rest.subarray(8)
  const degenerate = (primitive) => {
    if (primitive.indices === undefined || (primitive.mode ?? 4) !== 4) return false
    const accessor = gltf.accessors[primitive.indices], view = gltf.bufferViews[accessor.bufferView]
    const size = { 5121: 1, 5123: 2, 5125: 4 }[accessor.componentType]
    const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0)
    const at = (i) => bin.readUIntLE(offset + i * size, size)
    for (let i = 0; i < accessor.count; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2)
      if (a !== b && b !== c && a !== c) return false
    }
    return true
  }
  let removed = 0
  for (const mesh of gltf.meshes || []) {
    const kept = mesh.primitives.filter((primitive) => !degenerate(primitive))
    // A mesh cannot be left empty; such a case would need its node removed and is only reported.
    if (!kept.length) { console.warn(file, 'mesh', mesh.name, 'is entirely degenerate: left as is'); continue }
    removed += mesh.primitives.length - kept.length
    mesh.primitives = kept
  }
  if (!removed) return 0
  let json = Buffer.from(JSON.stringify(gltf))
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)])
  const header = Buffer.alloc(20)
  data.copy(header, 0, 0, 20)
  header.writeUInt32LE(20 + json.length + rest.length, 8)
  header.writeUInt32LE(json.length, 12)
  fs.writeFileSync(file, Buffer.concat([header, json, rest]))
  return removed
}

const files = process.argv.slice(2).flatMap((target) => fs.statSync(target).isDirectory()
  ? fs.readdirSync(target).filter((name) => name.endsWith('.glb')).map((name) => path.join(target, name))
  : [target])
for (const file of files) {
  const removed = strip(file)
  if (removed) console.log(file, 'removed', removed)
}

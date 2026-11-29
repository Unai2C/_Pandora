// Turns the embedded image of a GLB back into a reference to a shared texture file (as the original forest models had), when the
// embedded bytes are identical to that file. The now unused buffer view stays in place (a few KB); geometry is untouched.
//   node scripts/externalize-glb-texture.cjs <textures-dir> <file.glb>...      e.g. assets/scene/modelos/pandora-v1-20261103/textures
const fs = require('fs'), path = require('path')
const [textureDir, ...files] = process.argv.slice(2)
const textures = fs.readdirSync(textureDir).filter(name => name.endsWith('.png')).map(name => ({ name, data: fs.readFileSync(path.join(textureDir, name)) }))
for (const file of files) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + jl).toString()), bin = b.subarray(28 + jl)
  let changed = 0
  for (const image of json.images || []) {
    if (image.bufferView === undefined) continue
    const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)
    // Blender re-encodes the PNG on export, so the bytes differ: with FORCE=<texture.png> that file is used for any embedded image.
    const match = textures.find(texture => texture.data.equals(data)) || (process.env.FORCE && textures.find(texture => texture.name === process.env.FORCE))
    if (!match) { console.log('no matching shared texture for', file); continue }
    delete image.bufferView; image.uri = 'textures/' + match.name; changed++
  }
  if (!changed) continue
  let text = JSON.stringify(json); text += ' '.repeat(((text.length + 3) & ~3) - text.length)
  const jsonBuf = Buffer.from(text), header = Buffer.alloc(12), jh = Buffer.alloc(8)
  const binChunk = b.subarray(20 + jl, b.length)
  header.write('glTF', 0, 'ascii'); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + jsonBuf.length + binChunk.length, 8)
  jh.writeUInt32LE(jsonBuf.length, 0); jh.write('JSON', 4, 'ascii')
  fs.writeFileSync(file, Buffer.concat([header, jh, jsonBuf, binChunk]))
  console.log('externalized', path.basename(file))
}

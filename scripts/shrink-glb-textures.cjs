// Shrinks the big textures embedded in GLB files without touching their geometry, materials or animations: each embedded PNG/JPEG
// above --min-bytes is resized (--max pixels on the long side) and re-encoded as JPEG (PNGs with an alpha channel stay PNG).
//   node scripts/shrink-glb-textures.cjs [--max 1024] [--quality 85] [--min-bytes 300000] [--dry] <file.glb>...
// Needs Blender (BLENDER_PATH or the default Windows install) to resample the images.
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process')
const args = process.argv.slice(2), opt = { max: 1024, quality: 85, minBytes: 300000, dry: false }, files = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--max') opt.max = +args[++i]; else if (args[i] === '--quality') opt.quality = +args[++i]
  else if (args[i] === '--min-bytes') opt.minBytes = +args[++i]; else if (args[i] === '--dry') opt.dry = true; else files.push(args[i])
}
const blender = process.env.BLENDER_PATH || 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
const tool = path.join(__dirname, 'image-tool.py'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'glb-shrink-'))
const pad4 = n => (n + 3) & ~3
for (const file of files) {
  const buffer = fs.readFileSync(file)
  if (buffer.toString('ascii', 0, 4) !== 'glTF') { console.log('skip (not a GLB):', file); continue }
  const jsonLength = buffer.readUInt32LE(12), json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString())
  const binStart = 20 + jsonLength + 8, bin = buffer.subarray(binStart, binStart + buffer.readUInt32LE(20 + jsonLength))
  const replaced = new Map()
  ;(json.images || []).forEach((image, index) => {
    if (image.bufferView === undefined) return
    const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)
    if (view.byteLength < opt.minBytes) return
    const isPng = data[0] === 0x89, hasAlpha = isPng && (data[25] === 6 || data[25] === 4)
    const input = path.join(tmp, `in-${index}.${isPng ? 'png' : 'jpg'}`), output = path.join(tmp, `out-${index}.${hasAlpha ? 'png' : 'jpg'}`)
    fs.writeFileSync(input, data)
    execFileSync(blender, ['-b', '--python', tool, '--', input, output, String(opt.max), String(opt.quality)], { stdio: 'ignore' })
    const out = fs.readFileSync(output)
    if (out.length >= data.length) return
    replaced.set(image.bufferView, { data: out, mime: hasAlpha ? 'image/png' : 'image/jpeg' })
    image.mimeType = hasAlpha ? 'image/png' : 'image/jpeg'
  })
  if (!replaced.size) { console.log('nothing to shrink:', file); continue }
  // Rebuild the BIN chunk with the new image bytes and shifted offsets.
  const chunks = [], views = json.bufferViews
  let offset = 0
  views.forEach((view, index) => {
    const original = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), data = replaced.has(index) ? replaced.get(index).data : original
    view.byteOffset = offset; view.byteLength = data.length
    const padded = Buffer.alloc(pad4(data.length)); data.copy(padded); chunks.push(padded); offset += padded.length
  })
  json.buffers[0].byteLength = offset
  const newBin = Buffer.concat(chunks)
  let jsonText = JSON.stringify(json); jsonText += ' '.repeat(pad4(jsonText.length) - jsonText.length)
  const jsonBuf = Buffer.from(jsonText), header = Buffer.alloc(12), jsonHeader = Buffer.alloc(8), binHeader = Buffer.alloc(8)
  header.write('glTF', 0, 'ascii'); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + newBin.length, 8)
  jsonHeader.writeUInt32LE(jsonBuf.length, 0); jsonHeader.write('JSON', 4, 'ascii'); binHeader.writeUInt32LE(newBin.length, 0); binHeader.write('BIN\0', 4, 'binary')
  const result = Buffer.concat([header, jsonHeader, jsonBuf, binHeader, newBin])
  console.log(`${file}: ${(buffer.length / 1048576).toFixed(2)} MB -> ${(result.length / 1048576).toFixed(2)} MB (${replaced.size} image${replaced.size > 1 ? 's' : ''})`)
  if (!opt.dry) fs.writeFileSync(file, result)
}
fs.rmSync(tmp, { recursive: true, force: true })

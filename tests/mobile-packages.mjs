// Usage: node tests/mobile-packages.mjs <demo.apk> <simulator.zip>
import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import { gunzipSync } from 'node:zlib'
import { resolve } from 'node:path'

const args = process.argv.slice(2)
assert.equal(args.length, 2, 'Pass the Android APK and iOS simulator zip')
const [apk, ios] = args.map((p) => resolve(p))
function read(file, name) {
  return execFileSync('unzip', ['-p', file, name], { maxBuffer: 16 * 1024 * 1024 })
}
const model = gunzipSync(read(ios, 'App.app/public/ocr/eng.traineddata.gz'))
assert.ok(model.length > 1000000)
assert.ok(
  read(apk, 'assets/public/ocr/eng.traineddata').equals(model),
  'Both builds must ship the same OCR data',
)
for (const target of ['BillShare', 'DuewiseWidget']) {
  assert.ok(read(ios, 'App.app/PlugIns/' + target + '.appex/Info.plist').length)
}
assert.ok(read(apk, 'assets/public/index.html').equals(read(ios, 'App.app/public/index.html')))
console.log(
  'Both packages contain the same web entry point and OCR model. Both iOS extensions are embedded.',
)

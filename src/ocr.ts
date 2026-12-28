import { Capacitor } from '@capacitor/core'
import { createWorker, OEM } from 'tesseract.js'
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import workerPath from 'tesseract.js/dist/worker.min.js?url'
import english from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'
import { readBill } from './bill'
export async function scan(file: File) {
  if (file.size > 10 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw Error('Choose a PNG, JPEG or WebP under 10 MB.')
  const image = await createImageBitmap(file)
  const pixels = image.width * image.height
  image.close()
  if (pixels > 16000000) throw Error('Crop the image to the bill and try again.')
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    // Android asset packaging expands .gz and drops that suffix in the APK.
    gzip: Capacitor.getPlatform() !== 'android' || import.meta.env.DEV,
    langPath: new URL('.', new URL(english, location.href)).href,
    corePath,
    workerPath,
    workerBlobURL: false,
    cacheMethod: 'none',
    errorHandler: () => undefined,
  })
  try {
    const result = readBill((await worker.recognize(file)).data.text)
    if (!result.title) throw Error('No text found')
    return result
  } finally {
    await worker.terminate()
  }
}

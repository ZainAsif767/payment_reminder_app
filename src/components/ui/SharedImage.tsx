import { useState, useEffect } from 'react'
import Dialog from './Dialog'
import { App } from '@capacitor/app'
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { readBill } from '../../bill'
const inbox = registerPlugin<{
  check(): Promise<{ available: boolean }>
  take(options: {
    discard: boolean
  }): Promise<{ text?: string; image?: string; mime?: string } | undefined>
  addListener(event: 'available', cb: () => void): Promise<PluginListenerHandle>
}>('BillInbox')
export default function SharedImage({
  review,
}: {
  review: (draft: ReturnType<typeof readBill>) => void
}) {
  const [available, setAvailable] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const check = () => {
      void inbox
        .check()
        .then((data) => setAvailable(data.available))
        .catch(() => setAvailable(false))
    }
    const handles = [App.addListener('resume', check), inbox.addListener('available', check)]
    check()
    return () => {
      for (const handle of handles) void handle.then((h) => h.remove()).catch(() => undefined)
    }
  }, [])
  async function take(discard: boolean) {
    let failure = 'Access to this image expired. Share it again or choose it in Add payment.'
    setBusy(true)
    try {
      const data = await inbox.take({ discard })
      if (!discard) {
        if (data?.text) review(readBill(data.text))
        else if (data?.image && data.mime) {
          failure = 'No readable bill text found. Try a clear, cropped screenshot.'
          const bytes = Uint8Array.from(atob(data.image), (c) => c.charCodeAt(0))
          review(
            await (await import('../../ocr')).scan(new File([bytes], 'shared', { type: data.mime })),
          )
        } else throw Error()
      }
      setAvailable(false)
      setError('')
    } catch {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }
  if (!available && !error) return null
  return (
    <Dialog title="Shared bill image" busy={busy} close={() => void take(true)}>
      <p>Extract the details on this device. You can check them before saving.</p>
      <footer>
        {error ? (
          <p>{error}</p>
        ) : (
          <button className="primary" disabled={busy} onClick={() => take(false)}>
            {busy ? 'Reading…' : 'Review before saving'}
          </button>
        )}
        <button className="secondary" disabled={busy} onClick={() => take(true)}>
          Discard
        </button>
      </footer>
    </Dialog>
  )
}

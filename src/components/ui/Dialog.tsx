import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Pending } from './Loading'
import './dialog.css'

export default function Dialog({
  title,
  close,
  children,
  busy,
}: {
  title: string
  close: () => void
  children: ReactNode
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) close()
      }}
    >
      <header>
        <h2 id="dialog-title">{title}</h2>
        {busy ? (
          <Pending>Working…</Pending>
        ) : (
          <button className="icon" type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        )}
      </header>
      {children}
    </dialog>
  )
}

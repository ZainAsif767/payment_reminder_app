import { useLayoutEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Pending } from './Loading'
import './dialog.css'

export default function Dialog({
  title,
  close,
  children,
  busy,
  className,
}: {
  title: string
  close: () => void
  children: ReactNode
  busy?: boolean
  className?: string
}) {
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    node.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (!className || event.target !== event.currentTarget || busy) return
        const box = event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom
        )
          close()
      }}
      onCancel={(event) => {
        event.preventDefault()
        event.stopPropagation()
        if (!busy) close()
      }}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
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

import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { useEffect, useState } from 'react'

export const sections = ['Today', 'Plan', 'People', 'Calendar'] as const
export type Section = (typeof sections)[number]

const tabs = registerPlugin<{
  sync(options: { visible: boolean; selection?: Section }): Promise<void>
  addListener(event: 'select', callback: (event: { selection: Section }) => void): Promise<PluginListenerHandle>
}>('WorkspaceTabs')

// The bridge is registered only on iOS versions with system Liquid Glass.
const supported = Capacitor.getPlatform() === 'ios' && Capacitor.isPluginAvailable('WorkspaceTabs')

export function useWorkspaceTabs(selection: Section, choose: (section: Section) => void) {
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (!supported) return
    let alive = true
    const handle = tabs.addListener('select', ({ selection }) => {
      if (alive && sections.includes(selection) && !document.querySelector('dialog[open]')) {
        choose(selection)
      }
    })
    void handle.then(() => { if (alive) setActive(true) }).catch(() => undefined)
    return () => {
      alive = false
      void handle.then((listener) => listener.remove()).catch(() => undefined)
      void tabs.sync({ visible: false }).catch(() => undefined)
    }
  }, [choose])

  useEffect(() => {
    if (!active) return
    let visible: boolean | undefined
    function sync() {
      const show = !document.querySelector('dialog[open]')
      if (visible === show) return
      visible = show
      void tabs.sync({ selection, visible: show }).catch(() => setActive(false))
    }
    sync()
    // Native controls sit above the web view, including its modal top layer.
    const changes = new MutationObserver(sync)
    changes.observe(document.body, { subtree: true, childList: true, attributeFilter: ['open'] })
    return () => changes.disconnect()
  }, [active, selection])

  return active
}

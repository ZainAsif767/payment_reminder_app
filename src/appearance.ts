import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { useSyncExternalStore } from 'react'

type Choice = 'system' | 'light' | 'dark'

declare global {
  interface Window {
    duewiseAppearance: {
      set: (choice: Choice) => void
      subscribe: (listener: () => void) => () => void
    }
  }
}

export const appearance = window.duewiseAppearance
const dark = () => document.documentElement.dataset.theme === 'dark'
const choice = () => document.documentElement.dataset.appearance as Choice

export function useAppearance() {
  return useSyncExternalStore(appearance.subscribe, choice)
}

export function useDarkMode() {
  return useSyncExternalStore(appearance.subscribe, dark)
}

if (Capacitor.isNativePlatform()) {
  document.documentElement.dataset.platform = Capacitor.getPlatform()
  const sync = () => {
    const style = dark() ? SystemBarsStyle.Dark : SystemBarsStyle.Light
    void SystemBars.setStyle({ style }).catch(() => undefined)
  }
  sync()
  appearance.subscribe(sync)
}

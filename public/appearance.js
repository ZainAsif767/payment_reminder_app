// Run before the first paint, including while the app bundle is downloading.
;(() => {
  const key = 'duewise.appearance'
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const listeners = new Set()

  function apply(value) {
    const choice = value === 'light' || value === 'dark' ? value : 'system'
    const dark = choice === 'system' ? system.matches : choice === 'dark'
    root.dataset.appearance = choice
    root.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = dark ? '#142521' : '#ffffff'
    listeners.forEach((notify) => notify())
  }

  function restore() {
    let saved
    try {
      saved = localStorage.getItem(key)
    } catch {
      // Private browsing can block storage. Follow the device until the user chooses.
    }
    apply(saved)
  }

  window.duewiseAppearance = {
    set(choice) {
      apply(choice)
      try {
        localStorage.setItem(key, choice)
      } catch {
        // The choice still works for this session.
      }
    },
    subscribe(notify) {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
  }
  system.addEventListener('change', () => {
    if (root.dataset.appearance === 'system') apply('system')
  })
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) restore()
  })
  restore()
})()

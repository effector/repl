const cssVars = ['--outline-width', '--right-panel-width', '--console-height']

export const loadLayoutSettings = () => {
  try {
    const raw = localStorage.getItem('layout-settings')
    if (!raw) return
    const settings = JSON.parse(raw)
    if (!settings || typeof settings !== 'object') return
    Object.keys(settings).forEach(key => {
      const value = settings[key]
      if (
        cssVars.includes(key) &&
        typeof value === 'string' &&
        value.length > 0 &&
        value !== 'undefined' &&
        !value.includes('NaN')
      ) {
        document.body.style.setProperty(key, value)
      }
    })
  } catch (e) {
    // console.error(e)
  }
}

// Apply the saved theme before the first paint. CSS handles the system default.
(() => {
  const root = document.documentElement
  try {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved
  } catch {
    // Browsers can block storage. The switch still works for this visit.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('theme-toggle')
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : system.matches

    function updateLabel() {
      toggle.textContent = isDark() ? 'Light' : 'Dark'
      toggle.setAttribute('aria-label', 'Switch to ' + toggle.textContent.toLowerCase() + ' mode')
    }

    toggle.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark'
      updateLabel()
      try {
        localStorage.setItem('theme', root.dataset.theme)
      } catch {
        // The current page already reflects the selection.
      }
    })
    updateLabel()
    toggle.hidden = false
    system.addEventListener?.('change', updateLabel)
  })
})()

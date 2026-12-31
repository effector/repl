import React from 'react'
import ReactDOM from 'react-dom'

import './init'
import {loadLayoutSettings} from './layout-settings'
import App from './view'

const root = document.getElementById('try-wrapper')
if (!root) throw Error('no body')

loadLayoutSettings()

const clampMobileConsoleHeight = (viewportHeight: number) => {
  if (window.innerWidth > 699) return
  const raw = document.body.style.getPropertyValue('--console-height').trim()
  if (!raw.endsWith('px')) return
  const currentPx = Number.parseFloat(raw)
  if (!Number.isFinite(currentPx)) {
    document.body.style.removeProperty('--console-height')
    return
  }
  const minPx = 54
  const maxPx = Math.max(minPx, Math.floor(viewportHeight - 180))
  const clampedPx = Math.min(maxPx, Math.max(minPx, Math.floor(currentPx)))
  if (clampedPx !== currentPx) {
    document.body.style.setProperty('--console-height', `${clampedPx}px`)
  }
}

const syncViewportHeight = () => {
  const viewport = window.visualViewport
  if (viewport && viewport.scale > 1.01) return
  const height = Math.round(viewport ? viewport.height : window.innerHeight)
  if (height > 0) {
    document.documentElement.style.setProperty('--app-height', `${height}px`)
    clampMobileConsoleHeight(height)
  }
  if (window.scrollX !== 0 || window.scrollY !== 0) {
    window.scrollTo(0, 0)
  }
}

syncViewportHeight()

window.addEventListener('resize', syncViewportHeight)
window.addEventListener('orientationchange', syncViewportHeight)
window.addEventListener('scroll', () => {
  const viewport = window.visualViewport
  if (viewport && viewport.scale > 1.01) return
  if (window.scrollX !== 0 || window.scrollY !== 0) {
    window.scrollTo(0, 0)
  }
})

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncViewportHeight)
  window.visualViewport.addEventListener('scroll', syncViewportHeight)
}

const hasScrollableAncestor = (target: EventTarget | null): boolean => {
  let node = target instanceof Element ? target : null
  while (node && node !== document.body && node !== document.documentElement) {
    if (
      node.matches(
        '.CodeMirror, input, textarea, select, [contenteditable="true"], .layout-sizer',
      )
    ) {
      return true
    }
    const style = window.getComputedStyle(node)
    const canScrollY =
      (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight
    const canScrollX =
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      node.scrollWidth > node.clientWidth
    if (canScrollY || canScrollX) {
      return true
    }
    node = node.parentElement
  }
  return false
}

document.addEventListener(
  'touchmove',
  event => {
    if (event.touches.length > 1) return
    const viewport = window.visualViewport
    if (viewport && viewport.scale > 1.01) return
    if (!hasScrollableAncestor(event.target)) {
      event.preventDefault()
    }
  },
  {passive: false},
)

ReactDOM.render(<App />, root)

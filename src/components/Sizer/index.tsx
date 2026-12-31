import {styled} from 'linaria/react'
import debounce from 'lodash.debounce'
import React, {useEffect, useRef} from 'react'

const setBorder = dir => props =>
  props.direction === dir ? `1px solid ${props.border}` : 'none'

const StyledSizer = styled.div`
  flex: 0 0 ${props => props.size};
  width: ${props => (props.direction === 'vertical' ? props.size : '100%')};
  height: ${props => (props.direction === 'horizontal' ? props.size : '100%')};
  background-color: ${props => props.color};
  cursor: ${props =>
    props.direction === 'horizontal' ? 'row-resize' : 'col-resize'};
  touch-action: none;
  border-left: ${setBorder('vertical')};
  border-right: ${setBorder('vertical')};
  border-top: ${setBorder('horizontal')};
  border-bottom: ${setBorder('horizontal')};
  &:hover {
    opacity: ${props => props.hover || 0.5};
  }
`

const background = document.getElementById('dimmer')!

function getCoords(elem: Element) {
  const box = elem.getBoundingClientRect()

  return {
    top: box.top + pageYOffset,
    left: box.left + pageXOffset,
    width: box.width,
    height: box.height,
  }
}

const isInteractiveTarget = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  Boolean(
    target.closest(
      'button, a, input, select, textarea, [data-sizer-no-drag="true"]',
    ),
  )

let bodyUserSelect = ''
let params = {start: 0, param: 0, dragging: false}

const saveSettings = debounce((key, value) => {
  try {
    const settings = JSON.parse(localStorage.getItem('layout-settings')!) || {}
    settings[key] = value
    localStorage.setItem('layout-settings', JSON.stringify(settings))
  } catch (e) {
    console.error(e)
  }
}, 250)

let lastClick = 0
const DOUBLE_CLICK_TIMEOUT = 250
const DRAG_THRESHOLD_PX = 4
let lastZoom = '0' as number | string

const Sizer = ({
  direction,
  color = '#ddd',
  border = 'rgba(0, 0, 0, .15)',
  size = '6px',
  style,
  cssVar,
  container,
  sign,
  children,
  max = direction === 'horizontal' ? window.innerHeight : window.innerWidth,
  min = 0,
  middle = 0,
  ...props
}: {
  direction: 'horizontal' | 'vertical'
  cssVar: string
  size?: number | string
  color?: string
  max?: number | string
  min?: number | string
  middle?: number | string
  children?: React.ReactChild
  sign: 1 | -1
  border?: string
  style?: object
  container?: any
  hover?: string | number
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const resolvedSize = typeof size === 'number' ? `${size}px` : size

  const clampDraggedPx = (rawPx: number): number => {
    if (direction === 'horizontal') {
      const isMobile = window.innerWidth <= 699
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight
      const minPx = isMobile ? 54 : 38
      const maxPx = Math.max(
        minPx,
        Math.floor(viewportHeight - (isMobile ? 180 : 120)),
      )
      return Math.min(maxPx, Math.max(minPx, Math.floor(rawPx)))
    }
    const minPx = 0
    const maxPx = Math.max(120, Math.floor(window.innerWidth - 200))
    return Math.min(maxPx, Math.max(minPx, Math.floor(rawPx)))
  }

  useEffect(() => {
    const node = ref.current
    if (!node) return

    const beginDragOverlay = () => {
      if (params.dragging) return
      params.dragging = true
      if (background) {
        background.style.cursor =
          direction === 'vertical' ? 'col-resize' : 'row-resize'
        background.style.display = 'block'
      }
      bodyUserSelect = document.body.style['user-select'] || ''
      document.body.style['user-select'] = 'none'
    }

    const handlePointerMove = (e: PointerEvent) => {
      const coord = direction === 'vertical' ? e.clientX : e.clientY
      const shift = coord - params.start
      if (!params.dragging && Math.abs(shift) < DRAG_THRESHOLD_PX) {
        return
      }
      beginDragOverlay()
      const clamped = clampDraggedPx(params.param + shift * sign)
      const newValue = `${clamped}px`
      document.body.style.setProperty(cssVar, newValue)
      saveSettings(cssVar, newValue)
    }

    const handlePointerEnd = () => {
      document.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('pointerup', handlePointerEnd)
      document.removeEventListener('pointercancel', handlePointerEnd)
      if (params.dragging) {
        params.dragging = false
        if (background) {
          background.style.display = 'none'
        }
        document.body.style['user-select'] = bodyUserSelect
      }
    }

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button && e.button !== 0) return
      if (!container) return

      const interactive = isInteractiveTarget(e.target)
      if (!interactive) {
        const now = Date.now()
        const prevLastClick = lastClick
        lastClick = now
        if (now - prevLastClick < DOUBLE_CLICK_TIMEOUT) {
          const currentValue = String(
            document.body.style.getPropertyValue(cssVar),
          ).trim()
          let zoom: string | number
          if (currentValue === String(min) || currentValue === String(max)) {
            zoom = middle
            lastZoom = currentValue
          } else if (lastZoom === min) {
            zoom = max
            lastZoom = max
          } else {
            zoom = min
            lastZoom = min
          }
          const zoomValue = typeof zoom === 'number' ? `${zoom}px` : zoom
          document.body.style.setProperty(cssVar, zoomValue)
          saveSettings(cssVar, zoomValue)
          return
        }
      }

      params.dragging = false
      if (direction === 'vertical') {
        params.start = e.clientX
        params.param = getCoords(container).width
      } else {
        params.start = e.clientY
        params.param = getCoords(container).height
      }

      document.addEventListener('pointermove', handlePointerMove)
      document.addEventListener('pointerup', handlePointerEnd)
      document.addEventListener('pointercancel', handlePointerEnd)
    }

    node.addEventListener('pointerdown', handlePointerDown)
    return () => {
      node.removeEventListener('pointerdown', handlePointerDown)
      handlePointerEnd()
    }
  }, [container, cssVar, direction, max, middle, min, sign])

  return (
    <StyledSizer
      className="layout-sizer"
      ref={ref}
      direction={direction}
      color={color}
      border={border}
      size={resolvedSize}
      style={style}
      {...props}
    >
      {children}
    </StyledSizer>
  )
}

export default Sizer

import CodeMirror from 'codemirror'
import 'codemirror/addon/comment/comment'
import 'codemirror/addon/fold/brace-fold'
import 'codemirror/addon/fold/comment-fold'
import 'codemirror/addon/fold/foldgutter'
import 'codemirror/addon/fold/foldgutter.css'
import 'codemirror/addon/lint/lint'
import 'codemirror/addon/lint/lint.css'
import 'codemirror/addon/wrap/hardwrap'
import 'codemirror/keymap/sublime'
import {attach, combine, createEffect, forward} from 'effector'
import {createGate, useGate} from 'effector-react'
import debounce from 'lodash.debounce'
import React, {useEffect} from 'react'

import {changeSources, codeCursorActivity, codeMarkLine, codeSetCursor} from '.'

import {isDesktopChanges, tab} from '../tabs/domain'
import {codeMirrorConfig} from './codeMirrorConfig'
import './mode/jsx'
import {$mode, $sourceCode} from './state'

export let codeMirror: CodeMirror.EditorFromTextArea

const CodeMirrorGate = createGate<{}>()

const scheduleCodeMirrorRefresh = () => {
  requestAnimationFrame(() => {
    if (!codeMirror) return
    codeMirror.refresh()
    if (codeMirror.hasFocus()) {
      codeMirror.scrollIntoView(codeMirror.getCursor(), 8)
    }
  })
}

combine(tab, isDesktopChanges).updates.watch(([activeTab, isDesktop]) => {
  if (!codeMirror) return
  if (!isDesktop && activeTab !== 'editor') {
    const input = codeMirror.getInputField?.()
    if (input && typeof input.blur === 'function') {
      input.blur()
    }
    return
  }
  scheduleCodeMirrorRefresh()
})

$mode.updates.watch(mode => {
  if (!codeMirror) return
  codeMirror.setOption('mode', mode)
})

$sourceCode.updates.watch(code => {
  if (!codeMirror) return
  if (codeMirror.getValue() !== code) {
    codeMirror.setValue(code)
  }
})

codeMarkLine.use(
  ({
    from,
    to = {
      line: from.line,
      ch: codeMirror.getLine(from.line)?.length || from.ch,
    },
    options,
  }) => codeMirror.markText(from, to, options),
)

const cursorSetterFx = createEffect(({line, column}) => {
  if (!codeMirror) return
  codeMirror.focus()
  codeMirror.setCursor({line: line - 1, ch: column})
  const cursorCoords = codeMirror.cursorCoords(
    {line: line - 1, ch: column},
    'local',
  )
  const scrollInfo = codeMirror.getScrollInfo()
  codeMirror.scrollTo(
    cursorCoords.left,
    cursorCoords.top - scrollInfo.clientHeight / 2,
  )
})

forward({
  from: codeSetCursor,
  to: cursorSetterFx,
})

const changeSourcesDebounced = debounce(changeSources, 500)

const textareaRef = React.createRef<HTMLTextAreaElement>()

CodeMirrorGate.close.watch(() => {
  if (!codeMirror) return
  codeMirror.toTextArea()
})

const setupCodeMirrorFx = createEffect(
  ({code, mode}: {code: string; mode: string}) => {
    codeMirror = CodeMirror.fromTextArea(textareaRef.current!, codeMirrorConfig)
    codeMirror.on('change', (doc, change) => {
      if (change.origin !== 'setValue') {
        changeSourcesDebounced(doc.getValue())
      }
    })
    codeMirror.on('cursorActivity', codeCursorActivity)

    codeMirror.setOption('mode', mode)
    codeMirror.setValue(code || '')
    scheduleCodeMirrorRefresh()
  },
)

forward({
  from: CodeMirrorGate.open,
  to: attach({
    source: {code: $sourceCode, mode: $mode},
    effect: setupCodeMirrorFx,
  }),
})

export function CodeMirrorPanel() {
  useGate(CodeMirrorGate)

  useEffect(() => {
    const handleViewportResize = () => {
      scheduleCodeMirrorRefresh()
    }
    window.addEventListener('resize', handleViewportResize)
    window.addEventListener('orientationchange', handleViewportResize)
    const viewport = window.visualViewport
    if (viewport) {
      viewport.addEventListener('resize', handleViewportResize)
    }
    return () => {
      window.removeEventListener('resize', handleViewportResize)
      window.removeEventListener('orientationchange', handleViewportResize)
      if (viewport) {
        viewport.removeEventListener('resize', handleViewportResize)
      }
    }
  }, [])

  return (
    <div className="editor">
      <textarea ref={textareaRef} />
    </div>
  )
}

import React, {useEffect, useState} from 'react'
import {combine} from 'effector'
import {useStore} from 'effector-react'

import 'codemirror/lib/codemirror.css'
import './styles.css'
import './main.css'
import {CodeMirrorPanel} from './editor/view'
import {Errors} from './evaluator/stackframe/view'
import {$secondaryTab, SecondaryTabs} from './components/SecondaryTabs'
import {Outline} from './components/Outline'
import {isDesktopChanges, tab} from './tabs/domain'
import {DesktopScreens, SmallScreens, TabsView} from './tabs/view'
import Sizer from './components/Sizer'
import {GitHubAuth} from './github/GitHubAuthLink'
import {MenuContent} from './Menu'

const $displayEditor = combine(
  tab,
  isDesktopChanges,
  (tab, isDesktop) => isDesktop || tab === 'editor',
)

const CodeView = () => {
  const displayEditor = useStore($displayEditor)
  const [outlineSidebar, setOutlineSidebar] = useState(null)
  const [consolePanel, setConsolePanel] = useState(null)

  useEffect(() => {
    setOutlineSidebar(document.getElementById('outline-sidebar'))
    setConsolePanel(document.getElementById('console-panel'))
  }, [])

  return (
    <div
      className="sources"
      style={{
        visibility: displayEditor ? 'visible' : 'hidden',
        pointerEvents: displayEditor ? 'auto' : 'none',
        display: 'flex',
        minWidth: 0,
        minHeight: 0,
      }}>
      <DesktopScreens>
        <Sizer
          direction="vertical"
          container={outlineSidebar}
          cssVar="--outline-width"
          sign={1}
        />
      </DesktopScreens>

      <div
        className="sources"
        style={{flex: '1 1 auto', minWidth: 0, minHeight: 0}}>
        <CodeMirrorPanel />
      </div>

      <DesktopScreens>
        <Sizer
          direction="vertical"
          container={consolePanel}
          cssVar="--right-panel-width"
          sign={-1}
        />
      </DesktopScreens>
    </div>
  )
}

export default () => {
  const _tab = useStore(tab)
  const secondaryTab = useStore($secondaryTab)
  const showMobileOutline = _tab === 'editor' && secondaryTab === 'outline'
  return (
    <>
      <DesktopScreens>
        <Outline />
      </DesktopScreens>
      <CodeView />
      <TabsView />
      <MenuContent />
      <SmallScreens>
        {_tab !== 'share' && _tab !== 'settings' && (
          <>
            <SecondaryTabs />
            {!showMobileOutline && <Errors />}
          </>
        )}
      </SmallScreens>
      <DesktopScreens>
        <SecondaryTabs />
        <Errors />
      </DesktopScreens>
      <GitHubAuth />
    </>
  )
}

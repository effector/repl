import {createApi, createStore} from 'effector'
import {createComponent, useStore} from 'effector-react'
import {styled} from 'linaria/react'
import React from 'react'

// TODO: remove exact dependency on feature, use requirements in the future
import {
  LogsPanel as LogsView,
  logsClear as clearConsole,
  $logs as logs,
} from '~/features/logs'
import {theme} from '~/features/logs/lib/console/theme'

import {$autoScrollLog} from '../settings/state'
import {tab as $mainTab} from '../tabs/domain'
import {TabHeaderList} from '../tabs/styled'
import {DesktopScreens, SmallScreens} from '../tabs/view'
import {IconButton} from './IconButton'
import {Outline} from './Outline'
import Sizer from './Sizer'

export const $secondaryTab = createStore<'console' | 'outline'>('console')
const api = createApi($secondaryTab, {
  showConsole: () => 'console',
  showOutline: () => 'outline',
})

const Tab = styled.li`
  display: flex;
  align-items: center;
  height: 100%;
  border-right: 1px solid #ddd;
  cursor: pointer;
  font-size: 14px;
  font-weight: bold;
  padding: 7px 15px;
  margin: 0;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  background-color: ${({isActive}) => (isActive ? 'white' : 'inherit')};
  border-bottom: ${({isActive}) =>
    isActive ? '3px solid #e95801' : '3px solid transparent'};
`

const ToolbarView = createComponent(
  {logs, tab: $secondaryTab, autoScrollLog: $autoScrollLog, $mainTab},
  ({}, {$mainTab, logs, tab}) => (
    <TabHeaderList justify="space-between" style={{border: 'none'}}>
      <div style={{display: 'flex', height: '100%'}}>
        <Tab
          data-sizer-no-drag="true"
          onClick={() => {
            api.showConsole()
          }}
          isActive={tab === 'console' || $mainTab !== 'editor'}
        >
          Console{' '}
          {logs.length > 0 && (
            <span style={{marginLeft: 10, color: '#999'}}>({logs.length})</span>
          )}
        </Tab>
        <SmallScreens>
          {$mainTab === 'editor' && (
            <Tab
              data-sizer-no-drag="true"
              onClick={() => {
                api.showOutline()
              }}
              isActive={tab === 'outline'}
            >
              Outline
            </Tab>
          )}
        </SmallScreens>
      </div>
      <div style={{display: 'flex', alignItems: 'center', marginRight: 8}}>
        <IconButton
          data-sizer-no-drag="true"
          title="Clear"
          icon={theme.styles.TRASH_ICON}
          onClick={clearConsole}
        />
      </div>
    </TabHeaderList>
  ),
)

const SecondaryTabsWrapper = styled.div`
  display: flex;
  flex-direction: column;
  background: #fff;
  border-left: 1px solid #ddd;
  z-index: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;

  @media (max-width: 699px) {
    border-left: none;
    grid-column: 1 / span 1;
    grid-row: 3 / span 1;
    grid-template-columns: repeat(2, minmax(100px, 1fr));
  }

  @media (min-width: 700px) {
    grid-column: 3 / span 1;
    grid-row: 3 / span 1;
    grid-template-columns: repeat(2, minmax(100px, 1fr));
  }
`

export function SecondaryTabs() {
  const [ref, setRef] = React.useState(null)
  const _tab = useStore($secondaryTab)
  const mainTab = useStore($mainTab)

  return (
    <SecondaryTabsWrapper ref={setRef} id="console-panel">
      <Sizer
        direction="horizontal"
        cssVar="--console-height"
        container={ref}
        sign={-1}
        size="auto"
        min="38px"
        max="calc(var(--app-height, 100vh) - 180px)"
        middle="calc((var(--app-height, 100vh) - 180px) / 2)"
        hover=".8"
      >
        <ToolbarView />
      </Sizer>
      <SmallScreens>
        {_tab === 'console' || mainTab !== 'editor' ? (
          <LogsView />
        ) : (
          <Outline />
        )}
      </SmallScreens>
      <DesktopScreens>
        <LogsView />
      </DesktopScreens>
    </SecondaryTabsWrapper>
  )
}

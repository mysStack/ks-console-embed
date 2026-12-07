/*
 * This file is part of KubeSphere Console.
 * Copyright (C) 2019 The KubeSphere Console Authors.
 *
 * KubeSphere Console is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * KubeSphere Console is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with KubeSphere Console.  If not, see <https://www.gnu.org/licenses/>.
 */

import '@kube-design/components/esm/styles/index.scss'
import { createBrowserHistory } from 'history'
import { Provider } from 'mobx-react'
import { syncHistoryWithStore } from 'mobx-react-router'
import React, { Component } from 'react'
import { Router } from 'react-router'
import 'scss/main.scss'

import { get } from 'lodash'

import RootStore from 'stores/root'
import { lazy } from 'utils'
import { renderRoutes } from 'utils/router.config'

import routes from './routes'
import { getRouterBasename } from './routerBase'
import {
  getParentHostPathname,
  notifyHostRouteChange,
  shouldNotifyHostOfInitialRoute,
  shouldNotifyHostOfRouteChange,
} from './routeSync'
import {
  createTriggerActionHandler,
  createMainWorkloadEditor,
  shouldListenForHostActions,
} from './wujieActions'
import {
  createActionRegistryLoader,
  shouldLoadWorkloadEditorOnly,
} from './actionRegistryLoader'

const getActions = lazy(() =>
  import(/* webpackChunkName: "actions" */ 'actions')
)

const getWorkloadEditorActions = lazy(() =>
  import(
    /* webpackChunkName: "workload-editor-action" */ 'actions/workloadTemplateEdit'
  )
)

class App extends Component {
  constructor(props) {
    super(props)

    this.rootStore = new RootStore()
    this.history = syncHistoryWithStore(
      createBrowserHistory({
        basename: getRouterBasename(window.location.pathname),
      }),
      this.rootStore.routing
    )
    this.skipHostRoute = shouldListenForHostActions(
      window.$wujie,
      window.__WUJIE && window.__WUJIE.id
    )
    let previousLocation = this.history.location
    this.unlistenRoute = this.skipHostRoute
      ? () => {}
      : this.history.listen((location, action) => {
          const previous = previousLocation
          previousLocation = location
          if (
            !shouldNotifyHostOfRouteChange({
              action,
              childPathname: location.pathname,
              hostPathname: getParentHostPathname(),
              previousChildPathname: previous.pathname,
              hostSynchronizing: window.__KS_CONSOLE_HOST_ROUTE_SYNC__,
              active: window.__WUJIE?.activeFlag,
            })
          ) {
            return
          }
          notifyHostRouteChange(
            location,
            action,
            `${previous.pathname}${previous.search || ''}${previous.hash || ''}`
          )
        })
    this.offTriggerAction = null
    this.pendingTriggerAction = null
  }

  componentDidMount() {
    if (this.skipHostRoute) {
      document.documentElement.style.background = 'transparent'
      document.body.style.background = 'transparent'
    }
    if (
      !this.skipHostRoute &&
      shouldNotifyHostOfInitialRoute({
        childPathname: this.history.location.pathname,
        hostPathname: getParentHostPathname(),
      })
    ) {
      notifyHostRouteChange(this.history.location, 'INITIAL')
    }
    const wujie = window.$wujie
    const handleTrigger = createTriggerActionHandler(this.rootStore)
    this.actionRegistryActive = true
    let registryReady = false
    const registry = createActionRegistryLoader({
      loadEditor: getWorkloadEditorActions,
      loadAll: getActions,
      register: actions => this.rootStore.registerActions(actions),
      hasAction: id => Boolean(this.rootStore.actions[id]),
      isActive: () => this.actionRegistryActive,
    })
    const drainPending = () => {
      const pending = this.pendingTriggerAction
      if (!pending || !this.actionRegistryActive) return
      if (handleTrigger(pending.actionId, pending.params)) {
        if (this.pendingTriggerAction === pending)
          this.pendingTriggerAction = null
        return
      }
      // Rapid reopen during a cancelled specialized startup can request a different
      // action. Load the normal registry before retrying that exact pending request.
      registry.ensureAll().then(() => {
        if (!this.actionRegistryActive || this.pendingTriggerAction !== pending)
          return
        this.pendingTriggerAction = null
        handleTrigger(pending.actionId, pending.params)
      })
    }
    if (
      wujie?.bus &&
      shouldListenForHostActions(wujie, window.__WUJIE && window.__WUJIE.id)
    ) {
      const onTrigger = (actionId, params = {}) => {
        if (!handleTrigger(actionId, params)) {
          this.pendingTriggerAction = { actionId, params }
          if (registryReady) drainPending()
        }
      }
      wujie.bus.$on('triggerAction', onTrigger)
      this.offTriggerAction = () => {
        wujie.bus.$off && wujie.bus.$off('triggerAction', onTrigger)
      }
    } else if (wujie?.bus && window.__WUJIE?.id === 'consolev3') {
      const openEditor = createMainWorkloadEditor(
        this.rootStore,
        () => this.history.location.pathname,
        () => window.__WUJIE?.activeFlag === true
      )
      wujie.bus.$on('openMainWorkloadEditor', openEditor)
      this.offTriggerAction = () => {
        wujie.bus.$off('openMainWorkloadEditor', openEditor)
      }
    }
    registry
      .loadInitial(
        this.skipHostRoute && shouldLoadWorkloadEditorOnly(wujie?.props)
      )
      .then(() => {
        if (!this.actionRegistryActive) return
        registryReady = true
        drainPending()
        const appName =
          (window.__WUJIE && window.__WUJIE.id) ||
          get(wujie, 'props.name', 'consolev3')
        wujie?.bus?.$emit('loadCompleted', appName)
      })
  }

  componentWillUnmount() {
    this.actionRegistryActive = false
    this.pendingTriggerAction = null
    this.unlistenRoute()
    this.offTriggerAction && this.offTriggerAction()
  }

  render() {
    return (
      <Provider rootStore={this.rootStore}>
        {this.skipHostRoute ? (
          <div data-test="console-v3-actions-root">
            <style>{`html,body,#root{background:transparent!important}`}</style>
          </div>
        ) : (
          <Router history={this.history}>{renderRoutes(routes)}</Router>
        )}
      </Provider>
    )
  }
}

export default App

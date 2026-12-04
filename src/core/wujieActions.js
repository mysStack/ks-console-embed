import { get } from 'lodash'

import { getStore } from 'stores/getStore'

export function shouldListenForHostActions(wujie, appId) {
  return Boolean(get(wujie, 'props.actions')) || appId === 'consoleV3Actions'
}

export function shouldNotifyHostActionModal(wujie, appId, poweredByWujie) {
  return Boolean(poweredByWujie) && shouldListenForHostActions(wujie, appId)
}

export function notifyHostActionModal(open) {
  if (typeof window === 'undefined') {
    return
  }
  if (
    !shouldNotifyHostActionModal(
      window.$wujie,
      window.__WUJIE && window.__WUJIE.id,
      window.__POWERED_BY_WUJIE__
    )
  ) {
    return
  }
  window.$wujie?.bus?.$emit('v3ActionModal', open)
}

export function createTriggerActionHandler(rootStore) {
  return (actionId, params = {}) => {
    if (!rootStore.actions[actionId]) {
      return false
    }

    const { v3Module, v3StoreParams, hasRootStore, hasTrigger, ...rest } = params
    const store = getStore(v3Module, v3StoreParams)

    rootStore.actions[actionId].on({
      ...rest,
      ...(hasRootStore ? { rootStore } : {}),
      ...(hasTrigger
        ? { trigger: rootStore.triggerAction.bind(rootStore) }
        : {}),
      store,
    })
    return true
  }
}

// The host may reuse this app only for the workload currently displayed here.
export function createMainWorkloadEditor(rootStore, getPathname, isActive) {
  return (params = {}, respond) => {
    const { v3Module, v3StoreParams: module, detail, ...rest } = params
    const action = rootStore.actions['workload.template.edit']
    if (
      !isActive() ||
      !action ||
      typeof respond !== 'function' ||
      v3Module !== 'workload' ||
      !['deployments', 'statefulsets', 'daemonsets'].includes(module) ||
      !detail?.cluster ||
      !detail?.namespace ||
      !detail?.name
    ) {
      return
    }
    const path = `/clusters/${detail.cluster}/projects/${detail.namespace}/${module}/${detail.name}`
    const pathname = getPathname()
    if (!(pathname.endsWith(path) || pathname.includes(`${path}/`))) {
      return
    }
    const close = action.on({
      ...rest,
      detail,
      store: getStore(v3Module, module),
    })
    respond(close)
  }
}

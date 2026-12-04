jest.mock('stores/getStore', () => ({
  getStore: (module, params) => ({ module: params, kind: module }),
}))

import { readFileSync } from 'fs'
import { resolve } from 'path'

import {
  createTriggerActionHandler,
  createMainWorkloadEditor,
  shouldListenForHostActions,
  shouldNotifyHostActionModal,
} from './wujieActions'

describe('Wujie host actions', () => {
  it('listens for the actions overlay even without props.actions', () => {
    expect(shouldListenForHostActions({ props: { actions: true } })).toBe(true)
    expect(shouldListenForHostActions({ props: {} }, 'consoleV3Actions')).toBe(
      true
    )
    expect(shouldListenForHostActions({ props: {} })).toBe(false)
    expect(shouldListenForHostActions(undefined, 'consolev3')).toBe(false)
  })

  it('opens a registered action with the mapped store', () => {
    const opened = []
    const rootStore = {
      actions: {
        'workload.template.edit': {
          on: opts => opened.push(opts),
        },
      },
      triggerAction() {},
    }
    const handle = createTriggerActionHandler(rootStore)

    expect(handle('missing', {})).toBe(false)
    expect(
      handle('workload.template.edit', {
        v3Module: 'workload',
        v3StoreParams: 'deployments',
        cluster: 'host',
      })
    ).toBe(true)
    expect(opened).toHaveLength(1)
    expect(opened[0].cluster).toBe('host')
    expect(opened[0].store.module).toBe('deployments')
    expect(opened[0].store.kind).toBe('workload')
  })

  it('opens only the active matching workload in the existing main app', () => {
    const close = jest.fn()
    const on = jest.fn(() => close)
    const rootStore = { actions: { 'workload.template.edit': { on } } }
    let pathname =
      '/dev-workspace/clusters/host/projects/dev-wms/deployments/example/resource-status'
    let active = true
    const open = createMainWorkloadEditor(
      rootStore,
      () => pathname,
      () => active
    )
    const params = {
      v3Module: 'workload',
      v3StoreParams: 'deployments',
      detail: { cluster: 'host', namespace: 'dev-wms', name: 'example' },
      onCancel: jest.fn(),
    }
    const respond = jest.fn()
    open(params, respond)
    expect(on).toHaveBeenCalledWith({
      detail: params.detail,
      onCancel: params.onCancel,
      store: { kind: 'workload', module: 'deployments' },
    })
    expect(respond).toHaveBeenCalledWith(close)
    on.mockClear()
    active = false
    open(params, respond)
    active = true
    pathname = pathname.replace('/example/', '/other/')
    open(params, respond)
    pathname = pathname.replace('/other/', '/example/')
    open({ ...params, v3StoreParams: 'statefulsets' }, respond)
    expect(on).not.toHaveBeenCalled()
  })

  it('subscribes to triggerAction from the host bus', () => {
    const source = readFileSync(resolve(__dirname, 'App.jsx'), 'utf8')
    expect(source).toMatch(/shouldListenForHostActions/)
    expect(source).toMatch(/\$on\('triggerAction'/)
    expect(source).toMatch(/pendingTriggerAction/)
    expect(source).toMatch(/loadCompleted/)
    expect(source).toMatch(/skipHostRoute/)
    expect(source).toMatch(/shouldNotifyHostOfInitialRoute/)
    expect(source).toMatch(/shouldNotifyHostOfRouteChange/)
    expect(source).toMatch(/data-test="console-v3-actions-root"/)
  })

  it('only tells the host to expand the overlay from the actions app', () => {
    expect(
      shouldNotifyHostActionModal(
        { props: { actions: true } },
        'consoleV3Actions',
        true
      )
    ).toBe(true)
    expect(shouldNotifyHostActionModal({ props: {} }, 'consolev3', true)).toBe(
      false
    )
    expect(
      shouldNotifyHostActionModal(
        { props: { actions: true } },
        'consoleV3Actions',
        false
      )
    ).toBe(false)
  })
})

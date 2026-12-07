import {
  createActionRegistryLoader,
  shouldLoadWorkloadEditorOnly,
} from './actionRegistryLoader'

const EDIT = 'workload.template.edit'

test('specializes only the explicit editor hint from the Actions overlay', () => {
  expect(
    shouldLoadWorkloadEditorOnly({ actions: true, initialAction: EDIT })
  ).toBe(true)
  expect(
    shouldLoadWorkloadEditorOnly({ actions: false, initialAction: EDIT })
  ).toBe(false)
  expect(
    shouldLoadWorkloadEditorOnly({
      actions: true,
      initialAction: 'workload.create',
    })
  ).toBe(false)
  expect(shouldLoadWorkloadEditorOnly({ actions: true })).toBe(false)
})

function fixture() {
  const actions = {}
  const edit = { on: jest.fn() }
  const full = {
    [EDIT]: { on: jest.fn() },
    'workload.create': { on: jest.fn() },
  }
  const loadEditor = jest.fn(async () => ({ default: { [EDIT]: edit } }))
  const loadAll = jest.fn(async () => ({ default: full }))
  const register = jest.fn(values => Object.assign(actions, values))
  let active = true
  const loader = createActionRegistryLoader({
    loadEditor,
    loadAll,
    register,
    hasAction: id => Boolean(actions[id]),
    isActive: () => active,
  })
  return {
    actions,
    edit,
    loadEditor,
    loadAll,
    register,
    loader,
    deactivate: () => {
      active = false
    },
  }
}

test('loads only editor first and can lazily fill missing actions without replacing it', async () => {
  const f = fixture()
  await f.loader.loadInitial(true)
  expect(f.loadEditor).toHaveBeenCalledTimes(1)
  expect(f.loadAll).not.toHaveBeenCalled()
  expect(f.actions[EDIT]).toBe(f.edit)
  const a = f.loader.ensureAll()
  expect(f.loader.ensureAll()).toBe(a)
  await a
  expect(f.loadAll).toHaveBeenCalledTimes(1)
  expect(f.actions[EDIT]).toBe(f.edit)
  expect(f.actions['workload.create']).toBeDefined()
})

test('falls back to the complete registry if the specialized chunk fails', async () => {
  const f = fixture()
  f.loadEditor.mockRejectedValueOnce(new Error('chunk load failed'))
  await f.loader.loadInitial(true)
  expect(f.loadAll).toHaveBeenCalledTimes(1)
  expect(f.actions[EDIT]).toBeDefined()
})

test('does not register results after unmount and keeps old-host startup unchanged', async () => {
  const f = fixture()
  const p = f.loader.loadInitial(false)
  f.deactivate()
  await p
  expect(f.loadAll).toHaveBeenCalledTimes(1)
  expect(f.loadEditor).not.toHaveBeenCalled()
  expect(f.register).not.toHaveBeenCalled()
})

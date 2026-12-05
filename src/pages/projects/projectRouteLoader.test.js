import { createProjectRouteLoader } from './projectRouteLoader'

test('starts the actual route import once, while layout permissions may still be pending', async () => {
  let finish
  const actualImport = jest.fn(() => new Promise(resolve => { finish = resolve }))
  const renderRoutes = jest.fn(() => 'visible routes')
  const load = createProjectRouteLoader(actualImport, renderRoutes)

  // Importing the project shell does not start the route code.
  expect(actualImport).not.toHaveBeenCalled()
  const inFlight = load()
  expect(actualImport).toHaveBeenCalledTimes(1)
  // React.lazy consumes the very same request after scope checks.
  expect(load()).toBe(inFlight)
  const routes = [{ path: '/project' }]
  finish({ default: routes })
  const module = await inFlight
  expect(renderRoutes).not.toHaveBeenCalled()
  expect(module.default()).toBe('visible routes')
  expect(renderRoutes).toHaveBeenCalledWith(routes)
  expect(load()).toBe(inFlight)
})

test('a rejected chunk retains the original failure for React.lazy', async () => {
  const error = new Error('chunk loading failed')
  const load = createProjectRouteLoader(() => Promise.reject(error), jest.fn())
  const pending = load()
  await expect(pending).rejects.toBe(error)
  expect(load()).toBe(pending)
})

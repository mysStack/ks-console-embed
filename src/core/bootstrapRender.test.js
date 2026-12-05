import { createBootstrapRenderer } from './bootstrapRender'

const defer = () => {
  let resolve
  const promise = new Promise(done => {
    resolve = done
  })
  return { promise, resolve }
}

const makeRenderer = (appWindow, root, initLocales = async () => ({
  locales: { zh: {} },
})) => {
  const mount = jest.fn()
  const getRoot = jest.fn(() => root.current)
  const render = createBootstrapRenderer({
    appWindow,
    getRoot,
    initLocales,
    mount,
  })
  return { render, mount, getRoot }
}

describe('V3 bootstrap renderer', () => {
  const createRoot = () => document.createElement('div')

  it('mounts the normal root without adding delay or requiring attachment', async () => {
    const element = createRoot()
    const { render, mount } = makeRenderer(
      { __POWERED_BY_WUJIE__: true, __WUJIE: {} },
      { current: element }
    )
    expect(await render('app')).toBe(true)
    expect(mount).toHaveBeenCalledWith('app', { zh: {} }, element)
  })

  it('ignores a stale embedded mount whose root disappears during locale loading', async () => {
    const root = { current: createRoot() }
    const locale = defer()
    const { render, mount } = makeRenderer(
      { __POWERED_BY_WUJIE__: true, __WUJIE: {} },
      root,
      () => locale.promise
    )
    const pending = render('old')
    root.current = null
    locale.resolve({ locales: {} })
    expect(await pending).toBe(false)
    expect(mount).not.toHaveBeenCalled()
  })

  it('does not mount across sandbox replacement', async () => {
    const appWindow = { __POWERED_BY_WUJIE__: true, __WUJIE: {} }
    const locale = defer()
    const { render, mount } = makeRenderer(
      appWindow,
      { current: createRoot() },
      () => locale.promise
    )
    const pending = render('old')
    appWindow.__WUJIE = {}
    locale.resolve({ locales: {} })
    expect(await pending).toBe(false)
    expect(mount).not.toHaveBeenCalled()
  })

  it('only lets the latest bundle evaluation mount in the child window', async () => {
    const appWindow = { __POWERED_BY_WUJIE__: true, __WUJIE: {} }
    const root = { current: createRoot() }
    const oldLocale = defer()
    const old = makeRenderer(appWindow, root, () => oldLocale.promise)
    const next = makeRenderer(appWindow, root)
    const pending = old.render('old')
    expect(await next.render('new')).toBe(true)
    oldLocale.resolve({ locales: {} })
    expect(await pending).toBe(false)
    expect(old.mount).not.toHaveBeenCalled()
    expect(next.mount).toHaveBeenCalledTimes(1)
  })

  it('resolves the current root if the same alive sandbox moves its DOM', async () => {
    const appWindow = { __POWERED_BY_WUJIE__: true, __WUJIE: {} }
    const root = { current: createRoot() }
    const locale = defer()
    const { render, mount } = makeRenderer(
      appWindow,
      root,
      () => locale.promise
    )
    const pending = render('app')
    root.current = createRoot()
    locale.resolve({ locales: {} })
    expect(await pending).toBe(true)
    expect(mount).toHaveBeenCalledWith('app', {}, root.current)
  })

  it('keeps distinct child windows independent', async () => {
    const first = makeRenderer({}, { current: createRoot() })
    const second = makeRenderer({}, { current: createRoot() })
    expect(await Promise.all([first.render('a'), second.render('b')])).toEqual([
      true,
      true,
    ])
  })

  it('does not swallow a broken standalone template', async () => {
    const { render, mount } = makeRenderer({}, { current: null })
    await expect(render('app')).rejects.toThrow('root element is unavailable')
    expect(mount).not.toHaveBeenCalled()
  })
})

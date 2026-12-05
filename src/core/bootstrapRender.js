// Wujie executes the child bundle asynchronously. A previous activation can
// finish its locale request after the sandbox has been replaced or destroyed.
// Keep the render owner on the child window (not the V4 host) so an older
// evaluation cannot mount over the newest evaluation of the same sandbox.
const OWNER_KEY = '__ksConsoleV3RenderOwner'

export const createBootstrapRenderer = ({
  appWindow,
  getRoot,
  initLocales,
  mount,
}) => {
  let invocation = 0
  return async component => {
    const owner = {}
    const ticket = ++invocation
    const embedded = appWindow.__POWERED_BY_WUJIE__ === true
    const sandbox = appWindow.__WUJIE
    appWindow[OWNER_KEY] = owner

    const { locales } = await initLocales()

    // A newer boot or a sandbox replacement has superseded this work.
    if (
      appWindow[OWNER_KEY] !== owner ||
      ticket !== invocation ||
      (embedded && appWindow.__WUJIE !== sandbox)
    ) {
      return false
    }

    // Resolve the current root only after the asynchronous initialization.
    // An alive sandbox may be detached while its host is switching pages;
    // its real element remains valid even when isConnected is false.
    const root = getRoot()
    if (!root || root.nodeType !== 1) {
      if (embedded) return false
      throw new Error('Console V3 root element is unavailable')
    }

    mount(component, locales, root)
    return true
  }
}

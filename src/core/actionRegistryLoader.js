const WORKLOAD_TEMPLATE_EDIT = 'workload.template.edit'

// Opt-in hint only. Old hosts and all main-console instances retain the full registry.
export function shouldLoadWorkloadEditorOnly(props) {
  return (
    props?.actions === true && props.initialAction === WORKLOAD_TEMPLATE_EDIT
  )
}

export function createActionRegistryLoader({
  loadEditor,
  loadAll,
  register,
  hasAction,
  isActive,
}) {
  let fullLoading
  const registerModule = ({ default: actions }) => {
    if (!isActive()) return
    const missing = {}
    Object.keys(actions).forEach(id => {
      if (!hasAction(id)) missing[id] = actions[id]
    })
    if (Object.keys(missing).length) register(missing)
  }

  const ensureAll = () => {
    if (!fullLoading) {
      fullLoading = Promise.resolve()
        .then(loadAll)
        .then(registerModule)
        .catch(error => {
          fullLoading = undefined
          throw error
        })
    }
    return fullLoading
  }

  const loadInitial = editorOnly =>
    editorOnly
      ? Promise.resolve()
          .then(loadEditor)
          .then(registerModule)
          .catch(ensureAll)
      : ensureAll()

  return { loadInitial, ensureAll }
}

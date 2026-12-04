import { fromEnvFromReference } from 'components/Inputs/EnvironmentInput/envFrom'

// Preserve the same preview rules used by the V4 configuration reference editor.
const namePattern = /^[A-Za-z_][A-Za-z0-9_]*$/

export const getReferences = (envFrom = []) =>
  (envFrom || [])
    .map(fromEnvFromReference)
    .filter(reference => reference.name)
    .map(({ type, name, prefix }) => ({ kind: type, name, prefix }))

// The cache is owned by one environment page and contains only the projected
// data needed by its read-only cards. In particular, Secret values never enter it.
export function createReferenceReader(read) {
  const resources = new Map()
  return (reference, scope) => {
    const key = JSON.stringify([
      scope.cluster,
      scope.namespace,
      reference.kind,
      reference.name,
    ])
    if (!resources.has(key)) {
      const result = Promise.resolve()
        .then(() => read(reference, scope))
        .then(raw => {
          if (
            !raw ||
            raw.kind !== (reference.kind === 'secret' ? 'Secret' : 'ConfigMap')
          ) {
            return undefined
          }
          const data = raw.data || {}
          if (reference.kind === 'secret') {
            return {
              data: Object.keys(data).map(key => ({ key })),
              binaryData: [],
            }
          }
          return {
            data: Object.entries(data).map(([key, value]) => ({
              key,
              value: String(value),
            })),
            binaryData: Object.keys(raw.binaryData || {}),
          }
        })
        .catch(() => undefined)
      resources.set(key, result)
    }
    return resources.get(key)
  }
}

export function previewReferences(references, resources, manualNames = []) {
  const manual = new Set(manualNames)
  const counts = new Map()
  const previews = references.map((reference, index) => {
    const resource = resources[index]
    const invalidPrefix = Boolean(
      reference.prefix && !namePattern.test(reference.prefix)
    )
    const preview = {
      resolved: Boolean(resource),
      invalidPrefix,
      entries: [],
      names: [],
      skipped: [],
      ignoredBinary: [],
      duplicated: [],
      shadowedByEnv: [],
    }
    if (!resource || invalidPrefix) return preview

    preview.ignoredBinary = resource.binaryData
    resource.data.forEach(({ key, value }) => {
      const name = reference.prefix + key
      const valid = namePattern.test(name)
      preview.entries.push({
        key,
        name,
        status: valid ? 'ok' : 'skipped',
        ...(valid && value !== undefined ? { value } : {}),
      })
      if (valid) {
        preview.names.push(name)
        counts.set(name, (counts.get(name) || 0) + 1)
      } else {
        preview.skipped.push(key)
      }
    })
    return preview
  })
  previews.forEach(preview => {
    preview.duplicated = preview.names.filter(name => counts.get(name) > 1)
    preview.shadowedByEnv = preview.names.filter(name => manual.has(name))
  })
  return previews
}

import {
  createReferenceReader,
  getReferences,
  previewReferences,
} from './envFromPreview'

it('preserves reference order and prefixes, counts only valid keys, and masks all secret values', async () => {
  const refs = getReferences([
    { configMapRef: { name: 'config' }, prefix: 'APP_' },
    { secretRef: { name: 'secret' } },
    { configMapRef: { name: 'config' }, prefix: 'INVALID-' },
    {},
  ])
  const read = jest.fn(async ref =>
    ref.kind === 'secret'
      ? { kind: 'Secret', data: { TOKEN: 'synthetic-only' } }
      : {
          kind: 'ConfigMap',
          data: { PORT: '80', 'bad.key': 'x' },
          binaryData: { file: 'x' },
        }
  )
  const load = createReferenceReader(read)
  const scope = { cluster: 'host', namespace: 'dev' }
  const resources = await Promise.all(refs.map(ref => load(ref, scope)))
  expect(read).toHaveBeenCalledTimes(2)
  const previews = previewReferences(refs, resources, ['APP_PORT'])
  expect(previews[0].names).toEqual(['APP_PORT'])
  expect(previews[0].shadowedByEnv).toEqual(['APP_PORT'])
  expect(previews[0].skipped).toEqual(['bad.key'])
  expect(previews[0].ignoredBinary).toEqual(['file'])
  expect(previews[1].entries).toEqual([
    { key: 'TOKEN', name: 'TOKEN', status: 'ok' },
  ])
  expect(JSON.stringify(resources)).not.toContain('synthetic-only')
  expect(previews[2].invalidPrefix).toBe(true)
})

it('isolates cache scopes and reports unreadable references without erasing successful ones', async () => {
  const refs = getReferences([
    { configMapRef: { name: 'same' } },
    { secretRef: { name: 'denied' } },
  ])
  const read = jest.fn(async (ref, scope) => {
    if (ref.kind === 'secret') throw Error('denied')
    return { kind: 'ConfigMap', data: { KEY: scope.namespace } }
  })
  const load = createReferenceReader(read)
  const a = await Promise.all(
    refs.map(ref => load(ref, { cluster: 'host', namespace: 'a' }))
  )
  const b = await load(refs[0], { cluster: 'host', namespace: 'b' })
  expect(read).toHaveBeenCalledTimes(3)
  const previews = previewReferences(refs, a, [])
  expect(previews[0].entries[0].value).toBe('a')
  expect(previews[1].resolved).toBe(false)
  expect(b.data[0].value).toBe('b')
})

it('reports collisions between two references without losing their individual counts', () => {
  const refs = getReferences([
    { configMapRef: { name: 'a' } },
    { configMapRef: { name: 'b' } },
  ])
  const keys = { data: [{ key: 'KEY', value: '' }], binaryData: [] }
  const previews = previewReferences(refs, [keys, keys], [])
  expect(previews.map(p => p.duplicated)).toEqual([['KEY'], ['KEY']])
  expect(previews.map(p => p.names.length)).toEqual([1, 1])
})

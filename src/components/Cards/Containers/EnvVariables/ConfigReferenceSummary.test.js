import React from 'react'
import { mount } from 'enzyme'
import { act } from 'react-dom/test-utils'

import ConfigReferenceSummary from './ConfigReferenceSummary'
import { createReferenceReader } from './envFromPreview'

it('renders read-only references even without individual env entries, and expands masked Secret rows', async () => {
  const detail = {
    cluster: 'host',
    namespace: 'fixture',
    env: [],
    envFrom: [
      { configMapRef: { name: 'config' }, prefix: 'APP_' },
      { secretRef: { name: 'secret' } },
    ],
  }
  const loadReference = createReferenceReader(async ref =>
    ref.kind === 'secret'
      ? { kind: 'Secret', data: { TOKEN: 'synthetic-only' } }
      : { kind: 'ConfigMap', data: { PORT: '80' } }
  )
  let wrapper
  await act(async () => {
    wrapper = mount(
      <ConfigReferenceSummary detail={detail} loadReference={loadReference} />
    )
  })
  wrapper.update()
  expect(wrapper.find('[data-test="config-reference-resource"]')).toHaveLength(
    2
  )
  expect(wrapper.find('[aria-expanded=true]')).toHaveLength(0)
  expect(
    wrapper.find('[data-test="config-reference-preview-value"]')
  ).toHaveLength(0)
  wrapper
    .find('button')
    .first()
    .simulate('click')
  const rows = wrapper.find('[data-test="config-reference-preview-value"]')
  expect(rows).toHaveLength(2)
  expect(rows.at(0).text()).toContain('APP_PORT')
  expect(rows.at(1).text()).toContain('TOKEN')
  expect(rows.at(1).text()).toContain('******')
  expect(wrapper.text()).not.toContain('synthetic-only')
  wrapper
    .find('button')
    .first()
    .simulate('click')
  expect(
    wrapper.find('[data-test="config-reference-preview-value"]')
  ).toHaveLength(0)
  wrapper.unmount()
})

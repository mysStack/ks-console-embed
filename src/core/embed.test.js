import { hostOwnsListBanner, isWujieEmbedded } from './embed'

describe('isWujieEmbedded', () => {
  afterEach(() => {
    delete window.__POWERED_BY_WUJIE__
  })

  it('detects a Wujie child window', () => {
    window.__POWERED_BY_WUJIE__ = true

    expect(isWujieEmbedded()).toBe(true)
  })

  it('keeps standalone V3 mode when the marker is absent', () => {
    expect(isWujieEmbedded()).toBe(false)
  })
})

describe('host-owned list banners', () => {
  it.each([
    '/consolev3/clusters/host/deployments',
    '/clusters/east/Volumes/Volumes',
    '/workspaces/team/quota',
  ])('delegates %s', path => {
    expect(hostOwnsListBanner(path)).toBe(true)
  })
  it.each([
    '/clusters/host/pods',
    '/team/clusters/host/projects/demo/deployments',
    '/clusters/host/storageclasses/local',
    '/workspaces/team/projects',
  ])('keeps %s', path => {
    expect(hostOwnsListBanner(path)).toBe(false)
  })
})

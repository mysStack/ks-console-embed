import { getRulesUrl } from './user'
import { getProjectResourceUrl } from './project'
import { getWorkspaceClustersUrl } from './workspace'
import ProjectMonitoring from './monitoring/project'
import PodMonitor from './monitoring/pod'
import PlatformMonitoring, {
  PLATFORM_COUNT_METRICS,
} from './monitoring/platform'
import WorkloadRankStore from './rank/workload'
import StorageClassStore from './storageClass'
import VolumeSnapshotStore from './volumeSnapshot'

describe('KubeSphere v4 API compatibility', () => {
  it('uses the v1beta1 role template API for project rules', () => {
    expect(
      getRulesUrl({
        name: 'admin',
        cluster: 'host',
        workspace: 'dev-workspace',
        namespace: 'dev-wes',
      })
    ).toBe(
      'clusters/host/kapis/iam.kubesphere.io/v1beta1/users/admin/roletemplates?scope=namespace&namespace=dev-wes'
    )
  })

  it('uses the v1beta1 namespace API without the removed klusters path', () => {
    expect(
      getProjectResourceUrl({
        workspace: 'dev-workspace',
        cluster: 'host',
      })
    ).toBe(
      'kapis/tenant.kubesphere.io/v1beta1/workspaces/dev-workspace/namespaces'
    )
  })

  it('uses the v1beta1 workspace cluster API', () => {
    expect(getWorkspaceClustersUrl('dev-workspace')).toBe(
      'kapis/tenant.kubesphere.io/v1beta1/workspaces/dev-workspace/clusters'
    )
  })

  it('uses the v1beta1 namespace metrics API for project overview', () => {
    global.globals = { app: { isMultiCluster: false } }
    const store = new ProjectMonitoring()

    expect(
      store.getApi({ workspace: 'dev-workspace', namespace: 'dev-wes' })
    ).toBe('kapis/monitoring.kubesphere.io/v1beta1/namespace_metrics')
  })

  it('uses the v1beta1 workload metrics API for workload ranking', () => {
    global.globals = { app: { isMultiCluster: false } }
    const store = new WorkloadRankStore({ namespaces: 'dev-wes' })

    expect(store.fetchUrl).toBe(
      'kapis/monitoring.kubesphere.io/v1beta1/workload_metrics'
    )
  })

  it('uses tenant v1beta1 metrics for platform dashboard counts', () => {
    const store = new PlatformMonitoring()
    expect(store.getApi()).toBe('kapis/tenant.kubesphere.io/v1beta1/metrics')
    expect(PLATFORM_COUNT_METRICS).toEqual({
      cluster_count: 'platform_cluster_count',
      workspace_count: 'platform_workspace_count',
      account_count: 'platform_user_count',
      app_template_count: 'kubesphere_app_template_count',
    })
  })

  it('uses the v1beta1 pod metrics API instead of the removed namespaces/pods path', () => {
    global.globals = { app: { isMultiCluster: false } }
    const store = new PodMonitor()

    expect(
      store.getApi({
        namespace: 'dev-wms',
        workloadKind: 'deployments',
        workloadName: 'wms-admin-server',
      })
    ).toBe('kapis/monitoring.kubesphere.io/v1beta1/pod_metrics')
    expect(
      store.getApi({
        namespace: 'dev-wms',
        pod: 'wms-admin-server-cff8c469f-j9bqx',
      })
    ).toBe('kapis/monitoring.kubesphere.io/v1beta1/pod_metrics')
    expect(
      store.handleParams({
        cluster: 'host',
        namespace: 'dev-wms',
        ownerKind: 'ReplicaSet',
        pod: 'wms-admin-server-cff8c469f-j9bqx',
      })
    ).toEqual({
      cluster: 'host',
      namespace: 'dev-wms',
      ownerKind: 'ReplicaSet',
      pod: 'wms-admin-server-cff8c469f-j9bqx',
    })
  })

  it('scopes ranked pods and time series to the selected workload', async () => {
    const store = new PodMonitor()
    const scope = {
      cluster: 'host',
      namespace: 'dev-wms',
      workloadKind: 'deployment',
      workloadName: 'example',
    }
    const expected = {
      cluster: 'host',
      namespace: 'dev-wms',
      workload_kind: 'deployment',
      workload_name: 'example',
    }
    const oldRequest = global.request
    global.request = { get: jest.fn().mockResolvedValue({ results: [] }) }
    try {
      await store.fetchSortedMetrics({
        ...scope,
        metrics: ['pod_cpu_usage'],
        limit: 5,
      })
      expect(global.request.get).toHaveBeenCalledWith(store.getApi(), {
        ...expected,
        metrics_filter: 'pod_cpu_usage$',
        sort_metric: 'pod_cpu_usage',
        limit: 5,
        page: 1,
      })
      expect(store.getParams({ ...scope, resources: [], last: true })).toEqual(
        expected
      )
      expect(
        store.getParams({ ...scope, resources: ['pod-a'], last: true })
      ).toEqual({
        ...expected,
        resources_filter: 'pod-a$',
      })
    } finally {
      global.request = oldRequest
    }
  })

  it('lists storageclasses via storage.k8s.io kapis (not removed resources API)', () => {
    const store = new StorageClassStore()
    expect(store.getResourceUrl({ cluster: 'host' })).toBe(
      'kapis/storage.k8s.io/v1/klusters/host/storageclasses'
    )
  })

  it('lists volumesnapshots via snapshot.storage.k8s.io kapis', () => {
    const store = new VolumeSnapshotStore()
    expect(store.getResourceUrl({ cluster: 'host', namespace: 'dev-db' })).toBe(
      'kapis/snapshot.storage.k8s.io/v1/klusters/host/namespaces/dev-db/volumesnapshots'
    )
  })
})

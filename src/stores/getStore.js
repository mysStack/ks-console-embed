import ConfigMapStore from 'stores/configmap'
import SecretStore from 'stores/secret'
import ServiceAccountStore from 'stores/serviceAccount'
import WorkloadStore from 'stores/workload'

const STORE_FACTORIES = {
  configmap: () => new ConfigMapStore(),
  secret: () => new SecretStore(),
  serviceaccount: () => new ServiceAccountStore(),
  workload: module => new WorkloadStore(module),
}

export function getStore(module, params) {
  const factory = STORE_FACTORIES[module]
  return factory ? factory(params) : undefined
}
